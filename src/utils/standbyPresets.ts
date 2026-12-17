import {
  AccentTheme,
  LiveWallpaperMeta,
  StandbySettings,
  StandbyStyleMeta,
  SynthTrack,
  WeatherPreset,
  WorldCity,
} from '../types/standby';

export const STANDBY_STYLES: StandbyStyleMeta[] = [
  {
    id: 'editorial-split',
    name: 'StandBy Split',
    subtitle: 'Oversized dual-pane clock paired with an interactive widget dock',
    badge: 'Dual Pane',
    recommendedWallpaper: 'aurora-silk',
  },
  {
    id: 'precision-analog',
    name: 'Precision Analog',
    subtitle: 'Swiss chronograph dial with sweeping seconds and floating media bar',
    badge: 'Chronograph',
    recommendedWallpaper: 'topographic-waves',
  },
  {
    id: 'kinetic-flip',
    name: 'Kinetic Flip',
    subtitle: 'Tactile split-flap mechanical numerals with ambient audio ribbon',
    badge: 'Mechanical',
    recommendedWallpaper: 'liquid-mesh',
  },
  {
    id: 'cinema-media',
    name: 'Cinema Stage',
    subtitle: 'Album artwork or local video centerpiece with live frequency spectrum',
    badge: 'Media Hero',
    recommendedWallpaper: 'midnight-rain',
  },
  {
    id: 'bento-hud',
    name: 'Studio Bento',
    subtitle: 'Multi-widget desk dashboard with clock, focus timer, world time & music',
    badge: 'All-in-One',
    recommendedWallpaper: 'celestial-stars',
  },
  {
    id: 'nightstand-oled',
    name: 'Nightstand Red',
    subtitle: 'Low-luminance crimson phosphor OLED clock engineered for dark rooms',
    badge: 'Low Light',
    recommendedWallpaper: 'spectrum-horizon',
  },
];

export const LIVE_WALLPAPERS: LiveWallpaperMeta[] = [
  {
    id: 'aurora-silk',
    name: 'Aurora Silk',
    category: 'Procedural Live',
    description: 'Drifting northern luminous curtains in deep emerald and indigo.',
    palette: ['#041418', '#0ea5e9', '#10b981'],
  },
  {
    id: 'celestial-stars',
    name: 'Celestial Drift',
    category: 'Procedural Live',
    description: 'Parallax deep-space starfield with subtle nebula glow.',
    palette: ['#04050c', '#6366f1', '#38bdf8'],
  },
  {
    id: 'liquid-mesh',
    name: 'Liquid Mesh',
    category: 'Procedural Live',
    description: 'Slow organic color fields blending warm amber and twilight slate.',
    palette: ['#0f0d14', '#f59e0b', '#e11d48'],
  },
  {
    id: 'midnight-rain',
    name: 'Midnight Rain',
    category: 'Procedural Live',
    description: 'Falling rain streaks with soft streetlamp bokeh reflections.',
    palette: ['#070b12', '#60a5fa', '#fbbf24'],
  },
  {
    id: 'topographic-waves',
    name: 'Topographic Waves',
    category: 'Procedural Live',
    description: 'Precision contour lines rippling in response to time and music.',
    palette: ['#080a0e', '#94a3b8', '#f8fafc'],
  },
  {
    id: 'spectrum-horizon',
    name: 'Spectrum Horizon',
    category: 'Procedural Live',
    description: 'Minimalist acoustic horizon wave reacting gently to audio levels.',
    palette: ['#050507', '#fb7185', '#38bdf8'],
  },
  {
    id: 'gallery-alpine',
    name: 'Alpine Dusk',
    category: 'Cinematic Motion',
    description: 'Slow parallax drift over snow-dusted peaks at twilight blue hour.',
    palette: ['#0d1b2a', '#415a77', '#e09f3e'],
    imagePath: '/src/assets/images/wallpaper_alpine_dusk_1797503966583.jpg',
  },
  {
    id: 'gallery-ocean',
    name: 'Ocean Dawn',
    category: 'Cinematic Motion',
    description: 'Tranquil glassy horizon breathing with subtle morning silver light.',
    palette: ['#1b263b', '#778da9', '#e0e1dd'],
    imagePath: '/src/assets/images/wallpaper_ocean_horizon_1797503967988.jpg',
  },
  {
    id: 'gallery-architecture',
    name: 'Travertine Sun',
    category: 'Cinematic Motion',
    description: 'Architectural golden hour light beams across warm stone.',
    palette: ['#2b2620', '#a68a64', '#ede0d4'],
    imagePath: '/src/assets/images/wallpaper_architectural_shadow_1797503967336.jpg',
  },
];

export const ACCENT_THEMES: AccentTheme[] = [
  {
    id: 'glacier',
    name: 'Glacier Sky',
    primary: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.28)',
    softBg: 'rgba(56, 189, 248, 0.14)',
    text: '#bae6fd',
  },
  {
    id: 'amber',
    name: 'Warm Amber',
    primary: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.28)',
    softBg: 'rgba(245, 158, 11, 0.14)',
    text: '#fde68a',
  },
  {
    id: 'sage',
    name: 'Studio Sage',
    primary: '#34d399',
    glow: 'rgba(52, 211, 153, 0.28)',
    softBg: 'rgba(52, 211, 153, 0.14)',
    text: '#a7f3d0',
  },
  {
    id: 'crimson',
    name: 'Nightstand Red',
    primary: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.26)',
    softBg: 'rgba(239, 68, 68, 0.14)',
    text: '#fca5a5',
  },
  {
    id: 'ivory',
    name: 'Monochrome Ivory',
    primary: '#f8fafc',
    glow: 'rgba(248, 250, 252, 0.22)',
    softBg: 'rgba(248, 250, 252, 0.14)',
    text: '#f1f5f9',
  },
  {
    id: 'cobalt',
    name: 'Electric Cobalt',
    primary: '#818cf8',
    glow: 'rgba(129, 140, 248, 0.28)',
    softBg: 'rgba(129, 140, 248, 0.14)',
    text: '#c7d2fe',
  },
];

export const BUILTIN_TRACKS: SynthTrack[] = [
  {
    id: 'track-nocturne',
    title: 'Glass Nocturne in D Minor',
    artist: 'Aether Studio Ensemble',
    album: 'Quiet Hours Vol. I',
    durationSec: 214,
    bpm: 68,
    coverUrl: '/src/assets/images/album_nocturne_vinyl_1797503967835.jpg',
    mood: 'Felt Piano & Warm Pad',
    synthPreset: 'felt-piano',
  },
  {
    id: 'track-rain-window',
    title: 'Rain on Fifth Floor Glass',
    artist: 'Kaito & The Tape Echoes',
    album: 'Late Train Sessions',
    durationSec: 186,
    bpm: 76,
    coverUrl: '/src/assets/images/album_rain_piano_1797503967917.jpg',
    mood: 'Lo-Fi Rhodes & Texture',
    synthPreset: 'rain-lofi',
  },
  {
    id: 'track-solstice',
    title: 'Solstice Horizon Drift',
    artist: 'Nordic Telemetry',
    album: 'Obsidian Dunes',
    durationSec: 248,
    bpm: 60,
    coverUrl: '/src/assets/images/album_solstice_ambient_1797503969179.jpg',
    mood: 'Deep Analog Drone',
    synthPreset: 'deep-pad',
  },
  {
    id: 'track-aurora-arp',
    title: 'Crystalline Dawn Arpeggio',
    artist: 'Maren Lindqvist',
    album: 'Polar Stillness',
    durationSec: 195,
    bpm: 84,
    coverUrl: '/src/assets/images/wallpaper_alpine_dusk_1797503966583.jpg',
    mood: 'Ambient Poly-Synth',
    synthPreset: 'solstice-arp',
  },
];

export const DEFAULT_WORLD_CITIES: WorldCity[] = [
  { id: 'sf', city: 'San Francisco', region: 'US West', timeZone: 'America/Los_Angeles' },
  { id: 'ny', city: 'New York', region: 'US East', timeZone: 'America/New_York' },
  { id: 'ldn', city: 'London', region: 'GMT', timeZone: 'Europe/London' },
  { id: 'zurich', city: 'Zurich', region: 'CET', timeZone: 'Europe/Zurich' },
  { id: 'tokyo', city: 'Tokyo', region: 'JST', timeZone: 'Asia/Tokyo' },
];

export const WEATHER_PRESETS: WeatherPreset[] = [
  {
    id: 'sf',
    city: 'San Francisco',
    tempC: 14,
    condition: 'Misty Dawn',
    highC: 17,
    lowC: 11,
    humidity: 78,
    uvIndex: 2,
    windKmh: 16,
  },
  {
    id: 'zurich',
    city: 'Zurich',
    tempC: 6,
    condition: 'Clear Night',
    highC: 9,
    lowC: 2,
    humidity: 64,
    uvIndex: 1,
    windKmh: 9,
  },
  {
    id: 'tokyo',
    city: 'Tokyo',
    tempC: 12,
    condition: 'Crisp Breeze',
    highC: 15,
    lowC: 8,
    humidity: 52,
    uvIndex: 3,
    windKmh: 14,
  },
  {
    id: 'london',
    city: 'London',
    tempC: 9,
    condition: 'Light Rain',
    highC: 11,
    lowC: 6,
    humidity: 86,
    uvIndex: 1,
    windKmh: 21,
  },
];

export const DEFAULT_SETTINGS: StandbySettings = {
  styleId: 'editorial-split',
  wallpaperId: 'aurora-silk',
  accentId: 'glacier',
  clockFont: 'geometric',
  use24Hour: false,
  showSeconds: true,
  nightRedShift: false,
  oledPixelShift: false,
  wallpaperSpeed: 1,
  wallpaperBlur: 0,
  dimLevel: 0.12,
  audioReactive: true,
  activeWidgetRight: 'media',
  tempUnit: 'C',
  selectedWeatherCityId: 'sf',
  quickNote: 'Deep focus session — quiet desk hours until 11:30.',
  autoHideDock: false,
};

const STORAGE_KEY = 'aether_standby_settings_v1';

export function loadStandbySettings(): StandbySettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_SETTINGS;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<StandbySettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveStandbySettings(settings: StandbySettings): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    }
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}
