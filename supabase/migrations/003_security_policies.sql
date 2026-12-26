
begin;

-- ========================================
-- 1. PRIVATE SECURITY FUNCTIONS
-- ========================================

create schema if not exists private;

revoke all on schema private from public;
revoke all on schema private from anon;
revoke all on schema private from authenticated;

grant usage on schema private to authenticated;

-- Determine whether the current authenticated
-- user is an active member of our family.

create or replace function private.is_active_player()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.players
        where id = (select auth.uid())
          and is_active = true
    );
$$;

revoke all on function private.is_active_player()
    from public, anon, authenticated;

grant execute on function private.is_active_player()
    to authenticated;

-- ========================================
-- 2. GRANT LIMITED READ PERMISSIONS
-- ========================================

grant select on table
    public.players,
    public.games,
    public.puzzles,
    public.game_sessions,
    public.game_submissions,
    public.game_results
to authenticated;

-- ========================================
-- 3. PLAYER ACCESS
-- ========================================

create policy "Active players can view family members"
on public.players
for select
to authenticated
using (
    (select private.is_active_player())
    and is_active = true
);

-- ========================================
-- 4. GAME REGISTRY ACCESS
-- ========================================

create policy "Active players can view games"
on public.games
for select
to authenticated
using (
    (select private.is_active_player())
);

-- ========================================
-- 5. PUZZLE ACCESS
-- ========================================

create policy "Active players can view released puzzles"
on public.puzzles
for select
to authenticated
using (
    (select private.is_active_player())
    and mode in ('daily', 'weekly')
    and puzzle_date <=
        (now() at time zone 'America/Denver')::date
    and exists (
        select 1
        from public.games
        where games.id = puzzles.game_id
          and games.is_available = true
    )
);

-- ========================================
-- 6. GAME SESSION ACCESS
-- ========================================

create policy "Players can view their own sessions"
on public.game_sessions
for select
to authenticated
using (
    (select private.is_active_player())
    and player_id = (select auth.uid())
);

-- ========================================
-- 7. GAME SUBMISSION ACCESS
-- ========================================

create policy "Players can view their own submissions"
on public.game_submissions
for select
to authenticated
using (
    (select private.is_active_player())
    and exists (
        select 1
        from public.game_sessions
        where game_sessions.id =
            game_submissions.session_id
          and game_sessions.player_id =
            (select auth.uid())
    )
);

-- ========================================
-- 8. GAME RESULT ACCESS
-- ========================================

create policy "Players can view their own results"
on public.game_results
for select
to authenticated
using (
    (select private.is_active_player())
    and exists (
        select 1
        from public.game_sessions
        where game_sessions.id =
            game_results.session_id
          and game_sessions.player_id =
            (select auth.uid())
    )
);

commit;
