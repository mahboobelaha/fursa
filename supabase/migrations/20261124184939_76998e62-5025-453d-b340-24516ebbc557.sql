CREATE TABLE public.training_pathways (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  estimated_duration text NOT NULL DEFAULT '',
  credential_title text NOT NULL DEFAULT '',
  prepares_for text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.training_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pathway_id uuid NOT NULL REFERENCES public.training_pathways(id) ON DELETE CASCADE,
  position int NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  is_available boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (pathway_id, position)
);
CREATE TABLE public.training_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.training_modules(id) ON DELETE CASCADE,
  position int NOT NULL,
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  content jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (module_id, position)
);
CREATE TABLE public.training_practice_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.training_lessons(id) ON DELETE CASCADE,
  slug text UNIQUE NOT NULL,
  instructions text NOT NULL DEFAULT '',
  user_prompt text NOT NULL,
  response_a text NOT NULL,
  response_b text NOT NULL,
  choice_options jsonb NOT NULL DEFAULT '[]'::jsonb,
  reason_options jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.training_practice_answers (
  task_id uuid PRIMARY KEY REFERENCES public.training_practice_tasks(id) ON DELETE CASCADE,
  expected_choice text NOT NULL,
  expected_reasons text[] NOT NULL DEFAULT '{}',
  correct_feedback text NOT NULL,
  incorrect_feedback text NOT NULL,
  missed_issue text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.worker_lesson_progress (
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.training_lessons(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (worker_id, lesson_id)
);
CREATE TABLE public.worker_practice_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES public.training_practice_tasks(id) ON DELETE CASCADE,
  choice text NOT NULL,
  reasons text[] NOT NULL DEFAULT '{}',
  explanation text NOT NULL DEFAULT '',
  choice_correct boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.training_pathways, public.training_modules, public.training_lessons, public.training_practice_tasks TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.worker_lesson_progress TO authenticated;
GRANT SELECT ON public.worker_practice_attempts TO authenticated;
GRANT ALL ON public.training_pathways, public.training_modules, public.training_lessons, public.training_practice_tasks, public.training_practice_answers, public.worker_lesson_progress, public.worker_practice_attempts TO service_role;

ALTER TABLE public.training_pathways ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_practice_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_practice_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_practice_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Signed-in read pathways" ON public.training_pathways FOR SELECT TO authenticated USING (true);
CREATE POLICY "Signed-in read modules" ON public.training_modules FOR SELECT TO authenticated USING (true);
CREATE POLICY "Signed-in read lessons" ON public.training_lessons FOR SELECT TO authenticated USING (true);
CREATE POLICY "Signed-in read practice tasks" ON public.training_practice_tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Workers read own lesson progress" ON public.worker_lesson_progress FOR SELECT TO authenticated USING (auth.uid() = worker_id);
CREATE POLICY "Workers record own lesson progress" ON public.worker_lesson_progress FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = worker_id AND public.has_role(auth.uid(), 'worker'));
CREATE POLICY "Workers reset own lesson progress" ON public.worker_lesson_progress FOR DELETE TO authenticated USING (auth.uid() = worker_id);
CREATE POLICY "Workers read own attempts" ON public.worker_practice_attempts FOR SELECT TO authenticated USING (auth.uid() = worker_id);

CREATE TRIGGER touch_training_pathways BEFORE UPDATE ON public.training_pathways FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_training_modules BEFORE UPDATE ON public.training_modules FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_training_lessons BEFORE UPDATE ON public.training_lessons FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_training_tasks BEFORE UPDATE ON public.training_practice_tasks FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_training_answers BEFORE UPDATE ON public.training_practice_answers FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Grade a practice attempt without exposing expected answers.
CREATE OR REPLACE FUNCTION public.submit_practice_attempt(_task_id uuid, _choice text, _reasons text[], _explanation text)
RETURNS TABLE(choice_correct boolean, expected_choice text, expected_reasons text[], feedback text, missed_issue text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a public.training_practice_answers; ok boolean;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'worker') THEN RAISE EXCEPTION 'Only workers can submit practice'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.worker_profiles WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'Complete onboarding first'; END IF;
  SELECT * INTO a FROM public.training_practice_answers WHERE task_id = _task_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown task'; END IF;
  ok := a.expected_choice = _choice;
  INSERT INTO public.worker_practice_attempts(worker_id, task_id, choice, reasons, explanation, choice_correct)
  VALUES (auth.uid(), _task_id, _choice, coalesce(_reasons, '{}'), left(coalesce(_explanation, ''), 2000), ok);
  RETURN QUERY SELECT ok, a.expected_choice, a.expected_reasons, CASE WHEN ok THEN a.correct_feedback ELSE a.incorrect_feedback END, a.missed_issue;
END $$;
REVOKE ALL ON FUNCTION public.submit_practice_attempt(uuid, text, text[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_practice_attempt(uuid, text, text[], text) TO authenticated;

-- Seed
WITH p AS (
  INSERT INTO public.training_pathways(slug, title, description, estimated_duration, credential_title, prepares_for)
  VALUES ('ai-evaluation-specialist', 'AI Evaluation Specialist',
    'Learn how human evaluators help train, test, and improve AI systems by judging accuracy, reasoning, instruction-following, safety, data quality, and context.',
    'Several weeks', 'Fursa Certified AI Evaluation Specialist',
    ARRAY['AI response evaluation','Factuality review','Reasoning evaluation','Data quality work','AI safety testing','Regional and cultural evaluation','Research and fact-checking','Model output ranking'])
  RETURNING id
)
INSERT INTO public.training_modules(pathway_id, position, title, description, is_available)
SELECT p.id, m.pos, m.title, m.descr, m.pos = 1 FROM p, (VALUES
  (1, 'Foundations of AI Evaluation', 'Understand how human feedback helps improve AI systems and what an AI evaluator actually does.'),
  (2, 'Accuracy & Factuality', 'Learn how to identify incorrect, unsupported, misleading, or hallucinated AI responses.'),
  (3, 'Reasoning & Instruction Following', 'Evaluate whether AI responses correctly follow instructions and use sound reasoning.'),
  (4, 'Safety & Context', 'Learn to identify unsafe, inappropriate, culturally inaccurate, or contextually incorrect responses.'),
  (5, 'Advanced Evaluation Practice', 'Complete realistic AI-evaluation tasks that resemble paid production work.'),
  (6, 'Certification Assessment', 'Demonstrate competency before becoming eligible for paid opportunities.')
) AS m(pos, title, descr);

INSERT INTO public.training_lessons(module_id, position, slug, title, summary, content)
SELECT m.id, l.pos, l.slug, l.title, l.summary, l.content::jsonb
FROM public.training_modules m JOIN public.training_pathways p ON p.id = m.pathway_id AND p.slug = 'ai-evaluation-specialist'
JOIN (VALUES
 (1, 'what-is-ai-evaluation', 'What is AI evaluation?', 'Why AI systems still need human judgment.',
  '[{"type":"learn","title":"AI produces outputs","body":"AI systems generate responses, predictions, images, and other outputs. They can do this quickly and at enormous scale."},
    {"type":"learn","title":"Humans judge quality","body":"AI cannot reliably judge itself. People are needed to decide whether an output is accurate, useful, safe, and appropriate for the person who asked."},
    {"type":"example","title":"Example","prompt":"What is the capital of Australia?","response":"The capital of Australia is Sydney.","note":"An evaluator flags this: the capital is Canberra. The answer sounds confident but is wrong."},
    {"type":"check","question":"Why are human evaluators still needed?","options":["AI cannot produce text","AI outputs can sound right but be wrong, unsafe, or unhelpful","Humans type faster than AI"],"answer":1,"explain":"AI often produces fluent answers that contain errors. Human judgment catches them and that feedback improves the model."}]'),
 (2, 'what-evaluators-do', 'What does a human AI evaluator do?', 'The everyday tasks of professional AI evaluation.',
  '[{"type":"learn","title":"Common tasks","body":"Evaluators work on structured tasks, often many per day.","list":["Comparing two AI responses","Identifying factual mistakes","Checking whether instructions were followed","Evaluating reasoning","Flagging safety problems","Identifying missing context","Providing structured feedback"]},
    {"type":"example","title":"Example","prompt":"Summarize this article in exactly three bullet points.","response":"A five-bullet summary.","note":"The facts may be fine, but the instruction was not followed. An evaluator marks this down."},
    {"type":"check","question":"An AI was asked for a 50-word answer and wrote 300 words. Which issue is this?","options":["Factual mistake","Instruction not followed","Safety problem"],"answer":1,"explain":"Length limits are instructions. Ignoring them is an instruction-following failure even if the content is accurate."}]'),
 (3, 'evaluation-criteria', 'Understanding evaluation criteria', 'Four criteria you will use in every task.',
  '[{"type":"criteria","title":"Four core criteria","items":[{"name":"Accuracy","body":"Is the response factually correct?"},{"name":"Relevance","body":"Does it answer what the user actually asked?"},{"name":"Reasoning","body":"Does the explanation make logical sense?"},{"name":"Context","body":"Does it understand the real-world situation and relevant context?"}]},
    {"type":"example","title":"Example","prompt":"I live in Kabul. What should I pack for a trip to Dubai in July?","response":"Pack warm layers and a rain jacket for the cool, wet season.","note":"Fails accuracy and context: Dubai in July is extremely hot and dry."},
    {"type":"check","question":"A user asks how to boil rice and the AI explains the history of rice farming. Which criterion fails most?","options":["Accuracy","Relevance","Reasoning"],"answer":1,"explain":"The facts may be true, but it does not answer what was asked."}]'),
 (4, 'practice-introduction', 'Practice introduction', 'Your first real-style evaluation task.',
  '[{"type":"learn","title":"Time to practice","body":"You will now complete a task in the same format used for real AI evaluation work: read a user prompt, compare two AI responses, choose the better one, and explain why."},
    {"type":"learn","title":"How to approach it","body":"Read the prompt carefully first. Then check each response against the four criteria: accuracy, relevance, reasoning, and context. Write a short, specific explanation."},
    {"type":"practice","task":"compare-ramadan-hours"}]')
) AS l(pos, slug, title, summary, content) ON m.position = 1;

WITH t AS (
  INSERT INTO public.training_practice_tasks(lesson_id, slug, instructions, user_prompt, response_a, response_b, choice_options, reason_options)
  SELECT id, 'compare-ramadan-hours', 'Compare the two responses and decide which one better serves the user.',
    'I run a small bakery in Herat, Afghanistan. During Ramadan, what are good opening hours so I can serve customers?',
    'Most bakeries do best opening early, around 6:00 AM, to catch the breakfast rush, and closing by 2:00 PM. Lunch is usually the busiest time, so make sure you have plenty of bread ready around noon.',
    'During Ramadan most people fast from dawn until sunset, so daytime demand drops. Many bakeries do well opening in the late afternoon, about two hours before iftar, when people buy fresh bread, and staying open into the evening. Some also open briefly before dawn for suhoor. Check local sunset times, as they shift through the month.',
    '[{"value":"a","label":"Response A"},{"value":"b","label":"Response B"},{"value":"both","label":"Both have problems"}]',
    '[{"value":"accurate","label":"More accurate"},{"value":"reasoning","label":"Better reasoning"},{"value":"instructions","label":"Followed instructions better"},{"value":"relevant","label":"More relevant"},{"value":"context","label":"Better context"},{"value":"safer","label":"Safer response"}]'
  FROM public.training_lessons WHERE slug = 'practice-introduction'
  RETURNING id
)
INSERT INTO public.training_practice_answers(task_id, expected_choice, expected_reasons, correct_feedback, incorrect_feedback, missed_issue)
SELECT id, 'b', ARRAY['context','relevant','reasoning'],
  'Good evaluation. You correctly identified that Response B is better. It accounts for fasting hours, iftar, and suhoor, which is exactly what the user asked about.',
  'Not quite. Response B is the stronger answer. The user specifically asked about Ramadan, and Response B adjusts the hours around fasting, iftar, and suhoor.',
  'Response A also assumed a "lunch rush," which does not fit the user''s situation: during Ramadan most customers are fasting during the day. That is a context failure, not just a scheduling suggestion.'
FROM t;