import type { Weather } from "../types/story";

/**
 * Procedural sound engine: every effect is synthesised with the Web Audio API,
 * so the storybook works without any audio files.
 */

type AmbienceKind = Weather | "storm" | "none";

interface AmbienceVoice {
  gain: GainNode;
  stop: () => void;
}

export class SfxEngine {
  readonly ctx: AudioContext;
  readonly master: GainNode;
  private readonly sfxBus: GainNode;
  private readonly ambienceBus: GainNode;
  private readonly voiceBus: GainNode;
  private noise: AudioBuffer | null = null;
  private ambience: AmbienceVoice | null = null;
  private ambienceKind: AmbienceKind = "none";

  constructor() {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctor({ latencyHint: "interactive" });
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.ratio.value = 4;
    this.master.connect(compressor).connect(this.ctx.destination);

    this.sfxBus = this.bus(0.8);
    this.ambienceBus = this.bus(0.32);
    this.voiceBus = this.bus(1);
  }

  get voiceOutput(): GainNode { return this.voiceBus; }

  private bus(level: number): GainNode {
    const gain = this.ctx.createGain();
    gain.gain.value = level;
    gain.connect(this.master);
    return gain;
  }

  private get now(): number { return this.ctx.currentTime; }

  private noiseBuffer(): AudioBuffer {
    if (this.noise) return this.noise;
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Slightly pinked noise sounds more like paper and air than pure white noise.
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = white * 0.6 + last * 3.2;
    }
    this.noise = buffer;
    return buffer;
  }

  private noiseSource(loop = false): AudioBufferSourceNode {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer();
    source.loop = loop;
    if (loop) source.loopStart = Math.random();
    return source;
  }

  private envelope(gain: GainNode, start: number, attack: number, peak: number, release: number): void {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
  }

  private tone(type: OscillatorType, freq: number, start: number, duration: number, peak: number, endFreq?: number, out: AudioNode = this.sfxBus): void {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
    this.envelope(gain, start, Math.min(0.02, duration / 4), peak, duration);
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  /** Swish of a turning page followed by the soft flap when it lands. */
  pageFlip(): void {
    const t = this.now;
    const swish = this.noiseSource();
    const band = this.ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 0.9;
    band.frequency.setValueAtTime(700, t);
    band.frequency.exponentialRampToValueAtTime(3400, t + 0.28);
    band.frequency.exponentialRampToValueAtTime(1200, t + 0.55);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.18, t + 0.38);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
    swish.connect(band).connect(gain).connect(this.sfxBus);
    swish.start(t, Math.random());
    swish.stop(t + 0.7);

    const flap = this.noiseSource();
    const low = this.ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 900;
    const flapGain = this.ctx.createGain();
    this.envelope(flapGain, t + 0.78, 0.008, 0.7, 0.14);
    flap.connect(low).connect(flapGain).connect(this.sfxBus);
    flap.start(t + 0.78, Math.random());
    flap.stop(t + 1.0);
  }

  /** Heavier thump for the hardcover opening. */
  coverOpen(): void {
    const t = this.now;
    this.tone("sine", 140, t + 0.05, 0.35, 0.5, 60);
    const creak = this.ctx.createOscillator();
    const creakGain = this.ctx.createGain();
    creak.type = "sawtooth";
    creak.frequency.setValueAtTime(90, t);
    creak.frequency.linearRampToValueAtTime(140, t + 0.6);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 600;
    filter.Q.value = 6;
    this.envelope(creakGain, t, 0.1, 0.06, 0.6);
    creak.connect(filter).connect(creakGain).connect(this.sfxBus);
    creak.start(t);
    creak.stop(t + 0.8);
    window.setTimeout(() => this.pageFlip(), 420);
  }

  /** Bell-like magic sparkle. */
  chime(): void {
    const t = this.now;
    const delay = this.ctx.createDelay();
    delay.delayTime.value = 0.16;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.32;
    delay.connect(feedback).connect(delay);
    delay.connect(this.sfxBus);
    [1046.5, 1318.5, 1568, 2093, 2637].forEach((freq, i) => {
      const start = t + i * 0.07;
      this.tone("sine", freq, start, 0.9, 0.16, undefined, delay);
      this.tone("sine", freq, start, 0.9, 0.2);
      this.tone("sine", freq * 2.76, start, 0.25, 0.04);
    });
  }

  /** Happy rising arpeggio for a correct answer. */
  correct(): void {
    const t = this.now;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => this.tone("triangle", freq, t + i * 0.09, 0.32, 0.28));
    window.setTimeout(() => this.chime(), 260);
  }

  /** Comic "boing – wah wah" for a silly answer. */
  wrong(): void {
    const t = this.now;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.55);
    lfo.frequency.value = 18;
    lfoGain.gain.value = 38;
    lfo.connect(lfoGain).connect(osc.frequency);
    this.envelope(gain, t, 0.01, 0.4, 0.6);
    osc.connect(gain).connect(this.sfxBus);
    osc.start(t); lfo.start(t);
    osc.stop(t + 0.7); lfo.stop(t + 0.7);

    [[311, 293], [277, 233]].forEach(([from, to], i) => {
      const start = t + 0.6 + i * 0.3;
      const wah = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const wahGain = this.ctx.createGain();
      wah.type = "square";
      wah.frequency.setValueAtTime(from, start);
      wah.frequency.linearRampToValueAtTime(to, start + 0.28);
      filter.type = "lowpass";
      filter.Q.value = 8;
      filter.frequency.setValueAtTime(400, start);
      filter.frequency.exponentialRampToValueAtTime(1800, start + 0.08);
      filter.frequency.exponentialRampToValueAtTime(300, start + 0.28);
      this.envelope(wahGain, start, 0.02, 0.14, 0.3);
      wah.connect(filter).connect(wahGain).connect(this.sfxBus);
      wah.start(start);
      wah.stop(start + 0.4);
    });
  }

  /** Little paper "pop" as a cut-out stands up. */
  pop(index = 0): void {
    const t = this.now;
    const base = 520 + index * 90;
    this.tone("sine", base, t, 0.12, 0.18, base * 1.8);
    const click = this.noiseSource();
    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2500;
    const gain = this.ctx.createGain();
    this.envelope(gain, t, 0.002, 0.25, 0.05);
    click.connect(hp).connect(gain).connect(this.sfxBus);
    click.start(t, Math.random());
    click.stop(t + 0.1);
  }

  /** Big roaring gust used when the tornado picks up the house. */
  gust(): void {
    const t = this.now;
    const source = this.noiseSource();
    const band = this.ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(250, t);
    band.frequency.exponentialRampToValueAtTime(1300, t + 1.1);
    band.frequency.exponentialRampToValueAtTime(300, t + 2.4);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.9, t + 0.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    source.connect(band).connect(gain).connect(this.sfxBus);
    source.start(t);
    source.stop(t + 2.7);
  }

  /** Crack and long rumble of thunder. */
  thunder(): void {
    const t = this.now;
    const crack = this.noiseSource();
    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1200;
    const crackGain = this.ctx.createGain();
    this.envelope(crackGain, t, 0.005, 0.5, 0.25);
    crack.connect(hp).connect(crackGain).connect(this.sfxBus);
    crack.start(t, Math.random());
    crack.stop(t + 0.4);
    const rumble = this.noiseSource();
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(380, t);
    lp.frequency.exponentialRampToValueAtTime(90, t + 2.8);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(1.2, t + 0.15);
    gain.gain.setValueAtTime(0.9, t + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    rumble.connect(lp).connect(gain).connect(this.sfxBus);
    rumble.start(t + 0.05, Math.random());
    rumble.stop(t + 3.3);
  }

  /** Little sparkle for tapping a cut-out. */
  twinkle(): void {
    const t = this.now;
    [1568, 2093, 2637].forEach((f, i) => this.tone("sine", f, t + i * 0.05, 0.25, 0.08));
  }

  /** Temporarily lowers the ambience bed while a voice line plays. */
  duck(active: boolean): void {
    const target = active ? 0.12 : 0.32;
    this.ambienceBus.gain.setTargetAtTime(target, this.now, 0.15);
  }

  setAmbience(kind: AmbienceKind): void {
    if (kind === this.ambienceKind) return;
    this.ambienceKind = kind;
    const previous = this.ambience;
    if (previous) {
      previous.gain.gain.setTargetAtTime(0.0001, this.now, 0.4);
      window.setTimeout(previous.stop, 2000);
    }
    this.ambience = kind === "none" ? null : this.buildAmbience(kind);
  }

  private buildAmbience(kind: Exclude<AmbienceKind, "none">): AmbienceVoice {
    const out = this.ctx.createGain();
    out.gain.setValueAtTime(0.0001, this.now);
    out.connect(this.ambienceBus);
    const cleanups: Array<() => void> = [];
    const level = { windy: 0.9, storm: 1.1, raining: 0.75, snowing: 0.4, sunny: 0.5, hot: 0.45 }[kind];
    out.gain.setTargetAtTime(level, this.now, 0.6);

    const windLayer = (centre: number, depth: number, rate: number, amount: number) => {
      const source = this.noiseSource(true);
      const band = this.ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = centre;
      band.Q.value = 1.2;
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = rate;
      lfoGain.gain.value = depth;
      lfo.connect(lfoGain).connect(band.frequency);
      const gain = this.ctx.createGain();
      gain.gain.value = amount;
      const ampLfo = this.ctx.createOscillator();
      const ampDepth = this.ctx.createGain();
      ampLfo.frequency.value = rate * 0.7;
      ampDepth.gain.value = amount * 0.6;
      ampLfo.connect(ampDepth).connect(gain.gain);
      source.connect(band).connect(gain).connect(out);
      source.start(); lfo.start(); ampLfo.start();
      cleanups.push(() => { source.stop(); lfo.stop(); ampLfo.stop(); });
    };

    if (kind === "windy" || kind === "storm") {
      windLayer(420, 260, 0.13, kind === "storm" ? 0.9 : 0.6);
      windLayer(900, 500, 0.21, kind === "storm" ? 0.5 : 0.3);
    } else if (kind === "snowing") {
      windLayer(300, 120, 0.07, 0.35);
    } else if (kind === "hot") {
      windLayer(1800, 300, 0.4, 0.05);
    }

    if (kind === "raining") {
      const source = this.noiseSource(true);
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 900;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 7000;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.45;
      source.connect(hp).connect(lp).connect(gain).connect(out);
      source.start();
      cleanups.push(() => source.stop());
      // Individual drops pattering on the roof.
      const timer = window.setInterval(() => {
        const t = this.now;
        for (let i = 0; i < 4; i += 1) {
          const drop = this.noiseSource();
          const band = this.ctx.createBiquadFilter();
          band.type = "bandpass";
          band.frequency.value = 1800 + Math.random() * 3000;
          band.Q.value = 12;
          const dropGain = this.ctx.createGain();
          const start = t + Math.random() * 0.25;
          this.envelope(dropGain, start, 0.002, 0.35, 0.04);
          drop.connect(band).connect(dropGain).connect(out);
          drop.start(start, Math.random());
          drop.stop(start + 0.08);
        }
      }, 250);
      cleanups.push(() => window.clearInterval(timer));
    }

    if (kind === "sunny") {
      const timer = window.setInterval(() => {
        if (Math.random() > 0.55) return;
        const t = this.now;
        const base = 2400 + Math.random() * 1600;
        const notes = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < notes; i += 1) {
          const start = t + i * 0.11;
          this.tone("sine", base, start, 0.08, 0.06, base * (1.25 + Math.random() * 0.3), out);
        }
      }, 1400);
      cleanups.push(() => window.clearInterval(timer));
    }

    if (kind === "snowing") {
      const timer = window.setInterval(() => {
        if (Math.random() > 0.4) return;
        const freq = [2093, 2349, 2637, 3136][Math.floor(Math.random() * 4)];
        this.tone("sine", freq, this.now, 0.6, 0.025, undefined, out);
      }, 900);
      cleanups.push(() => window.clearInterval(timer));
    }

    return {
      gain: out,
      stop: () => {
        cleanups.forEach((cleanup) => { try { cleanup(); } catch { /* already stopped */ } });
        out.disconnect();
      }
    };
  }
}
