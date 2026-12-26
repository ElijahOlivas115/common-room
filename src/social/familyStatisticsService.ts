
import { supabase } from "../services/supabase";

import type {
  PlayerStats,
  FamilyProgress,
} from "../core/types";

export interface FamilyStatistics {
  puzzleDate: string;
  players: PlayerStats[];
  familyProgress: FamilyProgress;
}

export async function getFamilyStatistics(
  date: string
): Promise<FamilyStatistics | null> {
  const { data, error } = await supabase.rpc(
    "get_spelling_tree_family_statistics",
    {
      p_date: date,
    }
  );

  if (error) {
    throw error;
  }

  if (data === null) {
    return null;
  }

  if (
    !Array.isArray(data.players) ||
    !data.familyProgress
  ) {
    throw new Error(
      "Invalid family statistics response."
    );
  }

  return data as FamilyStatistics;
}
