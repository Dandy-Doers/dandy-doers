// unit tests for task-services.js
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import mockingoose from 'mockingoose';
import Task from './task.js';
import List from './list.js';
import {
  getTasks,
  findTaskById,
  findTaskByName,
  addTask,
  reorderTasks,
  moveTasks,
  updateTask,
  updateDeadline,
  updateRepeat,
  advanceDeadline,
  deleteTask,
  permanentlyDeleteTask,
  archiveTask,
  getArchivedTasks,
  restoreArchivedTask,
  getDeletedTasks,
  restoreDeletedTask,
  updateTaskListId,
  cleanTags,
} from './task-services.js';

const taskId = '507f1f77bcf86cd799439011';
const taskId2 = '507f1f77bcf86cd799439012';
const taskName = 'Write unit tests';
const listId = '507f191e810c19729de860ea';
const userId = '507f1f77bcf86cd799439010';
const sampleTask = {
  _id: taskId,
  name: taskName,
  listId,
  archived: false,
  deleted: false,
};
const sampleTask2 = {
  _id: taskId2,
  name: taskName,
  listId,
  archived: false,
  deleted: false,
};
const sampleArchivedTask = { ...sampleTask, archived: true };
const sampleDeletedTask = { ...sampleTask, deleted: true };

const destinationListId = '507f191e810c19729de860eb';

const destinationTask = {
  _id: '507f1f77bcf86cd799439013',
  name: 'Finish project',
  listId: destinationListId,
  archived: false,
  deleted: false,
  position: 2,
};

const destinationList = {
  _id: destinationListId,
  name: 'Personal',
};

afterEach(() => {
  mockingoose.resetAll();
  jest.restoreAllMocks();
});

describe('Task timestamps', () => {
  it('enables createdAt and updatedAt date fields', () => {
    expect(Task.schema.options.timestamps).toBe(true);
    expect(Task.schema.path('createdAt').instance).toBe('Date');
    expect(Task.schema.path('updatedAt').instance).toBe('Date');
  });

  it('defines an optional deadline date field', () => {
    expect(Task.schema.path('deadline').instance).toBe('Date');
    expect(Task.schema.path('deadline').defaultValue).toBeNull();
  });

  it('defines a repeat frequency that defaults to never', () => {
    expect(Task.schema.path('repeat').instance).toBe('String');
    expect(Task.schema.path('repeat').defaultValue).toBe('never');
    expect(Task.schema.path('repeat').enumValues).toEqual([
      'never',
      'daily',
      'weekly',
    ]);
  });
});

describe('reorderTasks', () => {
  it('rejects when the submitted IDs do not represent every task in the list', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({
        userId,
        listId: listId,
        archived: false,
        deleted: false,
      });
      return [sampleTask, sampleTask2];
    }, 'find');

    await expect(reorderTasks(userId, listId, [taskId])).rejects.toThrow(
      'Task IDs must represent every task in the list exactly once.'
    );
  });

  it('creates an update operation for each task', async () => {
    mockingoose(Task).toReturn([sampleTask, sampleTask2], 'find');

    const bulkWriteSpy = jest
      .spyOn(Task, 'bulkWrite')
      .mockResolvedValue({ acknowledged: true });

    await reorderTasks(userId, listId, [taskId2, taskId]);

    expect(bulkWriteSpy).toHaveBeenCalledTimes(1);

    const operations = bulkWriteSpy.mock.calls[0][0];

    expect(operations).toHaveLength(2);

    expect(operations[0]).toEqual({
      updateOne: {
        filter: { _id: taskId2, listId, userId },
        update: { $set: { position: 0 } },
      },
    });

    expect(operations[1]).toEqual({
      updateOne: {
        filter: { _id: taskId, listId, userId },
        update: { $set: { position: 1 } },
      },
    });
  });
});

describe('moveTasks', () => {
  it('moves a task to the destination list and updates task positions', async () => {
    const remainingTask = {
      ...sampleTask2,
      position: 3,
    };

    const destinationTaskWithPosition = {
      ...destinationTask,
      position: 2,
    };

    const movedTask = {
      ...sampleTask,
      listId: destinationListId,
      position: 3,
    };

    // Find the task being moved
    mockingoose(Task).toReturn(sampleTask, 'findOne');

    // Verify that the destination list exists
    mockingoose(List).toReturn(destinationList, 'findOne');

    // Return the remaining tasks from the original list
    // and the existing tasks from the destination list
    mockingoose(Task).toReturn((query) => {
      const filter = query.getQuery();

      if (String(filter.listId) === listId) {
        expect(filter._id.$ne.toString()).toBe(taskId);
        expect(filter.archived).toBe(false);
        expect(filter.deleted).toBe(false);
        expect(String(filter.userId)).toBe(userId);

        return [remainingTask];
      }

      if (String(filter.listId) === destinationListId) {
        expect(filter.archived).toBe(false);
        expect(filter.deleted).toBe(false);
        expect(String(filter.userId)).toBe(userId);

        return [destinationTaskWithPosition];
      }

      return [];
    }, 'find');

    // Check that the original list's task positions are updated
    const bulkWriteSpy = jest
      .spyOn(Task, 'bulkWrite')
      .mockResolvedValue({ acknowledged: true });

    // Mock saving the moved task
    mockingoose(Task).toReturn(movedTask, 'save');

    const task = await moveTasks(userId, taskId, destinationListId);

    // Check the moved task's list ID and position
    expect(task.listId.toString()).toBe(destinationListId);
    expect(task.position).toBe(3);
    expect(task._id.toString()).toBe(taskId);

    // Check that the remaining original task is moved to position 0
    expect(bulkWriteSpy).toHaveBeenCalledTimes(1);

    const operations = bulkWriteSpy.mock.calls[0][0];

    expect(operations).toHaveLength(1);

    expect(String(operations[0].updateOne.filter._id)).toBe(taskId2);

    expect(String(operations[0].updateOne.filter.listId)).toBe(listId);

    expect(String(operations[0].updateOne.filter.userId)).toBe(userId);

    expect(operations[0].updateOne.update).toEqual({
      $set: { position: 0 },
    });
  });

  it('returns null when the task does not exist', async () => {
    mockingoose(Task).toReturn(null, 'findOne');

    const task = await moveTasks(userId, taskId, destinationListId);

    expect(task).toBeNull();
  });

  it('returns null when the destination list does not exist', async () => {
    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(List).toReturn(null, 'findOne');

    const task = await moveTasks(userId, taskId, destinationListId);

    expect(task).toBeNull();
  });

  it('returns the task without moving it when it is already in the destination list', async () => {
    const currentList = {
      _id: listId,
      name: 'Homework',
    };

    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(List).toReturn(currentList, 'findOne');

    const saveSpy = jest.spyOn(Task.prototype, 'save');

    const task = await moveTasks(userId, taskId, listId);

    expect(task._id.toString()).toBe(taskId);
    expect(task.listId.toString()).toBe(listId);
    expect(saveSpy).not.toHaveBeenCalled();
  });

  it('appends the task at position 0 when the destination list is empty', async () => {
    const movedTask = {
      ...sampleTask,
      listId: destinationListId,
      position: 0,
    };

    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(List).toReturn(destinationList, 'findOne');

    mockingoose(Task).toReturn((query) => {
      const filter = query.getQuery();

      if (String(filter.listId) === listId) {
        return [];
      }

      if (String(filter.listId) === destinationListId) {
        return [];
      }

      return [];
    }, 'find');

    mockingoose(Task).toReturn(movedTask, 'save');

    const task = await moveTasks(userId, taskId, destinationListId);

    expect(task.listId.toString()).toBe(destinationListId);
    expect(task.position).toBe(0);
  });

  it('propagates an error when looking up the task fails', async () => {
    mockingoose(Task).toReturn(new Error('Move task lookup failed'), 'findOne');

    await expect(moveTasks(userId, taskId, destinationListId)).rejects.toThrow(
      'Move task lookup failed'
    );
  });

  it('propagates an error when looking up the destination list fails', async () => {
    mockingoose(Task).toReturn(sampleTask, 'findOne');

    mockingoose(List).toReturn(
      new Error('Destination list lookup failed'),
      'findOne'
    );

    await expect(moveTasks(userId, taskId, destinationListId)).rejects.toThrow(
      'Destination list lookup failed'
    );
  });
});

describe('getTasks', () => {
  it('returns all tasks when no name is provided', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ userId });
      return [sampleTask];
    }, 'find');

    const tasks = await getTasks(userId);

    expect(tasks).toHaveLength(1);
    expect(tasks[0].name).toBe(taskName);
  });

  it('returns an empty array when no tasks exist', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ userId });
      return [];
    }, 'find');

    const tasks = await getTasks(userId);

    expect(tasks).toEqual([]);
  });

  it('returns all tasks when the name is empty', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ userId });
      return [];
    }, 'find');

    const tasks = await getTasks(userId, '');

    expect(tasks).toEqual([]);
  });

  it('returns tasks matching the provided name', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ name: taskName, userId });
      return [sampleTask];
    }, 'find');

    const tasks = await getTasks(userId, taskName);

    expect(tasks).toHaveLength(1);
    expect(tasks[0].name).toBe(taskName);
  });

  it('returns an empty array when no tasks match the provided name', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ name: 'Missing task', userId });
      return [];
    }, 'find');

    const tasks = await getTasks(userId, 'Missing task');

    expect(tasks).toEqual([]);
  });

  it('propagates an error when retrieving all tasks fails', async () => {
    mockingoose(Task).toReturn(new Error('Task query failed'), 'find');

    await expect(getTasks(userId)).rejects.toThrow('Task query failed');
  });

  it('propagates an error when searching tasks fails', async () => {
    mockingoose(Task).toReturn(new Error('Task search failed'), 'find');

    await expect(getTasks(userId, taskName)).rejects.toThrow(
      'Task search failed'
    );
  });
});

describe('findTaskById', () => {
  it('returns the task with the given ID', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()._id.toString()).toBe(taskId);
      expect(String(query.getQuery().userId)).toBe(userId);
      return sampleTask;
    }, 'findOne');

    const task = await findTaskById(userId, taskId);

    expect(task).not.toBeNull();
    expect(task.name).toBe(taskName);
    expect(task._id.toString()).toBe(taskId);
  });

  it('returns null when no task matches the given ID', async () => {
    mockingoose(Task).toReturn(null, 'findOne');

    const task = await findTaskById(userId, taskId);

    expect(task).toBeNull();
  });

  it('propagates an error when the task query fails', async () => {
    mockingoose(Task).toReturn(new Error('Task lookup failed'), 'findOne');

    await expect(findTaskById(userId, taskId)).rejects.toThrow(
      'Task lookup failed'
    );
  });
});

describe('findTaskByName', () => {
  it('returns tasks with the given name', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ name: taskName, userId });
      return [sampleTask];
    }, 'find');

    const tasks = await findTaskByName(userId, taskName);

    expect(tasks).toHaveLength(1);
    expect(tasks[0].name).toBe(taskName);
  });

  it('returns an empty array when no task has the given name', async () => {
    const missingTaskName = 'Missing task';

    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ name: missingTaskName, userId });
      return [];
    }, 'find');

    const tasks = await findTaskByName(userId, missingTaskName);

    expect(tasks).toEqual([]);
  });

  it('propagates an error when the name query fails', async () => {
    mockingoose(Task).toReturn(new Error('Task name query failed'), 'find');

    await expect(findTaskByName(userId, taskName)).rejects.toThrow(
      'Task name query failed'
    );
  });
});

describe('addTask', () => {
  it('saves a task with its list ID', async () => {
    mockingoose(Task).toReturn(sampleTask, 'save');

    const task = await addTask(userId, {
      name: taskName,
      listId,
    });

    expect(task.name).toBe(taskName);
    expect(String(task.listId)).toBe(listId);
    expect(task.archived).toBe(false);
  });

  it('propagates an error when saving fails', async () => {
    mockingoose(Task).toReturn(new Error('Save failed'), 'save');

    await expect(
      addTask(userId, {
        name: taskName,
        listId,
      })
    ).rejects.toThrow('Save failed');
  });

  it('sets the owner from userId, ignores any userId in the task', async () => {
    jest.spyOn(Task.prototype, 'save').mockImplementation(function () {
      return Promise.resolve(this);
    });

    const task = await addTask(userId, {
      name: taskName,
      listId,
      userId: '507f1f77bcf86cd799439012',
    });

    expect(String(task.userId)).toBe(userId);
  });
});

describe('updateTask', () => {
  it('updates and returns the task name', async () => {
    const updatedNotes = 'Bring a scantron';
    const updatedTask = {
      ...sampleTask,
      notes: updatedNotes,
    };

    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(Task).toReturn(updatedTask, 'save');

    const task = await updateTask(userId, taskId, { notes: updatedNotes });

    expect(task.notes).toBe(updatedNotes);
    expect(task._id.toString()).toBe(taskId);
  });

  it('updates and returns the task tags', async () => {
    const updatedTask = { ...sampleTask, tags: ['school', 'urgent'] };

    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(Task).toReturn(updatedTask, 'save');

    const task = await updateTask(userId, taskId, {
      tags: ['school', 'urgent'],
    });

    expect(Array.from(task.tags)).toEqual(['school', 'urgent']);
  });

  it('returns null when no task matches the given ID', async () => {
    mockingoose(Task).toReturn(null, 'findOne');

    const task = await updateTask(userId, taskId, {
      name: 'Updated task name',
    });

    expect(task).toBeNull();
  });

  it('propagates an error when saving the update fails', async () => {
    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(Task).toReturn(new Error('Update save failed'), 'save');

    await expect(
      updateTask(userId, taskId, { name: 'Updated task name' })
    ).rejects.toThrow('Update save failed');
  });

  it('propagates an error when looking up the task fails', async () => {
    mockingoose(Task).toReturn(new Error('Update lookup failed'), 'findOne');

    await expect(
      updateTask(userId, taskId, { name: 'Updated task name' })
    ).rejects.toThrow('Update lookup failed');
  });
});

describe('updateRepeat', () => {
  it('updates and returns the task repeat value', async () => {
    const updatedTask = { ...sampleTask, repeat: 'daily' };
    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(Task).toReturn(updatedTask, 'save');

    const task = await updateRepeat(userId, taskId, 'daily');

    expect(task.repeat).toBe('daily');
  });

  it('returns null when no task matches the given ID', async () => {
    mockingoose(Task).toReturn(null, 'findOne');

    await expect(updateRepeat(userId, taskId, 'weekly')).resolves.toBeNull();
  });
});

describe('updateDeadline', () => {
  it('updates and returns the task deadline', async () => {
    const deadline = new Date('2027-01-15T12:30:00.000Z');
    const updatedTask = { ...sampleTask, deadline };
    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(Task).toReturn(updatedTask, 'save');

    const task = await updateDeadline(userId, taskId, deadline);

    expect(task.deadline).toEqual(deadline);
    expect(task._id.toString()).toBe(taskId);
  });

  it('returns null when the task does not exist', async () => {
    mockingoose(Task).toReturn(null, 'findOne');

    await expect(updateDeadline(userId, taskId, null)).resolves.toBeNull();
  });

  it('propagates errors while looking up or saving the task', async () => {
    mockingoose(Task).toReturn(new Error('Deadline lookup failed'), 'findOne');
    await expect(updateDeadline(userId, taskId, null)).rejects.toThrow(
      'Deadline lookup failed'
    );

    mockingoose(Task).reset();
    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(Task).toReturn(new Error('Deadline save failed'), 'save');
    await expect(updateDeadline(userId, taskId, null)).rejects.toThrow(
      'Deadline save failed'
    );
  });
});

describe('advanceDeadline', () => {
  it('updates only the matching recurring deadline', async () => {
    const expectedDeadline = new Date('2027-01-15T12:30:00.000Z');
    const deadline = new Date('2027-01-16T12:30:00.000Z');
    const updatedTask = { ...sampleTask, repeat: 'daily', deadline };
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({
        _id: taskId,
        userId,
        deadline: expectedDeadline,
        repeat: 'daily',
      });
      expect(query.getUpdate()).toEqual({ $set: { deadline } });
      return updatedTask;
    }, 'findOneAndUpdate');

    const task = await advanceDeadline(
      userId,
      taskId,
      expectedDeadline,
      'daily',
      deadline
    );

    expect(task.deadline).toEqual(deadline);
  });
});

describe('deleteTask', () => {
  it('marks the task as deleted and returns it', async () => {
    const taskWithDeadline = {
      ...sampleTask,
      deadline: new Date('2027-01-15T12:30:00.000Z'),
    };
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()._id.toString()).toBe(taskId);
      expect(String(query.getQuery().userId)).toBe(userId);
      return taskWithDeadline;
    }, 'findOne');
    mockingoose(Task).toReturn(
      { ...taskWithDeadline, deleted: true, deadline: null },
      'save'
    );

    const task = await deleteTask(userId, taskId);

    expect(task.deleted).toBe(true);
    expect(task.deadline).toBeNull();
    expect(task.name).toBe(taskName);
    expect(task._id.toString()).toBe(taskId);
  });

  it('marks the task with the requested ID as deleted when names are the same', async () => {
    const otherTaskId = '507f1f77bcf86cd799439012';
    const tasksWithSameName = [
      sampleTask,
      {
        ...sampleTask,
        _id: otherTaskId,
      },
    ];

    mockingoose(Task).toReturn((query) => {
      const queryId = query.getQuery()._id.toString();
      expect(String(query.getQuery().userId)).toBe(userId);
      expect(queryId).toBe(taskId);
      return tasksWithSameName.find((task) => task._id === queryId);
    }, 'findOne');
    mockingoose(Task).toReturn(sampleDeletedTask, 'save');

    const deletedTask = await deleteTask(userId, taskId);

    expect(deletedTask.deleted).toBe(true);
    expect(deletedTask._id.toString()).toBe(taskId);
    expect(deletedTask.name).toBe(taskName);
    expect(deletedTask._id.toString()).not.toBe(otherTaskId);
  });

  it('returns null when no task matches the given ID', async () => {
    mockingoose(Task).toReturn(null, 'findOne');

    const task = await deleteTask(userId, taskId);

    expect(task).toBeNull();
  });

  it('propagates an error when saving the deletion fails', async () => {
    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(Task).toReturn(new Error('Delete save failed'), 'save');

    await expect(deleteTask(userId, taskId)).rejects.toThrow(
      'Delete save failed'
    );
  });

  it('propagates an error when looking up the task to delete fails', async () => {
    mockingoose(Task).toReturn(new Error('Delete lookup failed'), 'findOne');

    await expect(deleteTask(userId, taskId)).rejects.toThrow(
      'Delete lookup failed'
    );
  });
});

describe('permanentlyDeleteTask', () => {
  it('permanently deletes and returns the task with the given ID', async () => {
    mockingoose(Task).toReturn((query) => {
      const filter = query.getQuery();
      expect(filter._id.toString()).toBe(taskId);
      expect(filter.deleted).toBe(true);
      expect(String(filter.userId)).toBe(userId);
      return sampleDeletedTask;
    }, 'findOneAndDelete');

    const task = await permanentlyDeleteTask(userId, taskId);

    expect(task._id.toString()).toBe(taskId);
    expect(task.name).toBe(taskName);
    expect(task.deleted).toBe(true);
  });

  it('returns null when no task matches the given ID', async () => {
    mockingoose(Task).toReturn(null, 'findOneAndDelete');

    await expect(permanentlyDeleteTask(userId, taskId)).resolves.toBeNull();
  });

  it('does not permanently delete a task unless it is already deleted', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery().deleted).toBe(true);
      return null;
    }, 'findOneAndDelete');

    await expect(permanentlyDeleteTask(userId, taskId)).resolves.toBeNull();
  });

  it('propagates an error when permanent deletion fails', async () => {
    mockingoose(Task).toReturn(
      new Error('Permanent deletion failed'),
      'findOneAndDelete'
    );

    await expect(permanentlyDeleteTask(userId, taskId)).rejects.toThrow(
      'Permanent deletion failed'
    );
  });
});

describe('archiveTask', () => {
  it('marks the task as archived and returns it', async () => {
    const taskWithDeadline = {
      ...sampleTask,
      deadline: new Date('2027-01-15T12:30:00.000Z'),
    };
    mockingoose(Task).toReturn(taskWithDeadline, 'findOne');
    mockingoose(Task).toReturn(
      { ...taskWithDeadline, archived: true, deadline: null },
      'save'
    );

    const task = await archiveTask(userId, taskId);

    expect(task.archived).toBe(true);
    expect(task.deadline).toBeNull();
    expect(task._id.toString()).toBe(taskId);
    expect(String(task.listId)).toBe(listId);
  });

  it('returns null when no task matches the given ID', async () => {
    mockingoose(Task).toReturn(null, 'findOne');

    const task = await archiveTask(userId, taskId);

    expect(task).toBeNull();
  });

  it('propagates an error when saving the archive fails', async () => {
    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(Task).toReturn(new Error('Archive save failed'), 'save');

    await expect(archiveTask(userId, taskId)).rejects.toThrow(
      'Archive save failed'
    );
  });

  it('propagates an error when looking up the task to archive fails', async () => {
    mockingoose(Task).toReturn(new Error('Archive lookup failed'), 'findOne');

    await expect(archiveTask(userId, taskId)).rejects.toThrow(
      'Archive lookup failed'
    );
  });
});

describe('getArchivedTasks', () => {
  it('returns tasks marked as archived', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ userId, archived: true });
      return [sampleArchivedTask];
    }, 'find');

    const tasks = await getArchivedTasks(userId);

    expect(tasks).toHaveLength(1);
    expect(tasks[0].name).toBe(taskName);
    expect(tasks[0].archived).toBe(true);
  });

  it('returns an empty array when there are no archived tasks', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ userId, archived: true });
      return [];
    }, 'find');

    const tasks = await getArchivedTasks(userId);

    expect(tasks).toEqual([]);
  });

  it('propagates an error when retrieving archived tasks fails', async () => {
    mockingoose(Task).toReturn(new Error('Archived task query failed'), 'find');

    await expect(getArchivedTasks(userId)).rejects.toThrow(
      'Archived task query failed'
    );
  });
});

describe('restoreArchivedTask', () => {
  it('marks the task as not archived and returns it', async () => {
    mockingoose(Task).toReturn(sampleArchivedTask, 'findOne');
    mockingoose(Task).toReturn(sampleTask, 'save');

    const task = await restoreArchivedTask(userId, taskId);

    expect(task.archived).toBe(false);
    expect(task._id.toString()).toBe(taskId);
    expect(String(task.listId)).toBe(listId);
  });

  it('returns null when no task matches the given ID', async () => {
    mockingoose(Task).toReturn(null, 'findOne');

    const task = await restoreArchivedTask(userId, taskId);

    expect(task).toBeNull();
  });

  it('propagates an error when saving the restore fails', async () => {
    mockingoose(Task).toReturn(sampleArchivedTask, 'findOne');
    mockingoose(Task).toReturn(new Error('Restore save failed'), 'save');

    await expect(restoreArchivedTask(userId, taskId)).rejects.toThrow(
      'Restore save failed'
    );
  });

  it('propagates an error when looking up the task to restore fails', async () => {
    mockingoose(Task).toReturn(new Error('Restore lookup failed'), 'findOne');

    await expect(restoreArchivedTask(userId, taskId)).rejects.toThrow(
      'Restore lookup failed'
    );
  });
});

describe('getDeletedTasks', () => {
  it('returns tasks marked as deleted', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ userId, deleted: true });
      return [sampleDeletedTask];
    }, 'find');

    const tasks = await getDeletedTasks(userId);

    expect(tasks).toHaveLength(1);
    expect(tasks[0].name).toBe(taskName);
    expect(tasks[0].deleted).toBe(true);
  });

  it('returns an empty array when there are no deleted tasks', async () => {
    mockingoose(Task).toReturn((query) => {
      expect(query.getQuery()).toEqual({ userId, deleted: true });
      return [];
    }, 'find');

    const tasks = await getDeletedTasks(userId);

    expect(tasks).toEqual([]);
  });

  it('propagates an error when retrieving deleted tasks fails', async () => {
    mockingoose(Task).toReturn(new Error('Deleted task query failed'), 'find');

    await expect(getDeletedTasks(userId)).rejects.toThrow(
      'Deleted task query failed'
    );
  });
});

describe('restoreDeletedTask', () => {
  it('marks the task as not deleted and returns it', async () => {
    mockingoose(Task).toReturn(sampleDeletedTask, 'findOne');
    mockingoose(Task).toReturn(sampleTask, 'save');

    const task = await restoreDeletedTask(userId, taskId);

    expect(task.deleted).toBe(false);
    expect(task._id.toString()).toBe(taskId);
    expect(String(task.listId)).toBe(listId);
  });

  it('returns null when no task matches the given ID', async () => {
    mockingoose(Task).toReturn(null, 'findOne');

    const task = await restoreDeletedTask(userId, taskId);

    expect(task).toBeNull();
  });

  it('propagates an error when saving the restore fails', async () => {
    mockingoose(Task).toReturn(sampleDeletedTask, 'findOne');
    mockingoose(Task).toReturn(
      new Error('Deleted task restore failed'),
      'save'
    );

    await expect(restoreDeletedTask(userId, taskId)).rejects.toThrow(
      'Deleted task restore failed'
    );
  });

  it('propagates an error when looking up the deleted task fails', async () => {
    mockingoose(Task).toReturn(
      new Error('Deleted task lookup failed'),
      'findOne'
    );

    await expect(restoreDeletedTask(userId, taskId)).rejects.toThrow(
      'Deleted task lookup failed'
    );
  });
});

describe('updateTaskListId', () => {
  it('sucessfully updates a task list id to the destination list id', async () => {
    const destinationListId = '507f191e810c19729de860eb';
    const updatedTask = {
      ...sampleTask,
      listId: destinationListId,
    };

    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(Task).toReturn(updatedTask, 'save');

    const task = await updateTaskListId(userId, taskId, destinationListId);

    expect(task.listId.toString()).toBe(destinationListId);
    expect(task._id.toString()).toBe(taskId);
  });
  it('returns null when no task matches the given ID', async () => {
    const destinationListId = '507f191e810c19729de860eb';
    const save = jest.spyOn(Task.prototype, 'save');

    mockingoose(Task).toReturn(null, 'findOne');
    mockingoose(Task).toReturn(null, 'save');

    const task = await updateTaskListId(userId, taskId, destinationListId);

    expect(save).not.toHaveBeenCalled();
    expect(task).toBeNull();
  });

  it('propagates an error when saving the update fails', async () => {
    const destinationListId = '5507f191e810c19729de860eb';

    mockingoose(Task).toReturn(sampleTask, 'findOne');
    mockingoose(Task).toReturn(new Error('Update list id failed'), 'save');

    await expect(
      updateTaskListId(userId, taskId, destinationListId)
    ).rejects.toThrow('Update list id failed');
  });

  it('propagates an error when looking up the task fails', async () => {
    const destinationListId = '5507f191e810c19729de860eb';

    mockingoose(Task).toReturn(new Error('Update lookup failed'), 'findOne');

    await expect(
      updateTaskListId(userId, taskId, destinationListId)
    ).rejects.toThrow('Update lookup failed');
  });
});

describe('cleanTags', () => {
  it('trims, removes duplicates and other rand junk, and enforces limits', () => {
    expect(
      cleanTags([' school ', 'School', '', 42, null, 'a'.repeat(30)])
    ).toEqual(['school', 'a'.repeat(20)]);
    expect(cleanTags(['1', '2', '3', '4', '5', '6'])).toHaveLength(5);
    expect(cleanTags('not an array')).toEqual([]);
  });
});
