import {
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { MediaControllerState } from '../hooks/useMediaController';
import {
  AccentTheme,
  LiveWallpaperId,
  StandbySettings,
  StandbyStyleId,
} from '../types/standby';
import { LIVE_WALLPAPERS, STANDBY_STYLES } from '../utils/standbyPresets';

interface ControlDockProps {
  settings: StandbySettings;
  onUpdateSettings: (patch: Partial<StandbySettings>) => void;
  onOpenCustomizer: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  media: MediaControllerState;
  accent: AccentTheme;
  dockVisible: boolean;
}

export function ControlDock({
  settings,
  onUpdateSettings,
  onOpenCustomizer,
  isFullscreen,
  onToggleFullscreen,
  media,
  accent,
  dockVisible,
}: ControlDockProps) {
  const activeStyle = STANDBY_STYLES.find((s) => s.id === settings.styleId) ?? STANDBY_STYLES[0];
  const activeWallpaper =
    LIVE_WALLPAPERS.find((w) => w.id === settings.wallpaperId) ?? LIVE_WALLPAPERS[0];

  const cycleWallpaper = () => {
    const idx = LIVE_WALLPAPERS.findIndex((w) => w.id === settings.wallpaperId);
    const next = LIVE_WALLPAPERS[(idx + 1) % LIVE_WALLPAPERS.length];
    onUpdateSettings({ wallpaperId: next.id as LiveWallpaperId });
  };

  const selectStyle = (id: StandbyStyleId) => {
    onUpdateSettings({ styleId: id });
  };

  return (
    <>
      {/* Subtle Top Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-30 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 transition-opacity duration-300 ${
          dockVisible ? 'opacity-100' : 'opacity-0 pointer-events-none focus-within:opacity-100 focus-within:pointer-events-auto'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-sm sm:text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            Aether StandBy
          </span>
          <span className="hidden sm:inline text-xs text-white/50 truncate">
            {activeStyle.name} · {activeWallpaper.name}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onUpdateSettings({ nightRedShift: !settings.nightRedShift })}
            aria-label={settings.nightRedShift ? 'Disable Night Red Mode' : 'Enable Night Red Mode'}
            aria-pressed={settings.nightRedShift}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              settings.nightRedShift
                ? 'bg-red-500/25 border-red-400/40 text-red-200'
                : 'bg-black/45 border-white/12 text-white/80 hover:text-white hover:bg-black/65 backdrop-blur-xl'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Night Red</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-black/45 border border-white/12 text-white/80 hover:text-white hover:bg-black/65 backdrop-blur-xl flex items-center justify-center transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenCustomizer}
            aria-label="Customize styles and wallpapers"
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-black flex items-center gap-1.5 shadow-lg transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: settings.nightRedShift ? '#ef4444' : accent.primary }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Customize</span>
          </button>
        </div>
      </header>

      {/* Bottom Quick Style & Wallpaper Switcher */}
      <nav
        aria-label="StandBy quick style switcher"
        className={`fixed bottom-4 inset-x-0 z-30 px-4 flex justify-center transition-all duration-300 ${
          dockVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-2 pointer-events-none focus-within:opacity-100 focus-within:translate-y-0 focus-within:pointer-events-auto'
        }`}
      >
        {/* Mobile compact non-clipped dock */}
        <div className="flex sm:hidden items-center justify-between gap-2 w-full max-w-sm p-1.5 rounded-2xl bg-black/65 backdrop-blur-xl border border-white/14 shadow-2xl">
          <button
            type="button"
            onClick={() => {
              const idx = STANDBY_STYLES.findIndex((s) => s.id === settings.styleId);
              const next = STANDBY_STYLES[(idx + 1) % STANDBY_STYLES.length];
              selectStyle(next.id);
            }}
            aria-label="Switch StandBy style"
            className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-white/14 text-xs font-medium text-white flex items-center gap-1.5 truncate cursor-pointer"
          >
            <span className="truncate">{activeStyle.name}</span>
          </button>

          <button
            type="button"
            onClick={cycleWallpaper}
            aria-label="Next live wallpaper"
            className="min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-medium text-white/85 hover:bg-white/10 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" style={{ color: accent.primary }} />
            <span>{activeWallpaper.name}</span>
          </button>

          <button
            type="button"
            onClick={media.togglePlay}
            aria-label={media.isPlaying ? 'Pause ambient music' : 'Play ambient music'}
            className="min-w-[42px] min-h-[42px] rounded-xl bg-white/12 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            {media.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
        </div>

        {/* Desktop & Tablet full style switcher */}
        <div className="hidden sm:flex max-w-full items-center gap-1.5 p-1.5 rounded-2xl bg-black/55 backdrop-blur-xl border border-white/14 shadow-2xl overflow-x-auto standby-scroll">
          {STANDBY_STYLES.map((style) => {
            const active = style.id === settings.styleId;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => selectStyle(style.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-white/20 text-white' : 'text-white/65 hover:text-white hover:bg-white/8'
                }`}
              >
                {style.name}
              </button>
            );
          })}

          <div className="w-[1px] h-5 bg-white/15 mx-1 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={cycleWallpaper}
            aria-label="Next live wallpaper"
            className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" style={{ color: accent.primary }} />
            <span>{activeWallpaper.name}</span>
          </button>

          <button
            type="button"
            onClick={media.togglePlay}
            aria-label={media.isPlaying ? 'Pause ambient music' : 'Play ambient music'}
            className="min-w-[38px] min-h-[38px] rounded-xl bg-white/10 hover:bg-white/18 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            {media.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>
        </div>
      </nav>
    </>
  );
}
