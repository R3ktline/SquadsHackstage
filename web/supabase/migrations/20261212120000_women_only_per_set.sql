-- "Doar fete" per set: a woman can want a women-only crew at one concert and a mixed crew at another.
-- null = use the profile's users.women_only.
alter table set_attendance add column women_only boolean;
