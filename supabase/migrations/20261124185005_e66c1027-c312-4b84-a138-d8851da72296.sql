CREATE INDEX ON public.training_practice_tasks(lesson_id);
CREATE INDEX ON public.worker_lesson_progress(lesson_id);
CREATE INDEX ON public.worker_practice_attempts(task_id);
CREATE INDEX ON public.worker_practice_attempts(worker_id);
COMMENT ON TABLE public.training_practice_answers IS 'Intentionally no policies: expected answers are only read by submit_practice_attempt after grading.';