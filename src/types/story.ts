export type Weather = "windy" | "sunny" | "raining" | "snowing" | "hot";

export type SceneId =
  | "home"
  | "sunColor"
  | "sunAge"
  | "rainItem"
  | "rainWho"
  | "oz"
  | "dance"
  | "snow"
  | "lake"
  | "ending";

export type BadgeId =
  | "wind"
  | "sun"
  | "rain"
  | "color"
  | "age"
  | "thing"
  | "person"
  | "dance"
  | "snow"
  | "kind"
  | "lake";

export type FallbackProp =
  | "house"
  | "person"
  | "dog"
  | "bird"
  | "door"
  | "map"
  | "witch"
  | "flower"
  | "city"
  | "snowman"
  | "doughnut"
  | "lake";

export type Vector3Tuple = [number, number, number];

export interface StoryProp {
  id: string;
  asset: string;
  fallback: FallbackProp;
  position: Vector3Tuple;
  rotation?: Vector3Tuple;
  scale?: number;
}

export interface SpokenLine {
  text: string;
  audioKey: string;
}

export interface Choice {
  id: string;
  label: string;
  guide: string;
  audioKey: string;
  target?: SceneId;
  weather?: Weather;
  badge?: BadgeId;
  pathLabel?: string;
  feedbackId?: string;
  restart?: boolean;
}

export interface Feedback {
  id: string;
  title: string;
  message: string;
  emoji: string;
  audioKey: string;
}

export interface Scene {
  id: SceneId;
  chapter: string;
  title: string;
  caption: string;
  weather: Weather;
  dialogue: SpokenLine;
  guide: string;
  choices: Choice[];
  props: StoryProp[];
  ending?: boolean;
}

export interface BadgeDefinition {
  id: BadgeId;
  emoji: string;
  label: string;
}

export interface StoryDefinition {
  startScene: SceneId;
  badges: Record<BadgeId, BadgeDefinition>;
  feedback: Record<string, Feedback>;
  scenes: Record<SceneId, Scene>;
}

export type AudioManifest = Record<string, string>;
