
export const RANKS = [
  { name: "Beginner", fraction: 0 },
  { name: "Good Start", fraction: 0.02 },
  { name: "Moving Up", fraction: 0.05 },
  { name: "Good", fraction: 0.08 },
  { name: "Solid", fraction: 0.15 },
  { name: "Nice", fraction: 0.25 },
  { name: "Great", fraction: 0.4 },
  { name: "Amazing", fraction: 0.5 },
  { name: "Genius", fraction: 0.7 },
  { name: "Master", fraction: 1 },
] as const;

export function getRank(
  score: number,
  maximumScore: number
): string {
  if (maximumScore <= 0) {
    return RANKS[0].name;
  }

  let rank: string = RANKS[0].name;

  for (const candidate of RANKS) {
    const threshold = Math.ceil(
      maximumScore * candidate.fraction
    );

    if (score >= threshold) {
      rank = candidate.name;
    }
  }

  return rank;
}

export function getNextRank(
  score: number,
  maximumScore: number
) {
  if (maximumScore <= 0) {
    return null;
  }

  for (const rank of RANKS) {
    const threshold = Math.ceil(
      maximumScore * rank.fraction
    );

    if (score < threshold) {
      return {
        name: rank.name,
        threshold,
        pointsRemaining: threshold - score,
      };
    }
  }

  return null;
}
