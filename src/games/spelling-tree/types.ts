
import type {
  Puzzle,
} from "../../core/gameplayTypes";

export type HintMatrix = Record<
  string,
  Record<string, number>
>;

export type TwoLetterHints = Record<string, number>;

export interface SpellingTreeConfiguration {
  letters: string;
  center: string;
  totalWords: number;
  totalPangrams: number;
  maximumScore: number;
  geniusScore: number;
  hintMatrix: HintMatrix;
  twoLetterHints?: TwoLetterHints;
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


export type RejectedWordStatus =
  | "duplicate"
  | "too_short"
  | "missing_center"
  | "invalid_letters"
  | "not_in_dictionary";

export interface RejectedWordResponse {
  status: RejectedWordStatus;
}

export interface AcceptedWordResponse {
  status: "accepted" | "pangram";
  submissionId: string;
  word: string;
  points: number;
  isPangram: boolean;
  score: number;
  wordsFound: number;
  pangramsFound: number;
  completed: boolean;
}

export type WordSubmissionResponse =
  | AcceptedWordResponse
  | RejectedWordResponse;
