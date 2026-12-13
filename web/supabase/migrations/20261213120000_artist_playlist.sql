-- "Playlist de încălzire": a NIBIRU-curated Spotify playlist per artist, set by organizers (open.spotify.com/playlist/...).
-- null: the set page links the artist's Spotify page instead.
alter table artists add column playlist_url text check (playlist_url like 'https://open.spotify.com/%');
