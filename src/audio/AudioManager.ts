import manifestData from "../data/audioManifest.json";
import type { AudioManifest, Weather } from "../types/story";
import { SfxEngine } from "./sfx";

const manifest = manifestData as AudioManifest;

export type SfxName = "page" | "cover" | "chime" | "correct" | "wrong" | "pop" | "gust" | "thunder" | "twinkle";

export interface VoiceOptions {
  /** Called with the index of the word being spoken (-1 when finished). */
  onWord?: (index: number) => void;
}

/** Preferred natural-sounding English voices, best first. */
const VOICE_PREFERENCE = [
  /Google US English/i,
  /Samantha/i,
  /Microsoft (Aria|Jenny|Ana).*Online/i,
  /Ava|Allison|Susan|Karen|Serena/i,
  /Microsoft Zira/i
];

class AudioManager {
  private engine: SfxEngine | null = null;
  private muted = false;
  private voiceSequence = 0;
  private activeVoiceResolve: (() => void) | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private englishVoice: SpeechSynthesisVoice | null = null;
  private pendingAmbience: Parameters<SfxEngine["setAmbience"]>[0] = "none";

  constructor() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const pick = () => { this.englishVoice = this.pickVoice(); };
    pick();
    window.speechSynthesis.addEventListener?.("voiceschanged", pick);
  }

  private pickVoice(): SpeechSynthesisVoice | null {
    const voices = window.speechSynthesis.getVoices().filter((voice) => /^en[-_]/i.test(voice.lang));
    if (voices.length === 0) return null;
    for (const pattern of VOICE_PREFERENCE) {
      const match = voices.find((voice) => pattern.test(voice.name) && /en[-_]US/i.test(voice.lang))
        ?? voices.find((voice) => pattern.test(voice.name));
      if (match) return match;
    }
    return voices.find((voice) => /en[-_]US/i.test(voice.lang)) ?? voices[0];
  }

  private get sfx(): SfxEngine | null {
    if (this.engine) return this.engine;
    try {
      this.engine = new SfxEngine();
      this.engine.master.gain.value = this.muted ? 0 : 0.9;
      this.engine.setAmbience(this.pendingAmbience);
    } catch (error) {
      console.warn("Web Audio is unavailable", error);
      return null;
    }
    return this.engine;
  }

  /** Must be called from a user gesture at least once (autoplay policy). */
  async unlock(): Promise<void> {
    const engine = this.sfx;
    if (engine && engine.ctx.state !== "running") {
      try { await engine.ctx.resume(); } catch { /* ignored */ }
    }
    // Safari/iOS only allow speech after a gesture: prime it with a silent utterance.
    if ("speechSynthesis" in window && !window.speechSynthesis.speaking) {
      const primer = new SpeechSynthesisUtterance(" ");
      primer.volume = 0;
      window.speechSynthesis.speak(primer);
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.engine) this.engine.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.engine.ctx.currentTime, 0.05);
    if (muted) this.stopVoice();
  }

  setWeather(weather: Weather | "storm" | "none"): void {
    this.pendingAmbience = weather;
    this.engine?.setAmbience(weather);
  }

  play(name: SfxName, index = 0): void {
    const engine = this.engine;
    if (!engine || this.muted || engine.ctx.state !== "running") return;
    switch (name) {
      case "page": engine.pageFlip(); break;
      case "cover": engine.coverOpen(); break;
      case "chime": engine.chime(); break;
      case "correct": engine.correct(); break;
      case "wrong": engine.wrong(); break;
      case "pop": engine.pop(index); break;
      case "gust": engine.gust(); break;
      case "thunder": engine.thunder(); break;
      case "twinkle": engine.twinkle(); break;
    }
  }

  stopVoice(): void {
    this.voiceSequence += 1;
    this.activeVoiceResolve?.();
    this.activeVoiceResolve = null;
    try { this.activeSource?.stop(); } catch { /* not started */ }
    this.activeSource = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    this.engine?.duck(false);
  }

  /**
   * Speaks a line: a pre-rendered clip from the manifest if one exists,
   * otherwise the browser's English TTS. Always resolves (with a watchdog),
   * so the story can never get stuck waiting for a voice that never ends.
   */
  playVoice(audioKey: string, text: string, options: VoiceOptions = {}): Promise<void> {
    this.stopVoice();
    const sequence = this.voiceSequence;
    const words = text.split(/\s+/).filter(Boolean);
    const wordStarts: number[] = [];
    let cursor = 0;
    words.forEach((word) => { const at = text.indexOf(word, cursor); wordStarts.push(at); cursor = at + word.length; });
    let wordTimer = 0;
    let gotBoundary = false;
    const emit = (index: number) => { if (sequence === this.voiceSequence || index === -1) options.onWord?.(index); };
    // Fallback karaoke timing for voices that never fire boundary events.
    const startEstimate = (perWord: number, delay = 0) => {
      if (!options.onWord) return;
      let index = 0;
      const tick = () => {
        if (gotBoundary || index >= words.length) return;
        emit(index);
        index += 1;
        wordTimer = window.setTimeout(tick, perWord * (0.7 + Math.min(words[index - 1].length, 10) * 0.06));
      };
      wordTimer = window.setTimeout(tick, delay);
    };
    return new Promise<void>((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(watchdog);
        window.clearTimeout(wordTimer);
        emit(-1);
        if (sequence === this.voiceSequence) {
          this.activeVoiceResolve = null;
          this.activeSource = null;
          this.engine?.duck(false);
        }
        resolve();
      };
      const watchdog = window.setTimeout(finish, 1600 + text.split(/\s+/).length * 650);
      this.activeVoiceResolve = finish;
      if (this.muted) { finish(); return; }
      this.engine?.duck(true);

      const source = manifest[audioKey];
      const speakWithWords = () => {
        startEstimate(330, 250);
        this.speak(text, finish, (charIndex) => {
          gotBoundary = true;
          let index = 0;
          for (let i = 0; i < wordStarts.length; i += 1) if (wordStarts[i] <= charIndex) index = i;
          emit(index);
        });
      };
      if (!source || !this.engine) {
        speakWithWords();
        return;
      }
      void this.loadBuffer(source).then((buffer) => {
        if (finished || sequence !== this.voiceSequence) return;
        if (!buffer || !this.engine) { speakWithWords(); return; }
        startEstimate((buffer.duration * 1000) / Math.max(1, words.length));
        const node = this.engine.ctx.createBufferSource();
        node.buffer = buffer;
        node.connect(this.engine.voiceOutput);
        node.onended = finish;
        node.start();
        this.activeSource = node;
      });
    });
  }

  private loadBuffer(url: string): Promise<AudioBuffer | null> {
    let pending = this.buffers.get(url);
    if (!pending) {
      const engine = this.engine;
      pending = !engine ? Promise.resolve(null) : fetch(url)
        .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(response.statusText))))
        .then((data) => engine.ctx.decodeAudioData(data))
        .catch(() => null);
      this.buffers.set(url, pending);
    }
    return pending;
  }

  private speak(text: string, onComplete: () => void, onBoundary?: (charIndex: number) => void): void {
    if (!("speechSynthesis" in window)) { onComplete(); return; }
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.85;
    utterance.pitch = 1.08;
    this.englishVoice ??= this.pickVoice();
    if (this.englishVoice) utterance.voice = this.englishVoice;
    utterance.onend = onComplete;
    utterance.onerror = onComplete;
    if (onBoundary) utterance.onboundary = (event) => { if (event.name === "word" || event.name === undefined) onBoundary(event.charIndex); };
    // Chrome can leave the queue paused after cancel(); resume defensively.
    if (synth.paused) synth.resume();
    synth.speak(utterance);
  }
}

export const audioManager = new AudioManager();
