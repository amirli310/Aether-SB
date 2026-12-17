import { MediaControllerState } from '../hooks/useMediaController';
import {
  AccentTheme,
  ClockFontStyle,
  StandbySettings,
  WidgetSlotId,
} from '../types/standby';
import { WEATHER_PRESETS } from '../utils/standbyPresets';
import {
  convertTemperature,
  formatClockParts,
  getAnalogAngles,
  getGreetingForHour,
} from '../utils/timeFormatting';
import { MediaPlayerWidget } from './MediaPlayerWidget';
import {
  FocusTimerWidget,
  QuickNoteWidget,
  WeatherWidget,
  WorldClockWidget,
} from './Widgets';

interface ClockFacesProps {
  now: Date;
  settings: StandbySettings;
  onUpdateSettings: (patch: Partial<StandbySettings>) => void;
  accent: AccentTheme;
  media: MediaControllerState;
}

const WIDGET_TABS: { id: WidgetSlotId; label: string }[] = [
  { id: 'media', label: 'Music' },
  { id: 'focus-timer', label: 'Focus' },
  { id: 'weather', label: 'Weather' },
  { id: 'world-clock', label: 'World' },
  { id: 'quick-note', label: 'Note' },
];

function getFontClass(font: ClockFontStyle): string {
  switch (font) {
    case 'editorial':
      return 'font-editorial tracking-tight';
    case 'mono':
      return 'font-mono-tabular tracking-tight';
    default:
      return 'font-display tracking-tight';
  }
}

function AnalogDial({
  now,
  accentColor,
  nightRedShift,
  sizeClass = 'w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96',
}: {
  now: Date;
  accentColor: string;
  nightRedShift: boolean;
  sizeClass?: string;
}) {
  const { hourAngle, minuteAngle, secondAngle } = getAnalogAngles(now, true);
  const parts = formatClockParts(now, false);
  const strokeMain = nightRedShift ? '#ef4444' : '#f8fafc';
  const tickMuted = nightRedShift ? 'rgba(239,68,68,0.35)' : 'rgba(255,255,255,0.28)';
  const secondColor = nightRedShift ? '#f87171' : accentColor;

  return (
    <div className={`relative ${sizeClass} select-none`} data-testid="analog-clock-dial">
      <svg viewBox="0 0 240 240" className="w-full h-full drop-shadow-2xl">
        {/* Outer glass bezel */}
        <circle
          cx="120"
          cy="120"
          r="112"
          fill="rgba(5, 7, 12, 0.55)"
          stroke={nightRedShift ? 'rgba(239,68,68,0.28)' : 'rgba(255,255,255,0.16)'}
          strokeWidth="1.5"
        />
        <circle
          cx="120"
          cy="120"
          r="102"
          fill="none"
          stroke={nightRedShift ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.06)'}
          strokeWidth="1"
        />

        {/* 60 minute / hour markers */}
        {Array.from({ length: 60 }, (_, idx) => {
          const isHour = idx % 5 === 0;
          const angle = (idx * 6 * Math.PI) / 180;
          const rOuter = 98;
          const rInner = isHour ? 86 : 93;
          const x1 = 120 + Math.sin(angle) * rInner;
          const y1 = 120 - Math.cos(angle) * rInner;
          const x2 = 120 + Math.sin(angle) * rOuter;
          const y2 = 120 - Math.cos(angle) * rOuter;
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isHour ? strokeMain : tickMuted}
              strokeWidth={isHour ? 2.2 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Minimalist Date Complication */}
        <g transform="translate(120, 162)">
          <rect
            x="-28"
            y="-11"
            width="56"
            height="22"
            rx="6"
            fill="rgba(255,255,255,0.07)"
            stroke={nightRedShift ? 'rgba(239,68,68,0.25)' : 'rgba(255,255,255,0.14)'}
            strokeWidth="0.8"
          />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fill={strokeMain}
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
          >
            {parts.shortDate.replace(',', '')}
          </text>
        </g>

        {/* Hour Hand */}
        <g transform={`rotate(${hourAngle} 120 120)`}>
          <line
            x1="120"
            y1="132"
            x2="120"
            y2="64"
            stroke={strokeMain}
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        </g>

        {/* Minute Hand */}
        <g transform={`rotate(${minuteAngle} 120 120)`}>
          <line
            x1="120"
            y1="136"
            x2="120"
            y2="38"
            stroke={strokeMain}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>

        {/* Sweeping Second Hand */}
        <g transform={`rotate(${secondAngle} 120 120)`}>
          <line
            x1="120"
            y1="142"
            x2="120"
            y2="28"
            stroke={secondColor}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="120" cy="120" r="4.5" fill={secondColor} />
        </g>
        <circle cx="120" cy="120" r="2" fill="#050608" />
      </svg>
    </div>
  );
}

export function ClockFaces({
  now,
  settings,
  onUpdateSettings,
  accent,
  media,
}: ClockFacesProps) {
  const parts = formatClockParts(now, settings.use24Hour);
  const greeting = getGreetingForHour(now.getHours());
  const fontClass = getFontClass(settings.clockFont);
  const isRed = settings.nightRedShift || settings.styleId === 'nightstand-oled';
  const primaryTextClass = isRed ? 'text-red-500' : 'text-white';
  const secondaryTextClass = isRed ? 'text-red-400/70' : 'text-white/65';
  const activeAccent = isRed ? '#ef4444' : accent.primary;

  const weather =
    WEATHER_PRESETS.find((w) => w.id === settings.selectedWeatherCityId) ?? WEATHER_PRESETS[0];

  const renderRightSlotWidget = () => {
    switch (settings.activeWidgetRight) {
      case 'focus-timer':
        return <FocusTimerWidget accent={accent} nightRedShift={isRed} />;
      case 'weather':
        return <WeatherWidget settings={settings} onUpdate={onUpdateSettings} accent={accent} />;
      case 'world-clock':
        return <WorldClockWidget now={now} use24Hour={settings.use24Hour} />;
      case 'quick-note':
        return (
          <QuickNoteWidget
            note={settings.quickNote}
            onChangeNote={(val) => onUpdateSettings({ quickNote: val })}
            accent={accent}
          />
        );
      default:
        return <MediaPlayerWidget media={media} accent={accent} variant="panel" nightRedShift={isRed} />;
    }
  };

  const driftClass = settings.oledPixelShift ? 'animate-oled-drift' : '';

  // 1. STAND-BY SPLIT (Iconic Dual Pane)
  if (settings.styleId === 'editorial-split') {
    return (
      <div
        className={`w-full max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center ${driftClass}`}
        data-testid="style-editorial-split"
      >
        {/* Left Clock Pane */}
        <div className="lg:col-span-6 flex flex-col justify-center items-center lg:items-start text-center lg:text-left">
          <div className={`text-sm sm:text-base font-medium ${secondaryTextClass} mb-2`}>
            {greeting} · {parts.fullDate}
          </div>

          <div
            className={`${fontClass} tabular-nums font-bold leading-none select-none flex items-baseline gap-2 sm:gap-3 ${primaryTextClass}`}
            style={{ fontSize: 'clamp(4.25rem, 11vw, 8.75rem)' }}
          >
            <span>{parts.hours}</span>
            <span style={{ color: activeAccent }}>:</span>
            <span>{parts.minutes}</span>
            {settings.showSeconds && (
              <span className={`font-mono-tabular text-2xl sm:text-4xl font-medium ${secondaryTextClass}`}>
                {parts.seconds}
              </span>
            )}
            {parts.period && (
              <span className={`text-xl sm:text-3xl font-semibold tracking-normal ${secondaryTextClass}`}>
                {parts.period}
              </span>
            )}
          </div>

          <div className={`mt-4 flex flex-wrap items-center justify-center lg:justify-start gap-3 text-sm ${secondaryTextClass}`}>
            <span>{parts.dayName}</span>
            <span aria-hidden="true">·</span>
            <span>
              {weather.city} {convertTemperature(weather.tempC, settings.tempUnit)}°{settings.tempUnit}
            </span>
            <span aria-hidden="true">·</span>
            <span>{weather.condition}</span>
          </div>
        </div>

        {/* Right Interactive Widget Stack */}
        <div className="lg:col-span-6 flex flex-col gap-3 w-full">
          <div
            className="flex items-center gap-1 p-1 rounded-2xl bg-black/45 backdrop-blur-xl border border-white/12 self-center lg:self-end overflow-x-auto max-w-full"
            role="tablist"
            aria-label="Right widget switcher"
          >
            {WIDGET_TABS.map((tab) => {
              const active = settings.activeWidgetRight === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onUpdateSettings({ activeWidgetRight: tab.id })}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="min-h-[300px] sm:min-h-[320px]">{renderRightSlotWidget()}</div>
        </div>
      </div>
    );
  }

  // 2. PRECISION ANALOG
  if (settings.styleId === 'precision-analog') {
    return (
      <div
        className={`w-full max-w-5xl mx-auto px-4 sm:px-8 py-16 flex flex-col items-center justify-center gap-6 ${driftClass}`}
        data-testid="style-precision-analog"
      >
        <div className="flex flex-col md:flex-row items-center gap-8 md:gap-14">
          <AnalogDial now={now} accentColor={activeAccent} nightRedShift={isRed} />

          <div className="text-center md:text-left space-y-3">
            <p className={`text-sm font-medium ${secondaryTextClass}`}>{parts.dayName}</p>
            <h2
              className={`${fontClass} text-4xl sm:text-5xl font-bold tabular-nums ${primaryTextClass}`}
            >
              {parts.hours}:{parts.minutes}
              {parts.period && (
                <span className={`text-xl ml-2 font-medium ${secondaryTextClass}`}>{parts.period}</span>
              )}
            </h2>
            <p className={`text-sm ${secondaryTextClass}`}>
              {parts.fullDate} · {weather.city}{' '}
              {convertTemperature(weather.tempC, settings.tempUnit)}°{settings.tempUnit}
            </p>
          </div>
        </div>

        <MediaPlayerWidget media={media} accent={accent} variant="compact" nightRedShift={isRed} />
      </div>
    );
  }

  // 3. KINETIC FLIP CLOCK
  if (settings.styleId === 'kinetic-flip') {
    const FlipCard = ({ value, label }: { value: string; label?: string }) => (
      <div className="rounded-2xl sm:rounded-3xl bg-zinc-950/85 backdrop-blur-xl border border-white/15 px-4 py-4 sm:px-9 sm:py-8 shadow-2xl flex flex-col items-center justify-center min-w-[96px] sm:min-w-[175px] md:min-w-[210px]">
        <div className="relative flex items-center justify-center py-1">
          <div
            className="absolute inset-x-[-12px] top-1/2 -translate-y-1/2 h-[2px] bg-black/80 z-10 pointer-events-none"
            aria-hidden="true"
          />
          <span
            className={`${fontClass} tabular-nums font-bold leading-none ${primaryTextClass}`}
            style={{ fontSize: 'clamp(3.25rem, 10.5vw, 8.5rem)' }}
          >
            {value}
          </span>
        </div>
        {label && (
          <span className="mt-2 text-xs font-mono-tabular text-white/50 tracking-wider">
            {label}
          </span>
        )}
      </div>
    );

    return (
      <div
        className={`w-full max-w-5xl mx-auto px-4 sm:px-8 py-20 flex flex-col items-center justify-center gap-7 ${driftClass}`}
        data-testid="style-kinetic-flip"
      >
        <div className={`text-sm sm:text-base font-medium ${secondaryTextClass}`}>
          {parts.dayName} · {parts.fullDate}
        </div>

        <div className="flex items-center justify-center gap-3 sm:gap-5 flex-wrap">
          <FlipCard value={parts.hours} label={parts.period || 'HRS'} />
          <FlipCard value={parts.minutes} label="MIN" />
          {settings.showSeconds && <FlipCard value={parts.seconds} label="SEC" />}
        </div>

        <MediaPlayerWidget media={media} accent={accent} variant="compact" nightRedShift={isRed} />
      </div>
    );
  }

  // 4. CINEMA MEDIA STAGE
  if (settings.styleId === 'cinema-media') {
    return (
      <div
        className={`w-full max-w-4xl mx-auto px-4 sm:px-8 py-16 flex flex-col items-center justify-center gap-6 ${driftClass}`}
        data-testid="style-cinema-media"
      >
        <div className="text-center space-y-1">
          <div
            className={`${fontClass} tabular-nums text-5xl sm:text-7xl font-bold ${primaryTextClass}`}
          >
            {parts.hours}:{parts.minutes}
            {settings.showSeconds && (
              <span className={`text-2xl sm:text-3xl font-mono-tabular ml-2 ${secondaryTextClass}`}>
                {parts.seconds}
              </span>
            )}
            {parts.period && (
              <span className={`text-xl ml-2 font-medium ${secondaryTextClass}`}>{parts.period}</span>
            )}
          </div>
          <p className={`text-sm ${secondaryTextClass}`}>
            {parts.dayName} · {parts.fullDate}
          </p>
        </div>

        <MediaPlayerWidget media={media} accent={accent} variant="cinema" nightRedShift={isRed} />
      </div>
    );
  }

  // 5. STUDIO BENTO HUD
  if (settings.styleId === 'bento-hud') {
    return (
      <div
        className={`w-full max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 ${driftClass}`}
        data-testid="style-bento-hud"
      >
        {/* Top Left: Main Time & Weather Banner */}
        <div className="lg:col-span-7 rounded-3xl bg-black/45 backdrop-blur-2xl border border-white/12 p-6 sm:p-8 flex flex-col justify-between shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <span className={`text-sm font-medium ${secondaryTextClass}`}>
              {greeting} · {parts.fullDate}
            </span>
            <span className={`text-sm font-mono-tabular ${secondaryTextClass}`}>
              {weather.city} {convertTemperature(weather.tempC, settings.tempUnit)}°
              {settings.tempUnit}
            </span>
          </div>

          <div
            className={`${fontClass} tabular-nums font-bold leading-none my-4 ${primaryTextClass}`}
            style={{ fontSize: 'clamp(3.75rem, 8vw, 6.75rem)' }}
          >
            {parts.hours}
            <span style={{ color: activeAccent }}>:</span>
            {parts.minutes}
            {settings.showSeconds && (
              <span className={`text-2xl sm:text-3xl font-mono-tabular ml-3 ${secondaryTextClass}`}>
                {parts.seconds}
              </span>
            )}
            {parts.period && (
              <span className={`text-xl ml-2 font-medium ${secondaryTextClass}`}>{parts.period}</span>
            )}
          </div>

          <p className={`text-xs sm:text-sm ${secondaryTextClass} truncate`}>
            {settings.quickNote || 'Desk standby mode active'}
          </p>
        </div>

        {/* Top Right: Focus Timer */}
        <div className="lg:col-span-5">
          <FocusTimerWidget accent={accent} nightRedShift={isRed} />
        </div>

        {/* Bottom Left: Media Player */}
        <div className="lg:col-span-7">
          <MediaPlayerWidget media={media} accent={accent} variant="panel" nightRedShift={isRed} />
        </div>

        {/* Bottom Right: World Clocks */}
        <div className="lg:col-span-5">
          <WorldClockWidget now={now} use24Hour={settings.use24Hour} />
        </div>
      </div>
    );
  }

  // 6. NIGHTSTAND OLED RED MODE
  return (
    <div
      className={`w-full max-w-4xl mx-auto px-4 sm:px-8 py-16 flex flex-col items-center justify-center text-center gap-6 ${driftClass}`}
      data-testid="style-nightstand-oled"
    >
      <div className="text-sm sm:text-base font-medium text-red-500/75">
        {parts.dayName} · {parts.fullDate}
      </div>

      <div
        className={`${fontClass} tabular-nums font-bold leading-none text-red-500 select-none`}
        style={{
          fontSize: 'clamp(4.75rem, 15vw, 11rem)',
          textShadow: '0 0 36px rgba(239, 68, 68, 0.25)',
        }}
      >
        {parts.hours}:{parts.minutes}
        {settings.showSeconds && (
          <span className="text-2xl sm:text-4xl font-mono-tabular text-red-500/65 ml-3">
            {parts.seconds}
          </span>
        )}
        {parts.period && (
          <span className="text-2xl sm:text-3xl font-medium text-red-500/65 ml-3">
            {parts.period}
          </span>
        )}
      </div>

      <div className="flex items-center gap-4 text-sm text-red-400/70 font-mono-tabular">
        <span>
          {weather.city} {convertTemperature(weather.tempC, settings.tempUnit)}°{settings.tempUnit}
        </span>
        <span aria-hidden="true">·</span>
        <span>{weather.condition}</span>
      </div>

      <div className="w-full max-w-xl mt-2 opacity-85 hover:opacity-100 transition-opacity">
        <MediaPlayerWidget media={media} accent={accent} variant="compact" nightRedShift />
      </div>
    </div>
  );
}
