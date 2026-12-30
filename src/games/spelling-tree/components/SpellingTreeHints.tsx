
import { Lightbulb } from "lucide-react";

import type {
  SpellingTreeConfiguration,
} from "../types";

interface SpellingTreeHintsProps {
  configuration: SpellingTreeConfiguration;
}

export default function SpellingTreeHints({
  configuration,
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
              const row =
                hintMatrix[letter] ?? {};

              const total = Object.values(row)
                .reduce(
                  (sum, count) => sum + count,
                  0
                );

              return (
                <tr key={letter}>
                  <th scope="row">
                    {letter.toUpperCase()}
                  </th>

                  {lengths.map((length) => (
                    <td key={length}>
                      {row[String(length)] || "–"}
                    </td>
                  ))}

                  <td>
                    <strong>{total}</strong>
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot>
            <tr>
              <th scope="row">Total</th>

              {lengths.map((length) => (
                <td key={length}>
                  {sortedLetters.reduce(
                    (sum, letter) =>
                      sum +
                      (
                        hintMatrix[letter]?.[
                          String(length)
                        ] ?? 0
                      ),
                    0
                  )}
                </td>
              ))}

              <td>{totalWords}</td>
            </tr>
          </tfoot>
                </table>
      </div>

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
                        className="st-prefix-pair"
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