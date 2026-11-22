
CREATE TABLE public.lead_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  lead_id text NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid(),
  author_name text,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lead_notes_lead_idx ON public.lead_notes(lead_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.lead_notes TO authenticated;
GRANT ALL ON public.lead_notes TO service_role;
ALTER TABLE public.lead_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read notes" ON public.lead_notes FOR SELECT TO authenticated USING (public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "staff add notes" ON public.lead_notes FOR INSERT TO authenticated WITH CHECK (public.is_org_staff(auth.uid(), organization_id) AND author_id = auth.uid());
CREATE POLICY "author delete notes" ON public.lead_notes FOR DELETE TO authenticated USING (author_id = auth.uid());

ALTER TABLE public.leads ADD COLUMN ai_score int, ADD COLUMN ai_assessment jsonb, ADD COLUMN ai_assessed_at timestamptz;
