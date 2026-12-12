-- Spotify top artists that are not in the artists table (neither this year's lineup nor past Beach, Please! /
-- NIBIRU artists). They count as wider taste in matching, at lower weight. Replaced on every import.
create table user_spotify_artists (
  user_id uuid not null references users on delete cascade, -- reset_demo deletes live users, so this clears too
  spotify_id text not null,
  name text not null,
  primary key (user_id, spotify_id)
);
alter table user_spotify_artists enable row level security;
create policy "read own spotify artists" on user_spotify_artists for select using (user_id = auth.uid());
