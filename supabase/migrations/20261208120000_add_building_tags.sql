-- Tags for Buildings (issue #126). Apply to a database BEFORE deploying the
-- code that reads them: /patrimoniu and /b/$slug select through these tables.
CREATE TABLE public.tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (name <> '' AND name = btrim(name)),
  name_en TEXT,
  name_fr TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX tags_name_unique ON public.tags (lower(name));

CREATE TABLE public.building_tags (
  building_id UUID NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (building_id, tag_id)
);

CREATE INDEX building_tags_tag_idx ON public.building_tags (tag_id);

-- Public read. Writes go exclusively through the service-role client after an
-- application-level assertAdmin() check. REVOKE first: Supabase's default
-- privileges would otherwise leave anon/authenticated with write grants.
REVOKE ALL ON public.tags, public.building_tags FROM anon, authenticated;
GRANT SELECT ON public.tags, public.building_tags TO anon, authenticated;
GRANT ALL ON public.tags, public.building_tags TO service_role;

ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.building_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view tags" ON public.tags
FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can insert tags" ON public.tags
FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update tags" ON public.tags
FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete tags" ON public.tags
FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Public can view building tags" ON public.building_tags
FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can insert building tags" ON public.building_tags
FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete building tags" ON public.building_tags
FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));

-- Replaces a Building's tags in one transaction. Ids of tags deleted in the
-- meantime are skipped.
CREATE FUNCTION public.set_building_tags(p_building_id UUID, p_tag_ids UUID[])
RETURNS VOID
LANGUAGE sql
SET search_path = public
AS $$
  DELETE FROM public.building_tags WHERE building_id = p_building_id;
  INSERT INTO public.building_tags (building_id, tag_id)
  SELECT p_building_id, t.id FROM public.tags t WHERE t.id = ANY(p_tag_ids);
$$;

REVOKE EXECUTE ON FUNCTION public.set_building_tags(UUID, UUID[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_building_tags(UUID, UUID[]) TO service_role;

INSERT INTO public.tags (name, name_en, name_fr) VALUES
  ('Casă istorică', 'Historic house', 'Maison historique'),
  ('Monument istoric', 'Listed historic monument', 'Monument historique'),
  ('Muzeu', 'Museum', 'Musée'),
  ('Casă memorială', 'Memorial house', 'Maison commémorative'),
  ('Clădire publică', 'Public building', 'Édifice public'),
  ('Clădire comercială', 'Commercial building', 'Bâtiment commercial'),
  ('Palat / vilă', 'Palace / villa', 'Palais / villa'),
  ('Biserică', 'Church', 'Église'),
  ('Sinagogă', 'Synagogue', 'Synagogue'),
  ('Statuie / monument comemorativ', 'Statue / memorial', 'Statue / monument commémoratif'),
  ('Patrimoniu industrial', 'Industrial heritage', 'Patrimoine industriel'),
  ('Dispărut', 'Vanished', 'Disparu'),
  ('Cinematograf', 'Cinema', 'Cinéma'),
  ('Teatru', 'Theatre', 'Théâtre'),
  ('Hotel', 'Hotel', 'Hôtel'),
  ('Han', 'Inn', 'Auberge'),
  ('Piață', 'Market', 'Marché');
