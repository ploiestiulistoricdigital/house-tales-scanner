-- The MCP create_building tool used to store an empty Location as '' instead of
-- NULL. Treat any such row as having no Location.
UPDATE public.buildings
SET location = NULL
WHERE location = '';
