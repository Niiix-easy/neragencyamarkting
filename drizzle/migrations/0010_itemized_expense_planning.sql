CREATE TABLE public.expense_plans (
 id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
 organization_id text NOT NULL REFERENCES public.organizations(id),
 description text NOT NULL,
 category text NOT NULL,
 amount numeric NOT NULL CHECK (amount >= 0 AND amount < 100000000000000 AND amount = round(amount,2)),
 due_date date NOT NULL,
 status text NOT NULL DEFAULT 'Planejado' CHECK (status IN ('Planejado','Cancelado')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expense_plans TO authenticated;
GRANT ALL ON public.expense_plans TO service_role;
ALTER TABLE public.expense_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY expense_plans_read ON public.expense_plans FOR SELECT TO authenticated USING(public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro','Comercial']::public.app_role[]));
CREATE POLICY expense_plans_insert ON public.expense_plans FOR INSERT TO authenticated WITH CHECK(public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[]));
CREATE POLICY expense_plans_update ON public.expense_plans FOR UPDATE TO authenticated USING(public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[])) WITH CHECK(public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[]));
CREATE POLICY expense_plans_delete ON public.expense_plans FOR DELETE TO authenticated USING(public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[]));
CREATE INDEX expense_plans_org_due ON public.expense_plans(organization_id,due_date);