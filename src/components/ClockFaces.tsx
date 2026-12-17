import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus } from 'lucide-react';
import { MediaControllerState } from '../hooks/useMediaController';
import {
  AccentTheme,
  AgendaItem,
  AmbientLayerId,
  AmbientMixerLevels,
  ClockFontStyle,
  PhotoFrameItem,
  StandbyAlarm,
  StandbySettings,
  WeatherPreset,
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
  AgendaWidget,
  AlarmWidget,
  FocusTimerWidget,
  QuickNoteWidget,
  SoundMixerWidget,
  WeatherWidget,
  WorldClockWidget,
} from './Widgets';

interface ClockFacesProps {
  now: Date;
  settings: StandbySettings;
  onUpdateSettings: (patch: Partial<StandbySettings>) => void;
  accent: AccentTheme;
  media: MediaControllerState;
  alarms: StandbyAlarm[];
  onChangeAlarms: (alarms: StandbyAlarm[]) => void;
  agenda: AgendaItem[];
  onChangeAgenda: (items: AgendaItem[]) => void;
  mixerLevels: AmbientMixerLevels;
  onChangeMixerLevel: (id: AmbientLayerId, level: number) => void;
  onResetMixer: () => void;
  liveWeather: WeatherPreset | null;
  onRequestLiveWeather: () => void;
  weatherLoading: boolean;
  weatherError: string | null;
  photos: PhotoFrameItem[];
  photoIndex: number;
  onChangePhotoIndex: (idx: number) => void;
  onAddPhotos: (files: FileList | null) => void;
}

const WIDGET_TABS: { id: WidgetSlotId; label: string }[] = [
  { id: 'media', label: 'Music' },
  { id: 'sound-mixer', label: 'Mixer' },
  { id: 'focus-timer', label: 'Focus' },
  { id: 'alarm', label: 'Alarm' },
  { id: 'agenda', label: 'Agenda' },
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
  alarms,
  onChangeAlarms,
  agenda,
  onChangeAgenda,
  mixerLevels,
  onChangeMixerLevel,
  onResetMixer,
  liveWeather,
  onRequestLiveWeather,
  weatherLoading,
  weatherError,
  photos,
  photoIndex,
  onChangePhotoIndex,
  onAddPhotos,
}: ClockFacesProps) {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const parts = formatClockParts(now, settings.use24Hour);
  const greeting = getGreetingForHour(now.getHours());
  const fontClass = getFontClass(settings.clockFont);
  const isRed = settings.nightRedShift || settings.styleId === 'nightstand-oled';
  const primaryTextClass = isRed ? 'text-red-500' : 'text-white';
  const secondaryTextClass = isRed ? 'text-red-400/70' : 'text-white/65';
  const activeAccent = isRed ? '#ef4444' : accent.primary;

  const cities = liveWeather ? [liveWeather, ...WEATHER_PRESETS] : WEATHER_PRESETS;
  const weather =
    cities.find((w) => w.id === settings.selectedWeatherCityId) ?? cities[0];

  // Auto-cycle Photo Frame slideshow
  useEffect(() => {
    if (settings.styleId !== 'photo-frame' || photos.length <= 1) return;
    const ms = Math.max(5000, settings.photoIntervalSec * 1000);
    const id = window.setInterval(() => {
      onChangePhotoIndex((photoIndex + 1) % photos.length);
    }, ms);
    return () => window.clearInterval(id);
  }, [settings.styleId, settings.photoIntervalSec, photos.length, photoIndex, onChangePhotoIndex]);

  const renderRightSlotWidget = () => {
    switch (settings.activeWidgetRight) {
      case 'focus-timer':
        return <FocusTimerWidget accent={accent} nightRedShift={isRed} />;
      case 'weather':
        return (
          <WeatherWidget
            settings={settings}
            onUpdate={onUpdateSettings}
            accent={accent}
            liveWeather={liveWeather}
            onRequestLiveWeather={onRequestLiveWeather}
            weatherLoading={weatherLoading}
            weatherError={weatherError}
          />
        );
      case 'world-clock':
        return <WorldClockWidget now={now} use24Hour={settings.use24Hour} />;
      case 'alarm':
        return (
          <AlarmWidget
            alarms={alarms}
            onChangeAlarms={onChangeAlarms}
            now={now}
            use24Hour={settings.use24Hour}
            accent={accent}
          />
        );
      case 'agenda':
        return (
          <AgendaWidget
            items={agenda}
            onChangeItems={onChangeAgenda}
            now={now}
            accent={accent}
          />
        );
      case 'sound-mixer':
        return (
          <SoundMixerWidget
            levels={mixerLevels}
            onChangeLevel={onChangeMixerLevel}
            onResetAll={onResetMixer}
            accent={accent}
          />
        );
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

  // 1. STAND-BY SPLIT
  if (settings.styleId === 'editorial-split') {
    return (
      <div
        className={`w-full max-w-6xl mx-auto px-4 sm:px-8 py-20 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center ${driftClass}`}
        data-testid="style-editorial-split"
      >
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

        <div className="lg:col-span-6 flex flex-col gap-3 w-full">
          <div
            className="flex items-center gap-1 p-1 rounded-2xl bg-black/45 backdrop-blur-xl border border-white/12 self-center lg:self-end overflow-x-auto max-w-full standby-scroll"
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
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="min-h-[310px] sm:min-h-[330px]">{renderRightSlotWidget()}</div>
        </div>
      </div>
    );
  }

  // 2. PRECISION ANALOG
  if (settings.styleId === 'precision-analog') {
    return (
      <div
        className={`w-full max-w-5xl mx-auto px-4 sm:px-8 py-20 flex flex-col items-center justify-center gap-6 ${driftClass}`}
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

  // 4. RETRO NIXIE & VFD TUBE CLOCK
  if (settings.styleId === 'nixie-vfd') {
    const isVfd = settings.nixieVariant === 'vfd' && !isRed;
    const tubeColor = isRed ? '#ef4444' : isVfd ? '#5eead4' : '#ff9429';
    const tubeGlow = isRed
      ? '0 0 24px rgba(239,68,68,0.55), 0 0 8px rgba(239,68,68,0.85)'
      : isVfd
      ? '0 0 22px rgba(94,234,212,0.45), 0 0 8px rgba(45,212,191,0.8)'
      : '0 0 26px rgba(255,140,36,0.65), 0 0 10px rgba(255,179,71,0.85)';

    const NixieTube = ({ digit }: { digit: string }) => (
      <div className="relative flex flex-col items-center">
        <div
          className="relative w-14 h-24 sm:w-24 sm:h-40 md:w-28 md:h-44 rounded-t-full rounded-b-xl border border-white/15 bg-gradient-to-b from-white/[0.07] via-black/70 to-black/90 flex items-center justify-center shadow-2xl overflow-hidden"
          style={{
            boxShadow: `inset 0 2px 18px rgba(255,255,255,0.08), 0 14px 32px rgba(0,0,0,0.6)`,
          }}
        >
          {/* Subtle cathode mesh overlay */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)',
              backgroundSize: '6px 6px',
            }}
            aria-hidden="true"
          />
          <span
            className="font-mono-tabular font-normal select-none leading-none relative z-10"
            style={{
              fontSize: 'clamp(2.75rem, 7vw, 5.75rem)',
              color: tubeColor,
              textShadow: tubeGlow,
            }}
          >
            {digit}
          </span>
          {/* Glass specular reflection */}
          <div
            className="absolute top-3 left-2.5 w-2 h-14 sm:h-24 rounded-full bg-white/10 blur-[1px] pointer-events-none"
            aria-hidden="true"
          />
        </div>
        {/* Bakelite / Metallic Tube Socket */}
        <div className="w-12 sm:w-20 md:w-24 h-3 rounded-b-md bg-zinc-800 border-x border-b border-white/15" />
      </div>
    );

    return (
      <div
        className={`w-full max-w-5xl mx-auto px-4 sm:px-8 py-20 flex flex-col items-center justify-center gap-7 ${driftClass}`}
        data-testid="style-nixie-vfd"
      >
        <div className="flex items-center gap-3 flex-wrap justify-center">
          <span className={`text-sm font-medium ${secondaryTextClass}`}>
            {parts.dayName} · {parts.fullDate}
          </span>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/50 border border-white/12">
            <button
              type="button"
              onClick={() => onUpdateSettings({ nixieVariant: 'amber' })}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                settings.nixieVariant === 'amber' ? 'bg-amber-500/25 text-amber-200' : 'text-white/60 hover:text-white'
              }`}
            >
              Amber Nixie
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ nixieVariant: 'vfd' })}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                settings.nixieVariant === 'vfd' ? 'bg-teal-400/25 text-teal-200' : 'text-white/60 hover:text-white'
              }`}
            >
              Cyan VFD
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5 sm:gap-3 flex-wrap">
          <NixieTube digit={parts.hours[0]} />
          <NixieTube digit={parts.hours[1]} />
          <div className="flex flex-col gap-3 px-1">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tubeColor, boxShadow: tubeGlow }} />
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tubeColor, boxShadow: tubeGlow }} />
          </div>
          <NixieTube digit={parts.minutes[0]} />
          <NixieTube digit={parts.minutes[1]} />
          {settings.showSeconds && (
            <>
              <div className="hidden sm:flex flex-col gap-3 px-1">
                <span className="w-2 h-2 rounded-full opacity-75" style={{ backgroundColor: tubeColor }} />
                <span className="w-2 h-2 rounded-full opacity-75" style={{ backgroundColor: tubeColor }} />
              </div>
              <NixieTube digit={parts.seconds[0]} />
              <NixieTube digit={parts.seconds[1]} />
            </>
          )}
        </div>

        <MediaPlayerWidget media={media} accent={accent} variant="compact" nightRedShift={isRed} />
      </div>
    );
  }

  // 5. MINIMALIST PHOTO FRAME SLIDESHOW
  if (settings.styleId === 'photo-frame') {
    const activePhoto = photos[photoIndex % photos.length] ?? photos[0];
    return (
      <div
        className={`w-full max-w-5xl mx-auto px-4 sm:px-8 py-20 flex flex-col items-center justify-center gap-5 ${driftClass}`}
        data-testid="style-photo-frame"
      >
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => onAddPhotos(e.target.files)}
          aria-label="Upload photos to Photo Frame slideshow"
        />

        <div className="relative w-full aspect-[16/10] max-h-[540px] rounded-3xl overflow-hidden border border-white/15 bg-black/60 shadow-2xl">
          {activePhoto && (
            <img
              key={activePhoto.id}
              src={activePhoto.url}
              alt={activePhoto.caption}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover animate-ken-burns"
              style={{ animationDuration: `${Math.max(12, settings.photoIntervalSec * 2)}s` }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/35 pointer-events-none" />

          {/* Corner Clock Overlay */}
          <div className="absolute bottom-5 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div
                className={`${fontClass} tabular-nums text-4xl sm:text-6xl font-bold leading-none ${primaryTextClass}`}
              >
                {parts.hours}:{parts.minutes}
                {parts.period && (
                  <span className="text-lg sm:text-2xl ml-2 font-medium text-white/75">{parts.period}</span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-white/80 mt-1.5">
                {parts.shortDate} · {weather.city} {convertTemperature(weather.tempC, settings.tempUnit)}°
                {settings.tempUnit}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangePhotoIndex((photoIndex - 1 + photos.length) % photos.length)
                }
                aria-label="Previous photo"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/75 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onChangePhotoIndex((photoIndex + 1) % photos.length)}
                aria-label="Next photo"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/75 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-xl bg-black/55 backdrop-blur-md border border-white/15 text-xs font-medium text-white flex items-center gap-1.5 hover:bg-black/75 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" style={{ color: activeAccent }} />
                <span>Add Photos</span>
              </button>
            </div>
          </div>

          {activePhoto && (
            <div className="absolute top-4 left-5 text-xs text-white/75 bg-black/45 backdrop-blur-md px-3 py-1 rounded-lg border border-white/10">
              {activePhoto.caption} · {photoIndex + 1}/{photos.length}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 6. CINEMA MEDIA STAGE
  if (settings.styleId === 'cinema-media') {
    return (
      <div
        className={`w-full max-w-4xl mx-auto px-4 sm:px-8 py-20 flex flex-col items-center justify-center gap-6 ${driftClass}`}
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

  // 7. STUDIO BENTO HUD
  if (settings.styleId === 'bento-hud') {
    return (
      <div
        className={`w-full max-w-6xl mx-auto px-4 sm:px-8 py-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 ${driftClass}`}
        data-testid="style-bento-hud"
      >
        <div className="lg:col-span-7 rounded-3xl bg-black/45 backdrop-blur-xl border border-white/12 p-6 sm:p-8 flex flex-col justify-between shadow-2xl">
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

        <div className="lg:col-span-5">
          <FocusTimerWidget accent={accent} nightRedShift={isRed} />
        </div>

        <div className="lg:col-span-7">
          <MediaPlayerWidget media={media} accent={accent} variant="panel" nightRedShift={isRed} />
        </div>

        <div className="lg:col-span-5">
          <WorldClockWidget now={now} use24Hour={settings.use24Hour} />
        </div>
      </div>
    );
  }

  // 8. NIGHTSTAND OLED RED MODE
  return (
    <div
      className={`w-full max-w-4xl mx-auto px-4 sm:px-8 py-20 flex flex-col items-center justify-center text-center gap-6 ${driftClass}`}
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
