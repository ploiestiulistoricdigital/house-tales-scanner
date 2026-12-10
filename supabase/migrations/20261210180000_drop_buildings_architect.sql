-- Drops the free-text buildings.architect column (issue #137 follow-up).
-- Architects live in public.architects / public.building_architects since
-- 20261210120000_add_architects.sql, backfilled from the reviewed mapping, and
-- no code reads or writes this column any more. Irreversible: the old values
-- are only in the backup taken before this ran.
ALTER TABLE public.buildings DROP COLUMN architect;
