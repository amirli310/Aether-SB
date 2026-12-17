import { useRef, useState } from 'react';
import { Check, RotateCcw, Upload, X } from 'lucide-react';
import { MediaControllerState } from '../hooks/useMediaController';
import {
  AccentTheme,
  AccentThemeId,
  ClockFontStyle,
  StandbySettings,
  WidgetSlotId,
} from '../types/standby';
import {
  ACCENT_THEMES,
  DEFAULT_SETTINGS,
  LIVE_WALLPAPERS,
  STANDBY_STYLES,
} from '../utils/standbyPresets';

interface CustomizerDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: StandbySettings;
  onUpdateSettings: (patch: Partial<StandbySettings>) => void;
  accent: AccentTheme;
  media: MediaControllerState;
}

type DrawerTab = 'styles' | 'wallpapers' | 'media' | 'clock';

export function CustomizerDrawer({
  open,
  onClose,
  settings,
  onUpdateSettings,
  accent,
  media,
}: CustomizerDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>('styles');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="StandBy Studio Customizer"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <aside className="relative z-10 w-full max-w-md h-full bg-zinc-950/92 backdrop-blur-2xl border-l border-white/12 flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Studio Customizer</h2>
            <p className="text-xs text-white/55">Configure StandBy layout, live wallpaper & audio</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customizer"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/8 hover:bg-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white/6 border border-white/10">
            {(
              [
                { id: 'styles', label: 'Styles' },
                { id: 'wallpapers', label: 'Wallpapers' },
                { id: 'media', label: 'Media' },
                { id: 'clock', label: 'Clock' },
              ] as { id: DrawerTab; label: string }[]
            ).map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`min-h-[38px] rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-white text-black font-semibold' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 overflow-y-auto standby-scroll px-6 py-5 space-y-6">
          {activeTab === 'styles' && (
            <>
              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-white/60">StandBy Screen Styles</h3>
                <div className="space-y-2.5">
                  {STANDBY_STYLES.map((style) => {
                    const active = settings.styleId === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => onUpdateSettings({ styleId: style.id })}
                        className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                          active
                            ? 'bg-white/14 border-white/35'
                            : 'bg-white/5 border-white/10 hover:bg-white/8'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-white">
                            {style.name}
                          </span>
                          <span className="text-xs text-white/55">{style.badge}</span>
                        </div>
                        <p className="text-xs text-white/60 mt-1 leading-relaxed">{style.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-white/60">Accent Color</h3>
                <div className="grid grid-cols-3 gap-2">
                  {ACCENT_THEMES.map((theme) => {
                    const active = settings.accentId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => onUpdateSettings({ accentId: theme.id as AccentThemeId })}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer ${
                          active ? 'bg-white/15 border-white/40 text-white' : 'bg-white/5 border-white/10 text-white/75 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: theme.primary }}
                        />
                        <span className="truncate">{theme.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {activeTab === 'wallpapers' && (
            <>
              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-white/60">Live & Motion Wallpapers</h3>
                <div className="grid grid-cols-1 gap-2.5">
                  {LIVE_WALLPAPERS.map((wp) => {
                    const active = settings.wallpaperId === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => onUpdateSettings({ wallpaperId: wp.id })}
                        className={`w-full text-left p-3.5 rounded-2xl border flex items-center gap-3.5 transition-all cursor-pointer ${
                          active
                            ? 'bg-white/14 border-white/35'
                            : 'bg-white/5 border-white/10 hover:bg-white/8'
                        }`}
                      >
                        {/* Live Swatch Preview */}
                        <div
                          className="w-14 h-12 rounded-xl overflow-hidden shrink-0 border border-white/15"
                          style={
                            wp.imagePath
                              ? undefined
                              : {
                                  background: `linear-gradient(135deg, ${wp.palette[0]} 0%, ${wp.palette[1]} 55%, ${wp.palette[2]} 100%)`,
                                }
                          }
                        >
                          {wp.imagePath && (
                            <img
                              src={wp.imagePath}
                              alt={wp.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-white truncate">{wp.name}</span>
                            {active && <Check className="w-4 h-4 shrink-0" style={{ color: accent.primary }} />}
                          </div>
                          <p className="text-xs text-white/55 truncate mt-0.5">
                            {wp.category} · {wp.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-4 pt-2 border-t border-white/10">
                <h3 className="text-xs font-semibold text-white/60">Atmosphere Tuning</h3>

                <label className="block space-y-2">
                  <div className="flex justify-between text-xs text-white/75">
                    <span>Motion Speed</span>
                    <span className="font-mono-tabular">{settings.wallpaperSpeed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={2}
                    step={0.25}
                    value={settings.wallpaperSpeed}
                    onChange={(e) => onUpdateSettings({ wallpaperSpeed: Number(e.target.value) })}
                    className="standby-slider w-full"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex justify-between text-xs text-white/75">
                    <span>Backdrop Blur</span>
                    <span className="font-mono-tabular">{settings.wallpaperBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    step={2}
                    value={settings.wallpaperBlur}
                    onChange={(e) => onUpdateSettings({ wallpaperBlur: Number(e.target.value) })}
                    className="standby-slider w-full"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex justify-between text-xs text-white/75">
                    <span>Ambient Dimmer</span>
                    <span className="font-mono-tabular">{Math.round(settings.dimLevel * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.75}
                    step={0.05}
                    value={settings.dimLevel}
                    onChange={(e) => onUpdateSettings({ dimLevel: Number(e.target.value) })}
                    className="standby-slider w-full"
                  />
                </label>

                <label className="flex items-center justify-between py-2 cursor-pointer">
                  <span className="text-sm text-white/85">Audio-Reactive Wallpaper</span>
                  <input
                    type="checkbox"
                    checked={settings.audioReactive}
                    onChange={(e) => onUpdateSettings({ audioReactive: e.target.checked })}
                    className="w-4 h-4 accent-white"
                  />
                </label>
              </section>
            </>
          )}

          {activeTab === 'media' && (
            <section className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,video/*"
                multiple
                className="hidden"
                onChange={(e) => media.addLocalFiles(e.target.files)}
              />

              <div className="p-4 rounded-2xl bg-white/6 border border-white/10 space-y-3">
                <h3 className="text-sm font-semibold text-white">Local Audio & Video Files</h3>
                <p className="text-xs text-white/60 leading-relaxed">
                  Import MP3, WAV, M4A, MP4, or WebM media from your device to play directly inside the StandBy media stage.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[44px] rounded-xl text-sm font-semibold text-black flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: accent.primary }}
                >
                  <Upload className="w-4 h-4" />
                  <span>Select Audio / Video Files</span>
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-white/60">Active Playlist</h3>
                {media.tracks.map((track, idx) => {
                  const active = idx === media.currentIndex;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => media.playTrackAt(idx)}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                        active ? 'bg-white/14 border-white/35' : 'bg-white/5 border-white/10 hover:bg-white/8'
                      }`}
                    >
                      <img
                        src={track.coverUrl}
                        alt={track.title}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate">{track.title}</p>
                        <p className="text-xs text-white/55 truncate">
                          {track.artist} · {track.mood}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'clock' && (
            <section className="space-y-5">
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-white/60">Clock Typography</h3>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'geometric', label: 'Geometric' },
                      { id: 'editorial', label: 'Editorial' },
                      { id: 'mono', label: 'Chrono' },
                    ] as { id: ClockFontStyle; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onUpdateSettings({ clockFont: f.id })}
                      className={`min-h-[44px] rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                        settings.clockFont === f.id
                          ? 'bg-white/15 border-white/40 text-white'
                          : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-white/60">Split View Default Widget</h3>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'media', label: 'Media Player' },
                      { id: 'focus-timer', label: 'Focus Timer' },
                      { id: 'weather', label: 'Weather' },
                      { id: 'world-clock', label: 'World Clocks' },
                      { id: 'quick-note', label: 'Desk Note' },
                    ] as { id: WidgetSlotId; label: string }[]
                  ).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onUpdateSettings({ activeWidgetRight: w.id })}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                        settings.activeWidgetRight === w.id
                          ? 'bg-white/15 border-white/40 text-white'
                          : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-white/10">
                <label className="flex items-center justify-between py-1.5 cursor-pointer">
                  <span className="text-sm text-white/85">24-Hour Time</span>
                  <input
                    type="checkbox"
                    checked={settings.use24Hour}
                    onChange={(e) => onUpdateSettings({ use24Hour: e.target.checked })}
                    className="w-4 h-4 accent-white"
                  />
                </label>

                <label className="flex items-center justify-between py-1.5 cursor-pointer">
                  <span className="text-sm text-white/85">Show Seconds</span>
                  <input
                    type="checkbox"
                    checked={settings.showSeconds}
                    onChange={(e) => onUpdateSettings({ showSeconds: e.target.checked })}
                    className="w-4 h-4 accent-white"
                  />
                </label>

                <label className="flex items-center justify-between py-1.5 cursor-pointer">
                  <span className="text-sm text-white/85">Night Red-Shift Tint</span>
                  <input
                    type="checkbox"
                    checked={settings.nightRedShift}
                    onChange={(e) => onUpdateSettings({ nightRedShift: e.target.checked })}
                    className="w-4 h-4 accent-white"
                  />
                </label>

                <label className="flex items-center justify-between py-1.5 cursor-pointer">
                  <span className="text-sm text-white/85">OLED Burn-In Pixel Drift</span>
                  <input
                    type="checkbox"
                    checked={settings.oledPixelShift}
                    onChange={(e) => onUpdateSettings({ oledPixelShift: e.target.checked })}
                    className="w-4 h-4 accent-white"
                  />
                </label>

                <label className="flex items-center justify-between py-1.5 cursor-pointer">
                  <span className="text-sm text-white/85">Auto-Hide Controls After Idle</span>
                  <input
                    type="checkbox"
                    checked={settings.autoHideDock}
                    onChange={(e) => onUpdateSettings({ autoHideDock: e.target.checked })}
                    className="w-4 h-4 accent-white"
                  />
                </label>
              </div>
            </section>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onUpdateSettings(DEFAULT_SETTINGS)}
            className="min-h-[40px] px-3.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-medium text-white/80 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 rounded-xl text-xs font-semibold text-black cursor-pointer"
            style={{ backgroundColor: accent.primary }}
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}
