CREATE TABLE public.projects (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  lead_id text REFERENCES public.leads(id) ON DELETE SET NULL,
  client_id text REFERENCES public.clients(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Planejamento',
  priority text NOT NULL DEFAULT 'Média',
  responsible text,
  start_date date,
  due_date date,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.tasks (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  project_id text REFERENCES public.projects(id) ON DELETE SET NULL,
  lead_id text REFERENCES public.leads(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'A fazer',
  priority text NOT NULL DEFAULT 'Média',
  responsible text,
  due_date date,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.tickets (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  lead_id text REFERENCES public.leads(id) ON DELETE SET NULL,
  client_id text REFERENCES public.clients(id) ON DELETE SET NULL,
  category text,
  status text NOT NULL DEFAULT 'Aberto',
  priority text NOT NULL DEFAULT 'Média',
  responsible text,
  due_date date,
  description text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.payments (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  receivable_id text NOT NULL REFERENCES public.receivables(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  paid_at date NOT NULL DEFAULT current_date,
  method text,
  reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payments_rec_idx ON public.payments(receivable_id);
CREATE INDEX tasks_lead_idx ON public.tasks(lead_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects, public.tasks, public.tickets, public.payments TO authenticated;
GRANT ALL ON public.projects, public.tasks, public.tickets, public.payments TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff write projects" ON public.projects FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "client read projects" ON public.projects FOR SELECT TO authenticated USING (client_id = public.client_of(auth.uid(), organization_id));
CREATE POLICY "staff tasks" ON public.tasks FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "staff write tickets" ON public.tickets FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "client read tickets" ON public.tickets FOR SELECT TO authenticated USING (client_id = public.client_of(auth.uid(), organization_id));
CREATE POLICY "client open tickets" ON public.tickets FOR INSERT TO authenticated WITH CHECK (client_id = public.client_of(auth.uid(), organization_id) AND status = 'Aberto');
CREATE POLICY "fin write payments" ON public.payments FOR ALL TO authenticated USING (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[])) WITH CHECK (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[]));
CREATE POLICY "fin or client read payments" ON public.payments FOR SELECT TO authenticated USING (
  public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro','Comercial']::public.app_role[])
  OR EXISTS (SELECT 1 FROM public.receivables r WHERE r.id = receivable_id AND r.client_id = public.client_of(auth.uid(), payments.organization_id)));

-- Backfill existing paid amounts as payments
INSERT INTO public.payments(organization_id, receivable_id, amount, paid_at, method, reference)
SELECT organization_id, id, paid_amount, coalesce(paid_at::date, due_date, created_at::date), payment_method, coalesce(payment_ref, 'Saldo importado')
FROM public.receivables WHERE paid_amount > 0;

CREATE OR REPLACE FUNCTION public.sync_receivable_payments() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE rid text; total numeric; last date;
BEGIN
  rid := CASE WHEN TG_OP = 'DELETE' THEN OLD.receivable_id ELSE NEW.receivable_id END;
  SELECT coalesce(sum(amount), 0), max(paid_at) INTO total, last FROM public.payments WHERE receivable_id = rid;
  UPDATE public.receivables SET
    paid_amount = total,
    paid_at = CASE WHEN total > 0 THEN last::timestamptz ELSE NULL END,
    status = CASE WHEN status = 'Cancelado' THEN status
                  WHEN total >= amount THEN 'Pago'
                  WHEN total > 0 THEN 'Parcial'
                  ELSE 'Pendente' END
  WHERE id = rid;
  IF TG_OP = 'UPDATE' AND OLD.receivable_id <> NEW.receivable_id THEN
    SELECT coalesce(sum(amount), 0) INTO total FROM public.payments WHERE receivable_id = OLD.receivable_id;
    UPDATE public.receivables SET paid_amount = total, status = CASE WHEN status = 'Cancelado' THEN status WHEN total >= amount THEN 'Pago' WHEN total > 0 THEN 'Parcial' ELSE 'Pendente' END WHERE id = OLD.receivable_id;
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER payments_sync AFTER INSERT OR UPDATE OR DELETE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.sync_receivable_payments();

ALTER TABLE public.leads
  ADD COLUMN qualification jsonb,
  ADD COLUMN qualification_status text NOT NULL DEFAULT 'Sem plano',
  ADD COLUMN qualification_reviewed_by text,
  ADD COLUMN qualification_reviewed_at timestamptz;

CREATE OR REPLACE FUNCTION public.guard_lead_approval() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.qualification_status IS DISTINCT FROM OLD.qualification_status
     AND NEW.qualification_status IN ('Aprovado', 'Reprovado')
     AND auth.uid() IS NOT NULL
     AND NOT public.has_org_role(auth.uid(), NEW.organization_id, ARRAY['Administrador']::public.app_role[]) THEN
    RAISE EXCEPTION 'Apenas o gerente (Administrador) pode aprovar ou reprovar o plano.';
  END IF;
  IF NEW.qualification IS DISTINCT FROM OLD.qualification AND OLD.qualification_status = 'Aprovado' AND NEW.qualification_status = 'Aprovado' THEN
    NEW.qualification_status := 'Em revisão';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER leads_guard_approval BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.guard_lead_approval();

ALTER TABLE public.clients ADD COLUMN contact_name text, ADD COLUMN contact_role text;

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['projects','tasks','tickets','payments'] LOOP
    EXECUTE format('CREATE TRIGGER %I_audit AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.audit_row()', t, t);
  END LOOP;
END $$;