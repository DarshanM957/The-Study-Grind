import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw, Timer } from 'lucide-react';

interface FocusTimerProps {
  onUseMinutes: (minutes: number) => void;
  defaultOpen?: boolean;
}

const TIMER_PRESETS = [15, 25, 45];

export function FocusTimer({ onUseMinutes, defaultOpen = false }: FocusTimerProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [customInput, setCustomInput] = useState('25');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);

  const totalPresetSeconds = presetMinutes * 60;
  const elapsedSeconds = Math.max(0, totalPresetSeconds - secondsLeft);
  const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  useEffect(() => {
    if (!isRunning) return;
    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isRunning]);

  function selectPreset(mins: number) {
    setIsRunning(false);
    setPresetMinutes(mins);
    setCustomInput(String(mins));
    setSecondsLeft(mins * 60);
  }

  function handleCustomChange(raw: string) {
    setCustomInput(raw);
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 180) {
      const rounded = Math.round(parsed);
      setIsRunning(false);
      setPresetMinutes(rounded);
      setSecondsLeft(rounded * 60);
    }
  }

  function handleReset() {
    setIsRunning(false);
    setSecondsLeft(presetMinutes * 60);
  }

  function handleLogCompleted() {
    const minutesToLog = elapsedSeconds >= 60 ? elapsedMinutes : presetMinutes;
    onUseMinutes(minutesToLog);
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const progressPct =
    totalPresetSeconds > 0
      ? Math.min(100, Math.round((elapsedSeconds / totalPresetSeconds) * 100))
      : 0;

  return (
    <section
      id="focus-timer"
      className="bg-white border border-[#E2E6E2] rounded-xl overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full min-h-[52px] px-4 py-3 sm:px-5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F6F4] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Timer className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className="text-sm font-semibold text-[#181D1A] block">
              Focus Timer
            </span>
            <span className="text-xs text-[#525B56] block truncate">
              {isRunning
                ? `Running · ${mm}:${ss} remaining`
                : 'Optional Pomodoro timer — pre-fills your study log'}
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#525B56] shrink-0">
          {isOpen ? 'Hide' : 'Open'}
          {isOpen ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {isOpen && (
        <div className="px-4 pb-5 pt-4 sm:px-5 border-t border-[#EEF1EE] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {TIMER_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => selectPreset(mins)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    presetMinutes === mins
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-[#F5F6F4] text-[#181D1A] border-[#E2E6E2] hover:bg-[#EAECE9]'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="focus-custom-mins" className="text-xs text-[#525B56]">
                Custom (min):
              </label>
              <input
                id="focus-custom-mins"
                type="number"
                min="1"
                max="180"
                value={customInput}
                onChange={(e) => handleCustomChange(e.target.value)}
                className="w-20 min-h-[36px] px-2.5 py-1 text-xs font-mono tabular-nums rounded-lg border border-[#D5DBD5] bg-white text-[#181D1A] focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3 border-y border-[#EEF1EE]">
            <div>
              <div className="text-3xl font-mono font-semibold text-[#181D1A] tabular-nums tracking-tight">
                {mm}:{ss}
              </div>
              <div className="mt-2 w-44 h-1.5 bg-[#EEF1EE] rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-700 transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (secondsLeft === 0) {
                    setSecondsLeft(presetMinutes * 60);
                  }
                  setIsRunning((prev) => !prev);
                }}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    {secondsLeft === 0 ? 'Restart' : 'Start'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 text-sm font-medium text-[#181D1A] bg-white border border-[#D5DBD5] rounded-lg hover:bg-[#F5F6F4] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Reset
              </button>

              <button
                type="button"
                onClick={handleLogCompleted}
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-sm font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                Log completed session (
                {elapsedSeconds >= 60 ? `${elapsedMinutes}m` : `${presetMinutes}m`})
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
