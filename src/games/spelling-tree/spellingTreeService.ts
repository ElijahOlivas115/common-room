
import { supabase } from "../../services/supabase";

import type {
  WordSubmissionResponse,
} from "./types";

export async function submitSpellingTreeWord(
  sessionId: string,
  word: string
): Promise<WordSubmissionResponse> {
  const { data, error } = await supabase.rpc(
    "submit_spelling_tree_word",
    {
      p_session_id: sessionId,
      p_word: word,
    }
  );

  if (error) {
    throw error;
  }

  if (!data || typeof data.status !== "string") {
    throw new Error(
      "Invalid word submission response."
    );
  }

  return data as WordSubmissionResponse;
}
