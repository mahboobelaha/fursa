CREATE INDEX demo_attempts_track ON public.worker_demo_attempts(track_slug); CREATE INDEX demo_progress_track ON public.worker_demo_progress(track_slug);
ALTER POLICY "Workers read own demo progress" ON public.worker_demo_progress USING(auth.uid()=worker_id OR public.has_role(auth.uid(),'admin'));
DROP POLICY "Admins read demo progress" ON public.worker_demo_progress;
ALTER POLICY "Workers read own demo attempts" ON public.worker_demo_attempts USING(auth.uid()=worker_id OR public.has_role(auth.uid(),'admin'));
DROP POLICY "Admins read demo attempts" ON public.worker_demo_attempts;