
begin;

create or replace function
    public.submit_spelling_tree_word(
        p_session_id uuid,
        p_word text
    )
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_player_id uuid;
    v_session public.game_sessions;
    v_puzzle public.puzzles;
    v_answer private.spelling_tree_answers;

    v_word text;
    v_letters text;
    v_center text;

    v_submission_id uuid;
    v_score integer;
    v_words_found integer;
    v_pangrams_found integer;

    v_statistics jsonb;
begin

    -- ====================================
    -- AUTHENTICATION
    -- ====================================

    v_player_id := auth.uid();

    if v_player_id is null
        or not private.is_active_player()
    then
        raise exception 'Access denied.'
            using errcode = '42501';
    end if;

    -- ====================================
    -- SESSION OWNERSHIP AND LOCKING
    -- ====================================

    select *
    into v_session
    from public.game_sessions
    where id = p_session_id
      and player_id = v_player_id
    for update;

    if not found then
        raise exception 'Session not available.'
            using errcode = '42501';
    end if;

    -- ====================================
    -- PUZZLE AVAILABILITY
    -- ====================================

    select p.*
    into v_puzzle
    from public.puzzles as p
    join public.games as g
        on g.id = p.game_id
    where p.id = v_session.puzzle_id
      and p.game_id = 'spelling-tree'
      and g.is_available = true
      and p.mode = 'daily'
      and p.puzzle_date <=
          (now() at time zone
              'America/Denver')::date;

    if not found then
        raise exception 'Puzzle not available.';
    end if;

    v_letters :=
        v_puzzle.configuration->>'letters';

    v_center :=
        v_puzzle.configuration->>'center';

    -- ====================================
    -- NORMALIZE AND VALIDATE WORD SHAPE
    -- ====================================

    v_word := lower(trim(coalesce(p_word, '')));

    if char_length(v_word) < 4 then
        return jsonb_build_object(
            'status', 'too_short'
        );
    end if;

    if v_word !~ '^[a-z]+$'
        or char_length(v_word) > 100
    then
        return jsonb_build_object(
            'status', 'invalid_letters'
        );
    end if;

    if strpos(v_word, v_center) = 0 then
        return jsonb_build_object(
            'status', 'missing_center'
        );
    end if;

    if translate(v_word, v_letters, '') <> '' then
        return jsonb_build_object(
            'status', 'invalid_letters'
        );
    end if;

    -- ====================================
    -- AUTHORITATIVE DICTIONARY LOOKUP
    -- ====================================

    select *
    into v_answer
    from private.spelling_tree_answers
    where puzzle_id = v_puzzle.id
      and word = v_word;

    if not found then
        return jsonb_build_object(
            'status', 'not_in_dictionary'
        );
    end if;

    -- ====================================
    -- PREVENT DUPLICATE DISCOVERIES
    -- ====================================

    if exists (
        select 1
        from public.game_submissions
        where session_id = v_session.id
          and submission_key = v_word
    ) then
        return jsonb_build_object(
            'status', 'duplicate'
        );
    end if;

    if v_session.status <> 'in_progress' then
        raise exception
            'This session is not accepting submissions.';
    end if;

    -- ====================================
    -- RECORD ACCEPTED WORD
    -- ====================================

    insert into public.game_submissions (
        session_id,
        submission_key,
        payload,
        points
    )
    values (
        v_session.id,
        v_word,
        jsonb_build_object(
            'word', v_word,
            'isPangram', v_answer.is_pangram
        ),
        v_answer.points
    )
    returning id into v_submission_id;

    -- ====================================
    -- CALCULATE AUTHORITATIVE TOTALS
    -- ====================================

    select
        coalesce(sum(points), 0)::integer,
        count(*)::integer,
        (
            count(*) filter (
                where payload @>
                    '{"isPangram": true}'::jsonb
            )
        )::integer

    into
        v_score,
        v_words_found,
        v_pangrams_found

    from public.game_submissions
    where session_id = v_session.id;

    v_statistics := jsonb_build_object(
        'wordsFound', v_words_found,
        'pangramsFound', v_pangrams_found
    );

    -- ====================================
    -- PERSIST UPDATED RESULT
    -- ====================================

    insert into public.game_results (
        session_id,
        score,
        statistics,
        updated_at
    )
    values (
        v_session.id,
        v_score,
        v_statistics,
        now()
    )
    on conflict (session_id)
    do update set
        score = excluded.score,
        statistics = excluded.statistics,
        updated_at = excluded.updated_at;

    -- ====================================
    -- UPDATE SESSION STATUS
    -- ====================================

    update public.game_sessions
    set
        updated_at = now(),

        status = case
            when v_words_found =
                (v_puzzle.configuration
                    ->>'totalWords')::integer
            then 'completed'
            else 'in_progress'
        end,

        completed_at = case
            when v_words_found =
                (v_puzzle.configuration
                    ->>'totalWords')::integer
            then now()
            else null
        end

    where id = v_session.id;

    -- ====================================
    -- RETURN PLAYER FEEDBACK
    -- ====================================

    return jsonb_build_object(
        'status',
            case
                when v_answer.is_pangram
                then 'pangram'
                else 'accepted'
            end,

        'submissionId', v_submission_id,
        'word', v_word,
        'points', v_answer.points,
        'isPangram', v_answer.is_pangram,
        'score', v_score,
        'wordsFound', v_words_found,
        'pangramsFound', v_pangrams_found,

        'completed',
            v_words_found =
                (v_puzzle.configuration
                    ->>'totalWords')::integer
    );

end;
$$;

-- ========================================
-- FUNCTION EXECUTION PERMISSIONS
-- ========================================

revoke all on function
    public.submit_spelling_tree_word(uuid, text)
from public, anon, authenticated;

grant execute on function
    public.submit_spelling_tree_word(uuid, text)
to authenticated;

commit;
