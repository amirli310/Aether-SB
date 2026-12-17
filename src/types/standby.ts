export type StandbyStyleId =
  | 'editorial-split'
  | 'precision-analog'
  | 'kinetic-flip'
  | 'nixie-vfd'
  | 'photo-frame'
  | 'cinema-media'
  | 'bento-hud'
  | 'nightstand-oled';

export type LiveWallpaperId =
  | 'aurora-silk'
  | 'celestial-stars'
  | 'liquid-mesh'
  | 'midnight-rain'
  | 'topographic-waves'
  | 'spectrum-horizon'
  | 'synth-grid'
  | 'particle-field'
  | 'gallery-alpine'
  | 'gallery-ocean'
  | 'gallery-architecture'
  | 'custom-video';

export type WidgetSlotId =
  | 'media'
  | 'focus-timer'
  | 'weather'
  | 'world-clock'
  | 'alarm'
  | 'agenda'
  | 'sound-mixer'
  | 'quick-note';

export type AccentThemeId = 'glacier' | 'amber' | 'sage' | 'crimson' | 'ivory' | 'cobalt';

export type ClockFontStyle = 'geometric' | 'editorial' | 'mono';

export type AmbientLayerId = 'rain' | 'fireplace' | 'ocean' | 'brown-noise';

export type AmbientMixerLevels = Record<AmbientLayerId, number>;

export interface StandbyStyleMeta {
  id: StandbyStyleId;
  name: string;
  subtitle: string;
  badge: string;
  recommendedWallpaper: LiveWallpaperId;
}

export interface LiveWallpaperMeta {
  id: LiveWallpaperId;
  name: string;
  category: 'Procedural Live' | 'Cinematic Motion' | 'Custom Video';
  description: string;
  palette: [string, string, string];
  imagePath?: string;
}

export interface AccentTheme {
  id: AccentThemeId;
  name: string;
  primary: string;
  glow: string;
  softBg: string;
  text: string;
}

export interface SynthTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  bpm: number;
  coverUrl: string;
  mood: string;
  synthPreset: 'felt-piano' | 'rain-lofi' | 'deep-pad' | 'solstice-arp';
  isLocal?: boolean;
  mediaType?: 'audio' | 'video';
  objectUrl?: string;
}

export interface WorldCity {
  id: string;
  city: string;
  region: string;
  timeZone: string;
}

export interface WeatherPreset {
  id: string;
  city: string;
  tempC: number;
  condition: 'Clear Night' | 'Misty Dawn' | 'Partly Cloudy' | 'Light Rain' | 'Crisp Breeze' | 'Clear Sky' | 'Overcast';
  highC: number;
  lowC: number;
  humidity: number;
  uvIndex: number;
  windKmh: number;
  sunrise?: string;
  sunset?: string;
  isLive?: boolean;
}

export interface StandbyAlarm {
  id: string;
  hour24: number;
  minute: number;
  label: string;
  enabled: boolean;
  gradualWake: boolean;
}

export interface AgendaItem {
  id: string;
  time: string;
  title: string;
  completed: boolean;
}

export interface PhotoFrameItem {
  id: string;
  url: string;
  caption: string;
  isLocal?: boolean;
}

export interface StandbyProfile {
  id: string;
  name: string;
  description: string;
  patch: Partial<StandbySettings>;
  mixer?: Partial<AmbientMixerLevels>;
}

export interface StandbySettings {
  styleId: StandbyStyleId;
  wallpaperId: LiveWallpaperId;
  accentId: AccentThemeId;
  clockFont: ClockFontStyle;
  use24Hour: boolean;
  showSeconds: boolean;
  nightRedShift: boolean;
  oledPixelShift: boolean;
  wallpaperSpeed: number; // 0.25 to 2.0
  wallpaperBlur: number; // 0 to 24 px
  dimLevel: number; // 0 to 0.75
  audioReactive: boolean;
  activeWidgetRight: WidgetSlotId;
  tempUnit: 'C' | 'F';
  selectedWeatherCityId: string;
  quickNote: string;
  autoHideDock: boolean;
  photoIntervalSec: number;
  nixieVariant: 'amber' | 'vfd';
  swipeGesturesEnabled: boolean;
  customVideoUrl?: string;
  customVideoName?: string;
}
