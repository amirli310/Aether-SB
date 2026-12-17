import { AmbientLayerId, AmbientMixerLevels, SynthTrack } from '../types/standby';

interface ActiveLayerNode {
  source: AudioBufferSourceNode;
  gain: GainNode;
  lfo?: OscillatorNode;
}

class AmbientSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private mixerBusGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private stepTimer: number | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private stepIndex = 0;
  private volume = 0.65;
  private isPlaying = false;
  private activePreset: SynthTrack['synthPreset'] = 'felt-piano';
  private freqBins = new Uint8Array(32);
  private activeLayers: Partial<Record<AmbientLayerId, ActiveLayerNode>> = {};
  private layerLevels: AmbientMixerLevels = {
    rain: 0,
    fireplace: 0,
    ocean: 0,
    'brown-noise': 0,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.35;

      this.mixerBusGain = this.ctx.createGain();
      this.mixerBusGain.gain.value = 0.55;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.82;
      this.freqBins = new Uint8Array(this.analyser.frequencyBinCount);

      this.masterGain.connect(this.analyser);
      this.mixerBusGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Autoplay restriction handled gracefully
      });
    }
    return this.ctx;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.35, this.ctx.currentTime, 0.06);
    }
  }

  public setLayerLevel(layerId: AmbientLayerId, level: number) {
    const clamped = Math.max(0, Math.min(1, level));
    this.layerLevels[layerId] = clamped;

    if (clamped <= 0.01) {
      this.stopLayer(layerId);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.mixerBusGain) return;

    const existing = this.activeLayers[layerId];
    if (existing) {
      existing.gain.gain.setTargetAtTime(clamped * 0.45, ctx.currentTime, 0.08);
      return;
    }

    // Create procedural noise buffer tailored to the layer character
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (layerId === 'brown-noise' || layerId === 'ocean') {
        data[i] = (lastOut + 0.025 * white) / 1.025;
        lastOut = data[i];
      } else if (layerId === 'fireplace') {
        const crackle = Math.random() > 0.9965 ? (Math.random() * 2 - 1) * 0.9 : 0;
        data[i] = ((lastOut + 0.04 * white) / 1.04) * 0.5 + crackle * 0.4;
        lastOut = (lastOut + 0.04 * white) / 1.04;
      } else {
        // Rain
        data[i] = (lastOut + 0.08 * white) / 1.08;
        lastOut = data[i];
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    gain.gain.value = clamped * 0.45;

    let lfo: OscillatorNode | undefined;

    if (layerId === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1350;
      filter.Q.value = 0.55;
      source.connect(filter);
      filter.connect(gain);
    } else if (layerId === 'fireplace') {
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      source.connect(filter);
      filter.connect(gain);
    } else if (layerId === 'ocean') {
      filter.type = 'lowpass';
      filter.frequency.value = 480;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 260;
      lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.12; // ~8s gentle wave swell
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      source.connect(filter);
      filter.connect(gain);
    } else {
      // brown-noise
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      source.connect(filter);
      filter.connect(gain);
    }

    gain.connect(this.mixerBusGain);
    source.start();
    this.activeLayers[layerId] = { source, gain, lfo };
  }

  public setAllMixerLevels(levels: AmbientMixerLevels) {
    (Object.keys(levels) as AmbientLayerId[]).forEach((key) => {
      this.setLayerLevel(key, levels[key]);
    });
  }

  private stopLayer(layerId: AmbientLayerId) {
    const node = this.activeLayers[layerId];
    if (!node) return;
    try {
      node.source.stop();
      node.source.disconnect();
      node.gain.disconnect();
      if (node.lfo) {
        node.lfo.stop();
        node.lfo.disconnect();
      }
    } catch {
      // ignore
    }
    delete this.activeLayers[layerId];
  }

  public startSynth(preset: SynthTrack['synthPreset'], bpm: number) {
    this.stopSynth();
    this.activePreset = preset;
    this.isPlaying = true;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (preset === 'rain-lofi') {
      this.startRainTexture(ctx);
    }

    const stepMs = Math.max(240, Math.round((60 / Math.max(45, bpm)) * 1000));
    this.triggerMusicalStep(ctx);
    this.stepTimer = window.setInterval(() => {
      if (this.isPlaying && this.ctx) {
        this.triggerMusicalStep(this.ctx);
      }
    }, stepMs);
  }

  public stopSynth() {
    this.isPlaying = false;
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
      } catch {
        // ignore
      }
      this.noiseSource = null;
    }
    if (this.noiseGain) {
      this.noiseGain.disconnect();
      this.noiseGain = null;
    }
  }

  private startRainTexture(ctx: AudioContext) {
    if (!this.masterGain) return;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.12;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start();

    this.noiseSource = noise;
    this.noiseGain = gain;
  }

  private triggerMusicalStep(ctx: AudioContext) {
    if (!this.masterGain) return;
    const now = ctx.currentTime;

    const chordsByPreset: Record<SynthTrack['synthPreset'], number[][]> = {
      'felt-piano': [
        [293.66, 349.23, 440.0, 523.25],
        [261.63, 329.63, 392.0, 493.88],
        [233.08, 293.66, 349.23, 440.0],
        [220.0, 261.63, 329.63, 392.0],
      ],
      'rain-lofi': [
        [246.94, 293.66, 369.99, 440.0],
        [220.0, 261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66, 369.99],
        [164.81, 246.94, 293.66, 369.99],
      ],
      'deep-pad': [
        [130.81, 196.0, 246.94, 329.63],
        [146.83, 220.0, 261.63, 349.23],
        [110.0, 164.81, 220.0, 329.63],
        [123.47, 185.0, 246.94, 369.99],
      ],
      'solstice-arp': [
        [261.63, 329.63, 392.0, 523.25],
        [293.66, 369.99, 440.0, 587.33],
        [220.0, 261.63, 329.63, 440.0],
        [196.0, 246.94, 293.66, 392.0],
      ],
    };

    const progression = chordsByPreset[this.activePreset];
    const chordIndex = Math.floor(this.stepIndex / 4) % progression.length;
    const noteIndex = this.stepIndex % 4;
    const chord = progression[chordIndex];

    if (noteIndex === 0) {
      for (const freq of chord) {
        this.playTone(ctx, freq * 0.5, now, 2.8, 'sine', 0.08, 700);
      }
    }

    const noteFreq = chord[noteIndex];
    const waveType: OscillatorType =
      this.activePreset === 'solstice-arp' ? 'triangle' : 'sine';
    const decay = this.activePreset === 'deep-pad' ? 2.6 : 1.5;
    this.playTone(ctx, noteFreq, now, decay, waveType, 0.14, 1400);

    this.stepIndex += 1;
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    cutoffHz: number
  ) {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  public playAlarmChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(ctx, freq, now + idx * 0.18, 1.4, 'sine', 0.22, 2400);
    });
  }

  public getSpectrumBars(count: number, tSec: number, isPlayingActive: boolean): number[] {
    const hasMixerActive = Object.values(this.layerLevels).some((v) => v > 0.01);
    if (!isPlayingActive && !hasMixerActive) {
      return Array.from({ length: count }, () => 0.08);
    }

    if (this.analyser && this.ctx && this.ctx.state === 'running' && (this.isPlaying || hasMixerActive)) {
      this.analyser.getByteFrequencyData(this.freqBins);
      const result: number[] = [];
      for (let i = 0; i < count; i++) {
        const binIdx = Math.min(this.freqBins.length - 1, Math.floor((i / count) * 16));
        const val = this.freqBins[binIdx] / 255;
        const floor = 0.14 + 0.12 * Math.sin(tSec * 3.1 + i * 0.65);
        result.push(Math.max(floor, val));
      }
      return result;
    }

    return Array.from({ length: count }, (_, i) => {
      const wave =
        0.35 +
        0.28 * Math.sin(tSec * 4.2 + i * 0.72) +
        0.18 * Math.cos(tSec * 2.7 - i * 0.45);
      return Math.max(0.1, Math.min(0.95, wave));
    });
  }
}

export const ambientSynth = new AmbientSynthEngine();
