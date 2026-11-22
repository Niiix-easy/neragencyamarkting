
CREATE OR REPLACE FUNCTION public.add_member_by_email(_org text, _email text, _role public.app_role, _client text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid;
BEGIN
  IF NOT public.has_org_role(auth.uid(), _org, ARRAY['Administrador']::public.app_role[]) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF _role = 'Super Admin' AND NOT public.is_super_admin(auth.uid()) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF _role = 'Cliente' AND _client IS NULL THEN RAISE EXCEPTION 'Selecione o cliente'; END IF;
  SELECT id INTO uid FROM public.profiles WHERE lower(email) = lower(trim(_email));
  IF uid IS NOT NULL THEN
    INSERT INTO public.organization_members(organization_id, user_id, role, client_id) VALUES (_org, uid, _role, _client)
    ON CONFLICT (organization_id, user_id) DO UPDATE SET role = EXCLUDED.role, client_id = EXCLUDED.client_id;
    RETURN 'added';
  END IF;
  INSERT INTO public.legacy_users(legacy_id, email, role, organization_id, client_id)
  VALUES ('inv-' || gen_random_uuid()::text, lower(trim(_email)), _role, _org, _client)
  ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role, organization_id = EXCLUDED.organization_id, client_id = EXCLUDED.client_id, linked_user_id = NULL;
  RETURN 'invited';
END $$;
REVOKE EXECUTE ON FUNCTION public.add_member_by_email(text, text, public.app_role, text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.add_member_by_email(text, text, public.app_role, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.list_org_members(_org text)
RETURNS TABLE(user_id uuid, email text, full_name text, role public.app_role, client_id text, pending boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.user_id, p.email, p.full_name, m.role, m.client_id, false FROM public.organization_members m LEFT JOIN public.profiles p ON p.id = m.user_id
  WHERE m.organization_id = _org AND public.has_org_role(auth.uid(), _org, ARRAY['Administrador']::public.app_role[])
  UNION ALL
  SELECT NULL, l.email, l.full_name, l.role, l.client_id, true FROM public.legacy_users l
  WHERE l.organization_id = _org AND l.linked_user_id IS NULL AND public.has_org_role(auth.uid(), _org, ARRAY['Administrador']::public.app_role[])
$$;
REVOKE EXECUTE ON FUNCTION public.list_org_members(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.list_org_members(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_invite(_org text, _email text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_org_role(auth.uid(), _org, ARRAY['Administrador']::public.app_role[]) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  DELETE FROM public.legacy_users WHERE organization_id = _org AND lower(email) = lower(_email) AND linked_user_id IS NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.cancel_invite(text, text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.cancel_invite(text, text) TO authenticated;
