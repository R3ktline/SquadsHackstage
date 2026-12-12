-- After the festival: "Aș mai merge cu ei" votes, crews that stay together, and tickets to other NIBIRU events.
-- Votes are secret: no client policy, read only on the server, and only ever shown as "the crew stays" or not.
create table crew_votes (
  crew_id uuid not null references crews on delete cascade,
  user_id uuid not null references users on delete cascade, -- reset_demo deletes live users, so their votes go too
  again boolean not null,
  primary key (crew_id, user_id)
);
alter table crew_votes enable row level security;

-- Set by the server when enough members said yes (see voteAgain). The chat of a permanent crew stays open.
alter table crews add column permanent boolean not null default false;

-- Tickets a fan holds for other NIBIRU events, by event name as artists.event writes it ("Galaxia Festival 2027").
-- Not rows in festivals: getFestival() takes the first festival, and these events are not run in this app.
create table event_tickets (
  user_id uuid not null references users on delete cascade,
  event text not null,
  primary key (user_id, event)
);
alter table event_tickets enable row level security;

-- Reset demo also un-keeps seed crews, so every run starts with no crew kept together (live votes go by cascade).
create or replace function reset_demo() returns void language sql security definer set search_path = public as $$
  delete from reports where true; -- PostgREST rejects a DELETE without WHERE
  update crews set permanent = false where permanent;
  delete from crew_members where not is_seed;
  delete from set_attendance where simulated;
  delete from crews where not is_seed;
  delete from users where not is_seed; -- cascades to their picks, attendance, memberships, messages, votes and tickets; frees tickets
$$;
revoke execute on function reset_demo() from public, anon, authenticated;
