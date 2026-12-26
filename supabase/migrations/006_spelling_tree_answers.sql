
begin;

-- ========================================
-- PROTECTED SPELLING TREE ANSWERS
-- ========================================

create table private.spelling_tree_answers (
    puzzle_id uuid not null
        references public.puzzles(id)
        on delete cascade,

    word text not null
        check (word ~ '^[a-z]{4,}$'),

    points integer not null
        check (points > 0),

    is_pangram boolean not null
        default false,

    primary key (puzzle_id, word)
);

-- Defense in depth:
-- No direct player access to answer records.

alter table private.spelling_tree_answers
    enable row level security;

revoke all on table
    private.spelling_tree_answers
from public, anon, authenticated;

commit;
