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

export type SpriteKey =
  | "house"
  | "dorothy"
  | "dorothyWinter"
  | "dorothySwim"
  | "toto"
  | "totoSwim"
  | "em"
  | "birdPost"
  | "flower"
  | "flowers"
  | "door"
  | "mapTorn"
  | "mapGlinda"
  | "glinda"
  | "city"
  | "tornado"
  | "snowman"
  | "cakeTable"
  | "doughnut"
  | "lake"
  | "adventureMap"
  | "tree"
  | "bunting"
  | "glue";

export type IdleMotion = "none" | "bob" | "sway" | "dance" | "spin" | "swim" | "flutter";
export type ReactionMotion = "tilt" | "shake" | "hop" | "spin" | "fade" | "flap";

export type Vector3Tuple = [number, number, number];

export interface StoryProp {
  id: string;
  sprite: SpriteKey;
  position: Vector3Tuple;
  rotation?: Vector3Tuple;
  scale?: number;
  /** Lies flat on the page instead of popping up (lakes, maps). */
  flat?: boolean;
  idle?: IdleMotion;
  /** Only pops up while this feedback card is open (comic reactions). */
  showOn?: string;
  /** Only stands up while this weather is showing (e.g. the Kansas tornado). */
  onlyWeather?: Weather;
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
  reaction?: { prop: string; motion: ReactionMotion };
}

export interface Scene {
  id: SceneId;
  chapter: string;
  title: string;
  caption: string;
  lesson?: string;
  weather: Weather;
  dialogue: SpokenLine;
  speaker?: { name: string; sprite: SpriteKey };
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
