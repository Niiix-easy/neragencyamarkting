ALTER POLICY "auth read plans" ON public.commercial_plans
USING (
  public.is_super_admin(auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.organization_members AS member
    WHERE member.user_id = auth.uid()
      AND member.role <> 'Cliente'::public.app_role
  )
);