// types.ts
// The shapes of the data the whole app shares: questions, settings, saved results, host game.
// Nothing here runs; these are descriptions that TypeScript checks the rest of the code against.

// How hard a question is.
export type Difficulty = "easy" | "medium" | "hard";

// The API's name for a category.
export type CategoryId =
  | "general_knowledge"
  | "science"
  | "history"
  | "geography"
  | "film_and_tv"
  | "music"
  | "arts_and_literature"
  | "sport_and_leisure"
  | "food_and_drink"
  | "society_and_culture";

// One question as the players receive it (no editor-only fields).
export interface Question {
  id: string;
  question: string;
  answer: string;
  acceptedAnswers: string[];
  wrongOptions: string[];
  category: string;
  difficulty: Difficulty;
  funFact: string;
}

// Whether the player picks from 4 options or types the answer.
export type AnswerType = "choice" | "typed";

// The names of the six colour themes (each one is a block in themes.css).
export type ThemeName =
  "charcoal-gold" | "paper-light" | "ember-warm" | "neon-night" | "pastel-dream" | "high-contrast";

// The player's preferences, remembered on the device.
export interface Settings {
  theme: ThemeName;
  isSoundOn: boolean;
}

// The best Individual result for one answer type + question count.
export interface PersonalBest {
  score: number;
  totalTimeMs: number;
}

// Personal bests keyed by "<answerType>-<questionCount>", for example "choice-10".
export type PersonalBests = Record<string, PersonalBest>;

// One finished Daily Challenge.
export interface DailyResult {
  dateKey: string;
  score: number;
  totalTimeMs: number;
  // true for each question answered correctly, in order.
  answers: boolean[];
}

// One +1 or −1 given to a player by the host. Undo removes the last one.
export interface ScoreChange {
  playerName: string;
  delta: 1 | -1;
}

// The whole Game Master game. Saved after every change so a refresh can resume it.
export interface HostGameState {
  players: string[];
  targetPoints: number;
  showOptionsOnTv: boolean;
  categories: CategoryId[];
  difficulties: Difficulty[];
  scoreChanges: ScoreChange[];
  // The question on screen (kept whole, so a resumed game needs no download), with its options
  // in the shuffled order shown.
  currentQuestion: Question | null;
  currentOptions: string[];
  isRevealed: boolean;
  // Whether the TV shows the four choices for the current question (host pressed Show choices).
  areChoicesOnTv: boolean;
  questionsAsked: number;
  hasEnded: boolean;
}

// A player's name and current points, as shown on scoreboards.
export interface PlayerScore {
  name: string;
  score: number;
}

// A question ready to show: the question plus its 4 options in the shuffled order.
export interface ShownQuestion {
  question: Question;
  options: string[];
}
