REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.my_verification(), public.submit_verification(), public.review_verification(uuid, text, text), public.employer_worker_badge(uuid), public.submit_practice_attempt(uuid, text, text[], text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.my_verification(), public.submit_verification(), public.review_verification(uuid, text, text), public.employer_worker_badge(uuid), public.submit_practice_attempt(uuid, text, text[], text) TO service_role;
CREATE POLICY "Admins read training practice answers" ON public.training_practice_answers FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX IF NOT EXISTS checkpoint_responses_task_id_idx ON public.checkpoint_responses(task_id);
CREATE INDEX IF NOT EXISTS checkpoint_responses_worker_id_idx ON public.checkpoint_responses(worker_id);