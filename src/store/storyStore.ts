import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { story } from "../data/story";
import type { BadgeId, SceneId, Weather } from "../types/story";

export interface LearnedPhrase {
  text: string;
  lesson: string;
}

export interface Spotlight { en: string; ko: string; x: number; y: number; key: number }

interface StoryState {
  /** Word bubble shown after tapping a cut-out (x/y in % of the art page). */
  spotlight: Spotlight | null;
  setSpotlight: (spotlight: Spotlight | null) => void;
  currentSceneId: SceneId;
  weather: Weather;
  badges: BadgeId[];
  path: string[];
  history: SceneId[];
  phrases: LearnedPhrase[];
  feedbackId: string | null;
  hasOpened: boolean;
  muted: boolean;
  /** Weather shown live while a choice is being spoken, before the page turns. */
  previewWeather: Weather | null;
  /** The tornado is picking up the house (windy choice in Kansas). */
  storm: boolean;
  /** Increments on every correct answer to fire the sparkle burst. */
  celebrate: number;
  openBook: () => void;
  preview: (choiceId: string) => void;
  choose: (choiceId: string) => void;
  dismissFeedback: () => void;
  restart: () => void;
  toggleMuted: () => void;
}

const initial = {
  currentSceneId: story.startScene,
  weather: story.scenes[story.startScene].weather,
  badges: [] as BadgeId[],
  path: [] as string[],
  history: [story.startScene] as SceneId[],
  phrases: [] as LearnedPhrase[],
  feedbackId: null,
  previewWeather: null,
  storm: false,
  celebrate: 0
};

export const useStoryStore = create<StoryState>()(
  persist(
    (set, get) => ({
      ...initial,
      hasOpened: false,
      muted: false,
      spotlight: null,
      setSpotlight: (spotlight) => set({ spotlight }),
      openBook: () => set({ hasOpened: true }),
      preview: (choiceId) => {
        const state = get();
        const choice = story.scenes[state.currentSceneId].choices.find((candidate) => candidate.id === choiceId);
        if (!choice || choice.feedbackId) return;
        set({
          previewWeather: choice.weather ?? null,
          storm: choice.weather === "windy" && choice.target === "oz"
        });
      },
      choose: (choiceId) => {
        const state = get();
        const scene = story.scenes[state.currentSceneId];
        const choice = scene.choices.find((candidate) => candidate.id === choiceId);
        if (!choice) return;
        if (choice.restart) {
          set({ ...initial, hasOpened: true });
          return;
        }
        if (choice.feedbackId) {
          set({ feedbackId: choice.feedbackId, previewWeather: null, storm: false });
          return;
        }
        const targetId = choice.target ?? state.currentSceneId;
        const target = story.scenes[targetId];
        const badges = choice.badge && !state.badges.includes(choice.badge)
          ? [...state.badges, choice.badge]
          : state.badges;
        const lesson = scene.lesson ?? "Review";
        const phrases = state.phrases.some((phrase) => phrase.text === choice.label)
          ? state.phrases
          : [...state.phrases, { text: choice.label, lesson }];
        set({
          currentSceneId: targetId,
          weather: target.weather,
          badges,
          phrases,
          path: choice.pathLabel ? [...state.path, choice.pathLabel] : state.path,
          history: [...state.history, targetId],
          feedbackId: null,
          previewWeather: null,
          storm: false,
          celebrate: state.celebrate + 1
        });
      },
      dismissFeedback: () => set({ feedbackId: null }),
      restart: () => set({ ...initial }),
      toggleMuted: () => set((state) => ({ muted: !state.muted }))
    }),
    {
      name: "dorothy-weather-story",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ currentSceneId, weather, badges, path, history, phrases, muted }) => ({
        currentSceneId, weather, badges, path, history, phrases, muted
      }),
      // Ignore saves that point at scenes which no longer exist.
      merge: (persisted, current) => {
        const saved = persisted as Partial<StoryState> | undefined;
        if (!saved?.currentSceneId || !(saved.currentSceneId in story.scenes)) return current;
        return { ...current, ...saved };
      }
    }
  )
);
