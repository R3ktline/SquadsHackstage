-- NIBIRU Crews: the 12 tables from the hackathon spec, row-level security and realtime chat.
-- Writes that decide trust (ticket claim, age, conduct, crew membership) happen only on the server
-- with the service-role key; the browser can only read its own rows and post in its own crews.

create table festivals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  start_date date not null,
  end_date date not null
);

create table artists (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  genre text not null,
  image_url text,
  spotify_id text unique
);

create table sets (
  id uuid primary key default gen_random_uuid(),
  festival_id uuid not null references festivals on delete cascade,
  artist_id uuid not null references artists on delete cascade,
  stage text not null,
  day date not null,
  start_time time not null,
  end_time time not null
);

create table meet_points (
  id uuid primary key default gen_random_uuid(),
  festival_id uuid not null references festivals on delete cascade,
  stage text not null,
  label text not null,
  unique (festival_id, stage)
);

-- id is auth.users.id for real fans; seed fans have no auth account, so no foreign key.
create table users (
  id uuid primary key,
  first_name text not null,
  email text,
  birth_date date not null,
  verified boolean not null default false,
  agreed_conduct boolean not null default false,
  -- Matching profile (self-assigned). No city or location is stored, on purpose.
  gender text check (gender in ('f', 'm', 'x')),
  women_only boolean not null default false check (not women_only or gender = 'f'),
  party_style text check (party_style in ('chill', 'activ')),
  fan_level int check (fan_level between 1 and 5),
  is_seed boolean not null default false,
  created_at timestamptz not null default now()
);

create table tickets (
  code text primary key,
  holder_name text not null,
  birth_date date not null,
  festival_id uuid not null references festivals on delete cascade,
  used_by uuid unique references users on delete set null
);

create table user_artists (
  user_id uuid not null references users on delete cascade,
  artist_id uuid not null references artists on delete cascade,
  source text not null default 'picked' check (source in ('picked', 'spotify')),
  primary key (user_id, artist_id)
);

create table set_attendance (
  user_id uuid not null references users on delete cascade,
  set_id uuid not null references sets on delete cascade,
  created_at timestamptz not null default now(),
  simulated boolean not null default false, -- demo: a seed fan who "arrived" while a live fan waited
  primary key (user_id, set_id)
);

create table crews (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references sets on delete cascade,
  meet_point_id uuid not null references meet_points,
  meet_time time not null,
  size_limit int not null default 5,
  is_seed boolean not null default false,
  created_at timestamptz not null default now()
);

-- set_attendance = "I want a crew for this set". Fans without a crew_members row for the set are waiting.
-- set_id is copied from the crew so "one crew per user per set" is a plain unique constraint.
create table crew_members (
  crew_id uuid not null references crews on delete cascade,
  user_id uuid not null references users on delete cascade,
  set_id uuid not null references sets on delete cascade,
  joined_at timestamptz not null default now(),
  is_seed boolean not null default false,
  primary key (crew_id, user_id),
  unique (user_id, set_id)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  crew_id uuid not null references crews on delete cascade,
  user_id uuid not null references users on delete cascade,
  body text not null check (length(trim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  crew_id uuid not null references crews on delete cascade,
  message_id uuid references messages on delete set null,
  reporter_id uuid references users on delete set null,
  reason text not null,
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'seen', 'closed'))
);

create index on set_attendance (set_id);
create index on crews (set_id);
create index on messages (crew_id, created_at);

-- A crew never grows past its size limit, even with two joins at the same moment.
create function enforce_crew_size() returns trigger language plpgsql as $$
begin
  perform 1 from crews where id = new.crew_id for update;
  if (select count(*) from crew_members where crew_id = new.crew_id)
     >= (select size_limit from crews where id = new.crew_id) then
    raise exception 'crew is full';
  end if;
  return new;
end $$;
create trigger crew_size before insert on crew_members for each row execute function enforce_crew_size();

-- Membership check used by policies; security definer avoids recursive RLS on crew_members.
create function is_crew_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from crew_members where crew_id = c and user_id = auth.uid())
$$;

alter table festivals enable row level security;
alter table artists enable row level security;
alter table sets enable row level security;
alter table meet_points enable row level security;
alter table users enable row level security;
alter table tickets enable row level security;
alter table user_artists enable row level security;
alter table set_attendance enable row level security;
alter table crews enable row level security;
alter table crew_members enable row level security;
alter table messages enable row level security;
alter table reports enable row level security;

-- Public festival data.
create policy "read festivals" on festivals for select using (true);
create policy "read artists" on artists for select using (true);
create policy "read sets" on sets for select using (true);
create policy "read meet points" on meet_points for select using (true);

-- Personal data: own rows only. Crew-mates' first names and age ranges are served by the
-- server, never birth dates or emails. Tickets and reports have no client policies at all.
create policy "read own profile" on users for select using (id = auth.uid());
create policy "read own artists" on user_artists for select using (user_id = auth.uid());
create policy "read own attendance" on set_attendance for select using (user_id = auth.uid());
create policy "read own crews" on crews for select using (is_crew_member(id));
create policy "read own crew members" on crew_members for select using (is_crew_member(crew_id));

-- Crew chat: members read and post in their own crews only. No other message path exists.
create policy "read crew messages" on messages for select using (is_crew_member(crew_id));
create policy "post in own crew" on messages for insert
  with check (user_id = auth.uid() and is_crew_member(crew_id));

alter publication supabase_realtime add table messages;

-- Admin "reset demo": removes everyone who signed up live, every crew placement and demo arrival made since the
-- seed, frees their tickets, keeps seed data.
create function reset_demo() returns void language sql security definer set search_path = public as $$
  delete from reports where true; -- PostgREST rejects a DELETE without WHERE
  delete from crew_members where not is_seed;
  delete from set_attendance where simulated;
  delete from crews where not is_seed;
  delete from users where not is_seed; -- cascades to their picks, attendance, memberships and messages; frees tickets
$$;
revoke execute on function reset_demo() from public, anon, authenticated;
