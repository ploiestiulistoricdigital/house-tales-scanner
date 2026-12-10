-- Architects for Buildings (issue #137). Apply to a database BEFORE deploying the
-- code that reads them: /trasee and /b/$slug select through these tables.
-- The old buildings.architect column stays until the backfill has been checked.
CREATE TABLE public.architects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (name <> '' AND name = btrim(name)),
  slug TEXT NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  personality_id UUID REFERENCES public.heritage_items(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX architects_name_unique ON public.architects (lower(name));
CREATE UNIQUE INDEX architects_slug_unique ON public.architects (slug);

CREATE TABLE public.building_architects (
  building_id UUID NOT NULL REFERENCES public.buildings(id) ON DELETE CASCADE,
  architect_id UUID NOT NULL REFERENCES public.architects(id) ON DELETE CASCADE,
  PRIMARY KEY (building_id, architect_id)
);

CREATE INDEX building_architects_architect_idx ON public.building_architects (architect_id);

-- Public read. Writes go exclusively through the service-role client after an
-- application-level assertAdmin() check (same as tags).
REVOKE ALL ON public.architects, public.building_architects FROM anon, authenticated;
GRANT SELECT ON public.architects, public.building_architects TO anon, authenticated;
GRANT ALL ON public.architects, public.building_architects TO service_role;

ALTER TABLE public.architects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.building_architects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view architects" ON public.architects
FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can insert architects" ON public.architects
FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update architects" ON public.architects
FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete architects" ON public.architects
FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Public can view building architects" ON public.building_architects
FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can insert building architects" ON public.building_architects
FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete building architects" ON public.building_architects
FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));

-- Replaces a Building's Architects in one transaction. Ids of Architects deleted
-- in the meantime are skipped.
CREATE FUNCTION public.set_building_architects(p_building_id UUID, p_architect_ids UUID[])
RETURNS VOID
LANGUAGE sql
SET search_path = public
AS $$
  DELETE FROM public.building_architects WHERE building_id = p_building_id;
  INSERT INTO public.building_architects (building_id, architect_id)
  SELECT p_building_id, a.id FROM public.architects a WHERE a.id = ANY(p_architect_ids);
$$;

-- Moves every Building of p_from to p_into, then deletes p_from.
CREATE FUNCTION public.merge_architects(p_from UUID, p_into UUID)
RETURNS VOID
LANGUAGE sql
SET search_path = public
AS $$
  INSERT INTO public.building_architects (building_id, architect_id)
  SELECT building_id, p_into FROM public.building_architects WHERE architect_id = p_from
  ON CONFLICT DO NOTHING;
  DELETE FROM public.architects WHERE id = p_from AND p_from <> p_into;
$$;

REVOKE EXECUTE ON FUNCTION public.set_building_architects(UUID, UUID[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_building_architects(UUID, UUID[]) TO service_role;
REVOKE EXECUTE ON FUNCTION public.merge_architects(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.merge_architects(UUID, UUID) TO service_role;

-- Backfill from the reviewed mapping in docs/architect-backfill-mapping.csv.
-- Placeholder values such as "necunoscut" map to no Architect and are skipped.
INSERT INTO public.architects (name, slug) VALUES
  ('Toma T. Socolescu', 'toma-t-socolescu'),
  ('Toma N. Socolescu', 'toma-n-socolescu'),
  ('Leonida Negrescu', 'leonida-negrescu'),
  ('A. Simonis', 'a-simonis'),
  ('Rubin Goliger', 'rubin-goliger'),
  ('Rudolf Lieber', 'rudolf-lieber'),
  ('Bernaducci', 'bernaducci'),
  ('C. H. Nicolescu', 'c-h-nicolescu'),
  ('Christian Kertsch', 'christian-kertsch'),
  ('Constantin Iotzu', 'constantin-iotzu'),
  ('Cristofi Cerchez', 'cristofi-cerchez'),
  ('Ernest Doneaud', 'ernest-doneaud'),
  ('I. Solomon', 'i-solomon'),
  ('Ioan G. Mayer', 'ioan-g-mayer'),
  ('Ion Oprișescu', 'ion-oprisescu'),
  ('Ioan Lucinescu', 'ioan-lucinescu'),
  ('Ion N. Socolescu', 'ion-n-socolescu'),
  ('Iosif Varga', 'iosif-varga'),
  ('Israel Goligher', 'israel-goligher'),
  ('Nicolae Z. Șmina', 'nicolae-z-smina'),
  ('Octav Doicescu', 'octav-doicescu'),
  ('Paul Smărăndescu', 'paul-smarandescu'),
  ('Statie Ciortan', 'statie-ciortan'),
  ('Titu Elian', 'titu-elian'),
  ('Nicolae Georgescu', 'nicolae-georgescu'),
  ('Toma Dobrescu', 'toma-dobrescu'),
  ('Mihai Rădulescu', 'mihai-radulescu'),
  ('V. Grecu', 'v-grecu'),
  ('Zamfir Michăilescu', 'zamfir-michailescu');

INSERT INTO public.building_architects (building_id, architect_id)
SELECT DISTINCT b.id, a.id
FROM (VALUES
  ('Toma T. Socolescu', 'Toma T. Socolescu'),
  ('Toma N. Socolescu', 'Toma N. Socolescu'),
  ('Leonida Negrescu', 'Leonida Negrescu'),
  ('A. Simonis', 'A. Simonis'),
  ('Rubin Goliger', 'Rubin Goliger'),
  ('Arhitect: Rudolf Lieber', 'Rudolf Lieber'),
  ('Bernaducci', 'Bernaducci'),
  ('C. H. Nicolescu', 'C. H. Nicolescu'),
  ('Christian Kertsch', 'Christian Kertsch'),
  ('Constantin Iotzu', 'Constantin Iotzu'),
  ('Cristofi Cerchez', 'Cristofi Cerchez'),
  ('Ernest Doneaud și Toma T Socolescu', 'Ernest Doneaud'),
  ('Ernest Doneaud și Toma T Socolescu', 'Toma T. Socolescu'),
  ('I. Solomon', 'I. Solomon'),
  ('Ioan G. Mayer', 'Ioan G. Mayer'),
  ('Ioan G. Mayer, Ion Oprișescu și Ioan Lucinescu', 'Ioan G. Mayer'),
  ('Ioan G. Mayer, Ion Oprișescu și Ioan Lucinescu', 'Ion Oprișescu'),
  ('Ioan G. Mayer, Ion Oprișescu și Ioan Lucinescu', 'Ioan Lucinescu'),
  ('Ion N. Socolescu', 'Ion N. Socolescu'),
  ('Iosif Varga', 'Iosif Varga'),
  ('Israel Goligher', 'Israel Goligher'),
  ('Nicolae Z. Șmina', 'Nicolae Z. Șmina'),
  ('Octav Doicescu', 'Octav Doicescu'),
  ('Paul Smărăndescu', 'Paul Smărăndescu'),
  ('Rudolf Lieber', 'Rudolf Lieber'),
  ('Statie Ciortan', 'Statie Ciortan'),
  ('Titu Elian și Nicolae Georgescu', 'Titu Elian'),
  ('Titu Elian și Nicolae Georgescu', 'Nicolae Georgescu'),
  ('Toma Dobrescu; Mihai Rădulescu și V. Grecu', 'Toma Dobrescu'),
  ('Toma Dobrescu; Mihai Rădulescu și V. Grecu', 'Mihai Rădulescu'),
  ('Toma Dobrescu; Mihai Rădulescu și V. Grecu', 'V. Grecu'),
  ('Zamfir Michăilescu', 'Zamfir Michăilescu')
) AS m(original, architect_name)
JOIN public.buildings b ON btrim(b.architect) = m.original
JOIN public.architects a ON a.name = m.architect_name;
