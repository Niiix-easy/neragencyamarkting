
CREATE TYPE public.app_role AS ENUM ('Super Admin','Administrador','Comercial','Financeiro','Gestor de Tráfego','Operação','Cliente');

CREATE TABLE public.organizations (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name text NOT NULL, legal_name text, document text, slug text UNIQUE, status text NOT NULL DEFAULT 'Ativo',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text, email text, legacy_id text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL, UNIQUE (user_id, role)
);
CREATE TABLE public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL, role public.app_role NOT NULL, client_id text,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (organization_id, user_id)
);
CREATE TABLE public.legacy_users (
  legacy_id text PRIMARY KEY, email text NOT NULL UNIQUE, full_name text, role public.app_role NOT NULL,
  organization_id text REFERENCES public.organizations(id) ON DELETE CASCADE, client_id text, linked_user_id uuid
);
CREATE TABLE public.clients (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL, legal_name text, document text, email text, phone text, website text, segment text, category text,
  status text NOT NULL DEFAULT 'Ativo', mrr numeric NOT NULL DEFAULT 0, health text DEFAULT 'Bom', manager text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.organization_members ADD CONSTRAINT om_client_fk FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL;
CREATE TABLE public.commercial_plans (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, code text UNIQUE NOT NULL, name text NOT NULL, target_audience text,
  category text, service_template_type text, setup_price numeric NOT NULL DEFAULT 0, recurring_price numeric NOT NULL DEFAULT 0,
  recurrence text DEFAULT 'Mensal', deliverables jsonb NOT NULL DEFAULT '[]', limits jsonb NOT NULL DEFAULT '{}', is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.leads (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL, email text, phone text, company text, segment text, source text, utm_campaign text,
  status text NOT NULL DEFAULT 'Novo', estimated_value numeric NOT NULL DEFAULT 0, assigned_user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.opportunities (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL, client_id text REFERENCES public.clients(id) ON DELETE SET NULL, lead_id text REFERENCES public.leads(id) ON DELETE SET NULL,
  stage text NOT NULL DEFAULT 'Novo lead', value numeric NOT NULL DEFAULT 0, probability int NOT NULL DEFAULT 10, responsible text,
  expected_close date, history jsonb NOT NULL DEFAULT '[]', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.proposals (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  number text, client_id text REFERENCES public.clients(id) ON DELETE SET NULL, plan_code text, title text NOT NULL,
  setup_value numeric NOT NULL DEFAULT 0, recurring_value numeric NOT NULL DEFAULT 0, total_value numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Rascunho', valid_until date, responsible text, accepted_at timestamptz, accepted_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.contracts (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  number text, client_id text REFERENCES public.clients(id) ON DELETE SET NULL, plan_code text, service_type text, title text NOT NULL,
  setup_value numeric NOT NULL DEFAULT 0, recurring_value numeric NOT NULL DEFAULT 0, value numeric NOT NULL DEFAULT 0,
  recurrence text DEFAULT 'Mensal', status text NOT NULL DEFAULT 'Ativo', start_date date, end_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.receivables (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_id text REFERENCES public.clients(id) ON DELETE SET NULL, contract_id text REFERENCES public.contracts(id) ON DELETE SET NULL,
  description text NOT NULL, amount numeric NOT NULL DEFAULT 0, paid_amount numeric NOT NULL DEFAULT 0, due_date date,
  status text NOT NULL DEFAULT 'Pendente', payment_method text, payment_ref text, paid_at timestamptz, media_budget numeric DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.payables (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  supplier text NOT NULL, description text, category text, amount numeric NOT NULL DEFAULT 0, due_date date,
  status text NOT NULL DEFAULT 'Pendente', paid_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.commissions (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  organization_id text NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  responsible text NOT NULL, client_name text, contract_id text REFERENCES public.contracts(id) ON DELETE SET NULL,
  base_amount numeric NOT NULL DEFAULT 0, percentage numeric NOT NULL DEFAULT 0, commission_value numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Pendente', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id text REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid, action text NOT NULL, resource text NOT NULL, resource_id text, metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organizations, public.clients, public.leads, public.opportunities, public.proposals, public.contracts, public.receivables, public.payables, public.commissions, public.organization_members TO authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles, public.audit_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.commercial_plans TO authenticated;
GRANT ALL ON public.organizations, public.profiles, public.user_roles, public.organization_members, public.legacy_users, public.clients, public.commercial_plans, public.leads, public.opportunities, public.proposals, public.contracts, public.receivables, public.payables, public.commissions, public.audit_logs TO service_role;

-- Helper functions
CREATE OR REPLACE FUNCTION public.is_super_admin(_uid uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _uid AND role = 'Super Admin') $$;
CREATE OR REPLACE FUNCTION public.org_role(_uid uuid, _org text) RETURNS public.app_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT role FROM public.organization_members WHERE user_id = _uid AND organization_id = _org LIMIT 1 $$;
CREATE OR REPLACE FUNCTION public.is_org_staff(_uid uuid, _org text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT public.is_super_admin(_uid) OR EXISTS (SELECT 1 FROM public.organization_members WHERE user_id = _uid AND organization_id = _org AND role <> 'Cliente') $$;
CREATE OR REPLACE FUNCTION public.has_org_role(_uid uuid, _org text, _roles public.app_role[]) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT public.is_super_admin(_uid) OR EXISTS (SELECT 1 FROM public.organization_members WHERE user_id = _uid AND organization_id = _org AND role = ANY(_roles)) $$;
CREATE OR REPLACE FUNCTION public.is_org_member(_uid uuid, _org text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT public.is_super_admin(_uid) OR EXISTS (SELECT 1 FROM public.organization_members WHERE user_id = _uid AND organization_id = _org) $$;
CREATE OR REPLACE FUNCTION public.client_of(_uid uuid, _org text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT client_id FROM public.organization_members WHERE user_id = _uid AND organization_id = _org AND role = 'Cliente' LIMIT 1 $$;

-- RLS
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legacy_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commercial_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receivables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "members read org" ON public.organizations FOR SELECT TO authenticated USING (public.is_org_member(auth.uid(), id));
CREATE POLICY "admins update org" ON public.organizations FOR UPDATE TO authenticated USING (public.has_org_role(auth.uid(), id, ARRAY['Administrador']::public.app_role[]));
CREATE POLICY "super admin manage orgs" ON public.organizations FOR ALL TO authenticated USING (public.is_super_admin(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()));

CREATE POLICY "own profile read" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR EXISTS (SELECT 1 FROM public.organization_members m WHERE m.user_id = profiles.id AND public.is_org_staff(auth.uid(), m.organization_id)));
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());
CREATE POLICY "own roles read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "members read memberships" ON public.organization_members FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "admins manage memberships" ON public.organization_members FOR ALL TO authenticated
  USING (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador']::public.app_role[]))
  WITH CHECK (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador']::public.app_role[]) AND (role <> 'Super Admin' OR public.is_super_admin(auth.uid())));

CREATE POLICY "staff or own client read" ON public.clients FOR SELECT TO authenticated USING (public.is_org_staff(auth.uid(), organization_id) OR id = public.client_of(auth.uid(), organization_id));
CREATE POLICY "staff write clients" ON public.clients FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));

CREATE POLICY "auth read plans" ON public.commercial_plans FOR SELECT TO authenticated USING (true);
CREATE POLICY "super admin write plans" ON public.commercial_plans FOR ALL TO authenticated USING (public.is_super_admin(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()));

CREATE POLICY "staff leads" ON public.leads FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "staff opps" ON public.opportunities FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));

CREATE POLICY "staff or client read proposals" ON public.proposals FOR SELECT TO authenticated USING (public.is_org_staff(auth.uid(), organization_id) OR client_id = public.client_of(auth.uid(), organization_id));
CREATE POLICY "staff write proposals" ON public.proposals FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));
CREATE POLICY "staff or client read contracts" ON public.contracts FOR SELECT TO authenticated USING (public.is_org_staff(auth.uid(), organization_id) OR client_id = public.client_of(auth.uid(), organization_id));
CREATE POLICY "staff write contracts" ON public.contracts FOR ALL TO authenticated USING (public.is_org_staff(auth.uid(), organization_id)) WITH CHECK (public.is_org_staff(auth.uid(), organization_id));

CREATE POLICY "fin or client read receivables" ON public.receivables FOR SELECT TO authenticated USING (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro','Comercial']::public.app_role[]) OR client_id = public.client_of(auth.uid(), organization_id));
CREATE POLICY "fin write receivables" ON public.receivables FOR ALL TO authenticated USING (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[])) WITH CHECK (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[]));
CREATE POLICY "fin payables" ON public.payables FOR ALL TO authenticated USING (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[])) WITH CHECK (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[]));
CREATE POLICY "fin read commissions" ON public.commissions FOR SELECT TO authenticated USING (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro','Comercial']::public.app_role[]));
CREATE POLICY "fin write commissions" ON public.commissions FOR ALL TO authenticated USING (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[])) WITH CHECK (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador','Financeiro']::public.app_role[]));

CREATE POLICY "admins read audit" ON public.audit_logs FOR SELECT TO authenticated USING (public.has_org_role(auth.uid(), organization_id, ARRAY['Administrador']::public.app_role[]));

-- Audit trigger
CREATE OR REPLACE FUNCTION public.audit_row() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb;
BEGIN
  r := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
  INSERT INTO public.audit_logs(organization_id, user_id, action, resource, resource_id, metadata)
  VALUES (r->>'organization_id', auth.uid(), upper(TG_TABLE_NAME) || '_' || TG_OP, TG_TABLE_NAME, r->>'id',
          jsonb_build_object('name', coalesce(r->>'name', r->>'title', r->>'description', r->>'supplier')));
  RETURN NULL;
END $$;
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['clients','leads','opportunities','proposals','contracts','receivables','payables','commissions'] LOOP
    EXECUTE format('CREATE TRIGGER audit_%1$s AFTER INSERT OR UPDATE OR DELETE ON public.%1$s FOR EACH ROW EXECUTE FUNCTION public.audit_row()', t);
  END LOOP;
END $$;

-- Signup / email confirmation: profile + legacy identity mapping
CREATE OR REPLACE FUNCTION public.link_legacy_user(_uid uuid, _email text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.legacy_users;
BEGIN
  SELECT * INTO l FROM public.legacy_users WHERE lower(email) = lower(_email) AND linked_user_id IS NULL;
  IF NOT FOUND THEN RETURN; END IF;
  UPDATE public.legacy_users SET linked_user_id = _uid WHERE legacy_id = l.legacy_id;
  UPDATE public.profiles SET legacy_id = l.legacy_id, full_name = coalesce(full_name, l.full_name) WHERE id = _uid;
  IF l.role = 'Super Admin' THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (_uid, 'Super Admin') ON CONFLICT DO NOTHING;
    INSERT INTO public.organization_members(organization_id, user_id, role) VALUES (l.organization_id, _uid, 'Administrador') ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.organization_members(organization_id, user_id, role, client_id) VALUES (l.organization_id, _uid, l.role, l.client_id) ON CONFLICT DO NOTHING;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles(id, email, full_name) VALUES (NEW.id, NEW.email, coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'))
  ON CONFLICT (id) DO NOTHING;
  IF NEW.email_confirmed_at IS NOT NULL THEN PERFORM public.link_legacy_user(NEW.id, NEW.email); END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.handle_user_confirmed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND OLD.email_confirmed_at IS NULL THEN PERFORM public.link_legacy_user(NEW.id, NEW.email); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
CREATE TRIGGER on_auth_user_confirmed AFTER UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_user_confirmed();

-- Self-service org creation for new agencies
CREATE OR REPLACE FUNCTION public.create_organization(_name text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE oid text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF length(trim(_name)) < 2 THEN RAISE EXCEPTION 'nome inválido'; END IF;
  INSERT INTO public.organizations(name, slug) VALUES (trim(_name), lower(regexp_replace(trim(_name), '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(gen_random_uuid()::text,1,6)) RETURNING id INTO oid;
  INSERT INTO public.organization_members(organization_id, user_id, role) VALUES (oid, auth.uid(), 'Administrador');
  RETURN oid;
END $$;
REVOKE EXECUTE ON FUNCTION public.create_organization(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.create_organization(text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.link_legacy_user(uuid, text) FROM anon, authenticated, public;

-- Imported data
INSERT INTO public.organizations (id,name,legal_name,document,slug,status,created_at) VALUES
('org-1','NER Agency Matriz','NER Marketing Intelligence LTDA','45.123.789/0001-01','ner-matriz','Ativo','2026-11-19T19:07:22.116Z'),
('org-2','NER Filial São Paulo','NER SP Performance LTDA','45.123.789/0002-85','ner-sp','Ativo','2026-11-19T19:07:22.116Z');
INSERT INTO public.clients (id,organization_id,name,legal_name,document,email,phone,website,segment,category,status,mrr,health,manager,created_at) VALUES
('cli-1','org-1','TechFlow SaaS','TechFlow Tecnologia LTDA','12.345.678/0001-99','contato@techflow.io','+55 11 98888-1111','https://techflow.io','Tecnologia / B2B','Média Empresa','Ativo',12500,'Excelente','Carlos Silva','2026-11-19T19:07:22.116Z'),
('cli-2','org-1','Lumina Cosméticos','Lumina Beauty Commerce S.A.','98.765.432/0001-11','ads@lumina.com.br','+55 11 97777-2222','https://lumina.com.br','Beleza & E-commerce','Pequena Empresa','Ativo',18000,'Bom','Ana Souza','2026-11-19T19:07:22.116Z'),
('cli-3','org-2','Alpha Imóveis Luxo','Alpha Real Estate LTDA','33.444.555/0001-22','diretoria@alphaimoveis.com','+55 11 96666-3333','https://alphaimoveis.com','Imobiliárias','Grande Empresa','Ativo',15000,'Atenção','Marcos Lima','2026-11-19T19:07:22.116Z');
INSERT INTO public.commercial_plans (code,name,target_audience,category,service_template_type,setup_price,recurring_price,recurrence,deliverables,is_active) VALUES
('NER_PRODUCT_START','NER Product Start','Vendedores Individuais (Shopee, ML, Afiliados)','Landing Pages','Landing Page',997,99,'Mensal','["1 Landing Page de Produto Responsiva","Galeria de Imagens & Copy Comercial","Botão WhatsApp + Checkout Externo","Configuração Domínio, SSL & Pixel Básico"]',true),
('NER_MICRO','NER Micro','MEIs, Profissionais Autônomos e Microempresas','Sites','Site',1490,199,'Mensal','["Site One-Page (até 5 seções)","Formulário de Contato & Botão WhatsApp","SEO Técnico Básico & Google Analytics","Hospedagem e Suporte Técnico Básico"]',true),
('NER_BUSINESS_GROWTH','NER Business Growth','Pequenas Empresas','Sites','Site',3490,349,'Mensal','["Site Institucional até 5 Páginas","Integração de Leads direta com NER Business","NER Tracking + Preparação para Campanhas","Monitoramento Técnico Contínuo"]',true),
('NER_PERFORMANCE_WEB','NER Performance Web','Empresas com Foco em Tráfego Pago e Conversão','Landing Pages','Landing Page',1990,499,'Mensal','["Landing Page de Alta Conversão (CRO)","Meta Pixel + CAPI + GA4 + UTMs","Integração Direta NER Tracking & Performance","Manutenção e Otimização Contínua"]',true),
('NER_BUSINESS_PRO','NER Business Pro','Médias Empresas','Sites','Site',6900,699,'Mensal','["Site Profissional até 10 Páginas + Painel Admin","Formulários Avançados & Integração CRM","SEO Técnico Avançado & Suporte Prioritário","Tracking Completo & Monitoramento SLA"]',true),
('NER_ENTERPRISE','NER Enterprise','Grandes Empresas e Corporações','E-commerce','E-commerce',15000,1990,'Mensal','["Portal / E-commerce Corporativo Multicanal","Integrações ERP/CRM & RBAC Avançado","Backups Dedicados, Segurança & SLA Contratual","Evolução Contínua de Arquitetura"]',true),
('NER_SOFTWARE_FACTORY','NER Software Factory','Empresas que necessitam de Sistemas Web e SaaS Sob Medida','Software','Software',12000,1490,'Mensal','["Documento de Descoberta & Arquitetura de Dados","Desenvolvimento MVP Frontend + Backend + APIs","Homologação Staging e Testes Automatizados","Deploy, Monitoramento e Evolução"]',true);
INSERT INTO public.leads (id,organization_id,name,email,phone,company,segment,source,utm_campaign,status,estimated_value,created_at) VALUES
('lead-1','org-1','Roberto Dias','roberto@globallogistics.com','+55 11 99999-1234','Global Logistics Corp','B2B','Meta Ads','b2b_q4_escala','Qualificado',25000,'2026-11-19T19:07:22.116Z'),
('lead-2','org-1','Juliana Paes','juliana@modavita.com','+55 11 98888-5678','Moda Vita E-commerce','E-commerce','Google Ads','search_ecommerce','Novo',14000,'2026-11-19T19:07:22.116Z'),
('lead-3','org-2','Ricardo Mendes','ricardo@construtoracentral.com','+55 11 95555-0000','Construtora Central','Construção','Indicação',NULL,'Novo',19000,'2026-11-19T19:07:22.116Z');
INSERT INTO public.opportunities (id,organization_id,name,client_id,lead_id,stage,value,probability,responsible,expected_close,history) VALUES
('opp-1','org-1','Escala Meta & Google Q4','cli-1','lead-1','Proposta enviada',25000,75,'Ana Souza','2026-12-15','[{"stage": "Proposta enviada", "changedAt": "2026-11-19T19:07:22.116Z", "changedBy": "Ana Souza"}]'),
('opp-2','org-1','LP Produto Start • Loja Beleza MT','cli-2',NULL,'Negociação',997,80,'Ana Souza','2026-11-30','[{"stage": "Negociação", "changedAt": "2026-11-19T19:07:22.116Z", "changedBy": "Ana Souza"}]');
INSERT INTO public.proposals (id,organization_id,number,client_id,plan_code,title,setup_value,recurring_value,total_value,status,valid_until,responsible,created_at) VALUES
('prop-1','org-1','PROP-2026-001','cli-1','NER_PERFORMANCE_WEB','Escala de Aquisição & Landing Pages Q4',1990,499,2489,'Enviada','2026-12-15','Ana Souza','2026-11-19T19:07:22.116Z');
INSERT INTO public.contracts (id,organization_id,number,client_id,plan_code,service_type,title,setup_value,recurring_value,value,recurrence,status,start_date,end_date) VALUES
('cnt-1','org-1','CNT-2026-010','cli-1','NER_PERFORMANCE_WEB','Performance','Contrato Gestão de Tráfego TechFlow',0,12500,12500,'Mensal','Ativo','2026-01-01','2027-01-01');
INSERT INTO public.receivables (id,organization_id,client_id,contract_id,description,amount,paid_amount,due_date,status,payment_method,payment_ref,paid_at,media_budget) VALUES
('rec-1','org-1','cli-1','cnt-1','Honorários Gestão de Tráfego - Nov/2026',12500,12500,'2026-11-10','Pago','PIX / Transferência','TX-NER-20261110','2026-11-19T19:07:22.116Z',45200),
('rec-2','org-1','cli-2',NULL,'Honorários E-commerce Growth - Nov/2026',18000,0,'2026-12-05','Pendente',NULL,NULL,NULL,68900);
INSERT INTO public.payables (id,organization_id,supplier,description,category,amount,due_date,status) VALUES
('pay-1','org-1','AWS / Cloud Infrastructure','Servidores NER OS & PostgreSQL','Infraestrutura',1450,'2026-12-01','Pendente'),
('pay-2','org-1','Estúdio Motion & UGC','Produção Audiovisual Terceirizada','Produção',4200,'2026-12-05','Pendente');
INSERT INTO public.commissions (id,organization_id,responsible,client_name,contract_id,base_amount,percentage,commission_value,status) VALUES
('com-1','org-1','Ana Souza','TechFlow SaaS','cnt-1',12500,10,1250,'Disponível');
INSERT INTO public.legacy_users (legacy_id,email,full_name,role,organization_id,client_id) VALUES
('usr-1','maycon@neragency.com','Maycon Quevedo','Super Admin','org-1',NULL),
('usr-2','carlos@neragency.com','Carlos Silva','Gestor de Tráfego','org-1',NULL),
('usr-3','ana@neragency.com','Ana Souza','Comercial','org-1',NULL),
('usr-4','lucas@techflow.io','Lucas (Cliente TechFlow)','Cliente','org-1','cli-1'),
('usr-5','marcos@nersp.com','Marcos Lima','Administrador','org-2',NULL);
DELETE FROM public.audit_logs;
