
import { Lightbulb } from "lucide-react";

import type {
  SpellingTreeConfiguration,
} from "../types";

import type { FoundWord } from "./FoundWords";

interface SpellingTreeHintsProps {
  configuration: SpellingTreeConfiguration;
  foundWords: FoundWord[];
}

export default function SpellingTreeHints({
  configuration,
  foundWords,
}: SpellingTreeHintsProps) {
  const {
    letters,
    hintMatrix,
    twoLetterHints,
    totalWords,
    totalPangrams,
    maximumScore,
    geniusScore,
  } = configuration;

  const lengths = Array.from(
    new Set(
      Object.values(hintMatrix)
        .flatMap((row) => Object.keys(row))
        .map(Number)
    )
  ).sort((a, b) => a - b);

  const sortedLetters = [...letters].sort();

  const sortedPrefixes = Object.entries(
    twoLetterHints ?? {}
  ).sort(([a], [b]) => a.localeCompare(b));

  const foundByCell: Record<
    string,
    Record<string, number>
  > = {};

  const foundByPrefix: Record<string, number> = {};
  const foundByLetter: Record<string, number> = {};
  const foundByLength: Record<string, number> = {};

  for (const entry of foundWords) {
    const word = entry.word.toLowerCase();

    if (!word) continue;

    const initial = word[0];
    const length = String(word.length);
    const prefix = word.slice(0, 2);

    foundByCell[initial] ??= {};

    foundByCell[initial][length] =
      (foundByCell[initial][length] ?? 0) + 1;

    foundByPrefix[prefix] =
      (foundByPrefix[prefix] ?? 0) + 1;

    foundByLetter[initial] =
      (foundByLetter[initial] ?? 0) + 1;

    foundByLength[length] =
      (foundByLength[length] ?? 0) + 1;
  }

  function completionClass(
    found: number,
    required: number
  ) {
    return found >= required
      ? "st-hint-complete"
      : undefined;
  }

  return (
    <details className="st-panel st-details">
      <summary>
        <Lightbulb size={18} />
        Hints &amp; statistics
      </summary>

      <p className="st-muted">
        Optional clues, without revealing
        any actual answers.
      </p>

      <div className="st-hint-stats">
        <div>
          <strong>{totalWords}</strong>
          <span>Words</span>
        </div>

        <div>
          <strong>{totalPangrams}</strong>
          <span>Pangrams</span>
        </div>

        <div>
          <strong>{maximumScore}</strong>
          <span>Total points</span>
        </div>

        <div>
          <strong>{geniusScore}</strong>
          <span>Genius</span>
        </div>
      </div>

      <div className="st-hint-scroll">
        <table className="st-hint-table">
          <caption>
            Words by first letter and length
          </caption>

          <thead>
            <tr>
              <th scope="col">Letter</th>

              {lengths.map((length) => (
                <th key={length} scope="col">
                  {length}
                </th>
              ))}

              <th scope="col">Total</th>
            </tr>
          </thead>

          <tbody>
  {sortedLetters.map((letter) => {
    const row = hintMatrix[letter] ?? {};

    const total = Object.values(row).reduce(
      (sum, count) => sum + count,
      0
    );

    return (
      <tr key={letter}>
        <th scope="row">
          {letter.toUpperCase()}
        </th>

        {lengths.map((length) => {
          const required =
            row[String(length)] ?? 0;

          const found =
            foundByCell[letter]?.[
              String(length)
            ] ?? 0;

          return (
            <td
              key={length}
              className={completionClass(
                found,
                required
              )}
              title={`${found} of ${required} found`}
              aria-label={`${found} of ${required} found`}
            >
              {required || "–"}
            </td>
          );
        })}

        <td
          className={completionClass(
            foundByLetter[letter] ?? 0,
            total
          )}
          title={`${foundByLetter[letter] ?? 0} of ${total} found`}
        >
          <strong>{total}</strong>
        </td>
      </tr>
    );
  })}
</tbody>

<tfoot>
  <tr>
    <th scope="row">Total</th>

    {lengths.map((length) => {
      const required = sortedLetters.reduce(
        (sum, letter) =>
          sum +
          (
            hintMatrix[letter]?.[
              String(length)
            ] ?? 0
          ),
        0
      );

      const found =
        foundByLength[String(length)] ?? 0;

      return (
        <td
          key={length}
          className={completionClass(
            found,
            required
          )}
          title={`${found} of ${required} found`}
        >
          {required}
        </td>
      );
    })}

    <td
      className={completionClass(
        foundWords.length,
        totalWords
      )}
      title={`${foundWords.length} of ${totalWords} found`}
    >
      {totalWords}
    </td>
  </tr>
</tfoot>
                </table>
      </div>

      <p className="st-hint-legend">
        <span
          className="st-hint-legend-swatch"
          aria-hidden="true"
        />
        Green indicates a completed category
        or no words required.
      </p>

      {sortedPrefixes.length > 0 && (
        <details className="st-two-letter-hints">
          <summary>Two-letter hints</summary>

          <p className="st-muted">
            Number of valid words beginning
            with each two-letter combination.
          </p>

          <div className="st-prefix-list">
            {sortedLetters.map((letter) => {
              const prefixes = sortedPrefixes.filter(
                ([prefix]) =>
                  prefix.toLowerCase().startsWith(
                    letter.toLowerCase()
                  )
              );

              if (prefixes.length === 0) {
                return null;
              }

              return (
                <div
                  key={letter}
                  className="st-prefix-row"
                >
                  <strong className="st-prefix-letter">
                    {letter.toUpperCase()}
                  </strong>

                  <div className="st-prefix-pairs">
                    {prefixes.map(([prefix, count]) => (
                      <span
                        key={prefix}
                        className={
                          foundByPrefix[prefix.toLowerCase()] >= count
                            ? "st-prefix-pair st-hint-complete"
                            : "st-prefix-pair"
                        }
                        title={`${foundByPrefix[prefix.toLowerCase()] ?? 0} of ${count} found`}
                      >
                        {prefix.toUpperCase()}-{count}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </details>
  );
}