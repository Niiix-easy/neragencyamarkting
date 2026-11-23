CREATE TABLE public.financial_plans (
 id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
 organization_id text NOT NULL REFERENCES public.organizations(id),
 month text NOT NULL CHECK (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
 revenue numeric(16,2) NOT NULL DEFAULT 0 CHECK (revenue >= 0 AND revenue < 'Infinity'::numeric),
 costs numeric(16,2) NOT NULL DEFAULT 0 CHECK (costs >= 0 AND costs < 'Infinity'::numeric),
 UNIQUE (organization_id,month)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.financial_plans TO authenticated;
GRANT ALL ON public.financial_plans TO service_role;
ALTER TABLE public.financial_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY financial_plans_read ON public.financial_plans FOR SELECT TO authenticated USING (public.has_org_role(auth.uid(),organization_id,ARRAY['Administrador','Financeiro','Comercial']::public.app_role[]));
CREATE POLICY financial_plans_insert ON public.financial_plans FOR INSERT TO authenticated WITH CHECK (public.has_org_role(auth.uid(),organization_id,ARRAY['Administrador','Financeiro']::public.app_role[]));
CREATE POLICY financial_plans_update ON public.financial_plans FOR UPDATE TO authenticated USING (public.has_org_role(auth.uid(),organization_id,ARRAY['Administrador','Financeiro']::public.app_role[])) WITH CHECK (public.has_org_role(auth.uid(),organization_id,ARRAY['Administrador','Financeiro']::public.app_role[]));
CREATE POLICY financial_plans_delete ON public.financial_plans FOR DELETE TO authenticated USING (public.has_org_role(auth.uid(),organization_id,ARRAY['Administrador','Financeiro']::public.app_role[]));