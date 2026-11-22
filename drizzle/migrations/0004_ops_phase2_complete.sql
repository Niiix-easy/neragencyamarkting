ALTER TABLE public.projects ADD COLUMN budget numeric NOT NULL DEFAULT 0;

CREATE TABLE public.briefings (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  project_id text REFERENCES public.projects(id) ON DELETE SET NULL,
  lead_id text REFERENCES public.leads(id) ON DELETE SET NULL,
  objective text, audience text, channels text, references_text text,
  status text NOT NULL DEFAULT 'Rascunho',
  due_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.deliverables (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  project_id text REFERENCES public.projects(id) ON DELETE SET NULL,
  lead_id text REFERENCES public.leads(id) ON DELETE SET NULL,
  kind text, responsible text,
  status text NOT NULL DEFAULT 'A fazer',
  due_date date, link text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.time_entries (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id text REFERENCES public.projects(id) ON DELETE SET NULL,
  lead_id text REFERENCES public.leads(id) ON DELETE SET NULL,
  task_id text REFERENCES public.tasks(id) ON DELETE SET NULL,
  person text NOT NULL,
  work_date date NOT NULL DEFAULT current_date,
  hours numeric NOT NULL CHECK (hours > 0 AND hours <= 24),
  hourly_rate numeric NOT NULL DEFAULT 0,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.qa_checks (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  project_id text REFERENCES public.projects(id) ON DELETE SET NULL,
  lead_id text REFERENCES public.leads(id) ON DELETE SET NULL,
  deliverable_id text REFERENCES public.deliverables(id) ON DELETE SET NULL,
  reviewer text,
  result text NOT NULL DEFAULT 'Pendente',
  notes text,
  checked_at date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.briefings, public.deliverables, public.time_entries, public.qa_checks TO authenticated;
GRANT ALL ON public.briefings, public.deliverables, public.time_entries, public.qa_checks TO service_role;
ALTER TABLE public.briefings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff briefings" ON public.briefings FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "staff deliverables" ON public.deliverables FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "client read deliverables" ON public.deliverables FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.client_id = public.client_of(auth.uid(), deliverables.organization_id)));
CREATE POLICY "staff time" ON public.time_entries FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "staff qa" ON public.qa_checks FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['briefings','deliverables','time_entries','qa_checks'] LOOP
    EXECUTE format('CREATE TRIGGER %I_audit AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.audit_row()', t, t);
  END LOOP;
END $$;

ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks, public.projects, public.time_entries;