-- Optional exact map point of a building, as "latitude, longitude". Without it
-- the public page searches Google Maps for the address instead.
ALTER TABLE public.buildings
  ADD COLUMN IF NOT EXISTS location text
  CONSTRAINT buildings_location_format
  CHECK (location ~ '^-?[0-9]{1,2}(\.[0-9]+)?, -?[0-9]{1,3}(\.[0-9]+)?$');
