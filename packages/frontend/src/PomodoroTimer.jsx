import { useEffect, useState } from 'react';
import { DEFAULT_ALERT_SETTINGS, playAlertSound } from './AlertSounds';

const WORK_DURATION_MINUTES = 25;
const BREAK_DURATION_MINUTES = 5;
const SECONDS_PER_MINUTE = 60;
const MILLISECONDS_PER_SECOND = 1000;
const TIME_COMPONENT_WIDTH = 2;
const WORK_DURATION =
  WORK_DURATION_MINUTES * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND;
const BREAK_DURATION =
  BREAK_DURATION_MINUTES * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND;
const POMODORO_DESCRIPTION =
  'Pomodoro is a time management method where you do focused work for 25 minutes, take a break for 5 minutes, and repeat.';

function formatTime(milliseconds) {
  const totalSeconds = Math.ceil(milliseconds / MILLISECONDS_PER_SECOND);
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${String(minutes).padStart(TIME_COMPONENT_WIDTH, '0')}:${String(
    seconds
  ).padStart(TIME_COMPONENT_WIDTH, '0')}`;
}

function PomodoroTimer({ alertSettings = DEFAULT_ALERT_SETTINGS.pomodoro }) {
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [phase, setPhase] = useState(null);
  const [endsAt, setEndsAt] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [remainingTime, setRemainingTime] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [completionMessage, setCompletionMessage] = useState('');

  useEffect(() => {
    if (!phase || endsAt === null || isPaused) return undefined;

    const updateTimer = () => {
      const now = Date.now();
      setCurrentTime(now);
      if (now < endsAt) return;

      const nextPhase = phase === 'work' ? 'break' : 'work';
      const nextDuration =
        nextPhase === 'break' ? BREAK_DURATION : WORK_DURATION;
      setPhase(nextPhase);
      setEndsAt(now + nextDuration);
      setRemainingTime(nextDuration);
      setCompletionMessage(
        nextPhase === 'break' ? 'Time for a break!' : 'Time to lock in!'
      );
      playAlertSound(alertSettings, 'Pomodoro');
    };

    updateTimer();
    const intervalId = setInterval(updateTimer, MILLISECONDS_PER_SECOND);
    return () => clearInterval(intervalId);
  }, [phase, endsAt, isPaused, alertSettings]);

  function startTimer() {
    const startTime = Date.now();
    setCurrentTime(startTime);
    setRemainingTime(WORK_DURATION);
    setIsPaused(false);
    setPhase('work');
    setEndsAt(startTime + WORK_DURATION);
    setIsSetupOpen(false);
  }

  function togglePause() {
    if (isPaused) {
      const resumeTime = Date.now();
      setCurrentTime(resumeTime);
      setEndsAt(resumeTime + remainingTime);
      setIsPaused(false);
      return;
    }

    const timeLeft = Math.max(0, endsAt - Date.now());
    setRemainingTime(timeLeft);
    setCurrentTime(Date.now());
    setIsPaused(true);
  }

  function skipPhase() {
    const nextPhase = phase === 'work' ? 'break' : 'work';
    const nextDuration = nextPhase === 'break' ? BREAK_DURATION : WORK_DURATION;
    const now = Date.now();

    setPhase(nextPhase);
    setEndsAt(now + nextDuration);
    setCurrentTime(now);
    setRemainingTime(nextDuration);
    setCompletionMessage('');
  }

  function stopTimer() {
    setPhase(null);
    setEndsAt(null);
    setRemainingTime(0);
    setIsPaused(false);
    setCompletionMessage('');
  }

  return (
    <>
      <section
        className={`pomodoro-section ${
          phase === null ? '' : 'pomodoro-section-active'
        }`}
        aria-labelledby="pomodoro-timer-title"
      >
        <h2 className="sidebar-section-title" id="pomodoro-timer-title">
          Pomodoro Timer
        </h2>
        <div className="pomodoro-timer">
          {phase === null ? (
            <button
              className="pomodoro-start-trigger"
              type="button"
              onClick={() => setIsSetupOpen(true)}
            >
              START
            </button>
          ) : (
            <>
              <output className="pomodoro-clock" aria-label="Time remaining">
                {formatTime(
                  isPaused ? remainingTime : Math.max(0, endsAt - currentTime)
                )}
              </output>
              <div className="pomodoro-controls">
                <button
                  className="pomodoro-pause-button"
                  type="button"
                  onClick={togglePause}
                >
                  {isPaused ? 'RESUME' : 'PAUSE'}
                </button>
                <button
                  className="pomodoro-stop-button"
                  type="button"
                  onClick={stopTimer}
                >
                  STOP
                </button>
                <button
                  className="pomodoro-skip-button"
                  type="button"
                  onClick={skipPhase}
                >
                  SKIP
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {isSetupOpen && (
        <div className="task-details-bg" onClick={() => setIsSetupOpen(false)}>
          <section
            className="task-details-popup pomodoro-popup"
            role="dialog"
            aria-modal="true"
            aria-label="Start Pomodoro timer"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="upcoming-settings-close"
              type="button"
              aria-label="Close Pomodoro setup"
              onClick={() => setIsSetupOpen(false)}
            >
              ×
            </button>
            <p>{POMODORO_DESCRIPTION}</p>
            <button
              className="upcoming-settings-apply"
              type="button"
              onClick={startTimer}
            >
              Start!
            </button>
          </section>
        </div>
      )}

      {completionMessage && (
        <div className="task-details-bg">
          <section
            className="task-details-popup pomodoro-popup"
            role="dialog"
            aria-modal="true"
            aria-label="Pomodoro phase complete"
          >
            <p>{completionMessage}</p>
            <button
              className="upcoming-settings-apply pomodoro-alert-confirm"
              type="button"
              onClick={() => setCompletionMessage('')}
            >
              OK
            </button>
          </section>
        </div>
      )}
    </>
  );
}

export default PomodoroTimer;
