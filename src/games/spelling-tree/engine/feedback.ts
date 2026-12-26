
import type {
  WordSubmissionResponse,
} from "../types";

export interface WordFeedback {
  message: string;
  tone: "success" | "pangram" | "neutral" | "error";
}

export function getWordFeedback(
  response: WordSubmissionResponse
): WordFeedback {
  switch (response.status) {
    case "accepted":
      return {
        message: `Nice! +${response.points} points`,
        tone: "success",
      };

    case "pangram":
      return {
        message: `Pangram! +${response.points} points`,
        tone: "pangram",
      };

    case "duplicate":
      return {
        message: "Already found!",
        tone: "neutral",
      };

    case "too_short":
      return {
        message: "Words must contain at least four letters",
        tone: "neutral",
      };

    case "missing_center":
      return {
        message: "Words must contain the center letter",
        tone: "neutral",
      };

    case "invalid_letters":
      return {
        message: "Only use the available letters",
        tone: "neutral",
      };

    case "not_in_dictionary":
      return {
        message: "Word not in list",
        tone: "neutral",
      };
  }
}
