
begin;

insert into public.games (
    id,
    name,
    description,
    is_available
)
values
    (
        'spelling-tree',
        'Spelling Tree',
        'Discover as many words as you can.',
        true
    ),
    (
        'number-forge',
        'Number Forge',
        'Combine numbers to reach a target.',
        false
    ),
    (
        'estimator',
        'The Estimator',
        'How close can you get?',
        false
    ),
    (
        'family-consensus',
        'Family Consensus',
        'How well do you know your family?',
        false
    )
on conflict (id) do update
set
    name = excluded.name,
    description = excluded.description,
    is_available = excluded.is_available;

commit;
