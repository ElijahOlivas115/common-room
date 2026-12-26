
import { supabase } from "./supabase";

import type {
  Puzzle,
  GameMode,
  GameConfiguration,
} from "../core/gameplayTypes";

interface PuzzleRow {
  id: string;
  game_id: string;
  puzzle_key: string;
  mode: GameMode;
  puzzle_date: string | null;
  configuration: GameConfiguration;
  schema_version: number;
  created_at: string;
}

function mapPuzzle(row: PuzzleRow): Puzzle {
  return {
    id: row.id,
    gameId: row.game_id,
    puzzleKey: row.puzzle_key,
    mode: row.mode,
    puzzleDate: row.puzzle_date,
    configuration: row.configuration,
    schemaVersion: row.schema_version,
    createdAt: row.created_at,
  };
}

export async function getScheduledPuzzle(
  gameId: string,
  date: string,
  mode: "daily" | "weekly" = "daily"
): Promise<Puzzle | null> {
  const { data, error } = await supabase
    .from("puzzles")
    .select("*")
    .eq("game_id", gameId)
    .eq("mode", mode)
    .eq("puzzle_date", date)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapPuzzle(data) : null;
}

export async function getPuzzleById(
  puzzleId: string
): Promise<Puzzle | null> {
  const { data, error } = await supabase
    .from("puzzles")
    .select("*")
    .eq("id", puzzleId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapPuzzle(data) : null;
}

export async function getAvailablePuzzleDates(
  gameId: string,
  mode: "daily" | "weekly" = "daily"
): Promise<string[]> {
  const { data, error } = await supabase
    .from("puzzles")
    .select("puzzle_date")
    .eq("game_id", gameId)
    .eq("mode", mode)
    .order("puzzle_date", {
      ascending: false,
    });

  if (error) {
    throw error;
  }

  return data
    .map((row) => row.puzzle_date)
    .filter(
      (date): date is string =>
        typeof date === "string"
    );
}
