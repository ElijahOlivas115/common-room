
export type GameMode =
  | "daily"
  | "weekly"
  | "unlimited";

export type SessionStatus =
  | "in_progress"
  | "completed"
  | "pending";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type GameConfiguration =
  Record<string, JsonValue>;

export interface Puzzle<
  TConfiguration = GameConfiguration
> {
  id: string;
  gameId: string;
  puzzleKey: string;
  mode: GameMode;
  puzzleDate: string | null;
  configuration: TConfiguration;
  schemaVersion: number;
  createdAt: string;
}

export interface GameSession {
  id: string;
  playerId: string;
  puzzleId: string;
  status: SessionStatus;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface GameSubmission<
  TPayload = GameConfiguration
> {
  id: string;
  sessionId: string;
  submissionKey: string;
  payload: TPayload;
  points: number;
  submittedAt: string;
}

export interface GameResult<
  TStatistics = GameConfiguration
> {
  sessionId: string;
  score: number;
  statistics: TStatistics;
  updatedAt: string;
}

export interface GameProgress {
  session: GameSession;
  submissions: GameSubmission[];
  result: GameResult | null;
}
