import { useState, useEffect, useRef, useCallback } from 'react';
import Table from './Table';
import Form from './Form';
import './ToDoList.css';
import ArchiveList from './ArchiveList';
import DeleteList from './DeleteList';
import ListSection from './ListSection';
import SearchBar from './SearchBar';
import TaskDetails from './TaskDetails';
import DeadlineCountdown from './DeadlineCountdown';
import Login from './Login';
import PomodoroTimer from './PomodoroTimer';
import AlertVolumeSettings from './AlertVolumeSettings';
import {
  ALERT_SETTINGS_KEY,
  playAlertSound,
  readAlertSettings,
} from './AlertSounds';
import { THEMES, THEME_STORAGE_KEY, getColorTheme } from './Themes';
import { getUserKey } from './UserSettings';

const INVALID_TOKEN = 'Invalid token';
const UPCOMING_SETTINGS_KEY = 'upcomingTaskSettings';

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function getUpcomingSettings(storageKey = UPCOMING_SETTINGS_KEY) {
  try {
    const storedSettings = JSON.parse(
      localStorage.getItem(storageKey) ?? 'null'
    );
    if (
      storedSettings?.mode === 'all' ||
      (storedSettings?.mode === 'period' &&
        Number.isInteger(storedSettings.days) &&
        storedSettings.days >= 1 &&
        storedSettings.days <= 30)
    ) {
      return storedSettings;
    }
  } catch {
    // Use defaults when saved settings are unavailable or invalid.
  }
  return { mode: 'all', days: 1 };
}

function MyApp() {
  const [tasks, setTasks] = useState([]);
  const [lists, setLists] = useState([]);
  const [selectedListId, setSelectedListId] = useState(null);
  const currentList =
    lists.find((list) => list._id === selectedListId) ?? lists[0] ?? null;
  const [isCreateListOpen, setIsCreateListOpen] = useState(false);
  const [isUpcomingSettingsOpen, setIsUpcomingSettingsOpen] = useState(false);
  const [upcomingSettings, setUpcomingSettings] = useState(() =>
    getUpcomingSettings(
      getUserKey(UPCOMING_SETTINGS_KEY, localStorage.getItem('token'))
    )
  );
  const [isAlertVolumeSettingsOpen, setIsAlertVolumeSettingsOpen] =
    useState(false);
  const [alertSettings, setAlertSettings] = useState(() =>
    readAlertSettings(
      getUserKey(ALERT_SETTINGS_KEY, localStorage.getItem('token'))
    )
  );
  const [upcomingClock, setUpcomingClock] = useState(null);
  const [upcomingDraftMode, setUpcomingDraftMode] = useState(
    upcomingSettings.mode
  );
  const [upcomingDraftDays, setUpcomingDraftDays] = useState(
    String(upcomingSettings.days)
  );
  const [newListName, setNewListName] = useState('');
  const [listCreateError, setListCreateError] = useState('');
  const [isCreatingList, setIsCreatingList] = useState(false);
  const [isDeleteListOpen, setIsDeleteListOpen] = useState(false);
  const [listDeleteError, setListDeleteError] = useState('');
  const [isDeletingList, setIsDeletingList] = useState(false);
  const [editingListId, setEditingListId] = useState(null);
  const [listRenameError, setListRenameError] = useState('');
  //starts as null, when user clicks set EditingId to the task's id
  const [editingId, setEditingId] = useState(null);
  const [selectedTaskId, setSelectedTaskId] = useState([]);
  const [isBulkMode, setIsBulkMode] = useState(false);

  //starts as null then wehn user clicks the edit icon set taskDetailsId to the task's id
  const [taskDetailsId, setTaskDetailsId] = useState(null);
  const [dueTaskQueue, setDueTaskQueue] = useState([]);
  const expiredDeadlineRequests = useRef(new Set());
  const expiredDeadlineAlerts = useRef(new Set());

  const [archivedTasks, setArchivedTasks] = useState([]);

  const [deletedTasks, setDeletedTasks] = useState([]);
  const [isMoveTaskOpen, setIsMoveTaskOpen] = useState(false);

  const [popupMessage, setPopupMessage] = useState('');
  const [popupUndo, setPopupUndo] = useState(null);
  const popupTimeout = useRef(null);
  const [popupTaskId, setPopupTaskId] = useState(null);

  const [savedColorTheme, setSavedColorTheme] = useState(() =>
    getColorTheme(getUserKey(THEME_STORAGE_KEY, localStorage.getItem('token')))
  );
  const [colorTheme, setColorTheme] = useState(savedColorTheme);

  const [isGeneralSettingsOpen, setIsGeneralSettingsOpen] = useState(false);

  const [token, setToken] = useState(
    localStorage.getItem('token') ?? INVALID_TOKEN
  );

  const tokenRef = useRef(token);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorTheme);
  }, [colorTheme]);

  useEffect(() => {
    localStorage.setItem(
      getUserKey(ALERT_SETTINGS_KEY, token),
      JSON.stringify(alertSettings)
    );
  }, [alertSettings, token]);

  useEffect(() => {
    const hasSelectedPeriod =
      upcomingSettings.mode === 'period' &&
      Number.isInteger(upcomingSettings.days) &&
      upcomingSettings.days >= 1 &&
      upcomingSettings.days <= 30;
    if (!hasSelectedPeriod) return undefined;

    const updateUpcomingClock = () => setUpcomingClock(Date.now());
    const initialUpdateId = setTimeout(updateUpcomingClock, 0);
    const intervalId = setInterval(updateUpcomingClock, 5 * 60 * 1000);
    return () => {
      clearTimeout(initialUpdateId);
      clearInterval(intervalId);
    };
  }, [upcomingSettings.mode, upcomingSettings.days]);

  const loadUserSettings = useCallback((userToken) => {
    const theme = getColorTheme(getUserKey(THEME_STORAGE_KEY, userToken));
    setSavedColorTheme(theme);
    setColorTheme(theme);
    setAlertSettings(
      readAlertSettings(getUserKey(ALERT_SETTINGS_KEY, userToken))
    );
    setUpcomingSettings(
      getUpcomingSettings(getUserKey(UPCOMING_SETTINGS_KEY, userToken))
    );
  }, []);

  function saveToken(newToken) {
    localStorage.setItem('token', newToken);
    tokenRef.current = newToken;
    setToken(newToken);
    loadUserSettings(newToken);
  }

  const [message, setMessage] = useState('');

  const addAuthHeader = useCallback(
    (otherHeaders = {}) => {
      if (token === INVALID_TOKEN) {
        return otherHeaders;
      } else {
        return {
          ...otherHeaders,
          Authorization: `Bearer ${token}`,
        };
      }
    },
    [token]
  );

  function loginUser(creds) {
    return fetch(`http://localhost:8000/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(creds),
    })
      .then((response) => {
        if (response.status === 200) {
          setMessage('');
          return response.json().then((payload) => saveToken(payload.token));
        }
        setMessage('Login failed. Incorrect username or password.');
      })
      .catch((error) => {
        setMessage(`Login Error: ${error}`);
      });
  }

  function signupUser(creds) {
    return fetch(`http://localhost:8000/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(creds),
    })
      .then((response) => {
        if (response.status === 201) {
          setMessage('');
          return response.json().then((payload) => saveToken(payload.token));
        }
        if (response.status === 409) {
          setMessage(
            'Username already exists, time to channel that creativity.'
          );
        } else {
          setMessage(
            `Sign up failed. Please enter a valid username and password.`
          );
        }
      })
      .catch((error) => setMessage(`Signup Error: ${error}`));
  }

  async function createList(event) {
    event.preventDefault();
    const name = newListName.trim();
    if (!name) {
      setListCreateError('Enter a list name.');
      return;
    }

    setIsCreatingList(true);
    setListCreateError('');
    try {
      const response = await authFetch('http://localhost:8000/lists', {
        method: 'POST',
        headers: addAuthHeader({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ name }),
      });
      if (response.status !== 201) {
        throw new Error(`Unable to create list (${response.status}).`);
      }

      const createdList = await response.json();
      setLists((currentLists) => [...currentLists, createdList]);
      setSelectedListId(createdList._id);
      setNewListName('');
      setIsCreateListOpen(false);
    } catch (error) {
      setListCreateError(error.message);
    } finally {
      setIsCreatingList(false);
    }
  }

  function openCreateListDialog() {
    setListCreateError('');
    setIsCreateListOpen(true);
  }

  async function deleteCurrentList() {
    if (!currentList) return;

    setIsDeletingList(true);
    setListDeleteError('');
    try {
      const response = await authFetch(
        `http://localhost:8000/lists/${currentList._id}`,
        { method: 'DELETE', headers: addAuthHeader() }
      );
      if (response.status !== 204) {
        throw new Error(`Unable to delete list (${response.status}).`);
      }

      const deletedListId = currentList._id;
      const remainingLists = lists.filter((list) => list._id !== deletedListId);
      const removeListTasks = (currentTasks) =>
        currentTasks.filter(
          (task) => String(task.listId) !== String(deletedListId)
        );

      setLists(remainingLists);
      setTasks(removeListTasks);
      setArchivedTasks(removeListTasks);
      setDeletedTasks(removeListTasks);
      setSelectedListId((currentId) =>
        currentId === deletedListId
          ? (remainingLists[0]?._id ?? null)
          : currentId
      );
      setIsDeleteListOpen(false);
    } catch (error) {
      setListDeleteError(error.message);
    } finally {
      setIsDeletingList(false);
    }
  }
  const displayPopup = (message, undoAction, taskId) => {
    setPopupMessage(message);
    setPopupUndo(() => undoAction);
    setPopupTaskId(taskId);

    clearTimeout(popupTimeout.current);

    popupTimeout.current = setTimeout(() => {
      setPopupMessage('');
      setPopupUndo(null);
      setPopupTaskId(null);
    }, 10000);
  };

  const dismissPopup = useCallback(() => {
    clearTimeout(popupTimeout.current);
    setPopupMessage('');
    setPopupUndo(null);
    setPopupTaskId(null);
  }, []);

  const dismissPopupForTask = (id) => {
    if (popupTaskId === id) {
      dismissPopup();
    }
  };

  const logout = useCallback(
    (reason = '') => {
      localStorage.removeItem('token');
      tokenRef.current = INVALID_TOKEN;
      setToken(INVALID_TOKEN);

      setTasks([]);
      setLists([]);
      setArchivedTasks([]);
      setDeletedTasks([]);
      setSelectedListId(null);
      setSelectedTaskId([]);
      setIsBulkMode(false);

      setEditingId(null);
      setTaskDetailsId(null);
      setIsMoveTaskOpen(false);
      setIsCreateListOpen(false);
      setIsDeleteListOpen(false);
      dismissPopup();

      setIsCreatingList(false);
      setIsDeletingList(false);
      setListCreateError('');
      setListDeleteError('');
      setListRenameError('');
      setEditingListId(null);
      expiredDeadlineRequests.current.clear();

      setDueTaskQueue([]);
      expiredDeadlineAlerts.current.clear();
      loadUserSettings(INVALID_TOKEN);

      setMessage(reason);
    },
    [dismissPopup, loadUserSettings]
  );

  const authFetch = useCallback(
    async (url, options = {}) => {
      const requestToken = token;
      const response = await fetch(url, {
        ...options,
        headers: addAuthHeader(options.headers),
      });
      // stale response from a previous session: ignore it
      if (tokenRef.current !== requestToken) {
        return new Promise(() => {});
      }

      if (response.status === 401 && requestToken !== INVALID_TOKEN) {
        logout('Your session has expired. Log in again.');
      }
      return response;
    },
    [token, addAuthHeader, logout]
  );

  useEffect(() => {
    if (token === INVALID_TOKEN) return;

    let cancelled = false;

    async function loadTasks() {
      try {
        const response = await authFetch('http://localhost:8000/tasks');

        if (!response.ok) {
          throw new Error(`Unable to load tasks (${response.status}).`);
        }

        const loadedTasks = await response.json();

        if (cancelled) return;

        setTasks(loadedTasks.filter((task) => !task.archived && !task.deleted));

        setArchivedTasks(
          loadedTasks.filter((task) => task.archived && !task.deleted)
        );

        setDeletedTasks(loadedTasks.filter((task) => task.deleted));
      } catch (error) {
        console.error('Could not load tasks:', error);
      }
    }

    async function loadLists() {
      try {
        const response = await authFetch('http://localhost:8000/lists');

        if (!response.ok) {
          throw new Error(`Unable to load lists (${response.status}).`);
        }

        const loadedLists = await response.json();

        if (cancelled) return;

        setLists(loadedLists);

        setSelectedListId(
          (currentId) => currentId ?? loadedLists[0]?._id ?? null
        );
      } catch (error) {
        console.error('Could not load lists:', error);
      }
    }

    loadTasks();
    loadLists();

    return () => {
      cancelled = true;
    };
  }, [token, authFetch]);

  function postTask(job) {
    const promise = authFetch('http://localhost:8000/tasks', {
      method: 'POST',
      headers: addAuthHeader({
        'Content-type': 'application/json',
      }),
      body: JSON.stringify({ ...job, listId: selectedListId }),
    });
    return promise;
  }

  function archiveTask(id) {
    // archives a task with the given id
    console.log('Archive clicked:', id); // for debugging purposes, remove later
    const promise = authFetch(`http://localhost:8000/tasks/${id}/archive`, {
      method: 'PUT',
      headers: addAuthHeader({
        'Content-type': 'application/json',
      }),
      body: JSON.stringify({ archived: true }),
    });

    promise
      .then((response) => {
        if (response.status === 200) return response.json();
        return null;
      })
      .then((archivedTask) => {
        if (archivedTask !== null) {
          setArchivedTasks((currentArchivedTasks) => [
            ...currentArchivedTasks,
            archivedTask,
          ]);
          setTasks((currentTasks) =>
            currentTasks.filter((task) => task._id !== id)
          );
          setSelectedTaskId((previous) =>
            previous.filter((taskId) => taskId !== id)
          );
          displayPopup('Task archived', () => restoreArchivedTask(id), id);
        }
      })
      .catch((error) => {
        console.log(error);
      });
  }

  function deleteTask(id) {
    // deletes a task with the given id
    console.log('Delete clicked:', id); // for debugging purposes, remove later
    const promise = authFetch(`http://localhost:8000/tasks/${id}/delete`, {
      method: 'PUT',
      headers: addAuthHeader({
        'Content-type': 'application/json',
      }),
      body: JSON.stringify({ deleted: true }),
    });

    promise
      .then((response) => {
        if (response.status === 200) return response.json();
        return null;
      })
      .then((deletedTask) => {
        if (deletedTask !== null) {
          setDeletedTasks((currentDeletedTasks) => [
            ...currentDeletedTasks,
            deletedTask,
          ]);
          setTasks((currentTasks) =>
            currentTasks.filter((task) => task._id !== id)
          );
          setArchivedTasks((currentTasks) =>
            currentTasks.filter((task) => task._id !== id)
          );
          setSelectedTaskId((previous) =>
            previous.filter((taskId) => taskId !== id)
          );

          displayPopup('Task deleted', () => restoreDeletedTask(id), id);
        }
      })
      .catch((error) => {
        console.log(error);
      });
  }

  function restoreArchivedTask(id) {
    // restores an archived task with the given id
    console.log('Restore clicked:', id); // for debugging purposes, remove later
    const promise = authFetch(
      `http://localhost:8000/tasks/${id}/restore-archived`,
      {
        method: 'PUT',
        headers: addAuthHeader({
          'Content-type': 'application/json',
        }),
        body: JSON.stringify({ archived: false }),
      }
    );

    promise
      .then((response) => {
        if (response.status === 200) return response.json();
        return null;
      })
      .then((restoredTask) => {
        if (restoredTask !== null) {
          setTasks((currentTasks) => [...currentTasks, restoredTask]);

          setArchivedTasks((currentArchivedTasks) =>
            currentArchivedTasks.filter((task) => task._id !== id)
          );
          dismissPopupForTask(id);
        }
      })
      .catch((error) => {
        console.log(error);
      });
  }

  function restoreDeletedTask(id) {
    // restores an deleted task with the given id
    console.log('Restore deleted clicked:', id); // for debugging purposes, remove later
    const promise = authFetch(
      `http://localhost:8000/tasks/${id}/restore-deleted`,
      {
        method: 'PUT',
        headers: addAuthHeader({
          'Content-type': 'application/json',
        }),
        body: JSON.stringify({ deleted: false }),
      }
    );

    promise
      .then((response) => {
        if (response.status === 200) return response.json();
        return null;
      })
      .then((restoredTask) => {
        if (restoredTask !== null) {
          if (restoredTask.archived) {
            setArchivedTasks((currentArchivedTasks) => [
              ...currentArchivedTasks,
              restoredTask,
            ]);
          } else {
            setTasks((currentTasks) => [...currentTasks, restoredTask]);
          }

          setDeletedTasks((currentDeletedTasks) =>
            currentDeletedTasks.filter((task) => task._id !== id)
          );
          dismissPopupForTask(id);
        }
      })
      .catch((error) => {
        console.log(error);
      });
  }

  async function setTaskCompleted(id, completed) {
    try {
      const response = await authFetch(
        `http://localhost:8000/tasks/${id}/complete`,
        {
          method: 'PUT',
          headers: {
            'Content-type': 'application/json',
          },
          body: JSON.stringify({ completed }),
        }
      );
      if (response.status !== 200) {
        throw new Error(`Unable to update task (${response.status}).`);
      }
      const updatedTask = await response.json();
      setTasks((previous) =>
        previous.map((task) =>
          task._id === id ? { ...task, completed: updatedTask.completed } : task
        )
      );
    } catch (error) {
      console.log(error);
    }
  }

  function toggleBulkMode() {
    if (isBulkMode) {
      setSelectedTaskId([]);
    }
    setIsBulkMode(!isBulkMode);
  }

  function removeOneTask(id) {
    // removes a task with the given id
    const promise = authFetch(`http://localhost:8000/tasks/${id}`, {
      method: 'DELETE',
      headers: addAuthHeader(),
    });

    promise
      .then((response) => {
        if (response.status === 204) {
          setTasks((currentTasks) =>
            currentTasks.filter((task) => task._id !== id)
          );
          setArchivedTasks((currentTasks) =>
            currentTasks.filter((task) => task._id !== id)
          );
          setDeletedTasks((currentTasks) =>
            currentTasks.filter((task) => task._id !== id)
          );
        }
      })
      .catch((error) => {
        console.log(error);
      });
  }

  ///
  function updateOneTask(id, newEdit) {
    // updates a task's name for given id
    const promise = authFetch(`http://localhost:8000/tasks/${id}`, {
      method: 'PUT',
      headers: addAuthHeader({
        'Content-type': 'application/json',
      }),
      body: JSON.stringify({ name: newEdit }),
    });

    promise
      .then((response) => {
        if (response.status === 200) return response.json();
        return null;
      })
      .then((updatedTask) => {
        if (updatedTask !== null) {
          setTasks((currentTasks) => {
            const newTasks = currentTasks.map((task) => {
              if (task._id === id) {
                return updatedTask;
              } else {
                return task;
              }
            });
            return newTasks;
          });
          setEditingId(null);
        }
      })
      .catch((error) => {
        console.log(error);
      });
  }

  //
  async function updateTaskDetails(id, updatedFields) {
    const { deadline, repeat, ...taskFields } = updatedFields;
    try {
      const response = await authFetch(`http://localhost:8000/tasks/${id}`, {
        method: 'PUT',
        headers: addAuthHeader({
          'Content-type': 'application/json',
        }),
        body: JSON.stringify(taskFields),
      });
      if (response.status !== 200) {
        throw new Error(`Unable to update task details (${response.status}).`);
      }

      let updatedTask = await response.json();
      if (Object.hasOwn(updatedFields, 'deadline')) {
        const deadlineResponse = await authFetch(
          `http://localhost:8000/tasks/${id}/deadline`,
          {
            method: 'PUT',
            headers: addAuthHeader({
              'Content-type': 'application/json',
            }),
            body: JSON.stringify({ deadline }),
          }
        );
        if (deadlineResponse.status !== 200) {
          throw new Error(
            `Unable to update task deadline (${deadlineResponse.status}).`
          );
        }
        updatedTask = await deadlineResponse.json();
      }

      if (Object.hasOwn(updatedFields, 'repeat')) {
        const repeatResponse = await fetch(
          `http://localhost:8000/tasks/${id}/repeat`,
          {
            method: 'PUT',
            headers: addAuthHeader({
              'Content-type': 'application/json',
            }),
            body: JSON.stringify({ repeat }),
          }
        );
        if (repeatResponse.status !== 200) {
          throw new Error(
            `Unable to update task repeat (${repeatResponse.status}).`
          );
        }
        updatedTask = await repeatResponse.json();
      }

      setTasks((currentTasks) =>
        currentTasks.map((task) => (task._id === id ? updatedTask : task))
      );
      setTaskDetailsId(null);
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async function clearExpiredDeadline(
    id,
    expiredDeadline,
    repeat = 'never',
    taskName
  ) {
    if (expiredDeadlineRequests.current.has(id)) return;
    expiredDeadlineRequests.current.add(id);

    const alertKey = `${id}:${expiredDeadline}`;
    if (!expiredDeadlineAlerts.current.has(alertKey)) {
      expiredDeadlineAlerts.current.add(alertKey);
      playAlertSound(alertSettings.taskDeadline, 'task deadline');
      const dueTask = tasks.find((task) => String(task._id) === String(id));
      const dueList = lists.find(
        (list) => String(list._id) === String(dueTask?.listId)
      );
      setDueTaskQueue((currentQueue) => [
        ...currentQueue,
        {
          id,
          name: dueTask?.name ?? taskName ?? 'Untitled task',
          listName: dueList?.name ?? 'Unknown list',
        },
      ]);
    }

    try {
      if (repeat === 'daily' || repeat === 'weekly') {
        await wait(5000);

        const nextDeadline = new Date(expiredDeadline);
        nextDeadline.setDate(
          nextDeadline.getDate() + (repeat === 'daily' ? 1 : 7)
        );

        const response = await authFetch(
          `http://localhost:8000/tasks/${id}/deadline/advance`,
          {
            method: 'PUT',
            headers: addAuthHeader({
              'Content-Type': 'application/json',
            }),
            body: JSON.stringify({
              deadline: nextDeadline.toISOString(),
              expectedDeadline: expiredDeadline,
              expectedRepeat: repeat,
            }),
          }
        );
        if (response.status === 409) return;
        if (response.status !== 200) {
          throw new Error(
            `Unable to advance task deadline (${response.status}).`
          );
        }

        const updatedTask = await response.json();
        setTasks((currentTasks) =>
          currentTasks.map((task) =>
            task._id === id &&
            task.deadline === expiredDeadline &&
            task.repeat === repeat
              ? updatedTask
              : task
          )
        );
        return;
      }

      const response = await authFetch(
        `http://localhost:8000/tasks/${id}/deadline`,
        {
          method: 'PUT',
          headers: addAuthHeader({
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({ deadline: null }),
        }
      );
      if (response.status !== 200) {
        throw new Error(
          `Unable to clear expired task deadline (${response.status}).`
        );
      }

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task._id === id && task.deadline === expiredDeadline
            ? { ...task, deadline: null }
            : task
        )
      );
    } catch (error) {
      console.error('Could not clear expired task deadline:', error);
    } finally {
      expiredDeadlineRequests.current.delete(id);
    }
  }

  async function updateListName(id, newEdit) {
    const name = newEdit.trim();
    if (!name) {
      setListRenameError('Enter a list name.');
      return;
    }

    setListRenameError('');
    try {
      const response = await authFetch(`http://localhost:8000/lists/${id}`, {
        method: 'PUT',
        headers: addAuthHeader({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ name }),
      });
      if (response.status !== 200) {
        throw new Error(`Unable to rename list (${response.status}).`);
      }

      const updatedList = await response.json();
      setLists((currentLists) =>
        currentLists.map((list) => (list._id === id ? updatedList : list))
      );
      setEditingListId(null);
    } catch (error) {
      setListRenameError(error.message);
    }
  }

  function updateList(job) {
    // updates the list of tasks if the form is submitted.
    // setTasks([...tasks, job]);
    postTask(job)
      .then((response) => {
        if (response.status === 201) return response.json();
        return null;
      })
      .then((addedTask) => {
        if (addedTask !== null) {
          setTasks((currentTasks) => [...currentTasks, addedTask]);
        }
      })
      .catch((error) => {
        console.log(error);
      });
  }

  async function moveTaskToList(id, targetListId) {
    console.log('Move function called');
    console.log('Task:', id);
    console.log('Destination:', targetListId);

    if (!targetListId) return;

    try {
      const response = await fetch(
        `http://localhost:8000/lists/${targetListId}/move-tasks`,
        {
          method: 'PUT',
          headers: addAuthHeader({
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({ taskId: id }),
        }
      );

      console.log('Backend response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Backend error:', errorText);
        throw new Error(`Unable to move task (${response.status}).`);
      }

      const movedTask = await response.json();
      console.log('Moved task:', movedTask);

      setTasks((previous) =>
        previous.map((task) =>
          String(task._id) === String(id) ? movedTask : task
        )
      );

      setSelectedTaskId((previous) =>
        previous.filter((taskId) => String(taskId) !== String(id))
      );
    } catch (error) {
      console.error('Could not move task:', error);
    }
  }

  //finds the task of which edit icon was clicked
  const taskDetails = tasks.find((task) => task._id === taskDetailsId);

  function openUpcomingSettings() {
    setUpcomingDraftMode(upcomingSettings.mode);
    setUpcomingDraftDays(String(upcomingSettings.days));
    setIsUpcomingSettingsOpen(true);
  }

  function applyUpcomingSettings() {
    const settings = {
      mode: upcomingDraftMode,
      days:
        upcomingDraftMode === 'period'
          ? Number(upcomingDraftDays)
          : upcomingSettings.days,
    };
    localStorage.setItem(
      getUserKey(UPCOMING_SETTINGS_KEY, token),
      JSON.stringify(settings)
    );
    if (settings.mode === 'period') {
      setUpcomingClock(Date.now());
    }
    setUpcomingSettings(settings);
    setIsUpcomingSettingsOpen(false);
  }

  function applyTheme() {
    localStorage.setItem(getUserKey(THEME_STORAGE_KEY, token), colorTheme);
    setSavedColorTheme(colorTheme);
    setIsGeneralSettingsOpen(false);
  }

  const currentTasks = tasks.filter(
    (task) => String(task.listId) === String(currentList?._id)
  );

  const upcomingTasks = tasks
    .filter((task) => {
      if (!task.deadline) return false;

      const deadlineTime = new Date(task.deadline).getTime();

      if (!Number.isFinite(deadlineTime)) return false;

      if (upcomingSettings.mode === 'all') {
        return true;
      }

      const now = upcomingClock;
      if (now === null) return false;

      const endTime = now + upcomingSettings.days * 24 * 60 * 60 * 1000;

      return deadlineTime >= now && deadlineTime <= endTime;
    })
    .sort(
      (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
    );
  function updateAlertSettings(alertType, nextSettings) {
    setAlertSettings((currentSettings) => ({
      ...currentSettings,
      [alertType]: nextSettings,
    }));
  }

  const isUpcomingPeriodValid =
    Number.isInteger(Number(upcomingDraftDays)) &&
    Number(upcomingDraftDays) >= 1 &&
    Number(upcomingDraftDays) <= 30;

  async function reorderTasks(draggedTaskId, targetTaskId) {
    if (!currentList) return;

    const listTasks = tasks.filter(
      (task) => String(task.listId) === String(currentList._id)
    );

    const reordered = [...listTasks];

    const draggedIndex = reordered.findIndex(
      (task) => task._id === draggedTaskId
    );

    const targetIndex = reordered.findIndex(
      (task) => task._id === targetTaskId
    );

    if (draggedIndex === -1 || targetIndex === -1) return;

    const [draggedItem] = reordered.splice(draggedIndex, 1);

    reordered.splice(targetIndex, 0, draggedItem);

    setTasks((allTasks) => {
      const otherTasks = allTasks.filter(
        (task) => String(task.listId) !== String(currentList._id)
      );

      return [...otherTasks, ...reordered];
    });

    try {
      const response = await authFetch(
        `http://localhost:8000/lists/${currentList._id}/reorder-tasks`,
        {
          method: 'PUT',
          headers: addAuthHeader({
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({
            taskIds: reordered.map((task) => task._id),
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Unable to save task order (${response.status}).`);
      }

      console.log('Task order saved successfully!');
    } catch (error) {
      console.error('Could not save task order:', error);
    }
  }

  const createListDialogRef = useRef(null);
  useEffect(() => {
    const dialog = createListDialogRef.current;
    if (!dialog) return;

    if (isCreateListOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!isCreateListOpen && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [isCreateListOpen]);

  const deleteListDialogRef = useRef(null);
  useEffect(() => {
    const dialog = deleteListDialogRef.current;
    if (!dialog) return;

    if (isDeleteListOpen && currentList) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [isDeleteListOpen, currentList]);

  const generalSettingsRef = useRef(null);
  useEffect(() => {
    const dialog = generalSettingsRef.current;
    if (!dialog) return;

    if (isGeneralSettingsOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!isGeneralSettingsOpen && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [isGeneralSettingsOpen]);

  if (token === INVALID_TOKEN) {
    return (
      <Login
        handleLogin={loginUser}
        handleSignup={signupUser}
        message={message}
      />
    );
  }

  return (
    <>
      <div className="main-layout">
        <aside className="sidebar">
          <div className="profile-icon" aria-hidden="true" />
          <div className="settings-icon">
            <button
              className="settings-button"
              type="button"
              aria-label="Settings"
              aria-haspopup="dialog"
              onClick={() => {
                setColorTheme(savedColorTheme);
                setIsGeneralSettingsOpen(true);
              }}
            >
              <SettingsIcon />
            </button>
          </div>

          <div>
            <h2 className="sidebar-section-title">Upcoming</h2>
            <div className="upcoming-box">
              {upcomingTasks.length === 0 ? (
                <p className="upcoming-empty-text">No upcoming tasks</p>
              ) : (
                <table className="upcoming-task-table">
                  <tbody>
                    {upcomingTasks.map((task) => (
                      <tr key={task._id}>
                        <td>
                          <div className="upcoming-task-name">{task.name}</div>
                          <DeadlineCountdown
                            deadline={task.deadline}
                            className="task-deadline-countdown task-deadline-countdown-list"
                            onExpire={() =>
                              clearExpiredDeadline(
                                task._id,
                                task.deadline,
                                task.repeat ?? 'never',
                                task.name
                              )
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <button
              className="upcoming-settings-trigger"
              type="button"
              onClick={openUpcomingSettings}
            >
              Select which tasks to show...
            </button>
          </div>

          <div className="pomodoro-sidebar-controls">
            <PomodoroTimer alertSettings={alertSettings.pomodoro} />
            <button
              className="upcoming-settings-trigger alert-volume-settings-trigger"
              type="button"
              onClick={() => setIsAlertVolumeSettingsOpen(true)}
            >
              Alert Volume Settings
            </button>
          </div>

          <div>
            <ListSection
              lists={lists}
              selectedListId={selectedListId}
              onSelectList={setSelectedListId}
              setSelectedTaskId={setSelectedTaskId}
              moveTaskToList={moveTaskToList}
            />
            <button
              className="add-list-button"
              type="button"
              onClick={openCreateListDialog}
            >
              + Add List
            </button>
          </div>
          <div className="sidebar-footer">
            <button
              className="logout-button"
              type="button"
              onClick={() => logout()}
            >
              <LogoutIcon />
              Log out
            </button>
          </div>
        </aside>

        <main className="main-content">
          {lists.length === 0 ? (
            <section className="empty-list-state">
              <p>You currently have no task lists</p>
              <button type="button" onClick={openCreateListDialog}>
                Create List
              </button>
            </section>
          ) : (
            <>
              <div className="main-header-row">
                <h1 className="main-header-title">
                  {editingListId === currentList._id ? (
                    <input
                      aria-label="Rename list"
                      type="text"
                      defaultValue={currentList.name}
                      autoFocus
                      onBlur={(event) =>
                        updateListName(currentList._id, event.target.value)
                      }
                    />
                  ) : (
                    <button
                      className="main-header-title-button"
                      type="button"
                      onClick={() => {
                        setListRenameError('');
                        setEditingListId(currentList._id);
                      }}
                    >
                      {currentList.name}
                    </button>
                  )}
                </h1>
                {listRenameError && (
                  <p className="list-create-error" role="alert">
                    {listRenameError}
                  </p>
                )}
                {editingListId !== currentList._id && (
                  <button
                    className="delete-list-icon-button"
                    type="button"
                    aria-label="Delete List"
                    onClick={() => {
                      setListDeleteError('');
                      setIsDeleteListOpen(true);
                    }}
                  >
                    <TrashIcon />
                  </button>
                )}
              </div>
              <hr className="header-underline" />

              <div className="task-panel">
                <SearchBar
                  key={selectedListId}
                  lists={lists}
                  removeTask={deleteTask}
                  taskData={currentTasks}
                  archiveTask={archiveTask}
                />
                {currentTasks.length === 0 ? (
                  <p className="task-panel-empty-text">
                    Get started by adding a task
                  </p>
                ) : (
                  <Table
                    isMoveTaskOpen={isMoveTaskOpen}
                    setIsMoveTaskOpen={setIsMoveTaskOpen}
                    taskData={currentTasks}
                    clearExpiredDeadline={clearExpiredDeadline}
                    reorderTasks={reorderTasks}
                    removeTask={deleteTask}
                    updateTask={updateOneTask}
                    selectedTaskId={selectedTaskId}
                    setSelectedTaskId={setSelectedTaskId}
                    archiveTask={archiveTask}
                    editingId={editingId}
                    setEditingId={setEditingId}
                    setTaskDetailsId={setTaskDetailsId}
                    lists={lists}
                    selectedListId={selectedListId}
                    moveTaskToList={moveTaskToList}
                    setTaskCompleted={setTaskCompleted}
                    isBulkMode={isBulkMode}
                    toggleBulkMode={toggleBulkMode}
                  />
                )}
                <Form handleSubmit={updateList} />
              </div>

              <ArchiveList
                archivedTasks={archivedTasks}
                lists={lists}
                restoreArchivedTask={restoreArchivedTask}
                deleteTask={deleteTask}
              />
              <DeleteList
                deletedTasks={deletedTasks}
                lists={lists}
                restoreDeletedTask={restoreDeletedTask}
                permanentlyDeleteTask={removeOneTask}
              />
            </>
          )}
        </main>
      </div>

      {popupMessage && (
        <div className="popup">
          <button
            className="popup-close"
            onClick={dismissPopup}
            aria-label="Close notification"
          >
            ×
          </button>

          <span>{popupMessage}</span>

          {popupUndo && (
            <button
              className="undo-button"
              onClick={() => {
                popupUndo();
                displayPopup('Action undone!', null);
              }}
            >
              UNDO
            </button>
          )}
        </div>
      )}

      {isUpcomingSettingsOpen && (
        <div
          className="task-details-bg"
          onClick={() => setIsUpcomingSettingsOpen(false)}
        >
          <section
            className={`task-details-popup upcoming-settings-popup ${
              upcomingDraftMode === 'period'
                ? 'upcoming-settings-popup-period'
                : ''
            }`}
            role="dialog"
            aria-modal="true"
            aria-label="Upcoming task settings"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="upcoming-settings-options">
              <label className="upcoming-settings-option">
                <input
                  type="radio"
                  name="upcoming-task-range"
                  value="all"
                  checked={upcomingDraftMode === 'all'}
                  onChange={() => setUpcomingDraftMode('all')}
                />
                <span>Show all tasks with deadlines</span>
              </label>
              <label className="upcoming-settings-option">
                <input
                  type="radio"
                  name="upcoming-task-range"
                  value="period"
                  checked={upcomingDraftMode === 'period'}
                  onChange={() => setUpcomingDraftMode('period')}
                />
                <span>Show all tasks due within a set period of time...</span>
              </label>
              {upcomingDraftMode === 'period' && (
                <label
                  className="upcoming-settings-days-label"
                  htmlFor="upcoming-period-days"
                >
                  Number of days (1-30)
                  <input
                    id="upcoming-period-days"
                    type="number"
                    min="1"
                    max="30"
                    step="1"
                    value={upcomingDraftDays}
                    onChange={(event) =>
                      setUpcomingDraftDays(event.target.value)
                    }
                  />
                </label>
              )}
              <button
                className="upcoming-settings-apply"
                type="button"
                disabled={
                  upcomingDraftMode === 'period' && !isUpcomingPeriodValid
                }
                onClick={applyUpcomingSettings}
              >
                Apply
              </button>
            </div>
            <button
              className="upcoming-settings-close"
              type="button"
              aria-label="Close Upcoming settings"
              onClick={() => setIsUpcomingSettingsOpen(false)}
            >
              ×
            </button>
          </section>
        </div>
      )}

      {isAlertVolumeSettingsOpen && (
        <AlertVolumeSettings
          settings={alertSettings}
          onChange={updateAlertSettings}
          onClose={() => setIsAlertVolumeSettingsOpen(false)}
        />
      )}

      <dialog
        ref={createListDialogRef}
        className="list-dialog"
        aria-labelledby="create-list-title"
        onCancel={(event) => {
          event.preventDefault();
          if (isCreatingList) return;

          setIsCreateListOpen(false);
          setNewListName('');
          setListCreateError('');
        }}
      >
        <h2 id="create-list-title">Create a list</h2>
        <form onSubmit={createList}>
          <label htmlFor="new-list-name">List name</label>
          <input
            autoFocus
            id="new-list-name"
            name="name"
            type="text"
            value={newListName}
            onChange={(event) => setNewListName(event.target.value)}
          />
          {listCreateError && (
            <p className="list-create-error" role="alert">
              {listCreateError}
            </p>
          )}
          <div className="list-dialog-actions">
            <button
              type="button"
              onClick={() => {
                setIsCreateListOpen(false);
                setNewListName('');
                setListCreateError('');
              }}
              disabled={isCreatingList}
            >
              Cancel
            </button>
            <button type="submit" disabled={isCreatingList}>
              {isCreatingList ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={deleteListDialogRef}
        className="list-dialog"
        aria-labelledby="delete-list-title"
        aria-describedby="delete-list-description"
        onCancel={(event) => {
          event.preventDefault();
          if (isDeletingList) return;

          setIsDeleteListOpen(false);
          setListDeleteError('');
        }}
      >
        <h2 id="delete-list-title">Permanently delete list?</h2>
        <p id="delete-list-description">
          “{currentList?.name}” and all its tasks will be permanently deleted,
          including archived and deleted tasks. This action cannot be undone.
        </p>
        {listDeleteError && (
          <p className="list-create-error" role="alert">
            {listDeleteError}
          </p>
        )}
        <div className="list-dialog-actions">
          <button
            autoFocus
            type="button"
            onClick={() => {
              setIsDeleteListOpen(false);
              setListDeleteError('');
            }}
            disabled={isDeletingList}
          >
            Cancel
          </button>
          <button
            className="confirm-delete-list-button"
            type="button"
            onClick={deleteCurrentList}
            disabled={isDeletingList}
          >
            {isDeletingList ? 'Deleting...' : 'Permanently Delete'}
          </button>
        </div>
      </dialog>

      <dialog
        ref={generalSettingsRef}
        className="general-settings-dialog"
        aria-labelledby="general-settings-title"
        onCancel={(event) => {
          event.preventDefault();
          setColorTheme(savedColorTheme);
          setIsGeneralSettingsOpen(false);
        }}
      >
        <h2 id="general-settings-title">Change Theme</h2>

        <div className="general-settings-theme-options">
          {THEMES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={colorTheme === id}
              onClick={() => {
                setColorTheme(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="general-settings-dialog-actions">
          <button
            type="button"
            onClick={() => {
              setColorTheme(savedColorTheme);
              setIsGeneralSettingsOpen(false);
            }}
          >
            Cancel
          </button>

          <button type="button" onClick={applyTheme}>
            Save
          </button>
        </div>
      </dialog>

      {taskDetails && (
        <TaskDetails
          key={`${taskDetails._id}-${taskDetails.deadline ?? ''}`}
          task={taskDetails}
          saveTaskDetails={updateTaskDetails}
          clearExpiredDeadline={clearExpiredDeadline}
          closeTaskDetails={() => setTaskDetailsId(null)}
        />
      )}

      {dueTaskQueue.length > 0 && (
        <div className="task-details-bg">
          <section
            className="task-details-popup pomodoro-popup task-due-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-due-message"
          >
            <p id="task-due-message">
              The task {dueTaskQueue[0].name} from the list{' '}
              {dueTaskQueue[0].listName} is due.
            </p>
            <button
              className="upcoming-settings-apply pomodoro-alert-confirm"
              type="button"
              onClick={() =>
                setDueTaskQueue((currentQueue) => currentQueue.slice(1))
              }
            >
              OK
            </button>
          </section>
        </div>
      )}
    </>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M13.5699 17.0002H4.42994C4.23754 16.9957 4.04791 16.9533 3.87191 16.8754C3.6959 16.7976 3.53695 16.6858 3.40415 16.5465C3.27136 16.4072 3.16731 16.2431 3.09795 16.0636C3.02859 15.8841 2.99529 15.6926 2.99994 15.5002V5.61523H3.99994V15.5002C3.99517 15.5613 4.00252 15.6228 4.02157 15.681C4.04063 15.7393 4.07101 15.7932 4.11097 15.8396C4.15093 15.8861 4.19968 15.9242 4.25442 15.9518C4.30917 15.9793 4.36881 15.9958 4.42994 16.0002H13.5699C13.6311 15.9958 13.6907 15.9793 13.7455 15.9518C13.8002 15.9242 13.8489 15.8861 13.8889 15.8396C13.9289 15.7932 13.9593 15.7393 13.9783 15.681C13.9974 15.6228 14.0047 15.5613 13.9999 15.5002V5.61523H14.9999V15.5002C15.0046 15.6926 14.9713 15.8841 14.9019 16.0636C14.8326 16.2431 14.7285 16.4072 14.5957 16.5465C14.4629 16.6858 14.304 16.7976 14.128 16.8754C13.952 16.9533 13.7623 16.9957 13.5699 17.0002Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="0.5"
      />
      <path
        d="M15.39 4.5H2.5C2.36739 4.5 2.24021 4.44732 2.14645 4.35355C2.05268 4.25979 2 4.13261 2 4C2 3.86739 2.05268 3.74021 2.14645 3.64645C2.24021 3.55268 2.36739 3.5 2.5 3.5H15.39C15.5226 3.5 15.6498 3.55268 15.7436 3.64645C15.8373 3.74021 15.89 3.86739 15.89 4C15.89 4.13261 15.8373 4.25979 15.7436 4.35355C15.6498 4.44732 15.5226 4.5 15.39 4.5Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="0.5"
      />
      <path
        d="M10.5 6.5H11.5V14H10.5V6.5Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="0.5"
      />
      <path
        d="M6.5 6.5H7.5V14H6.5V6.5Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="0.5"
      />
      <path
        d="M10.5371 1.25L10.6787 1.27051C10.8172 1.30449 10.9444 1.37762 11.0439 1.48242C11.1765 1.62202 11.2502 1.80752 11.25 2V2.67969H10.7998V1.75H7.2002V2.67969H6.75V2L6.76367 1.85742C6.79052 1.71755 6.85665 1.58714 6.95605 1.48242C7.05562 1.37762 7.18281 1.30449 7.32129 1.27051L7.46289 1.25H10.5371Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="0.5"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M14 17V19C14 19.5304 13.7893 20.0391 13.4142 20.4142C13.0391 20.7893 12.5304 21 12 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H12C12.5304 3 13.0391 3.21071 13.4142 3.58579C13.7893 3.96086 14 4.46957 14 5V7M18 9L21 12L18 15M21 12H11"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      fill="currentColor"
      viewBox="0 0 16 16"
    >
      <path d="M9.405 1.05c-.413-1.4-2.397-1.4-2.81 0l-.1.34a1.464 1.464 0 0 1-2.105.872l-.31-.17c-1.283-.698-2.686.705-1.987 1.987l.169.311c.446.82.023 1.841-.872 2.105l-.34.1c-1.4.413-1.4 2.397 0 2.81l.34.1a1.464 1.464 0 0 1 .872 2.105l-.17.31c-.698 1.283.705 2.686 1.987 1.987l.311-.169a1.464 1.464 0 0 1 2.105.872l.1.34c.413 1.4 2.397 1.4 2.81 0l.1-.34a1.464 1.464 0 0 1 2.105-.872l.31.17c1.283.698 2.686-.705 1.987-1.987l-.169-.311a1.464 1.464 0 0 1 .872-2.105l.34-.1c1.4-.413 1.4-2.397 0-2.81l-.34-.1a1.464 1.464 0 0 1-.872-2.105l.17-.31c.698-1.283-.705-2.686-1.987-1.987l-.311.169a1.464 1.464 0 0 1-2.105-.872zM8 10.93a2.929 2.929 0 1 1 0-5.86 2.929 2.929 0 0 1 0 5.858z" />
    </svg>
  );
}

// make the component available to be imported into other components or files
export default MyApp;
