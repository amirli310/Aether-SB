import { useCallback, useEffect, useRef, useState } from 'react';
import { ClockFaces } from './components/ClockFaces';
import { ControlDock } from './components/ControlDock';
import { CustomizerDrawer } from './components/CustomizerDrawer';
import { LiveWallpaperCanvas } from './components/LiveWallpaperCanvas';
import { useMediaController } from './hooks/useMediaController';
import { StandbySettings } from './types/standby';
import {
  ACCENT_THEMES,
  LIVE_WALLPAPERS,
  loadStandbySettings,
  saveStandbySettings,
  STANDBY_STYLES,
} from './utils/standbyPresets';

export default function App() {
  const [settings, setSettings] = useState<StandbySettings>(() => loadStandbySettings());
  const [now, setNow] = useState<Date>(() => new Date());
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dockVisible, setDockVisible] = useState(true);
  const idleTimerRef = useRef<number | null>(null);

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

  // High-precision clock tick (smooth sweep for analog dial, 1s otherwise)
  useEffect(() => {
    const intervalMs = settings.styleId === 'precision-analog' ? 80 : 1000;
    const id = window.setInterval(() => {
      setNow(new Date());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [settings.styleId]);

  // Idle auto-hide behavior when enabled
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

  // Track Fullscreen API state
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

  // Keyboard shortcuts when not typing in inputs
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
      } else if (e.key === 's' || e.key === 'S') {
        const idx = STANDBY_STYLES.findIndex((s) => s.id === settings.styleId);
        const next = STANDBY_STYLES[(idx + 1) % STANDBY_STYLES.length];
        updateSettings({ styleId: next.id });
      } else if (e.key === 'w' || e.key === 'W') {
        const idx = LIVE_WALLPAPERS.findIndex((w) => w.id === settings.wallpaperId);
        const next = LIVE_WALLPAPERS[(idx + 1) % LIVE_WALLPAPERS.length];
        updateSettings({ wallpaperId: next.id });
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'Escape') {
        setCustomizerOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [media, settings.nightRedShift, settings.styleId, settings.wallpaperId, toggleFullscreen, updateSettings]);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-black text-white"
      onMouseMove={bumpActivity}
      onTouchStart={bumpActivity}
      onClick={bumpActivity}
      data-standby-style={settings.styleId}
      data-wallpaper={settings.wallpaperId}
    >
      {/* Hidden Audio element for local audio files */}
      <audio ref={media.audioRef} className="hidden" />

      {/* Live Procedural & Motion Wallpapers */}
      <LiveWallpaperCanvas
        wallpaperId={settings.wallpaperId}
        styleId={settings.styleId}
        accent={accent}
        speed={settings.wallpaperSpeed}
        blurPx={settings.wallpaperBlur}
        dimLevel={settings.dimLevel}
        nightRedShift={settings.nightRedShift}
        audioEnergyRef={media.audioEnergyRef}
      />

      {/* Ambient Control Dock */}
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

      {/* Main Centered StandBy Stage */}
      <main className="relative z-10 w-full h-full overflow-y-auto standby-scroll flex items-center justify-center">
        <ClockFaces
          now={now}
          settings={settings}
          onUpdateSettings={updateSettings}
          accent={accent}
          media={media}
        />
      </main>

      {/* Studio Customizer Drawer */}
      <CustomizerDrawer
        open={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        accent={accent}
        media={media}
      />
    </div>
  );
}
