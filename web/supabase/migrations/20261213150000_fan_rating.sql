-- Hidden fan rating, admins only: 50 to start, crew-mates' "da" +5 / "nu" -5, each confirmed report -15, kept in 0..100.
-- A confirmed report on a message counts against its author; one on the whole squad against every member but the reporter.
-- Below 15 a fan is blocked: no new squads, no chat messages. Lives here so the chat's RLS can enforce it.
create function fan_ratings() returns table (user_id uuid, yes int, no int, reports int, rating int, blocked boolean)
language sql stable security definer set search_path = public as $$
  with votes as (
    select m.user_id, count(*) filter (where v.again)::int yes, count(*) filter (where not v.again)::int no
    from crew_votes v join crew_members m on m.crew_id = v.crew_id and m.user_id <> v.user_id
    group by m.user_id
  ), reps as (
    select coalesce(msg.user_id, m.user_id) user_id, count(*)::int n
    from reports r
    left join messages msg on msg.id = r.message_id
    left join crew_members m on msg.id is null and m.crew_id = r.crew_id and m.user_id is distinct from r.reporter_id
    where r.status = 'confirmed'
    group by 1
  ), t as (
    select u.id, coalesce(v.yes, 0) yes, coalesce(v.no, 0) no, coalesce(r.n, 0) n
    from users u left join votes v on v.user_id = u.id left join reps r on r.user_id = u.id
  )
  select id, yes, no, n, greatest(0, least(100, 50 + 5 * (yes - no) - 15 * n)),
         greatest(0, least(100, 50 + 5 * (yes - no) - 15 * n)) < 15
  from t
$$;
-- Everyone's rating is for organizers (service role) only.
revoke execute on function fan_ratings() from public, anon, authenticated;

-- The signed-in fan's own block, for policies; says nothing about anyone else.
create function i_am_blocked() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select blocked from fan_ratings() where user_id = auth.uid()), false)
$$;

drop policy "post in own crew" on messages;
create policy "post in own crew" on messages for insert
  with check (user_id = auth.uid() and is_crew_member(crew_id) and not i_am_blocked());
