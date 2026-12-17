import { useCallback, useEffect, useRef, useState } from 'react';
import { ambientSynth } from '../audio/ambientSynthEngine';
import { SynthTrack } from '../types/standby';
import { BUILTIN_TRACKS } from '../utils/standbyPresets';

export interface MediaControllerState {
  tracks: SynthTrack[];
  currentIndex: number;
  currentTrack: SynthTrack;
  isPlaying: boolean;
  currentTimeSec: number;
  durationSec: number;
  volume: number;
  isMuted: boolean;
  isShuffled: boolean;
  repeatMode: 'all' | 'one' | 'off';
  spectrumBars: number[];
  audioEnergyRef: React.MutableRefObject<number>;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  togglePlay: () => void;
  playTrackAt: (index: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addLocalFiles: (files: FileList | null) => void;
}

export function useMediaController(audioReactive: boolean): MediaControllerState {
  const [tracks, setTracks] = useState<SynthTrack[]>(BUILTIN_TRACKS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [volume, setVolumeState] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'all' | 'one' | 'off'>('all');
  const [spectrumBars, setSpectrumBars] = useState<number[]>(() => Array(18).fill(0.12));

  const audioEnergyRef = useRef<number>(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const currentTrack = tracks[currentIndex] ?? tracks[0];
  const durationSec = currentTrack?.durationSec ?? 180;

  useEffect(() => {
    ambientSynth.setVolume(isMuted ? 0 : volume);
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
    if (videoRef.current) {
      videoRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const stopAllOutputs = useCallback(() => {
    ambientSynth.stopSynth();
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (videoRef.current) {
      videoRef.current.pause();
    }
  }, []);

  const nextTrack = useCallback(() => {
    setCurrentTimeSec(0);
    setCurrentIndex((prev) => {
      if (tracks.length <= 1) return 0;
      if (isShuffled) {
        return (prev + 1 + Math.floor(Math.random() * (tracks.length - 1))) % tracks.length;
      }
      return (prev + 1) % tracks.length;
    });
  }, [tracks.length, isShuffled]);

  const prevTrack = useCallback(() => {
    if (currentTimeSec > 4) {
      setCurrentTimeSec(0);
      if (currentTrack?.isLocal) {
        const el = currentTrack.mediaType === 'video' ? videoRef.current : audioRef.current;
        if (el) el.currentTime = 0;
      }
      return;
    }
    setCurrentTimeSec(0);
    setCurrentIndex((prev) => (prev - 1 + tracks.length) % tracks.length);
  }, [currentTimeSec, currentTrack, tracks.length]);

  // Manage synth or local media element when play state or track changes
  useEffect(() => {
    if (!isPlaying) {
      stopAllOutputs();
      return;
    }

    if (currentTrack.isLocal && currentTrack.objectUrl) {
      ambientSynth.stopSynth();
      if (currentTrack.mediaType === 'video') {
        if (audioRef.current) audioRef.current.pause();
        const vid = videoRef.current;
        if (vid) {
          if (vid.src !== currentTrack.objectUrl) {
            vid.src = currentTrack.objectUrl;
          }
          vid.currentTime = currentTimeSec;
          vid.play().catch(() => {});
        }
      } else {
        if (videoRef.current) videoRef.current.pause();
        const aud = audioRef.current;
        if (aud) {
          if (aud.src !== currentTrack.objectUrl) {
            aud.src = currentTrack.objectUrl;
          }
          aud.currentTime = currentTimeSec;
          aud.play().catch(() => {});
        }
      }
    } else {
      if (audioRef.current) audioRef.current.pause();
      if (videoRef.current) videoRef.current.pause();
      ambientSynth.startSynth(currentTrack.synthPreset, currentTrack.bpm);
    }
  }, [isPlaying, currentTrack.id]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      ambientSynth.stopSynth();
      for (const u of objectUrlsRef.current) {
        URL.revokeObjectURL(u);
      }
    };
  }, []);

  // Playback progress ticker
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      if (currentTrack.isLocal) {
        const el = currentTrack.mediaType === 'video' ? videoRef.current : audioRef.current;
        if (el && !Number.isNaN(el.currentTime)) {
          setCurrentTimeSec(el.currentTime);
          if (el.ended) {
            if (repeatMode === 'one') {
              el.currentTime = 0;
              el.play().catch(() => {});
            } else {
              nextTrack();
            }
          }
        }
        return;
      }

      setCurrentTimeSec((prev) => {
        if (prev + 1 >= durationSec) {
          if (repeatMode === 'one') {
            return 0;
          }
          if (repeatMode === 'off' && currentIndex === tracks.length - 1) {
            setIsPlaying(false);
            return 0;
          }
          nextTrack();
          return 0;
        }
        return prev + 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPlaying, currentTrack, durationSec, repeatMode, currentIndex, tracks.length, nextTrack]);

  // Spectrum visualizer animation loop (updates at ~15fps to avoid excessive React renders)
  useEffect(() => {
    let rafOrTimer = 0;
    const updateSpectrum = () => {
      const tSec = performance.now() / 1000;
      const bars = ambientSynth.getSpectrumBars(18, tSec, isPlaying);
      setSpectrumBars(bars);
      if (audioReactive && isPlaying) {
        const avg = bars.reduce((acc, v) => acc + v, 0) / bars.length;
        audioEnergyRef.current = avg;
      } else {
        audioEnergyRef.current = 0;
      }
    };

    updateSpectrum();
    rafOrTimer = window.setInterval(updateSpectrum, isPlaying ? 85 : 350);
    return () => window.clearInterval(rafOrTimer);
  }, [isPlaying, audioReactive]);

  const togglePlay = useCallback(() => {
    setIsPlaying((p) => !p);
  }, []);

  const playTrackAt = useCallback((index: number) => {
    setCurrentIndex(index);
    setCurrentTimeSec(0);
    setIsPlaying(true);
  }, []);

  const seekTo = useCallback(
    (seconds: number) => {
      const clamped = Math.max(0, Math.min(durationSec, seconds));
      setCurrentTimeSec(clamped);
      if (currentTrack.isLocal) {
        const el = currentTrack.mediaType === 'video' ? videoRef.current : audioRef.current;
        if (el) el.currentTime = clamped;
      }
    },
    [durationSec, currentTrack]
  );

  const setVolume = useCallback((vol: number) => {
    setVolumeState(Math.max(0, Math.min(1, vol)));
    if (vol > 0) setIsMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((m) => !m);
  }, []);

  const toggleShuffle = useCallback(() => {
    setIsShuffled((s) => !s);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((m) => (m === 'all' ? 'one' : m === 'one' ? 'off' : 'all'));
  }, []);

  const addLocalFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const added: SynthTrack[] = [];
      Array.from(files).forEach((file, idx) => {
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.push(url);
        const isVideo = file.type.startsWith('video/');
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
        added.push({
          id: `local-${Date.now()}-${idx}`,
          title: cleanTitle,
          artist: isVideo ? 'Local Video File' : 'Local Audio File',
          album: 'Personal Library',
          durationSec: 180,
          bpm: 80,
          coverUrl: '/src/assets/images/album_nocturne_vinyl_1797503967835.jpg',
          mood: isVideo ? 'Video Playback' : 'Local Audio',
          synthPreset: 'felt-piano',
          isLocal: true,
          mediaType: isVideo ? 'video' : 'audio',
          objectUrl: url,
        });
      });

      if (added.length > 0) {
        const firstNewIndex = tracks.length;
        setTracks((prev) => [...prev, ...added]);
        setCurrentIndex(firstNewIndex);
        setCurrentTimeSec(0);
        setIsPlaying(true);

        // Probe real duration asynchronously
        added.forEach((item) => {
          const probe = document.createElement(item.mediaType === 'video' ? 'video' : 'audio');
          probe.preload = 'metadata';
          probe.src = item.objectUrl!;
          probe.onloadedmetadata = () => {
            if (Number.isFinite(probe.duration) && probe.duration > 0) {
              setTracks((prev) =>
                prev.map((t) =>
                  t.id === item.id ? { ...t, durationSec: Math.round(probe.duration) } : t
                )
              );
            }
          };
        });
      }
    },
    [tracks.length]
  );

  return {
    tracks,
    currentIndex,
    currentTrack,
    isPlaying,
    currentTimeSec,
    durationSec,
    volume,
    isMuted,
    isShuffled,
    repeatMode,
    spectrumBars,
    audioEnergyRef,
    videoRef,
    audioRef,
    togglePlay,
    playTrackAt,
    nextTrack,
    prevTrack,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    addLocalFiles,
  };
}
