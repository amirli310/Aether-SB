import { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing } from 'lucide-react';
import { ambientSynth } from './audio/ambientSynthEngine';
import { ClockFaces } from './components/ClockFaces';
import { ControlDock } from './components/ControlDock';
import { CustomizerDrawer } from './components/CustomizerDrawer';
import { LiveWallpaperCanvas } from './components/LiveWallpaperCanvas';
import { fetchOpenMeteoWeather } from './components/Widgets';
import { useMediaController } from './hooks/useMediaController';
import {
  AgendaItem,
  AmbientLayerId,
  AmbientMixerLevels,
  PhotoFrameItem,
  StandbyAlarm,
  StandbyProfile,
  StandbySettings,
  WeatherPreset,
} from './types/standby';
import {
  ACCENT_THEMES,
  DEFAULT_MIXER_LEVELS,
  DEFAULT_PHOTOS,
  LIVE_WALLPAPERS,
  loadAgenda,
  loadAlarms,
  loadCustomProfiles,
  loadStandbySettings,
  saveAgenda,
  saveAlarms,
  saveCustomProfiles,
  saveStandbySettings,
  STANDBY_STYLES,
} from './utils/standbyPresets';
import { detectHorizontalSwipe, formatAlarmTime, getSecondsUntilAlarm } from './utils/timeFormatting';

export default function App() {
  const [settings, setSettings] = useState<StandbySettings>(() => loadStandbySettings());
  const [now, setNow] = useState<Date>(() => new Date());
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dockVisible, setDockVisible] = useState(true);

  const [alarms, setAlarms] = useState<StandbyAlarm[]>(() => loadAlarms());
  const [ringingAlarm, setRingingAlarm] = useState<StandbyAlarm | null>(null);
  const lastFiredMinuteKeyRef = useRef<string>('');

  const [agenda, setAgenda] = useState<AgendaItem[]>(() => loadAgenda());
  const [mixerLevels, setMixerLevels] = useState<AmbientMixerLevels>(DEFAULT_MIXER_LEVELS);
  const [customProfiles, setCustomProfiles] = useState<StandbyProfile[]>(() => loadCustomProfiles());

  const [liveWeather, setLiveWeather] = useState<WeatherPreset | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const [photos, setPhotos] = useState<PhotoFrameItem[]>(DEFAULT_PHOTOS);
  const [photoIndex, setPhotoIndex] = useState(0);

  const idleTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const media = useMediaController(settings.audioReactive);

  const accent =
    ACCENT_THEMES.find((a) => a.id === settings.accentId) ?? ACCENT_THEMES[0];

  const updateSettings = useCallback((patch: Partial<StandbySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveStandbySettings(next);
      return next;
    });
  }, []);

  const handleChangeAlarms = useCallback((nextAlarms: StandbyAlarm[]) => {
    setAlarms(nextAlarms);
    saveAlarms(nextAlarms);
  }, []);

  const handleChangeAgenda = useCallback((nextAgenda: AgendaItem[]) => {
    setAgenda(nextAgenda);
    saveAgenda(nextAgenda);
  }, []);

  const handleChangeMixerLevel = useCallback((id: AmbientLayerId, level: number) => {
    ambientSynth.setLayerLevel(id, level);
    setMixerLevels((prev) => ({ ...prev, [id]: level }));
  }, []);

  const handleResetMixer = useCallback(() => {
    ambientSynth.setAllMixerLevels(DEFAULT_MIXER_LEVELS);
    setMixerLevels(DEFAULT_MIXER_LEVELS);
  }, []);

  const handleApplyProfile = useCallback(
    (profile: StandbyProfile) => {
      updateSettings(profile.patch);
      if (profile.mixer) {
        const merged = { ...DEFAULT_MIXER_LEVELS, ...profile.mixer };
        ambientSynth.setAllMixerLevels(merged);
        setMixerLevels(merged);
      }
    },
    [updateSettings]
  );

  const handleSaveCustomProfile = useCallback(
    (name: string) => {
      const newProf: StandbyProfile = {
        id: `custom-${Date.now()}`,
        name,
        description: `${STANDBY_STYLES.find((s) => s.id === settings.styleId)?.name ?? 'Custom'} · ${
          LIVE_WALLPAPERS.find((w) => w.id === settings.wallpaperId)?.name ?? 'Live'
        }`,
        patch: {
          styleId: settings.styleId,
          wallpaperId: settings.wallpaperId === 'custom-video' ? 'aurora-silk' : settings.wallpaperId,
          accentId: settings.accentId,
          nightRedShift: settings.nightRedShift,
          dimLevel: settings.dimLevel,
          activeWidgetRight: settings.activeWidgetRight,
          clockFont: settings.clockFont,
        },
        mixer: { ...mixerLevels },
      };
      const updated = [...customProfiles, newProf];
      setCustomProfiles(updated);
      saveCustomProfiles(updated);
    },
    [customProfiles, mixerLevels, settings]
  );

  const handleDeleteCustomProfile = useCallback(
    (id: string) => {
      const updated = customProfiles.filter((p) => p.id !== id);
      setCustomProfiles(updated);
      saveCustomProfiles(updated);
    },
    [customProfiles]
  );

  const handleUploadVideoWallpaper = useCallback(
    (file: File | null) => {
      if (!file) return;
      if (settings.customVideoUrl) {
        URL.revokeObjectURL(settings.customVideoUrl);
      }
      const url = URL.createObjectURL(file);
      updateSettings({
        wallpaperId: 'custom-video',
        customVideoUrl: url,
        customVideoName: file.name,
      });
    },
    [settings.customVideoUrl, updateSettings]
  );

  const handleAddPhotos = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const newItems: PhotoFrameItem[] = Array.from(files).map((file, i) => ({
        id: `user-photo-${Date.now()}-${i}`,
        url: URL.createObjectURL(file),
        caption: file.name.replace(/\.[^/.]+$/, ''),
        isLocal: true,
      }));
      setPhotos((prev) => {
        const next = [...prev, ...newItems];
        setPhotoIndex(prev.length);
        return next;
      });
    },
    []
  );

  const handleRequestLiveWeather = useCallback(async () => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const live = await fetchOpenMeteoWeather();
      setLiveWeather(live);
      updateSettings({ selectedWeatherCityId: live.id });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch local weather.';
      setWeatherError(msg);
    } finally {
      setWeatherLoading(false);
    }
  }, [updateSettings]);

  // High-precision clock tick
  useEffect(() => {
    const intervalMs = settings.styleId === 'precision-analog' ? 80 : 1000;
    const id = window.setInterval(() => {
      setNow(new Date());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [settings.styleId]);

  // Alarm check & gradual wake brightening
  const enabledAlarms = alarms.filter((a) => a.enabled);
  let effectiveDimLevel = settings.dimLevel;
  for (const a of enabledAlarms) {
    if (a.gradualWake) {
      const secLeft = getSecondsUntilAlarm(a, now);
      if (secLeft > 0 && secLeft <= 60) {
        effectiveDimLevel = settings.dimLevel * (secLeft / 60);
      }
    }
  }

  useEffect(() => {
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${h}-${m}`;

    if (s <= 2 && lastFiredMinuteKeyRef.current !== minuteKey) {
      const match = alarms.find((a) => a.enabled && a.hour24 === h && a.minute === m);
      if (match) {
        lastFiredMinuteKeyRef.current = minuteKey;
        setRingingAlarm(match);
        ambientSynth.playAlarmChime();
      }
    }
  }, [now, alarms]);

  // Idle auto-hide behavior
  const bumpActivity = useCallback(() => {
    setDockVisible(true);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (settings.autoHideDock && !customizerOpen) {
      idleTimerRef.current = window.setTimeout(() => {
        setDockVisible(false);
      }, 4500);
    }
  }, [settings.autoHideDock, customizerOpen]);

  useEffect(() => {
    bumpActivity();
    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, [bumpActivity]);

  // Fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        media.togglePlay();
      } else if (e.key === 'c' || e.key === 'C') {
        setCustomizerOpen((o) => !o);
      } else if (e.key === 'n' || e.key === 'N') {
        updateSettings({ nightRedShift: !settings.nightRedShift });
      } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowRight') {
        const idx = STANDBY_STYLES.findIndex((s) => s.id === settings.styleId);
        const next = STANDBY_STYLES[(idx + 1) % STANDBY_STYLES.length];
        updateSettings({ styleId: next.id });
      } else if (e.key === 'ArrowLeft') {
        const idx = STANDBY_STYLES.findIndex((s) => s.id === settings.styleId);
        const prev = STANDBY_STYLES[(idx - 1 + STANDBY_STYLES.length) % STANDBY_STYLES.length];
        updateSettings({ styleId: prev.id });
      } else if (e.key === 'w' || e.key === 'W') {
        const idx = LIVE_WALLPAPERS.findIndex((w) => w.id === settings.wallpaperId);
        const next = LIVE_WALLPAPERS[(idx + 1) % LIVE_WALLPAPERS.length];
        updateSettings({ wallpaperId: next.id });
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'Escape') {
        setCustomizerOpen(false);
        setRingingAlarm(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [media, settings.nightRedShift, settings.styleId, settings.wallpaperId, toggleFullscreen, updateSettings]);

  // Swipe left/right gesture on stage (ignoring inputs/sliders/buttons)
  const onPointerDownStage = (e: React.PointerEvent<HTMLElement>) => {
    if (!settings.swipeGesturesEnabled) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, button, select')) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUpStage = (e: React.PointerEvent<HTMLElement>) => {
    if (!settings.swipeGesturesEnabled || !pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    pointerStartRef.current = null;
    const dir = detectHorizontalSwipe(dx, dy, 75);
    if (!dir) return;
    const idx = STANDBY_STYLES.findIndex((s) => s.id === settings.styleId);
    const nextIdx =
      dir === 'left'
        ? (idx + 1) % STANDBY_STYLES.length
        : (idx - 1 + STANDBY_STYLES.length) % STANDBY_STYLES.length;
    updateSettings({ styleId: STANDBY_STYLES[nextIdx].id });
  };

  const snoozeRingingAlarm = () => {
    if (!ringingAlarm) return;
    const snoozeDate = new Date(now.getTime() + 5 * 60 * 1000);
    handleChangeAlarms(
      alarms.map((a) =>
        a.id === ringingAlarm.id
          ? { ...a, hour24: snoozeDate.getHours(), minute: snoozeDate.getMinutes() }
          : a
      )
    );
    setRingingAlarm(null);
  };

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-black text-white"
      onMouseMove={bumpActivity}
      onTouchStart={bumpActivity}
      onClick={bumpActivity}
      data-standby-style={settings.styleId}
      data-wallpaper={settings.wallpaperId}
    >
      <audio ref={media.audioRef} className="hidden" />

      <LiveWallpaperCanvas
        wallpaperId={settings.wallpaperId}
        styleId={settings.styleId}
        accent={accent}
        speed={settings.wallpaperSpeed}
        blurPx={settings.wallpaperBlur}
        dimLevel={effectiveDimLevel}
        nightRedShift={settings.nightRedShift}
        audioEnergyRef={media.audioEnergyRef}
        customVideoUrl={settings.customVideoUrl}
      />

      <ControlDock
        settings={settings}
        onUpdateSettings={updateSettings}
        onOpenCustomizer={() => setCustomizerOpen(true)}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        media={media}
        accent={accent}
        dockVisible={dockVisible || customizerOpen}
      />

      {/* Ringing Alarm Banner */}
      {ringingAlarm && (
        <div
          role="alertdialog"
          aria-label="Alarm ringing"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md rounded-2xl bg-zinc-900/95 border border-white/20 p-4 shadow-2xl flex items-center justify-between gap-4 backdrop-blur-xl"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-black shrink-0"
              style={{ backgroundColor: accent.primary }}
            >
              <BellRing className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{ringingAlarm.label}</p>
              <p className="text-xs font-mono-tabular text-white/65">
                {formatAlarmTime(ringingAlarm.hour24, ringingAlarm.minute, settings.use24Hour)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={snoozeRingingAlarm}
              className="min-h-[38px] px-3 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
            >
              Snooze 5m
            </button>
            <button
              type="button"
              onClick={() => setRingingAlarm(null)}
              className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-black cursor-pointer"
              style={{ backgroundColor: accent.primary }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main
        className="relative z-10 w-full h-full overflow-y-auto standby-scroll flex items-center justify-center"
        onPointerDown={onPointerDownStage}
        onPointerUp={onPointerUpStage}
      >
        <ClockFaces
          now={now}
          settings={settings}
          onUpdateSettings={updateSettings}
          accent={accent}
          media={media}
          alarms={alarms}
          onChangeAlarms={handleChangeAlarms}
          agenda={agenda}
          onChangeAgenda={handleChangeAgenda}
          mixerLevels={mixerLevels}
          onChangeMixerLevel={handleChangeMixerLevel}
          onResetMixer={handleResetMixer}
          liveWeather={liveWeather}
          onRequestLiveWeather={handleRequestLiveWeather}
          weatherLoading={weatherLoading}
          weatherError={weatherError}
          photos={photos}
          photoIndex={photoIndex}
          onChangePhotoIndex={setPhotoIndex}
          onAddPhotos={handleAddPhotos}
        />
      </main>

      <CustomizerDrawer
        open={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        accent={accent}
        media={media}
        mixerLevels={mixerLevels}
        onChangeMixerLevel={handleChangeMixerLevel}
        onResetMixer={handleResetMixer}
        customProfiles={customProfiles}
        onApplyProfile={handleApplyProfile}
        onSaveCustomProfile={handleSaveCustomProfile}
        onDeleteCustomProfile={handleDeleteCustomProfile}
        onUploadVideoWallpaper={handleUploadVideoWallpaper}
      />
    </div>
  );
}
