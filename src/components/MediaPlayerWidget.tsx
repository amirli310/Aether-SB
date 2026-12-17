import { useRef, useState } from 'react';
import {
  Film,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MediaControllerState } from '../hooks/useMediaController';
import { AccentTheme } from '../types/standby';
import { formatDurationSeconds } from '../utils/timeFormatting';

interface MediaPlayerWidgetProps {
  media: MediaControllerState;
  accent: AccentTheme;
  variant?: 'panel' | 'compact' | 'cinema';
  nightRedShift?: boolean;
}

export function MediaPlayerWidget({
  media,
  accent,
  variant = 'panel',
  nightRedShift = false,
}: MediaPlayerWidgetProps) {
  const [showQueue, setShowQueue] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { currentTrack, isPlaying, currentTimeSec, durationSec, spectrumBars } = media;

  const progressPct = durationSec > 0 ? Math.min(100, (currentTimeSec / durationSec) * 100) : 0;
  const activeAccent = nightRedShift ? '#ef4444' : accent.primary;
  const isVideoActive = currentTrack.isLocal && currentTrack.mediaType === 'video';

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  if (variant === 'compact') {
    return (
      <div
        className="w-full max-w-2xl rounded-2xl bg-black/45 backdrop-blur-2xl border border-white/12 px-4 py-3 flex items-center gap-4 shadow-2xl"
        data-testid="media-player-compact"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,video/*"
          multiple
          className="hidden"
          onChange={(e) => media.addLocalFiles(e.target.files)}
          aria-label="Upload local audio or video"
        />
        <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-white/5 border border-white/10">
          <img
            src={currentTrack.coverUrl}
            alt={currentTrack.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white truncate">{currentTrack.title}</p>
          <p className="text-xs text-white/60 truncate">
            {currentTrack.artist} · {currentTrack.mood}
          </p>
        </div>

        <div className="hidden sm:flex items-end gap-[3px] h-6 px-2" aria-hidden="true">
          {spectrumBars.slice(0, 10).map((val, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full transition-all duration-100"
              style={{
                height: `${Math.round(val * 22)}px`,
                backgroundColor: isPlaying ? activeAccent : 'rgba(255,255,255,0.28)',
              }}
            />
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={media.prevTrack}
            aria-label="Previous track"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={media.togglePlay}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-black transition-transform active:scale-95 cursor-pointer"
            style={{ backgroundColor: activeAccent }}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={media.nextTrack}
            aria-label="Next track"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full rounded-3xl bg-black/45 backdrop-blur-2xl border border-white/12 p-5 sm:p-6 shadow-2xl flex flex-col justify-between ${
        variant === 'cinema' ? 'max-w-3xl' : 'h-full'
      }`}
      data-testid="media-player-panel"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,video/*"
        multiple
        className="hidden"
        onChange={(e) => media.addLocalFiles(e.target.files)}
        aria-label="Upload local audio or video"
      />

      {/* Header Row */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 text-xs font-medium text-white/60">
          <span>Media Player</span>
          <span aria-hidden="true">·</span>
          <span>{currentTrack.isLocal ? 'Local Media' : 'Ambient Synth'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUploadClick}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-medium text-white/85 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Load local audio or video file"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Open File</span>
          </button>
          <button
            type="button"
            onClick={() => setShowQueue((q) => !q)}
            aria-label={showQueue ? 'Hide track queue' : 'Show track queue'}
            aria-expanded={showQueue}
            className={`min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              showQueue ? 'bg-white/20 text-white' : 'bg-white/8 text-white/75 hover:bg-white/15 hover:text-white'
            }`}
          >
            <ListMusic className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content: Artwork/Video or Queue */}
      {showQueue ? (
        <div className="flex-1 min-h-[160px] max-h-[240px] overflow-y-auto standby-scroll space-y-1.5 pr-1 mb-4">
          {media.tracks.map((track, idx) => {
            const active = idx === media.currentIndex;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  media.playTrackAt(idx);
                  setShowQueue(false);
                }}
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                  active ? 'bg-white/15 text-white' : 'hover:bg-white/8 text-white/75'
                }`}
              >
                <img
                  src={track.coverUrl}
                  alt={track.title}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{track.title}</p>
                  <p className="text-xs text-white/55 truncate">
                    {track.artist} · {track.mood}
                  </p>
                </div>
                <span className="text-xs font-mono-tabular text-white/55 shrink-0">
                  {formatDurationSeconds(track.durationSec)}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div
          className={`flex ${
            variant === 'cinema' ? 'flex-col sm:flex-row items-center gap-6' : 'items-center gap-4'
          } mb-5`}
        >
          {/* Album Art or Video Stage */}
          <div
            className={`relative rounded-2xl overflow-hidden shrink-0 bg-black/60 border border-white/10 shadow-xl ${
              variant === 'cinema' ? 'w-44 h-44 sm:w-52 sm:h-52' : 'w-20 h-20 sm:w-24 sm:h-24'
            }`}
          >
            {isVideoActive && currentTrack.objectUrl ? (
              <video
                ref={media.videoRef}
                src={currentTrack.objectUrl}
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover transition-transform duration-700 ${
                  isPlaying ? 'scale-105' : 'scale-100'
                }`}
              />
            )}
            {isVideoActive && (
              <div className="absolute top-2 right-2 p-1 rounded-md bg-black/60 text-white/90">
                <Film className="w-3.5 h-3.5" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 w-full">
            <h3
              className={`font-display font-semibold text-white truncate ${
                variant === 'cinema' ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
              }`}
            >
              {currentTrack.title}
            </h3>
            <p className="text-sm text-white/70 truncate mt-0.5">
              {currentTrack.artist} · {currentTrack.album}
            </p>
            <p className="text-xs text-white/50 mt-1">
              {currentTrack.mood} · {currentTrack.bpm} BPM
            </p>

            {/* Real-time Spectrum Visualizer */}
            <div className="flex items-end gap-1 h-8 mt-4" aria-hidden="true">
              {spectrumBars.map((val, i) => (
                <span
                  key={i}
                  className="flex-1 max-w-[8px] rounded-full transition-all duration-100"
                  style={{
                    height: `${Math.max(4, Math.round(val * 30))}px`,
                    backgroundColor: isPlaying ? activeAccent : 'rgba(255,255,255,0.2)',
                    opacity: isPlaying ? 0.55 + val * 0.45 : 0.35,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Timeline Scrubber */}
      <div className="space-y-1.5 mb-4">
        <div className="relative h-5 flex items-center">
          <input
            type="range"
            min={0}
            max={Math.max(1, durationSec)}
            value={Math.floor(currentTimeSec)}
            onChange={(e) => media.seekTo(Number(e.target.value))}
            aria-label="Seek track position"
            className="standby-slider w-full"
            style={{
              background: `linear-gradient(to right, ${activeAccent} ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%)`,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-xs font-mono-tabular text-white/55">
          <span>{formatDurationSeconds(currentTimeSec)}</span>
          <span>{formatDurationSeconds(durationSec)}</span>
        </div>
      </div>

      {/* Transport & Volume Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={media.toggleShuffle}
            aria-label={media.isShuffled ? 'Disable shuffle' : 'Enable shuffle'}
            aria-pressed={media.isShuffled}
            className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              media.isShuffled ? 'text-white bg-white/15' : 'text-white/55 hover:text-white hover:bg-white/8'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={media.cycleRepeat}
            aria-label={`Repeat mode: ${media.repeatMode}`}
            className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              media.repeatMode !== 'off' ? 'text-white bg-white/15' : 'text-white/55 hover:text-white hover:bg-white/8'
            }`}
          >
            {media.repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={media.prevTrack}
            aria-label="Previous track"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <SkipBack className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={media.togglePlay}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            className="min-w-[52px] min-h-[52px] rounded-2xl flex items-center justify-center text-black shadow-lg transition-transform active:scale-95 cursor-pointer"
            style={{ backgroundColor: activeAccent }}
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={media.nextTrack}
            aria-label="Next track"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 w-28">
          <button
            type="button"
            onClick={media.toggleMute}
            aria-label={media.isMuted ? 'Unmute audio' : 'Mute audio'}
            className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
          >
            {media.isMuted || media.volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={media.isMuted ? 0 : media.volume}
            onChange={(e) => media.setVolume(Number(e.target.value))}
            aria-label="Volume"
            className="standby-slider w-full"
          />
        </div>
      </div>
    </div>
  );
}
