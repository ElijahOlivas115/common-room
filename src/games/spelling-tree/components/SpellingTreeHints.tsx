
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
    </details>
  );
}
