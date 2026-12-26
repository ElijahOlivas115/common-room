
import {
  getRank,
  getNextRank,
} from "../engine/ranks";

interface SpellingTreeScoreProps {
  score: number;
  wordsFound: number;
  pangramsFound: number;
  maximumScore: number;
  totalWords: number;
  totalPangrams: number;
  geniusScore: number;
}

export default function SpellingTreeScore({
  score,
  wordsFound,
  pangramsFound,
  maximumScore,
  totalWords,
  totalPangrams,
  geniusScore,
}: SpellingTreeScoreProps) {
  const rank = getRank(score, maximumScore);

  const nextRank = getNextRank(
    score,
    maximumScore
  );

  const percentage =
    maximumScore > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (score / maximumScore) * 100
          )
        )
      : 0;

  return (
    <section
      className="st-panel st-score"
      aria-label="Your progress"
    >
      <div className="st-score-header">
        <div>
          <span className="st-muted">
            Your score
          </span>

          <div className="st-score-number">
            {score}
          </div>
        </div>

        <div className="st-rank">
          <strong>{rank}</strong>

          <span className="st-muted">
            {nextRank
              ? `${nextRank.pointsRemaining} points to ${nextRank.name}`
              : "Every word discovered!"}
          </span>
        </div>
      </div>

      <div
        className="st-progress"
        role="progressbar"
        aria-label="Puzzle score progress"
        aria-valuemin={0}
        aria-valuemax={maximumScore}
        aria-valuenow={score}
      >
        <div
          className="st-progress-fill"
          style={{
            width: `${percentage}%`,
          }}
        />

        <span
          className="st-genius-marker"
          style={{
            left: `${
              maximumScore > 0
                ? geniusScore / maximumScore * 100
                : 0
            }%`,
          }}
        />
      </div>

      <div className="st-score-summary">
        <span>
          {wordsFound} / {totalWords} words
        </span>

        <span>
          {pangramsFound} / {totalPangrams} pangrams
        </span>
      </div>
    </section>
  );
}
