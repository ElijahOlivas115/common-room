
begin;

create or replace function
    public.get_spelling_tree_family_statistics(
        p_date date
    )
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    v_puzzle public.puzzles;
    v_players jsonb;
    v_collective_words integer;
begin

    -- ====================================
    -- VERIFY FAMILY MEMBERSHIP
    -- ====================================

    if auth.uid() is null
        or not private.is_active_player()
    then
        raise exception 'Access denied.'
            using errcode = '42501';
    end if;

    -- ====================================
    -- IDENTIFY THE RELEASED DAILY PUZZLE
    -- ====================================

    select p.*
    into v_puzzle
    from public.puzzles as p
    join public.games as g
        on g.id = p.game_id
    where p.game_id = 'spelling-tree'
      and p.mode = 'daily'
      and p.puzzle_date = p_date
      and g.is_available = true
      and p.puzzle_date <=
          (now() at time zone
              'America/Denver')::date;

    if not found then
        return null;
    end if;

    -- ====================================
    -- CALCULATE INDIVIDUAL STATISTICS
    -- ====================================

    with discoveries as (
        select
            gs.player_id,
            s.submission_key,
            s.points,
            s.payload
        from public.game_submissions as s
        join public.game_sessions as gs
            on gs.id = s.session_id
        join public.players as p
            on p.id = gs.player_id
        where gs.puzzle_id = v_puzzle.id
          and p.is_active = true
    ),

    word_frequency as (
        select
            submission_key,
            count(distinct player_id) as
                player_count
        from discoveries
        group by submission_key
    ),

    individual_totals as (
        select
            d.player_id,

            sum(d.points)::integer as score,

            count(*)::integer as words_found,

            (
                count(*) filter (
                    where d.payload @>
                        '{"isPangram": true}'::jsonb
                )
            )::integer as pangrams,

            (
                count(*) filter (
                    where f.player_count = 1
                )
            )::integer as exclusive_words

        from discoveries as d
        join word_frequency as f
            on f.submission_key =
                d.submission_key
        group by d.player_id
    )

    select coalesce(
        jsonb_agg(
            jsonb_build_object(
                'playerId', p.id,
                'score',
                    coalesce(t.score, 0),
                'wordsFound',
                    coalesce(t.words_found, 0),
                'exclusiveWords',
                    coalesce(t.exclusive_words, 0),
                'pangrams',
                    coalesce(t.pangrams, 0)
            )
            order by p.display_name
        ),
        '[]'::jsonb
    )
    into v_players

    from public.players as p
    left join individual_totals as t
        on t.player_id = p.id
    where p.is_active = true;

    -- ====================================
    -- CALCULATE COLLECTIVE DISCOVERIES
    -- ====================================

    select
        count(distinct s.submission_key)::integer
    into v_collective_words

    from public.game_submissions as s
    join public.game_sessions as gs
        on gs.id = s.session_id
    join public.players as p
        on p.id = gs.player_id

    where gs.puzzle_id = v_puzzle.id
      and p.is_active = true;

    -- ====================================
    -- RETURN AGGREGATES ONLY
    -- ====================================

    return jsonb_build_object(
        'puzzleDate', v_puzzle.puzzle_date,
        'players', v_players,

        'familyProgress',
            jsonb_build_object(
                'wordsFound', v_collective_words,
                'totalWords',
                    (
                        v_puzzle.configuration
                            ->>'totalWords'
                    )::integer
            )
    );

end;
$$;

revoke all on function
    public.get_spelling_tree_family_statistics(date)
from public, anon, authenticated;

grant execute on function
    public.get_spelling_tree_family_statistics(date)
to authenticated;

commit;
