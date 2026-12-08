import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { story } from "../data/story";
import type { BadgeId, SceneId, Weather } from "../types/story";

interface StoryState {
  currentSceneId: SceneId;
  weather: Weather;
  badges: BadgeId[];
  path: string[];
  history: SceneId[];
  feedbackId: string | null;
  hasOpened: boolean;
  muted: boolean;
  openBook: () => void;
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
  feedbackId: null,
  hasOpened: false,
  muted: false
};

export const useStoryStore = create<StoryState>()(
  persist(
    (set, get) => ({
      ...initial,
      openBook: () => set({ hasOpened: true }),
      choose: (choiceId) => {
        const state = get();
        const scene = story.scenes[state.currentSceneId];
        const choice = scene.choices.find((candidate) => candidate.id === choiceId);
        if (!choice) return;
        if (choice.restart) {
          set({ ...initial, muted: state.muted, hasOpened: true });
          return;
        }
        if (choice.feedbackId) {
          set({ feedbackId: choice.feedbackId });
          return;
        }
        const targetId = choice.target ?? state.currentSceneId;
        const target = story.scenes[targetId];
        const badges = choice.badge && !state.badges.includes(choice.badge)
          ? [...state.badges, choice.badge]
          : state.badges;
        set({
          currentSceneId: targetId,
          weather: choice.weather ?? target.weather,
          badges,
          path: choice.pathLabel ? [...state.path, choice.pathLabel] : state.path,
          history: [...state.history, targetId],
          feedbackId: null
        });
      },
      dismissFeedback: () => set({ feedbackId: null }),
      restart: () => set((state) => ({ ...initial, muted: state.muted })),
      toggleMuted: () => set((state) => ({ muted: !state.muted }))
    }),
    {
      name: "dorothy-weather-story-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ currentSceneId, weather, badges, path, history, hasOpened, muted }) => ({
        currentSceneId,
        weather,
        badges,
        path,
        history,
        hasOpened,
        muted
      })
    }
  )
);
