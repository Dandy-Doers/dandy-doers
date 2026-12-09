import minitune1Url from '../sounds/minitune1.wav';
import minitune2Url from '../sounds/minitune2.wav';
import minitune3Url from '../sounds/minitune3.wav';
import minitune4Url from '../sounds/minitune4.wav';
import minitune5Url from '../sounds/minitune5.mp3';

export const ALERT_SOUNDS = [
  { id: 'minitune1', label: 'Minitune 1', url: minitune1Url },
  { id: 'minitune2', label: 'Minitune 2', url: minitune2Url },
  { id: 'minitune3', label: 'Minitune 3', url: minitune3Url },
  { id: 'minitune4', label: 'Minitune 4', url: minitune4Url },
  { id: 'minitune5', label: 'Minitune 5', url: minitune5Url },
];

export const ALERT_SETTINGS_KEY = 'alertVolumeSettings';

const DEFAULT_ALERT = { sound: 'minitune1', volume: 50 };
export const DEFAULT_ALERT_SETTINGS = {
  taskDeadline: DEFAULT_ALERT,
  pomodoro: DEFAULT_ALERT,
};

function isValidAlert(alert) {
  return (
    ALERT_SOUNDS.some((sound) => sound.id === alert?.sound) &&
    Number.isInteger(alert?.volume) &&
    alert.volume >= 0 &&
    alert.volume <= 100
  );
}

export function readAlertSettings(storageKey = ALERT_SETTINGS_KEY) {
  try {
    const storedSettings = JSON.parse(
      localStorage.getItem(storageKey) ?? 'null'
    );
    return {
      taskDeadline: isValidAlert(storedSettings?.taskDeadline)
        ? storedSettings.taskDeadline
        : DEFAULT_ALERT_SETTINGS.taskDeadline,
      pomodoro: isValidAlert(storedSettings?.pomodoro)
        ? storedSettings.pomodoro
        : DEFAULT_ALERT_SETTINGS.pomodoro,
    };
  } catch {
    return DEFAULT_ALERT_SETTINGS;
  }
}

export function playAlertSound(settings, alertName) {
  const sound =
    ALERT_SOUNDS.find((option) => option.id === settings.sound) ??
    ALERT_SOUNDS[0];
  const audio = new Audio(sound.url);
  audio.volume = settings.volume / 100;
  try {
    const playback = audio.play();
    playback?.catch((error) =>
      console.error(`Unable to play the ${alertName} alert:`, error)
    );
  } catch (error) {
    console.error(`Unable to play the ${alertName} alert:`, error);
  }
}
