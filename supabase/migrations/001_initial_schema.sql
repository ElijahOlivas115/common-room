
begin;

-- ========================================
-- 1. PLAYERS
-- ========================================

create table public.players (
    id uuid primary key
        references auth.users(id) on delete restrict,

    display_name text not null
        check (char_length(trim(display_name)) between 1 and 40),

    is_active boolean not null default true,

    created_at timestamptz not null default now()
);

-- ========================================
-- 2. GAMES
-- ========================================

create table public.games (
    id text primary key,

    name text not null,
    description text not null default '',

    is_available boolean not null default false,

    created_at timestamptz not null default now()
);

-- ========================================
-- 3. PUZZLES
-- ========================================

create table public.puzzles (
    id uuid primary key default gen_random_uuid(),

    game_id text not null
        references public.games(id) on delete restrict,

    puzzle_key text not null,

    mode text not null
        check (mode in ('daily', 'weekly', 'unlimited')),

    puzzle_date date,

    configuration jsonb not null default '{}'::jsonb
        check (jsonb_typeof(configuration) = 'object'),

    schema_version integer not null default 1
        check (schema_version > 0),

    created_at timestamptz not null default now(),

    unique (game_id, puzzle_key),

    check (
        mode = 'unlimited'
        or puzzle_date is not null
    )
);

create unique index puzzles_scheduled_date_idx
    on public.puzzles (game_id, mode, puzzle_date)
    where mode in ('daily', 'weekly');

-- ========================================
-- 4. GAME SESSIONS
-- ========================================

create table public.game_sessions (
    id uuid primary key default gen_random_uuid(),

    player_id uuid not null
        references public.players(id) on delete restrict,

    puzzle_id uuid not null
        references public.puzzles(id) on delete restrict,

    status text not null default 'in_progress'
        check (
            status in (
                'in_progress',
                'completed',
                'pending'
            )
        ),

    started_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    completed_at timestamptz,

    unique (player_id, puzzle_id)
);

-- ========================================
-- 5. GAME SUBMISSIONS
-- ========================================

create table public.game_submissions (
    id uuid primary key default gen_random_uuid(),

    session_id uuid not null
        references public.game_sessions(id)
        on delete cascade,

    submission_key text not null,

    payload jsonb not null default '{}'::jsonb
        check (jsonb_typeof(payload) = 'object'),

    points integer not null default 0
        check (points >= 0),

    submitted_at timestamptz not null default now(),

    unique (session_id, submission_key)
);

-- ========================================
-- 6. GAME RESULTS
-- ========================================

create table public.game_results (
    session_id uuid primary key
        references public.game_sessions(id)
        on delete cascade,

    score integer not null default 0
        check (score >= 0),

    statistics jsonb not null default '{}'::jsonb
        check (jsonb_typeof(statistics) = 'object'),

    updated_at timestamptz not null default now()
);

-- ========================================
-- 7. ADDITIONAL INDEXES
-- ========================================

create index game_sessions_puzzle_idx
    on public.game_sessions (puzzle_id);

-- ========================================
-- 8. ENABLE ROW-LEVEL SECURITY
-- ========================================

alter table public.players
    enable row level security;

alter table public.games
    enable row level security;

alter table public.puzzles
    enable row level security;

alter table public.game_sessions
    enable row level security;

alter table public.game_submissions
    enable row level security;

alter table public.game_results
    enable row level security;

-- ========================================
-- 9. RESTRICT DEFAULT API PERMISSIONS
-- ========================================

revoke all on table
    public.players,
    public.games,
    public.puzzles,
    public.game_sessions,
    public.game_submissions,
    public.game_results
from anon, authenticated;

commit;
