REVOKE ALL ON TABLE public.organization_review_history FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.organization_review_history TO authenticated;
GRANT ALL ON TABLE public.organization_review_history TO service_role;