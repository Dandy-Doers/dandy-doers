import taskModel from './task.js';
import listModel from './list.js';

function getTasks(name) {
  let promise;
  if (!name) {
    promise = taskModel.find().sort({ position: 1 });
  } else {
    promise = findTaskByName(name);
  }
  return promise;
}

async function reorderTasks(listId, taskIds) {
  // Find all tasks in the specified list
  const tasks = await taskModel.find({
    listId: listId,
    archived: false,
    deleted: false,
  });

  // Verify that the submitted IDs represent every task in the list
  const existingIds = tasks.map((task) => task._id.toString());
  const submittedIds = taskIds.map((id) => String(id));

  if (
    existingIds.length !== submittedIds.length ||
    !existingIds.every((id) => submittedIds.includes(id)) ||
    new Set(submittedIds).size !== submittedIds.length
  ) {
    throw new Error(
      'Task IDs must represent every task in the list exactly once.'
    );
  }

  // Create an update operation for each task
  const operations = taskIds.map((taskId, index) => ({
    updateOne: {
      filter: {
        _id: taskId,
        listId: listId,
      },
      update: {
        $set: { position: index },
      },
    },
  }));

  // Save the new positions in MongoDB
  await taskModel.bulkWrite(operations);

  // Return the tasks in their new order
  return taskModel.find({ listId: listId }).sort({ position: 1 });
}

async function moveTasks(taskId, newListId) {
  // Find the task to move
  const task = await taskModel.findOne({
    _id: taskId,
    archived: false,
    deleted: false,
  });

  if (!task) return null;

  // Get the old list ID
  const oldListId = task.listId;

  // Validate that the destination list exists
  const newList = await listModel.findById(newListId);

  if (!newList) return null;

  // Prevent moving a task into its current list
  if (String(oldListId) === String(newListId)) {
    return task;
  }

  // Find remaining tasks in the original list
  const oldListTasks = await taskModel
    .find({
      listId: oldListId,
      _id: { $ne: taskId },
      archived: false,
      deleted: false,
    })
    .sort({ position: 1 });

  // Update positions in the original list
  const operations = oldListTasks.map((task, index) => ({
    updateOne: {
      filter: {
        _id: task._id,
        listId: oldListId,
      },
      update: {
        $set: { position: index },
      },
    },
  }));

  // Save updated positions in MongoDB
  if (operations.length > 0) {
    await taskModel.bulkWrite(operations);
  }

  // Find tasks in the destination list
  const newListTasks = await taskModel
    .find({
      listId: newListId,
      archived: false,
      deleted: false,
    })
    .sort({ position: 1 });

  // Determine the new position
  const newPosition =
    newListTasks.length === 0
      ? 0
      : newListTasks[newListTasks.length - 1].position + 1;

  // Update the task's list ID and position
  task.listId = newListId;
  task.position = newPosition;

  // Save the moved task
  await task.save();

  // Return the updated task
  return task;
}

function findTaskById(id) {
  // /tasks/<id>
  return taskModel.findById(id);
}

function findTaskByName(name) {
  // /tasks?name=<name>
  return taskModel.find({ name: name }).sort({ position: 1 });
}

function addTask(task) {
  // /tasks
  const taskToAdd = new taskModel(task);
  const promise = taskToAdd.save();
  return promise;
}

//finds a task by id & updates its name, then saves the change
function updateTask(id, updatedFields) {
  return taskModel.findById(id).then((task) => {
    if (!task) return null;
    if (updatedFields.name !== undefined) task.name = updatedFields.name;
    if (updatedFields.notes !== undefined) task.notes = updatedFields.notes;
    if (updatedFields.tags !== undefined)
      task.tags = cleanTags(updatedFields.tags);
    return task.save();
  });
}

function updateDeadline(id, deadline) {
  return taskModel.findById(id).then((task) => {
    if (!task) return null;
    task.deadline = deadline;
    return task.save();
  });
}

function updateRepeat(id, repeat) {
  return taskModel.findById(id).then((task) => {
    if (!task) return null;
    task.repeat = repeat;
    return task.save();
  });
}

function advanceDeadline(id, expectedDeadline, expectedRepeat, deadline) {
  return taskModel.findOneAndUpdate(
    { _id: id, deadline: expectedDeadline, repeat: expectedRepeat },
    { $set: { deadline } },
    { new: true, runValidators: true }
  );
}

function archiveTask(id) {
  return taskModel.findById(id).then((task) => {
    if (!task) return null;
    task.archived = true;
    task.deadline = null;
    return task.save();
  });
}

function deleteTask(id) {
  return taskModel.findById(id).then((task) => {
    if (!task) return null;
    task.deleted = true;
    task.deadline = null;
    return task.save();
  });
}

function permanentlyDeleteTask(id) {
  return taskModel.findOneAndDelete({ _id: id, deleted: true });
}

function getArchivedTasks() {
  return taskModel.find({ archived: true });
}

function restoreArchivedTask(id) {
  return taskModel.findById(id).then((task) => {
    if (!task) return null;
    task.archived = false;
    return task.save();
  });
}

function restoreDeletedTask(id) {
  return taskModel.findById(id).then((task) => {
    if (!task) return null;
    task.deleted = false;
    return task.save();
  });
}

function setTaskCompleted(id, completed) {
  return taskModel.findById(id).then((task) => {
    if (!task) return null;
    task.completed = completed;
    return task.save();
  });
}

function getDeletedTasks() {
  return taskModel.find({ deleted: true });
}

//finds a task by id & updates its listid, then saves the change
function updateTaskListId(id, targetListId) {
  return taskModel.findById(id).then((task) => {
    if (!task) return null;
    task.listId = targetListId;
    return task.save();
  });
}

//trims, drops repeats/blanks, max 5 tags 20 chars each
function cleanTags(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const cleaned = [];
  for (const tag of tags) {
    if (typeof tag !== 'string') continue;
    const trimmed = tag.trim().slice(0, 20);
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
  }
  return cleaned.slice(0, 5);
}

export {
  getTasks,
  findTaskById,
  findTaskByName,
  addTask,
  updateTask,
  updateDeadline,
  updateRepeat,
  advanceDeadline,
  deleteTask,
  permanentlyDeleteTask,
  archiveTask,
  getArchivedTasks,
  reorderTasks,
  moveTasks,
  restoreArchivedTask,
  restoreDeletedTask,
  setTaskCompleted,
  getDeletedTasks,
  updateTaskListId,
  cleanTags,
};
