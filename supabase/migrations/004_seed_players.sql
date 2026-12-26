
begin;

insert into public.players (
    id,
    display_name
)
select
    users.id,
    family.display_name
from auth.users as users
join (
    values
        ('elijah@common-room.com', 'Elijah'),
        ('josh@common-room.com', 'Josh'),
        ('abe@common-room.com', 'Abe'),
        ('jill@common-room.com', 'Jill'),
        ('dennis@common-room.com', 'Dennis')
) as family(email, display_name)
    on lower(users.email) = family.email
on conflict (id) do nothing;

-- Confirm that all five expected accounts
-- exist and have corresponding player records.

do $$
begin
    if (
        select count(*)
        from public.players as players
        join auth.users as users
            on users.id = players.id
        where lower(users.email) in (
            'elijah@common-room.com',
            'josh@common-room.com',
            'abe@common-room.com',
            'jill@common-room.com',
            'dennis@common-room.com'
        )
    ) <> 5 then
        raise exception
            'One or more family accounts are missing.';
    end if;
end;
$$;

commit;
