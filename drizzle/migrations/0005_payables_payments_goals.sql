ALTER TABLE public.payables ADD COLUMN paid_amount numeric NOT NULL DEFAULT 0, ADD COLUMN client_id text REFERENCES public.clients(id) ON DELETE SET NULL;

CREATE TABLE public.payable_payments (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  payable_id text NOT NULL REFERENCES public.payables(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  paid_at date NOT NULL DEFAULT current_date,
  method text,
  reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payable_payments_idx ON public.payable_payments(payable_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payable_payments TO authenticated;
GRANT ALL ON public.payable_payments TO service_role;
ALTER TABLE public.payable_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fin payable payments" ON public.payable_payments FOR ALL TO authenticated
  USING (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[]))
  WITH CHECK (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[]));

INSERT INTO public.payable_payments(organization_id, payable_id, amount, paid_at, reference)
SELECT organization_id, id, amount, coalesce(paid_at::date, due_date, created_at::date), 'Saldo importado' FROM public.payables WHERE status = 'Pago' AND amount > 0;
UPDATE public.payables SET paid_amount = amount WHERE status = 'Pago';

CREATE OR REPLACE FUNCTION public.sync_payable_payments() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text; total numeric; last date;
BEGIN
  pid := CASE WHEN TG_OP = 'DELETE' THEN OLD.payable_id ELSE NEW.payable_id END;
  SELECT coalesce(sum(amount), 0), max(paid_at) INTO total, last FROM public.payable_payments WHERE payable_id = pid;
  UPDATE public.payables SET paid_amount = total,
    paid_at = CASE WHEN total > 0 THEN last::timestamptz ELSE NULL END,
    status = CASE WHEN status = 'Cancelado' THEN status WHEN total >= amount THEN 'Pago' WHEN total > 0 THEN 'Parcial' ELSE 'Pendente' END
  WHERE id = pid;
  RETURN NULL;
END $$;
CREATE TRIGGER payable_payments_sync AFTER INSERT OR UPDATE OR DELETE ON public.payable_payments FOR EACH ROW EXECUTE FUNCTION public.sync_payable_payments();
CREATE TRIGGER payable_payments_audit AFTER INSERT OR UPDATE OR DELETE ON public.payable_payments FOR EACH ROW EXECUTE FUNCTION public.audit_row();

ALTER TABLE public.tasks ADD COLUMN completed_at timestamptz;
UPDATE public.tasks SET completed_at = created_at WHERE status = 'Concluída';
CREATE OR REPLACE FUNCTION public.set_task_completed_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'Concluída' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'Concluída') THEN NEW.completed_at := now();
  ELSIF NEW.status <> 'Concluída' THEN NEW.completed_at := NULL; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER tasks_completed_at BEFORE INSERT OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.set_task_completed_at();

CREATE TABLE public.goals (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  month text NOT NULL CHECK (month ~ '^\d{4}-\d{2}$'),
  revenue_target numeric NOT NULL DEFAULT 0,
  hot_leads_target integer NOT NULL DEFAULT 0,
  tasks_done_target integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, month)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goals TO authenticated;
GRANT ALL ON public.goals TO service_role;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read goals" ON public.goals FOR SELECT TO authenticated USING (public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "admin write goals" ON public.goals FOR ALL TO authenticated
  USING (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador']::public.app_role[]))
  WITH CHECK (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador']::public.app_role[]));

ALTER PUBLICATION supabase_realtime ADD TABLE public.payments, public.payables, public.payable_payments, public.leads, public.goals, public.receivables;