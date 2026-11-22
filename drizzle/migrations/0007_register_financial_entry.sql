CREATE OR REPLACE FUNCTION public.register_financial_entry(_id text, _org text, _kind text, _description text, _amount numeric, _due date, _paid date DEFAULT NULL, _party text DEFAULT NULL, _client text DEFAULT NULL, _category text DEFAULT NULL, _method text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT (public.is_super_admin(auth.uid()) OR public.has_org_role(auth.uid(), _org, ARRAY['Administrador','Financeiro']::public.app_role[])) THEN RAISE EXCEPTION 'Sem permissão para cadastrar nesta unidade'; END IF;
  IF _kind NOT IN ('receita','custo') OR _kind IS NULL OR _amount IS NULL OR _amount <= 0 OR _amount::text IN ('NaN','Infinity','-Infinity') OR round(_amount,2) <> _amount OR nullif(trim(_description),'') IS NULL OR _due IS NULL OR nullif(trim(_id),'') IS NULL THEN RAISE EXCEPTION 'Informe tipo, descrição, valor positivo com até duas casas decimais e vencimento'; END IF;
  IF _client IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.clients WHERE id=_client AND organization_id=_org) THEN RAISE EXCEPTION 'Cliente não pertence à unidade'; END IF;
  IF _kind='custo' AND nullif(trim(_party),'') IS NULL THEN RAISE EXCEPTION 'Informe o fornecedor'; END IF;
  IF _kind='receita' THEN
    INSERT INTO public.receivables(id,organization_id,description,amount,due_date,client_id,status) VALUES (_id,_org,trim(_description),_amount,_due,_client,'Pendente');
    IF _paid IS NOT NULL THEN INSERT INTO public.payments(id,organization_id,receivable_id,amount,paid_at,method) VALUES (_id || '-payment',_org,_id,_amount,_paid,_method); END IF;
  ELSE
    INSERT INTO public.payables(id,organization_id,supplier,description,category,amount,due_date,client_id,status) VALUES (_id,_org,trim(_party),trim(_description),_category,_amount,_due,_client,'Pendente');
    IF _paid IS NOT NULL THEN INSERT INTO public.payable_payments(id,organization_id,payable_id,amount,paid_at,method) VALUES (_id || '-payment',_org,_id,_amount,_paid,_method); END IF;
  END IF;
  RETURN _id;
END;
$$;
REVOKE ALL ON FUNCTION public.register_financial_entry(text,text,text,text,numeric,date,date,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_financial_entry(text,text,text,text,numeric,date,date,text,text,text,text) TO authenticated;