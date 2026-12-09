import { useEffect, useRef, useState } from 'react';
import { ALERT_SOUNDS } from './AlertSounds';

function AlertVolumeControl({ title, settings, onChange }) {
  const audioRef = useRef(null);
  const isPreviewingRef = useRef(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const selectedSound =
    ALERT_SOUNDS.find((sound) => sound.id === settings.sound) ??
    ALERT_SOUNDS[0];

  function startPreview() {
    const audio = audioRef.current;
    if (!audio || isPreviewingRef.current) return;

    isPreviewingRef.current = true;
    setIsPreviewing(true);
    audio.volume = settings.volume / 100;
    audio.currentTime = 0;
    audio
      .play()
      .catch((error) =>
        console.error(`Unable to preview the ${title} alert:`, error)
      );
  }

  function stopPreview() {
    if (!isPreviewingRef.current) return;

    isPreviewingRef.current = false;
    setIsPreviewing(false);
    const audio = audioRef.current;
    /* v8 ignore else -- the audio ref is present while this control is mounted */
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
  }

  useEffect(() => {
    if (!isPreviewing) return undefined;

    function finishPreview() {
      isPreviewingRef.current = false;
      setIsPreviewing(false);
      const audio = audioRef.current;
      /* v8 ignore else -- the audio ref is present while this control is mounted */
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    }

    window.addEventListener('pointerup', finishPreview);
    window.addEventListener('pointercancel', finishPreview);
    window.addEventListener('keyup', finishPreview);
    return () => {
      window.removeEventListener('pointerup', finishPreview);
      window.removeEventListener('pointercancel', finishPreview);
      window.removeEventListener('keyup', finishPreview);
    };
  }, [isPreviewing]);

  useEffect(
    () => () => {
      audioRef.current?.pause();
    },
    []
  );

  function updateVolume(event) {
    const volume = Number(event.target.value);
    /* v8 ignore else -- the range and audio control unmount together */
    if (audioRef.current) audioRef.current.volume = volume / 100;
    onChange({ ...settings, volume });
  }

  function updateSound(event) {
    stopPreview();
    onChange({ ...settings, sound: event.target.value });
  }

  return (
    <section className="alert-volume-control">
      <h3 className="alert-volume-heading">{title}</h3>
      <label className="alert-volume-field">
        <span>Alert sound</span>
        <select
          aria-label={`${title} sound`}
          value={settings.sound}
          onChange={updateSound}
        >
          {ALERT_SOUNDS.map((sound) => (
            <option key={sound.id} value={sound.id}>
              {sound.label}
            </option>
          ))}
        </select>
      </label>
      <label className="alert-volume-field">
        <span>Volume: {settings.volume}%</span>
        <input
          aria-label={`${title} volume`}
          type="range"
          min="0"
          max="100"
          step="1"
          value={settings.volume}
          onChange={updateVolume}
          onPointerDown={startPreview}
          onPointerUp={stopPreview}
          onPointerCancel={stopPreview}
          onKeyDown={startPreview}
          onKeyUp={stopPreview}
          onBlur={stopPreview}
        />
      </label>
      <audio
        ref={audioRef}
        src={selectedSound.url}
        loop
        preload="auto"
        aria-hidden="true"
      />
    </section>
  );
}

function AlertVolumeSettings({ settings, onChange, onClose }) {
  return (
    <div className="task-details-bg" onClick={onClose}>
      <section
        className="task-details-popup alert-volume-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby="alert-volume-settings-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="task-details-title" id="alert-volume-settings-title">
          Alert Volume Settings
        </h2>
        <button
          className="upcoming-settings-close"
          type="button"
          aria-label="Close Alert Volume Settings"
          onClick={onClose}
        >
          ×
        </button>
        <div className="alert-volume-controls">
          <AlertVolumeControl
            title="Task Deadline Alert"
            settings={settings.taskDeadline}
            onChange={(nextSettings) => onChange('taskDeadline', nextSettings)}
          />
          <AlertVolumeControl
            title="Pomodoro Timer Alert"
            settings={settings.pomodoro}
            onChange={(nextSettings) => onChange('pomodoro', nextSettings)}
          />
        </div>
      </section>
    </div>
  );
}

export default AlertVolumeSettings;
