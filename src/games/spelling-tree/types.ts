
import type {
  Puzzle,
} from "../../core/gameplayTypes";

export type HintMatrix = Record<
  string,
  Record<string, number>
>;

export interface SpellingTreeConfiguration {
  letters: string;
  center: string;
  totalWords: number;
  totalPangrams: number;
  maximumScore: number;
  geniusScore: number;
  hintMatrix: HintMatrix;
  lexiconVersion: string;
}

export type SpellingTreePuzzle =
  Puzzle<SpellingTreeConfiguration>;

export interface SpellingTreeStatistics {
  wordsFound: number;
  pangramsFound: number;
}

export interface SpellingTreeSubmission {
  word: string;
  isPangram: boolean;
}
