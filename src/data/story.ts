import rawStory from "./scenes.json";
import type { StoryDefinition } from "../types/story";

export const story = rawStory as unknown as StoryDefinition;
