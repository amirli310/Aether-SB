import { useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Cloud,
  CloudRain,
  Flame,
  LocateFixed,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Volume2,
  Waves,
  Wind,
} from 'lucide-react';
import { ambientSynth } from '../audio/ambientSynthEngine';
import {
  AccentTheme,
  AgendaItem,
  AmbientLayerId,
  AmbientMixerLevels,
  StandbyAlarm,
  StandbySettings,
  WeatherPreset,
} from '../types/standby';
import { DEFAULT_WORLD_CITIES, WEATHER_PRESETS } from '../utils/standbyPresets';
import {
  convertTemperature,
  formatAlarmTime,
  formatClockParts,
  formatDurationSeconds,
  getSecondsUntilAlarm,
  mapWmoCodeToCondition,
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
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between"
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
  liveWeather: WeatherPreset | null;
  onRequestLiveWeather: () => void;
  weatherLoading: boolean;
  weatherError: string | null;
}

export function WeatherWidget({
  settings,
  onUpdate,
  accent,
  liveWeather,
  onRequestLiveWeather,
  weatherLoading,
  weatherError,
}: WeatherWidgetProps) {
  const cities = liveWeather ? [liveWeather, ...WEATHER_PRESETS] : WEATHER_PRESETS;
  const weather =
    cities.find((w) => w.id === settings.selectedWeatherCityId) ?? cities[0];

  const renderConditionIcon = () => {
    switch (weather.condition) {
      case 'Light Rain':
        return <CloudRain className="w-8 h-8 text-sky-300" />;
      case 'Clear Night':
        return <Moon className="w-8 h-8 text-indigo-200" />;
      case 'Crisp Breeze':
        return <Wind className="w-8 h-8 text-teal-200" />;
      case 'Misty Dawn':
      case 'Overcast':
        return <Cloud className="w-8 h-8 text-slate-200" />;
      default:
        return <Sun className="w-8 h-8 text-amber-300" />;
    }
  };

  return (
    <div
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between"
      data-testid="weather-widget"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          {cities.map((city) => (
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
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRequestLiveWeather}
            disabled={weatherLoading}
            aria-label="Fetch live local weather"
            className="min-h-[36px] px-2.5 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-medium text-white flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <LocateFixed className="w-3.5 h-3.5" style={{ color: accent.primary }} />
            <span>{weatherLoading ? 'Locating…' : 'Local'}</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ tempUnit: settings.tempUnit === 'C' ? 'F' : 'C' })}
            aria-label="Toggle temperature unit"
            className="min-w-[36px] min-h-[36px] px-2.5 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-mono-tabular text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            °{settings.tempUnit}
          </button>
        </div>
      </div>

      {weatherError && (
        <p className="text-xs text-amber-300/90 mt-2">{weatherError}</p>
      )}

      <div className="my-4 flex items-center justify-between gap-4">
        <div>
          <div className="font-display text-5xl sm:text-6xl font-semibold tabular-nums text-white">
            {convertTemperature(weather.tempC, settings.tempUnit)}°
          </div>
          <p className="text-sm font-medium text-white/80 mt-1">
            {weather.condition}
            {weather.sunrise && weather.sunset
              ? ` · Sun ${weather.sunrise}–${weather.sunset}`
              : ''}
          </p>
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
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between"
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

interface AlarmWidgetProps {
  alarms: StandbyAlarm[];
  onChangeAlarms: (alarms: StandbyAlarm[]) => void;
  now: Date;
  use24Hour: boolean;
  accent: AccentTheme;
}

export function AlarmWidget({
  alarms,
  onChangeAlarms,
  now,
  use24Hour,
  accent,
}: AlarmWidgetProps) {
  const [newTime, setNewTime] = useState('07:30');
  const [newLabel, setNewLabel] = useState('Wake Up');

  const enabledAlarms = alarms.filter((a) => a.enabled);
  const nextSeconds =
    enabledAlarms.length > 0
      ? Math.min(...enabledAlarms.map((a) => getSecondsUntilAlarm(a, now)))
      : null;

  const addAlarm = () => {
    const [hStr, mStr] = newTime.split(':');
    const hour24 = Math.max(0, Math.min(23, Number(hStr) || 7));
    const minute = Math.max(0, Math.min(59, Number(mStr) || 0));
    onChangeAlarms([
      ...alarms,
      {
        id: `alarm-${Date.now()}`,
        hour24,
        minute,
        label: newLabel.trim() || 'Alarm',
        enabled: true,
        gradualWake: true,
      },
    ]);
    setNewLabel('Alarm');
  };

  const toggleAlarm = (id: string) => {
    onChangeAlarms(alarms.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)));
  };

  const deleteAlarm = (id: string) => {
    onChangeAlarms(alarms.filter((a) => a.id !== id));
  };

  return (
    <div
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between gap-3"
      data-testid="alarm-widget"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-xs font-medium text-white/60">Bedside Alarms</span>
          {nextSeconds !== null && (
            <p className="text-xs text-white/45 font-mono-tabular mt-0.5">
              Next in {formatDurationSeconds(nextSeconds)}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => ambientSynth.playAlarmChime()}
          className="min-h-[34px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5" style={{ color: accent.primary }} />
          <span>Test Ring</span>
        </button>
      </div>

      <div className="flex-1 max-h-[155px] overflow-y-auto standby-scroll divide-y divide-white/10 pr-1">
        {alarms.length === 0 ? (
          <p className="text-xs text-white/50 py-6 text-center">No alarms scheduled.</p>
        ) : (
          alarms.map((alarm) => (
            <div key={alarm.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono-tabular text-lg font-semibold text-white">
                  {formatAlarmTime(alarm.hour24, alarm.minute, use24Hour)}
                </p>
                <p className="text-xs text-white/55 truncate">
                  {alarm.label}
                  {alarm.gradualWake ? ' · Gradual Wake' : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleAlarm(alarm.id)}
                  aria-label={`Toggle alarm ${alarm.label}`}
                  aria-pressed={alarm.enabled}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    alarm.enabled ? 'text-black' : 'bg-white/10 text-white/60'
                  }`}
                  style={alarm.enabled ? { backgroundColor: accent.primary } : undefined}
                >
                  {alarm.enabled ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteAlarm(alarm.id)}
                  aria-label={`Delete alarm ${alarm.label}`}
                  className="min-w-[34px] min-h-[34px] rounded-lg bg-white/6 hover:bg-red-500/20 text-white/60 hover:text-red-300 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center gap-2 pt-2 border-t border-white/10">
        <input
          type="time"
          value={newTime}
          onChange={(e) => setNewTime(e.target.value)}
          aria-label="New alarm time"
          className="bg-white/8 border border-white/12 rounded-xl px-2.5 py-2 text-xs text-white font-mono-tabular focus:outline-none"
        />
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Label"
          aria-label="New alarm label"
          className="flex-1 min-w-0 bg-white/8 border border-white/12 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/40 focus:outline-none"
        />
        <button
          type="button"
          onClick={addAlarm}
          aria-label="Add alarm"
          className="min-h-[36px] px-3 rounded-xl text-xs font-semibold text-black flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          style={{ backgroundColor: accent.primary }}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>
    </div>
  );
}

interface AgendaWidgetProps {
  items: AgendaItem[];
  onChangeItems: (items: AgendaItem[]) => void;
  now: Date;
  accent: AccentTheme;
}

export function AgendaWidget({ items, onChangeItems, now, accent }: AgendaWidgetProps) {
  const [newTime, setNewTime] = useState('16:00');
  const [newTitle, setNewTitle] = useState('');

  const parts = formatClockParts(now, true);

  const toggleItem = (id: string) => {
    onChangeItems(items.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item)));
  };

  const addItem = () => {
    if (!newTitle.trim()) return;
    onChangeItems([
      ...items,
      { id: `ag-${Date.now()}`, time: newTime || '12:00', title: newTitle.trim(), completed: false },
    ]);
    setNewTitle('');
  };

  const removeItem = (id: string) => {
    onChangeItems(items.filter((i) => i.id !== id));
  };

  return (
    <div
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between gap-3"
      data-testid="agenda-widget"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-white/60">
          <Calendar className="w-3.5 h-3.5" style={{ color: accent.primary }} />
          <span>Today · {parts.shortDate}</span>
        </div>
        <span className="text-xs font-mono-tabular text-white/50">
          {items.filter((i) => i.completed).length}/{items.length} Done
        </span>
      </div>

      <div className="flex-1 max-h-[160px] overflow-y-auto standby-scroll space-y-1.5 pr-1">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white/5 border border-white/8"
          >
            <button
              type="button"
              onClick={() => toggleItem(item.id)}
              aria-label={`Mark ${item.title} complete`}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                  item.completed ? 'border-transparent text-black' : 'border-white/25'
                }`}
                style={item.completed ? { backgroundColor: accent.primary } : undefined}
              >
                {item.completed && <Check className="w-3.5 h-3.5" />}
              </span>
              <span className="text-xs font-mono-tabular text-white/55 shrink-0">{item.time}</span>
              <span
                className={`text-xs truncate ${
                  item.completed ? 'line-through text-white/40' : 'text-white/90'
                }`}
              >
                {item.title}
              </span>
            </button>
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              aria-label={`Remove ${item.title}`}
              className="p-1.5 rounded-lg text-white/40 hover:text-red-300 cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 pt-2 border-t border-white/10">
        <input
          type="time"
          value={newTime}
          onChange={(e) => setNewTime(e.target.value)}
          aria-label="Agenda item time"
          className="bg-white/8 border border-white/12 rounded-xl px-2 py-2 text-xs text-white font-mono-tabular focus:outline-none"
        />
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') addItem();
          }}
          placeholder="Add agenda event..."
          aria-label="New agenda title"
          className="flex-1 min-w-0 bg-white/8 border border-white/12 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/40 focus:outline-none"
        />
        <button
          type="button"
          onClick={addItem}
          aria-label="Add agenda item"
          className="min-h-[36px] px-3 rounded-xl text-xs font-semibold text-black whitespace-nowrap shrink-0 cursor-pointer"
          style={{ backgroundColor: accent.primary }}
        >
          Add
        </button>
      </div>
    </div>
  );
}

interface SoundMixerWidgetProps {
  levels: AmbientMixerLevels;
  onChangeLevel: (id: AmbientLayerId, level: number) => void;
  onResetAll: () => void;
  accent: AccentTheme;
}

const MIXER_LAYERS: { id: AmbientLayerId; label: string; subtitle: string; icon: typeof CloudRain }[] = [
  { id: 'rain', label: 'Rain on Glass', subtitle: 'Soft steady rainfall', icon: CloudRain },
  { id: 'fireplace', label: 'Fireplace', subtitle: 'Warm hearth crackle', icon: Flame },
  { id: 'ocean', label: 'Ocean Surf', subtitle: 'Slow tidal waves', icon: Waves },
  { id: 'brown-noise', label: 'Brown Noise', subtitle: 'Deep focus rumble', icon: Volume2 },
];

export function SoundMixerWidget({
  levels,
  onChangeLevel,
  onResetAll,
  accent,
}: SoundMixerWidgetProps) {
  const activeCount = Object.values(levels).filter((v) => v > 0.01).length;

  return (
    <div
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between gap-3"
      data-testid="sound-mixer-widget"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-xs font-medium text-white/60">Ambient Sound Mixer</span>
          <p className="text-xs text-white/45 mt-0.5">
            {activeCount > 0 ? `${activeCount} soundscape layer${activeCount > 1 ? 's' : ''} active` : 'Slide to layer background ambience'}
          </p>
        </div>
        <button
          type="button"
          onClick={onResetAll}
          className="min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-medium text-white/80 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Mute All
        </button>
      </div>

      <div className="space-y-3 my-1">
        {MIXER_LAYERS.map((layer) => {
          const Icon = layer.icon;
          const val = levels[layer.id] ?? 0;
          const pct = Math.round(val * 100);
          return (
            <div key={layer.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-white/85">
                  <Icon
                    className="w-3.5 h-3.5"
                    style={{ color: val > 0.01 ? accent.primary : 'rgba(255,255,255,0.45)' }}
                  />
                  <span className="font-medium">{layer.label}</span>
                  <span className="text-white/45 hidden sm:inline">· {layer.subtitle}</span>
                </div>
                <span className="font-mono-tabular text-white/60">{pct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={val}
                onChange={(e) => onChangeLevel(layer.id, Number(e.target.value))}
                aria-label={`${layer.label} volume`}
                className="standby-slider w-full"
                style={{
                  background: `linear-gradient(to right, ${accent.primary} ${pct}%, rgba(255,255,255,0.16) ${pct}%)`,
                }}
              />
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
      className="w-full h-full rounded-3xl bg-black/45 backdrop-blur-xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between"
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

export async function fetchOpenMeteoWeather(): Promise<WeatherPreset> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Geolocation is not supported in this browser.');
  }

  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 8000,
      maximumAge: 300000,
    });
  });

  const lat = pos.coords.latitude.toFixed(3);
  const lon = pos.coords.longitude.toFixed(3);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,is_day,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&forecast_days=1`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Could not reach Open-Meteo weather service.');
  }
  const data = await res.json();
  const current = data.current;
  const daily = data.daily;

  const sunriseStr = daily?.sunrise?.[0]?.split('T')?.[1] ?? undefined;
  const sunsetStr = daily?.sunset?.[0]?.split('T')?.[1] ?? undefined;

  return {
    id: 'local-gps',
    city: 'Local GPS',
    tempC: Math.round(current.temperature_2m),
    condition: mapWmoCodeToCondition(current.weather_code, Boolean(current.is_day)),
    highC: Math.round(daily?.temperature_2m_max?.[0] ?? current.temperature_2m + 3),
    lowC: Math.round(daily?.temperature_2m_min?.[0] ?? current.temperature_2m - 3),
    humidity: Math.round(current.relative_humidity_2m ?? 60),
    uvIndex: 2,
    windKmh: Math.round(current.wind_speed_10m ?? 10),
    sunrise: sunriseStr,
    sunset: sunsetStr,
    isLive: true,
  };
}
