-- A map point worked out from a building's address (issue #132), kept apart from
-- the verified `location`. Apply to a database BEFORE deploying the code that
-- reads or writes it, then run scripts/backfill-approximate-locations.ts once.
ALTER TABLE public.buildings
  ADD COLUMN IF NOT EXISTS approximate_location text
  CONSTRAINT buildings_approximate_location_format
  CHECK (approximate_location ~ '^-?[0-9]{1,2}(\.[0-9]+)?, -?[0-9]{1,3}(\.[0-9]+)?$');
