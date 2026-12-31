
import {
  useState,
  useRef,
} from "react";

import {
  Shuffle,
  Delete,
  Check,
} from "lucide-react";

import LetterHive from "./components/LetterHive";
import SpellingTreeScore from "./components/SpellingTreeScore";
import FoundWords from "./components/FoundWords";
import SpellingTreeHints from "./components/SpellingTreeHints";

import type {
  FoundWord,
} from "./components/FoundWords";

import type {
  SpellingTreeConfiguration,
} from "./types";

import {
  normalizeWord,
  validateWordShape,
  getOuterLetters,
  shuffleLetters,
} from "./engine/rules";

import {
  getWordFeedback,
} from "./engine/feedback";

import type {
  WordFeedback,
} from "./engine/feedback";

import {
  submitSpellingTreeWord,
} from "./spellingTreeService";

import "./spellingTree.css";

interface SpellingTreeGameProps {
  configuration: SpellingTreeConfiguration;
  sessionId: string;
  initialWords: FoundWord[];
}

export default function SpellingTreeGame({
  configuration,
  sessionId,
  initialWords,
}: SpellingTreeGameProps) {
  const { letters, center } = configuration;

  const [outerLetters, setOuterLetters] =
    useState(() =>
      getOuterLetters(letters, center)
    );

  const [word, setWord] = useState("");

  const [foundWords, setFoundWords] =
    useState<FoundWord[]>(initialWords);

  const [feedback, setFeedback] =
    useState<WordFeedback | null>(null);

  const [submitting, setSubmitting] =
    useState(false);

  const [needsRefresh, setNeedsRefresh] =
    useState(false);

  const submissionLock = useRef(false);

  const inputRef =
    useRef<HTMLInputElement>(null);

  const score = foundWords.reduce(
    (sum, entry) => sum + entry.points,
    0
  );

  const pangramsFound = foundWords.filter(
    (entry) => entry.isPangram
  ).length;

  const completed =
    foundWords.length >= configuration.totalWords;

  const disabled =
    submitting || completed || needsRefresh;

  function addLetter(letter: string) {
    if (disabled) return;

    setWord((previous) =>
      previous.length < 100
        ? previous + letter
        : previous
    );

    setFeedback(null);
  }

  function deleteLetter() {
    if (disabled) return;

    setWord((previous) =>
      previous.slice(0, -1)
    );

    setFeedback(null);
  }

  function shuffle() {
    if (disabled) return;

    setOuterLetters((previous) =>
      shuffleLetters(previous)
    );
  }

  function updateWord(value: string) {
    if (disabled) return;

    setWord(
      value.toLowerCase()
        .replace(/[^a-z]/g, "")
        .slice(0, 100)
    );

    setFeedback(null);
  }

  async function submitWord() {
    if (
      disabled ||
      submissionLock.current
    ) {
      return;
    }

    const normalized = normalizeWord(word);

    const shapeError = validateWordShape(
      normalized,
      letters,
      center
    );

    if (shapeError) {
      setFeedback(
        getWordFeedback({
          status: shapeError,
        })
      );

      setWord("");
      return;
    }

    if (
      foundWords.some(
        (entry) => entry.word === normalized
      )
    ) {
      setFeedback(
        getWordFeedback({
          status: "duplicate",
        })
      );

      setWord("");
      return;
    }

    submissionLock.current = true;
    setSubmitting(true);
    setFeedback(null);

    try {
      const response =
        await submitSpellingTreeWord(
          sessionId,
          normalized
        );

      setFeedback(
        getWordFeedback(response)
      );

      if (
        response.status === "accepted" ||
        response.status === "pangram"
      ) {
        const updatedWords = [
          ...foundWords,
          {
            word: response.word,
            points: response.points,
            isPangram: response.isPangram,
          },
        ];

        setFoundWords(updatedWords);

        const localScore = updatedWords.reduce(
          (sum, entry) => sum + entry.points,
          0
        );

        if (
          response.wordsFound !==
            updatedWords.length ||
          response.score !== localScore
        ) {
          setNeedsRefresh(true);
        }
      }

      if (response.status === "duplicate") {
        setNeedsRefresh(true);
      }

      setWord("");
    } catch {
      setFeedback({
        message:
          "Unable to submit. Please try again.",
        tone: "error",
      });
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="st-game">
      <SpellingTreeScore
        score={score}
        wordsFound={foundWords.length}
        pangramsFound={pangramsFound}
        maximumScore={configuration.maximumScore}
        totalWords={configuration.totalWords}
        totalPangrams={configuration.totalPangrams}
        geniusScore={configuration.geniusScore}
      />

      {completed && (
        <div
          className="st-completion"
          role="status"
        >
          <Check size={22} />
          <div>
            <strong>Magnificent!</strong>
            <p>
              You discovered every word
              in this Tree.
            </p>
          </div>
        </div>
      )}

      {needsRefresh && (
        <div
          className="st-sync-notice"
          role="status"
        >
          Your progress has changed on another
          device, or a previous submission
          has already been saved.

          <button
            type="button"
            className="st-control"
            onClick={() =>
              window.location.reload()
            }
          >
            Refresh progress
          </button>
        </div>
      )}

<form
  className="st-play-area"
  onSubmit={(event) => {
    event.preventDefault();
    void submitWord();
  }}
  onKeyDown={(event) => {
    if (
      event.target instanceof HTMLInputElement ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      disabled
    ) {
      return;
    }

    if (/^[a-zA-Z]$/.test(event.key)) {
      event.preventDefault();
      addLetter(event.key.toLowerCase());
      inputRef.current?.focus();
    } else if (event.key === "Backspace") {
      event.preventDefault();
      deleteLetter();
      inputRef.current?.focus();
    }
  }}
>

        <div
          className={
            feedback
              ? `st-feedback st-feedback-${feedback.tone}`
              : "st-feedback"
          }
          role="status"
          aria-live="polite"
        >
          {submitting
            ? "Checking word..."
            : feedback?.message ?? ""}
        </div>

        <input
          ref={inputRef}
          className="st-word-input"
          type="text"
          value={word.toUpperCase()}
          onChange={(event) =>
            updateWord(event.target.value)
          }
          placeholder="Enter a word"
          aria-label="Your word"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          inputMode="none"
          disabled={disabled}
          maxLength={100}
        />

        <LetterHive
          center={center}
          outerLetters={outerLetters}
          onLetter={addLetter}
          disabled={disabled}
        />

        <div className="st-controls">
          <button
            type="button"
            className="st-control"
            onClick={deleteLetter}
            disabled={disabled}
          >
            <Delete size={18} />
            Delete
          </button>

          <button
            type="button"
            className="st-control st-shuffle"
            onClick={shuffle}
            disabled={disabled}
            aria-label="Shuffle letters"
          >
            <Shuffle size={21} />
          </button>

          <button
            type="submit"
            className="st-control st-enter"
            disabled={disabled || !word}
          >
            Enter
          </button>
        </div>

        <p className="st-instructions">
          Make words of at least four letters.
          Every word must contain the root letter.
          Letters may be used more than once.
        </p>
      </form>

      <FoundWords words={foundWords} />

      <SpellingTreeHints
        configuration={configuration}
        foundWords={foundWords}
      />
    </div>
  );
}
