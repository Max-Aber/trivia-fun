// hostGame.ts
// The rules of a Game Master game, written as a reducer: (state, action) => new state.
// Scores are never stored directly; they are worked out from the list of score changes,
// so Undo just removes the last change. Used by the Host screens.

import type {
  CategoryId,
  Difficulty,
  HostGameState,
  PlayerScore,
  Question,
} from "../data/types.ts";

// What the host chose on the setup screen.
export interface HostSetup {
  players: string[];
  targetPoints: number;
  showOptionsOnTv: boolean;
  categories: CategoryId[];
  difficulties: Difficulty[];
}

// Starts a new game with everyone on 0 points and no question on screen yet.
export function createHostGame(setup: HostSetup): HostGameState {
  return {
    players: [...setup.players],
    targetPoints: setup.targetPoints,
    showOptionsOnTv: setup.showOptionsOnTv,
    categories: [...setup.categories],
    difficulties: [...setup.difficulties],
    scoreChanges: [],
    currentQuestion: null,
    currentOptions: [],
    isRevealed: false,
    areChoicesOnTv: false,
    questionsAsked: 0,
    hasEnded: false,
  };
}

// Everything the host can do to the game.
export type HostAction =
  // Put a new question on screen (Next question / Skip / first question), unrevealed.
  | { type: "showQuestion"; question: Question; options: string[] }
  // Show the answer and fun fact (on the TV too).
  | { type: "reveal" }
  // Show the four choices on the TV, as a hint when the room is stuck.
  | { type: "showChoices" }
  // Give or take one point from a player.
  | { type: "changeScore"; playerName: string; delta: 1 | -1 }
  // Take back the last score change.
  | { type: "undo" }
  // Stop the game now (End game button or the quit box).
  | { type: "endGame" };

// Applies one host action and returns the new game. Nothing changes once the game has ended.
export function hostGameReducer(state: HostGameState, action: HostAction): HostGameState {
  if (state.hasEnded) {
    return state;
  }
  switch (action.type) {
    case "showQuestion":
      return {
        ...state,
        currentQuestion: action.question,
        currentOptions: [...action.options],
        isRevealed: false,
        // Each new question starts hidden unless the host chose "always show" at setup.
        areChoicesOnTv: state.showOptionsOnTv,
        questionsAsked: state.questionsAsked + 1,
      };
    case "reveal":
      return { ...state, isRevealed: true };
    case "showChoices":
      return { ...state, areChoicesOnTv: true };
    case "changeScore":
      return changeScore(state, action.playerName, action.delta);
    case "undo":
      return { ...state, scoreChanges: state.scoreChanges.slice(0, -1) };
    case "endGame":
      return { ...state, hasEnded: true };
    default:
      // An action this version does not know (e.g. from an out-of-date page) changes nothing,
      // instead of wiping the game and blanking the screen.
      return state;
  }
}

// Records a +1 or −1. A −1 at 0 points is ignored (not recorded) so Undo stays correct.
function changeScore(state: HostGameState, playerName: string, delta: 1 | -1): HostGameState {
  if (!state.players.includes(playerName)) {
    return state;
  }
  if (scoreOf(state, playerName) + delta < 0) {
    return state;
  }
  const changed = { ...state, scoreChanges: [...state.scoreChanges, { playerName, delta }] };
  // Reaching the target ends the game straight away.
  if (findWinner(changed) !== null) {
    changed.hasEnded = true;
  }
  return changed;
}

// Adds up one player's score changes.
function scoreOf(game: HostGameState, playerName: string): number {
  let score = 0;
  for (const change of game.scoreChanges) {
    if (change.playerName === playerName) {
      score += change.delta;
    }
  }
  return score;
}

// Every player's current points, in the order they were added.
export function computeScores(game: HostGameState): PlayerScore[] {
  return game.players.map((name) => ({ name, score: scoreOf(game, name) }));
}

// The first player who has reached the target points, or null if nobody has yet.
export function findWinner(game: HostGameState): string | null {
  for (const entry of computeScores(game)) {
    if (entry.score >= game.targetPoints) {
      return entry.name;
    }
  }
  return null;
}
