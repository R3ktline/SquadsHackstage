-- One engine, several apps. Each festival row belongs to an app (the NIBIRU integration or the standalone Squads),
-- and getFestival() picks the one of the app the fan opened, so lineups, crews and stats never mix.
alter table festivals add column brand text not null default 'nibiru' check (brand in ('nibiru', 'squads'));

-- The event a set belongs to ("Club Night", "Rooftop Party"). Null: the artist's own event, as before. An artist can
-- play several events (INNA at NIBIRU Center Stage and at a Squads concert), so the event lives on the set.
alter table sets add column event text;
