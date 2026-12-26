
begin;

-- ========================================
-- OPEN OR RESUME A GAME SESSION
-- ========================================

create or replace function public.open_game_session(
    p_puzzle_id uuid
)
returns public.game_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_player_id uuid;
    v_session public.game_sessions;
begin
    -- Determine identity from authentication,
    -- never from a client-supplied player ID.

    v_player_id := auth.uid();

    if v_player_id is null
        or not private.is_active_player()
    then
        raise exception 'Access denied.'
            using errcode = '42501';
    end if;

    -- Verify that the requested puzzle
    -- exists and has been released.

    if not exists (
        select 1
        from public.puzzles as puzzles
        join public.games as games
            on games.id = puzzles.game_id
        where puzzles.id = p_puzzle_id
          and games.is_available = true
          and puzzles.mode in ('daily', 'weekly')
          and puzzles.puzzle_date <=
              (now() at time zone
                  'America/Denver')::date
    ) then
        raise exception
            'This puzzle is not available.';
    end if;

    -- Create a session if one does not exist.
    -- The unique constraint prevents duplicates.

    insert into public.game_sessions (
        player_id,
        puzzle_id
    )
    values (
        v_player_id,
        p_puzzle_id
    )
    on conflict (player_id, puzzle_id)
        do nothing;

    -- Retrieve the persistent session.

    select *
    into strict v_session
    from public.game_sessions
    where player_id = v_player_id
      and puzzle_id = p_puzzle_id;

    return v_session;
end;
$$;

-- Restrict execution to authenticated users.

revoke all on function
    public.open_game_session(uuid)
from public, anon, authenticated;

grant execute on function
    public.open_game_session(uuid)
to authenticated;

commit;
