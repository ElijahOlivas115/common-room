
import type {
  RejectedWordStatus,
} from "../types";

export function normalizeWord(
  word: string
): string {
  return word.trim().toLowerCase();
}

export function validateWordShape(
  input: string,
  letters: string,
  center: string
): RejectedWordStatus | null {
  const word = normalizeWord(input);

  if (word.length < 4) {
    return "too_short";
  }

  if (
    !/^[a-z]+$/.test(word) ||
    word.length > 100
  ) {
    return "invalid_letters";
  }

  if (!word.includes(center)) {
    return "missing_center";
  }

  if (
    [...word].some(
      (letter) => !letters.includes(letter)
    )
  ) {
    return "invalid_letters";
  }

  return null;
}

export function shuffleLetters(
  letters: string[]
): string[] {
  const shuffled = [...letters];

  for (
    let i = shuffled.length - 1;
    i > 0;
    i--
  ) {
    const j = Math.floor(
      Math.random() * (i + 1)
    );

    [shuffled[i], shuffled[j]] = [
      shuffled[j],
      shuffled[i],
    ];
  }

  return shuffled;
}

export function getOuterLetters(
  letters: string,
  center: string
): string[] {
  return [...letters].filter(
    (letter) => letter !== center
  );
}
