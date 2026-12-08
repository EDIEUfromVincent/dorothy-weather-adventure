import { Howl, Howler } from "howler";
import manifestData from "../data/audioManifest.json";
import type { AudioManifest } from "../types/story";

const manifest = manifestData as AudioManifest;

class AudioManager {
  private readonly sounds = new Map<string, Howl>();
  private voice: Howl | null = null;
  private bgm: Howl | null = null;
  private muted = false;
  private voiceSequence = 0;
  private activeVoiceResolve: (() => void) | null = null;

  async unlock(): Promise<void> {
    if (Howler.ctx?.state === "suspended") await Howler.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    Howler.mute(muted);
    if (muted) {
      this.voiceSequence += 1;
      this.activeVoiceResolve?.();
      this.activeVoiceResolve = null;
      this.voice?.stop();
      this.voice = null;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    }
  }

  playVoice(audioKey: string, fallbackText: string): Promise<void> {
    const sequence = ++this.voiceSequence;
    this.activeVoiceResolve?.();
    this.activeVoiceResolve = null;
    this.voice?.stop();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    return new Promise<void>((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (sequence === this.voiceSequence) {
          this.activeVoiceResolve = null;
          this.voice = null;
        }
        resolve();
      };
      this.activeVoiceResolve = finish;
      const source = manifest[audioKey];
      if (!source) {
        this.speakFallback(fallbackText, finish);
        return;
      }
      this.voice = new Howl({
        src: [source],
        html5: false,
        preload: true,
        volume: 0.92,
        onend: finish,
        onloaderror: () => this.speakFallback(fallbackText, finish),
        onplayerror: () => this.speakFallback(fallbackText, finish)
      });
      this.voice.play();
    });
  }

  playSfx(audioKey: string, volume = 0.7): void {
    const source = manifest[audioKey];
    if (!source) return;
    let sound = this.sounds.get(audioKey);
    if (!sound) {
      sound = new Howl({ src: [source], volume, preload: true });
      this.sounds.set(audioKey, sound);
    }
    sound.play();
  }

  playBgm(audioKey = "bgm_main"): void {
    const source = manifest[audioKey];
    if (!source || this.bgm?.playing()) return;
    this.bgm?.unload();
    this.bgm = new Howl({ src: [source], loop: true, volume: 0.24, preload: true });
    this.bgm.play();
  }

  stopAll(): void {
    this.voiceSequence += 1;
    this.activeVoiceResolve?.();
    this.activeVoiceResolve = null;
    this.voice?.stop();
    this.bgm?.stop();
    this.sounds.forEach((sound) => sound.stop());
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  private speakFallback(text: string, onComplete: () => void): void {
    if (!("speechSynthesis" in window) || this.muted) {
      onComplete();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.82;
    utterance.pitch = 1.04;
    utterance.onend = onComplete;
    utterance.onerror = onComplete;
    const voice = window.speechSynthesis.getVoices().find((candidate) => candidate.lang === "en-US");
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }
}

export const audioManager = new AudioManager();
