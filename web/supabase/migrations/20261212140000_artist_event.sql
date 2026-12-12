-- The festival an artist plays this year, or their most recent past one ("Beach, Please! 2025"). The artist picker
-- groups by it; a fan holding a ticket for that festival sees its section open.
alter table artists add column event text;
