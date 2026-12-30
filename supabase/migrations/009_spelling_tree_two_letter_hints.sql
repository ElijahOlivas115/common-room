begin;

with prefix_counts as (
    select
        puzzle_id,
        left(word, 2) as prefix,
        count(*) as word_count
    from private.spelling_tree_answers
    group by puzzle_id, left(word, 2)
),
puzzle_hints as (
    select
        puzzle_id,
        jsonb_object_agg(
            prefix,
            word_count
            order by prefix
        ) as two_letter_hints
    from prefix_counts
    group by puzzle_id
)
update public.puzzles as p
set configuration = jsonb_set(
    p.configuration,
    '{twoLetterHints}',
    h.two_letter_hints,
    true
)
from puzzle_hints as h
where p.id = h.puzzle_id
  and p.game_id = 'spelling-tree';

commit;