
import { Sparkles } from "lucide-react";

export interface FoundWord {
  word: string;
  points: number;
  isPangram: boolean;
}

interface FoundWordsProps {
  words: FoundWord[];
}

export default function FoundWords({
  words,
}: FoundWordsProps) {
  const sortedWords = [...words].sort(
    (a, b) =>
      a.word.slice(0, 2).localeCompare(
        b.word.slice(0, 2)
      ) ||
      a.word.length - b.word.length ||
      a.word.localeCompare(b.word)
  );

  return (
    <details className="st-panel st-details" open>
      <summary>
        Your discoveries ({words.length})
      </summary>

      {words.length === 0 ? (
        <p className="st-muted">
          Your found words will appear here.
        </p>
      ) : (
        <div className="st-found-grid">
          {sortedWords.map((entry) => (
            <div
              key={entry.word}
              className={
                entry.isPangram
                  ? "st-found-word st-found-pangram"
                  : "st-found-word"
              }
            >
              <span>
                {entry.isPangram && (
                  <Sparkles
                    size={13}
                    aria-label="Pangram"
                  />
                )}

                {entry.word}
              </span>

              <small>+{entry.points}</small>
            </div>
          ))}
        </div>
      )}
    </details>
  );
}
