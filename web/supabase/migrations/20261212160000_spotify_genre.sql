-- Spotify artists outside the catalog keep at least their genre, in the catalog's words ("US rap", "Latin"), so
-- announcements by taste and matching can use it. null when Spotify sent no genres (Development Mode apps get none).
alter table user_spotify_artists add column genre text;
