
import { supabase } from "./supabase";

import type {
  GameSession,
  GameSubmission,
  GameResult,
  GameProgress,
  SessionStatus,
  GameConfiguration,
} from "../core/gameplayTypes";

interface SessionRow {
  id: string;
  player_id: string;
  puzzle_id: string;
  status: SessionStatus;
  started_at: string;
  updated_at: string;
  completed_at: string | null;
}

interface SubmissionRow {
  id: string;
  session_id: string;
  submission_key: string;
  payload: GameConfiguration;
  points: number;
  submitted_at: string;
}

interface ResultRow {
  session_id: string;
  score: number;
  statistics: GameConfiguration;
  updated_at: string;
}

function mapSession(
  row: SessionRow
): GameSession {
  return {
    id: row.id,
    playerId: row.player_id,
    puzzleId: row.puzzle_id,
    status: row.status,
    startedAt: row.started_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
  };
}

function mapSubmission(
  row: SubmissionRow
): GameSubmission {
  return {
    id: row.id,
    sessionId: row.session_id,
    submissionKey: row.submission_key,
    payload: row.payload,
    points: row.points,
    submittedAt: row.submitted_at,
  };
}

function mapResult(
  row: ResultRow
): GameResult {
  return {
    sessionId: row.session_id,
    score: row.score,
    statistics: row.statistics,
    updatedAt: row.updated_at,
  };
}

export async function openGameSession(
  puzzleId: string
): Promise<GameSession> {
  const { data, error } = await supabase
    .rpc("open_game_session", {
      p_puzzle_id: puzzleId,
    })
    .single();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "Unable to open game session."
    );
  }

  return mapSession(data as SessionRow);
}

export async function getGameSession(
  sessionId: string
): Promise<GameSession | null> {
  const { data, error } = await supabase
    .from("game_sessions")
    .select("*")
    .eq("id", sessionId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapSession(data) : null;
}

export async function getGameSubmissions(
  sessionId: string
): Promise<GameSubmission[]> {
  const { data, error } = await supabase
    .from("game_submissions")
    .select("*")
    .eq("session_id", sessionId)
    .order("submitted_at", {
      ascending: true,
    })
    .order("id", {
      ascending: true,
    });

  if (error) {
    throw error;
  }

  return data.map(mapSubmission);
}

export async function getGameResult(
  sessionId: string
): Promise<GameResult | null> {
  const { data, error } = await supabase
    .from("game_results")
    .select("*")
    .eq("session_id", sessionId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapResult(data) : null;
}

export async function loadGameProgress(
  puzzleId: string
): Promise<GameProgress> {
  const session =
    await openGameSession(puzzleId);

  const [submissions, result] =
    await Promise.all([
      getGameSubmissions(session.id),
      getGameResult(session.id),
    ]);

  return {
    session,
    submissions,
    result,
  };
}
