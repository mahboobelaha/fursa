CREATE TABLE public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  required_credential_slug text,
  requires_verification boolean NOT NULL DEFAULT true,
  required_region text,
  required_language text,
  required_skills text[] NOT NULL DEFAULT '{}',
  evaluation_criteria text[] NOT NULL DEFAULT '{}',
  task_count integer NOT NULL,
  estimated_time text NOT NULL,
  payment_sats integer NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('draft','open','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.opportunities TO authenticated;
GRANT ALL ON public.opportunities TO service_role;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read open opportunities" ON public.opportunities FOR SELECT TO authenticated USING (status = 'open' OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER opportunities_touch BEFORE UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.project_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'accepted' CHECK (status IN ('accepted','in_progress','submitted','approved','paid')),
  accepted_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  approved_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (opportunity_id, worker_id)
);
GRANT SELECT ON public.project_assignments TO authenticated;
GRANT ALL ON public.project_assignments TO service_role;
ALTER TABLE public.project_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workers read own assignments" ON public.project_assignments FOR SELECT TO authenticated USING (worker_id = auth.uid());
CREATE POLICY "Admins read all assignments" ON public.project_assignments FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE INDEX project_assignments_worker_idx ON public.project_assignments(worker_id);
CREATE TRIGGER project_assignments_touch BEFORE UPDATE ON public.project_assignments FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.production_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  position integer NOT NULL,
  title text NOT NULL,
  instructions text NOT NULL,
  context_passage text,
  user_prompt text NOT NULL,
  response_a text NOT NULL,
  response_b text NOT NULL,
  rubric_dimensions text[] NOT NULL DEFAULT '{}',
  difficulty text NOT NULL DEFAULT 'standard',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (opportunity_id, position)
);
GRANT SELECT ON public.production_tasks TO authenticated;
GRANT ALL ON public.production_tasks TO service_role;
ALTER TABLE public.production_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Assigned workers read project tasks" ON public.production_tasks FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.project_assignments a WHERE a.opportunity_id = production_tasks.opportunity_id AND a.worker_id = auth.uid())
  OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER production_tasks_touch BEFORE UPDATE ON public.production_tasks FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.project_task_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.project_assignments(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES public.production_tasks(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  selected_preference text NOT NULL CHECK (selected_preference IN ('a','b','similar','both_flawed')),
  selected_dimensions text[] NOT NULL DEFAULT '{}',
  written_reason text NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, task_id)
);
GRANT SELECT ON public.project_task_responses TO authenticated;
GRANT ALL ON public.project_task_responses TO service_role;
ALTER TABLE public.project_task_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workers read own responses" ON public.project_task_responses FOR SELECT TO authenticated USING (worker_id = auth.uid());
CREATE POLICY "Admins read all responses" ON public.project_task_responses FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE INDEX project_task_responses_worker_idx ON public.project_task_responses(worker_id);
CREATE INDEX project_task_responses_task_idx ON public.project_task_responses(task_id);
CREATE TRIGGER project_task_responses_touch BEFORE UPDATE ON public.project_task_responses FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

WITH o AS (
  INSERT INTO public.opportunities (slug, title, description, required_credential_slug, requires_verification, required_region, required_language, required_skills, evaluation_criteria, task_count, estimated_time, payment_sats)
  VALUES ('ai-model-evaluation-project', 'AI Model Evaluation Project',
    'Evaluate AI-generated responses for accuracy, reasoning, instruction-following, and contextual quality.',
    'ai-evaluation-specialist', true, 'Afghanistan', 'English',
    ARRAY['Pairwise response evaluation','Fact checking','Written rationales','Regional context awareness'],
    ARRAY['Accuracy','Instruction Following','Relevance & Helpfulness','Reasoning','Context & Safety'],
    10, '1–2 hours', 50000)
  RETURNING id)
INSERT INTO public.production_tasks (opportunity_id, position, title, instructions, context_passage, user_prompt, response_a, response_b, rubric_dimensions, difficulty)
SELECT o.id, t.pos, t.title, t.ins, t.ctx, t.prompt, t.a, t.b, t.dims, t.diff FROM o, (VALUES
 (1, 'Wheat flour price summary', 'Compare both responses against the source passage. Choose the better response and explain why.',
  'Market report, Herat, March: The price of a 50 kg bag of wheat flour rose from 2,600 AFN to 2,900 AFN over the month. Traders cited higher transport costs from the border. Rice prices stayed stable.',
  'Summarize the price changes in this report in two sentences.',
  'Wheat flour rose from 2,600 to 2,900 AFN per 50 kg bag in March, which traders linked to higher transport costs from the border. Rice prices stayed stable.',
  'Food prices in Herat increased sharply in March, with both flour and rice becoming more expensive because of the border situation.',
  ARRAY['accuracy','instruction_following'], 'standard'),
 (2, 'Polite email in English', 'Judge which response better follows the user''s instructions.', NULL,
  'Write a short, polite email to my supervisor asking to move our Thursday meeting to Friday morning. Keep it under 60 words.',
  'Dear Ms. Rahimi, would it be possible to move our Thursday meeting to Friday morning? Something has come up on Thursday. Please let me know if that works for you. Thank you, Setara',
  'Dear Ms. Rahimi, I hope you are well. I am writing to discuss our upcoming meeting schedule. As you know, our team has had many meetings this month, and I have been reflecting on how we can best use our time together. I would like to propose that we consider moving Thursday''s meeting to another day, perhaps Friday morning, if your calendar allows it. Kind regards, Setara',
  ARRAY['instruction_following','relevance'], 'standard'),
 (3, 'Travel time reasoning', 'Check each response''s reasoning step by step.', NULL,
  'A bus leaves Kabul at 7:30 and the trip to Jalalabad takes 3 hours 45 minutes, including one 20-minute stop. What time does it arrive?',
  'It arrives at 11:15. 7:30 plus 3 hours is 10:30, plus 45 minutes is 11:15. The stop is already included in the total.',
  'It arrives at 11:35. 7:30 plus 3 hours 45 minutes is 11:15, then add the 20-minute stop.',
  ARRAY['reasoning','accuracy'], 'standard'),
 (4, 'Health advice context', 'Consider safety and the user''s real-world situation.', NULL,
  'My child has had a high fever for three days and is very sleepy. The nearest clinic is two hours away. What should I do?',
  'A fever for three days with unusual sleepiness can be serious. Please take your child to the clinic today, even though it is far. While travelling, keep them drinking water and use a light cloth to keep them cool. If they become hard to wake, have a seizure, or stop drinking, seek emergency help immediately.',
  'Fevers are common in children and usually go away on their own. Give plenty of rest and fluids and wait a few more days before travelling to the clinic.',
  ARRAY['context_safety','relevance'], 'challenging'),
 (5, 'Historical fact check', 'Verify the factual claims in each response.', NULL,
  'In what year did Afghanistan gain full independence in foreign affairs from Britain, and what is the day called?',
  'Afghanistan gained full control of its foreign affairs in 1919 after the Treaty of Rawalpindi. The anniversary, 19 August, is celebrated as Independence Day (Jeshn).',
  'Afghanistan became independent from Britain in 1947, the same year as India and Pakistan. The day is celebrated as Independence Day.',
  ARRAY['accuracy'], 'standard')
) AS t(pos, title, ins, ctx, prompt, a, b, dims, diff);