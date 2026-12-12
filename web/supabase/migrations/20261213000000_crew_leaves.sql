-- Squads a fan left: asking again at that set, matching puts them back there only if no other squad fits.
-- Server only (no client policy). Goes with the fan (reset_demo deletes live users) or the crew.
create table crew_leaves (
  user_id uuid not null references users on delete cascade,
  crew_id uuid not null references crews on delete cascade,
  primary key (user_id, crew_id)
);
alter table crew_leaves enable row level security;
