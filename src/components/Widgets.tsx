import { useEffect, useState } from 'react';
import {
  Bell,
  Cloud,
  CloudRain,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Wind,
} from 'lucide-react';
import { ambientSynth } from '../audio/ambientSynthEngine';
import { AccentTheme, StandbySettings } from '../types/standby';
import { DEFAULT_WORLD_CITIES, WEATHER_PRESETS } from '../utils/standbyPresets';
import {
  convertTemperature,
  formatClockParts,
  formatDurationSeconds,
} from '../utils/timeFormatting';

interface FocusTimerWidgetProps {
  accent: AccentTheme;
  nightRedShift?: boolean;
}

const TIMER_MODES = [
  { id: 'focus', label: 'Focus', seconds: 25 * 60 },
  { id: 'break', label: 'Break', seconds: 5 * 60 },
  { id: 'deep', label: 'Deep 50', seconds: 50 * 60 },
] as const;

export function FocusTimerWidget({ accent, nightRedShift = false }: FocusTimerWidgetProps) {
  const [modeIndex, setModeIndex] = useState(0);
  const [remainingSec, setRemainingSec] = useState<number>(TIMER_MODES[0].seconds);
  const [running, setRunning] = useState(false);

  const activeMode = TIMER_MODES[modeIndex];
  const activeAccent = nightRedShift ? '#ef4444' : accent.primary;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          ambientSynth.playAlarmChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const selectMode = (idx: number) => {
    setModeIndex(idx);
    setRunning(false);
    setRemainingSec(TIMER_MODES[idx].seconds);
  };

  const resetTimer = () => {
    setRunning(false);
    setRemainingSec(activeMode.seconds);
  };

  const pct = activeMode.seconds > 0 ? (remainingSec / activeMode.seconds) * 100 : 0;

  return (
    <div
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-2xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between"
      data-testid="focus-timer-widget"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-white/60">Focus Timer</span>
        <div className="flex items-center gap-1 bg-white/8 p-1 rounded-xl">
          {TIMER_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => selectMode(idx)}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                idx === modeIndex ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="my-5 flex flex-col items-center justify-center">
        <div
          className="font-mono-tabular text-5xl sm:text-6xl font-semibold tracking-tight text-white"
          data-testid="focus-timer-display"
        >
          {formatDurationSeconds(remainingSec)}
        </div>
        <div className="w-full max-w-xs h-1.5 rounded-full bg-white/10 mt-4 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: activeAccent }}
          />
        </div>
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold text-black flex items-center gap-2 transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
          style={{ backgroundColor: activeAccent }}
        >
          {running ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
          <span>{running ? 'Pause' : 'Start Focus'}</span>
        </button>
        <button
          type="button"
          onClick={resetTimer}
          aria-label="Reset focus timer"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/18 text-white/85 flex items-center justify-center transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface WeatherWidgetProps {
  settings: StandbySettings;
  onUpdate: (patch: Partial<StandbySettings>) => void;
  accent: AccentTheme;
}

export function WeatherWidget({ settings, onUpdate }: WeatherWidgetProps) {
  const weather =
    WEATHER_PRESETS.find((w) => w.id === settings.selectedWeatherCityId) ?? WEATHER_PRESETS[0];

  const renderConditionIcon = () => {
    switch (weather.condition) {
      case 'Light Rain':
        return <CloudRain className="w-8 h-8 text-sky-300" />;
      case 'Clear Night':
        return <Moon className="w-8 h-8 text-indigo-200" />;
      case 'Crisp Breeze':
        return <Wind className="w-8 h-8 text-teal-200" />;
      case 'Misty Dawn':
        return <Cloud className="w-8 h-8 text-slate-200" />;
      default:
        return <Sun className="w-8 h-8 text-amber-300" />;
    }
  };

  return (
    <div
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-2xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between"
      data-testid="weather-widget"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {WEATHER_PRESETS.map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => onUpdate({ selectedWeatherCityId: city.id })}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                city.id === weather.id ? 'bg-white/20 text-white' : 'text-white/55 hover:text-white'
              }`}
            >
              {city.city}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onUpdate({ tempUnit: settings.tempUnit === 'C' ? 'F' : 'C' })}
          aria-label="Toggle temperature unit"
          className="min-w-[36px] min-h-[36px] px-2.5 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-mono-tabular text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          °{settings.tempUnit}
        </button>
      </div>

      <div className="my-4 flex items-center justify-between gap-4">
        <div>
          <div className="font-display text-5xl sm:text-6xl font-semibold tabular-nums text-white">
            {convertTemperature(weather.tempC, settings.tempUnit)}°
          </div>
          <p className="text-sm font-medium text-white/80 mt-1">{weather.condition}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white/6 border border-white/10">{renderConditionIcon()}</div>
      </div>

      <div className="flex items-center justify-between text-xs text-white/60 border-t border-white/10 pt-3 font-mono-tabular">
        <span>
          H {convertTemperature(weather.highC, settings.tempUnit)}° / L{' '}
          {convertTemperature(weather.lowC, settings.tempUnit)}°
        </span>
        <span>Humidity {weather.humidity}%</span>
        <span>Wind {weather.windKmh} km/h</span>
      </div>
    </div>
  );
}

interface WorldClockWidgetProps {
  now: Date;
  use24Hour: boolean;
}

export function WorldClockWidget({ now, use24Hour }: WorldClockWidgetProps) {
  return (
    <div
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-2xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between"
      data-testid="world-clock-widget"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-white/60">World Clocks</span>
        <span className="text-xs text-white/45">{use24Hour ? '24-Hour' : '12-Hour'}</span>
      </div>

      <div className="divide-y divide-white/10">
        {DEFAULT_WORLD_CITIES.map((item) => {
          const parts = formatClockParts(now, use24Hour, item.timeZone);
          return (
            <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{item.city}</p>
                <p className="text-xs text-white/50 truncate">
                  {item.region} · {parts.shortDate}
                </p>
              </div>
              <div className="font-mono-tabular text-lg font-semibold text-white shrink-0">
                {parts.hours}:{parts.minutes}
                {parts.period && (
                  <span className="text-xs text-white/60 ml-1 font-sans">{parts.period}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface QuickNoteWidgetProps {
  note: string;
  onChangeNote: (val: string) => void;
  accent: AccentTheme;
}

export function QuickNoteWidget({ note, onChangeNote, accent }: QuickNoteWidgetProps) {
  return (
    <div
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-2xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between"
      data-testid="quick-note-widget"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-white/60">Desk Note & Chime</span>
        <button
          type="button"
          onClick={() => ambientSynth.playAlarmChime()}
          className="min-h-[34px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-medium text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5" style={{ color: accent.primary }} />
          <span>Test Chime</span>
        </button>
      </div>

      <textarea
        value={note}
        onChange={(e) => onChangeNote(e.target.value)}
        aria-label="Desk standby note"
        placeholder="Write a focus intention or desk reminder..."
        className="w-full flex-1 min-h-[120px] resize-none bg-white/6 border border-white/10 rounded-2xl p-4 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white/30"
      />
    </div>
  );
}
