export interface StoryChoice {
  id: string;
  text: string;
}

export interface Character {
  name: string;
  archetype: string;
  appearance: string; // General/Other details
  hairstyle: string;
  clothing: string;
  accessory: string;
}

export interface Antagonist {
  name: string;
  title: string;
  appearance: string;
}

export interface ComicPanelData {
  id: string;
  narrative: string;
  imageUrl: string;
  choices: string[]; // Raw strings for the next step logic
  imagePrompt: string; // Keep for context
  // UI feedback for this specific panel
  integrityChange?: number; 
  scoreReward?: number;
  isBoss?: boolean;
}

export interface StoryState {
  panels: ComicPanelData[];
  isGenerating: boolean;
  isImageGenerating: boolean;
  currentChoices: string[];
  genre: string | null;
  character: Character | null;
  antagonist: Antagonist | null;
  error: string | null;
  score: number;
  integrity: number;
  turnsSinceBoss: number;
}

export enum GenerationStage {
  IDLE,
  WRITING,
  DRAWING,
  COMPLETE,
  GAME_OVER
}