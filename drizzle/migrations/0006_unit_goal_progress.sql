CREATE OR REPLACE FUNCTION public.unit_goal_progress(_org text, _month text)
RETURNS TABLE(revenue numeric, hot_leads integer, tasks_done integer, revenue_target numeric, hot_leads_target integer, tasks_done_target integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_org_member(auth.uid(), _org) THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN QUERY SELECT
    (SELECT COALESCE(SUM(p.amount),0) FROM payments p WHERE p.organization_id=_org AND to_char(p.paid_at,'YYYY-MM')=_month),
    (SELECT COUNT(*)::int FROM leads l WHERE l.organization_id=_org AND l.status<>'Perdido' AND (
       COALESCE(l.qualification,l.ai_assessment)->>'classification'='Quente'
       OR COALESCE((COALESCE(l.qualification,l.ai_assessment)->>'score')::numeric, l.ai_score) >= 70)),
    (SELECT COUNT(*)::int FROM tasks t WHERE t.organization_id=_org AND to_char(t.completed_at,'YYYY-MM')=_month),
    g.revenue_target, g.hot_leads_target, g.tasks_done_target
  FROM (SELECT 1) x LEFT JOIN goals g ON g.organization_id=_org AND g.month=_month;
END $$;
REVOKE EXECUTE ON FUNCTION public.unit_goal_progress(text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unit_goal_progress(text,text) TO authenticated;