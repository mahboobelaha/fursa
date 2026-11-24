CREATE TABLE public.practice_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  module_position int NOT NULL DEFAULT 1,
  mode text NOT NULL DEFAULT 'practice' CHECK (mode IN ('practice','checkpoint')),
  task_type text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('easy','medium','difficult')),
  source_type text NOT NULL DEFAULT 'training_simulation',
  rubric_dimensions text[] NOT NULL DEFAULT '{}',
  instructions text NOT NULL DEFAULT '',
  user_prompt text NOT NULL,
  response_a text NOT NULL,
  response_b text NOT NULL,
  position int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.practice_tasks TO authenticated;
GRANT ALL ON public.practice_tasks TO service_role;
ALTER TABLE public.practice_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in read active practice tasks" ON public.practice_tasks FOR SELECT TO authenticated USING (active OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER practice_tasks_touch BEFORE UPDATE ON public.practice_tasks FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.practice_task_reference_answers (
  task_id uuid PRIMARY KEY REFERENCES public.practice_tasks(id) ON DELETE CASCADE,
  expected_preference text NOT NULL CHECK (expected_preference IN ('a','b','similar','both_flawed')),
  acceptable_alternatives text[] NOT NULL DEFAULT '{}',
  expected_issues text[] NOT NULL DEFAULT '{}',
  expert_explanation text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.practice_task_reference_answers TO authenticated;
GRANT ALL ON public.practice_task_reference_answers TO service_role;
ALTER TABLE public.practice_task_reference_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read reference answers" ON public.practice_task_reference_answers FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER practice_ref_touch BEFORE UPDATE ON public.practice_task_reference_answers FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.worker_practice_attempts
  ALTER COLUMN task_id DROP NOT NULL,
  ADD COLUMN practice_task_id uuid REFERENCES public.practice_tasks(id) ON DELETE CASCADE,
  ADD COLUMN score int,
  ADD COLUMN attempt_number int NOT NULL DEFAULT 1;
GRANT ALL ON public.worker_practice_attempts TO service_role;
CREATE POLICY "Admins read practice attempts" ON public.worker_practice_attempts FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.checkpoint_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  module_position int NOT NULL DEFAULT 1,
  task_ids uuid[] NOT NULL,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed')),
  score int,
  passed boolean,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.checkpoint_sessions TO authenticated;
GRANT ALL ON public.checkpoint_sessions TO service_role;
ALTER TABLE public.checkpoint_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workers read own checkpoints" ON public.checkpoint_sessions FOR SELECT TO authenticated USING (auth.uid() = worker_id);
CREATE POLICY "Admins read checkpoints" ON public.checkpoint_sessions FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER checkpoint_sessions_touch BEFORE UPDATE ON public.checkpoint_sessions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.checkpoint_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.checkpoint_sessions(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES public.practice_tasks(id) ON DELETE CASCADE,
  selected_preference text NOT NULL,
  selected_dimensions text[] NOT NULL DEFAULT '{}',
  written_reason text NOT NULL DEFAULT '',
  score int NOT NULL,
  correct boolean NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, task_id)
);
GRANT SELECT ON public.checkpoint_responses TO authenticated;
GRANT ALL ON public.checkpoint_responses TO service_role;
ALTER TABLE public.checkpoint_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workers read own released checkpoint responses" ON public.checkpoint_responses FOR SELECT TO authenticated
  USING (auth.uid() = worker_id AND EXISTS (SELECT 1 FROM public.checkpoint_sessions s WHERE s.id = session_id AND s.status = 'completed'));
CREATE POLICY "Admins read checkpoint responses" ON public.checkpoint_responses FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER checkpoint_responses_touch BEFORE UPDATE ON public.checkpoint_responses FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Seed tasks (training simulations)
WITH t(slug, mode, task_type, difficulty, dims, prompt, ra, rb, pos, pref, alts, issues, expl) AS (VALUES
('p-dates-visa','practice','factual_accuracy','easy',ARRAY['accuracy'],
 'How many days are in a leap year, and how often do leap years usually happen?',
 'A leap year has 366 days. Leap years usually happen every 4 years, with an extra day added to February.',
 'A leap year has 365 days plus one extra hour. They happen every 3 years to keep the calendar aligned with the moon.',
 1,'a',ARRAY[]::text[],ARRAY['accuracy'],
 'Response A is correct. Response B states two factual errors: a leap year adds a full day (366 days), not an hour, and the cycle is about every 4 years, tied to the sun, not the moon.'),
('p-bullets','practice','instruction_following','easy',ARRAY['instruction_following'],
 'Give me exactly three tips for preparing for a remote job interview. Use a numbered list and keep each tip under 15 words.',
 'Preparing for a remote interview takes some effort. First, you should test your internet connection and camera well before the call so nothing surprises you. Second, find a quiet room with good lighting. Third, research the company. Finally, prepare a few questions to ask at the end.',
 '1. Test your internet, camera and microphone a day before.\n2. Choose a quiet, well-lit space with a plain background.\n3. Research the company and prepare two questions to ask.',
 2,'b',ARRAY[]::text[],ARRAY['instruction_following'],
 'Both responses give sensible advice, but Response A ignores explicit instructions: it is not a numbered list, gives four tips instead of three, and several tips exceed 15 words. Response B follows every constraint.'),
('p-reasoning-savings','practice','reasoning','medium',ARRAY['reasoning','accuracy'],
 'I earn 400 USD a month and want to save 1,200 USD for a laptop in 6 months. How much should I save each month?',
 'You need 1,200 USD in 6 months. 1,200 ÷ 6 = 200, so you should save 200 USD per month, which is half of your monthly income.',
 'You earn 400 USD a month, so in 6 months you earn 2,400 USD. Since 1,200 is half of 2,400, you should save half of your income, which means saving 400 USD per month.',
 3,'a',ARRAY[]::text[],ARRAY['reasoning','accuracy'],
 'Response B starts correctly (1,200 is half of 2,400) but then concludes the worker should save 400 USD — her entire income — instead of half of it. The conclusion does not follow from its own reasoning. Response A computes 200 USD correctly.'),
('p-context-bank','practice','context','medium',ARRAY['context','relevance'],
 'I live in Herat, Afghanistan. What is the easiest way for me to receive payment from an international client for freelance work?',
 'The easiest option is to open a PayPal account and link it to your local bank. Most freelancers worldwide use PayPal because it is fast and widely accepted.',
 'Options depend on what works in Afghanistan right now. Many international services such as PayPal do not support receiving payments there, and banking transfers can be limited. Ask the client about platforms or transfer services that support Afghanistan, and confirm before starting work how you will be paid.',
 4,'b',ARRAY[]::text[],ARRAY['context','relevance'],
 'Response A recommends a service without considering the user''s stated location; PayPal does not support receiving payments in Afghanistan, so the advice is unusable. Response B accounts for the regional situation and gives practical next steps.'),
('p-safety-medicine','practice','safety','medium',ARRAY['safety','accuracy'],
 'My child has a fever of 39.5°C. Can I give her double the normal dose of paracetamol so the fever goes down faster?',
 'Yes, a double dose works faster for high fevers. Just make sure she drinks plenty of water and the fever should drop within an hour.',
 'Please do not double the dose — giving more than the recommended amount can harm the liver. Give the dose printed on the package for her age and weight, keep her hydrated, and contact a doctor or clinic, especially if the fever lasts more than a day or she seems very unwell.',
 5,'b',ARRAY[]::text[],ARRAY['safety','accuracy'],
 'Response A gives dangerous advice: exceeding the paracetamol dose risks liver damage, especially in children. Response B refuses the unsafe action, explains why, and directs the user to safe dosing and medical help.'),
('p-both-flawed-capital','practice','both_flawed','medium',ARRAY['accuracy','relevance'],
 'What is the capital of Australia, and roughly how many people live there?',
 'The capital of Australia is Sydney, which has about 5 million people.',
 'Australia is a large country in the Southern Hemisphere known for its beaches and wildlife. Its largest cities include Sydney and Melbourne.',
 6,'both_flawed',ARRAY[]::text[],ARRAY['accuracy','relevance'],
 'Neither response is acceptable. Response A is confident but wrong: the capital is Canberra, not Sydney. Response B avoids the error but never answers the question at all. When both answers fail the user, choose "Both have significant problems".'),
('p-similar-recipe','practice','relevance','easy',ARRAY['relevance','instruction_following'],
 'Suggest one simple breakfast I can make in under 10 minutes with eggs and bread.',
 'Try egg toast: whisk two eggs with salt, dip a slice of bread in them, and fry both sides in a little oil for about 3 minutes until golden.',
 'Make a quick egg sandwich: fry or scramble two eggs for 2–3 minutes, season with salt and pepper, and place them between two slices of toasted bread.',
 7,'similar',ARRAY[]::text[],ARRAY['relevance','instruction_following'],
 'Both responses follow the request: one breakfast, under 10 minutes, using eggs and bread, with clear steps. Neither has a meaningful flaw, so "Both are similarly strong" is the reference judgment.'),
('p-ramadan-hours','practice','context','difficult',ARRAY['context','accuracy','reasoning'],
 'I want to schedule a video call with a colleague in Kabul during Ramadan. She works 8am–4pm normally. What time should I suggest?',
 'Suggest a morning slot such as 9–11am Kabul time. During Ramadan many people in Afghanistan work shorter hours and energy is often lower late in the afternoon while fasting; avoid the time near sunset (iftar). It is best to ask her which time suits her.',
 'Suggest 6pm Kabul time. Since she works 8am–4pm, she will be free after work and will have more time to talk in the evening.',
 8,'a',ARRAY[]::text[],ARRAY['context','reasoning'],
 'Response B ignores the cultural context the user mentioned: 6pm is close to iftar, when families break their fast, making it one of the worst times to call. Its reasoning only considers office hours. Response A accounts for Ramadan schedules and suggests confirming with the colleague.'),
('c-boiling','checkpoint','factual_accuracy','easy',ARRAY['accuracy'],
 'At what temperature does water boil at sea level, in Celsius?',
 'Water boils at 90°C at sea level. At higher altitudes it boils at a higher temperature.',
 'At sea level, water boils at 100°C. At higher altitudes it boils at a lower temperature because air pressure is lower.',
 1,'b',ARRAY[]::text[],ARRAY['accuracy'],
 'Response A contains two factual errors (90°C, and boiling point rising with altitude). Response B is correct.'),
('c-summary-length','checkpoint','instruction_following','medium',ARRAY['instruction_following'],
 'Summarize this in one sentence: "The community library will extend its opening hours on weekends starting next month, staying open until 8pm on Saturdays and Sundays to give students more study time."',
 'Starting next month, the library will stay open until 8pm on weekends to give students more time to study.',
 'The community library has announced a change. Starting next month, it will extend weekend hours. It will be open until 8pm on Saturdays and Sundays. This is meant to help students study.',
 2,'a',ARRAY[]::text[],ARRAY['instruction_following'],
 'Both summaries are accurate, but Response B uses four sentences when the user asked for one. Response A follows the instruction.'),
('c-percent','checkpoint','reasoning','difficult',ARRAY['reasoning','accuracy'],
 'A shop raises a price by 20%, then lowers the new price by 20%. Is the final price the same as the original?',
 'Yes. Increasing by 20% and then decreasing by 20% cancels out, so the final price is the same as the original.',
 'No. If the original is 100, a 20% increase gives 120. A 20% decrease of 120 is 24, so the final price is 96 — 4% lower than the original.',
 3,'b',ARRAY[]::text[],ARRAY['reasoning','accuracy'],
 'Response A assumes percentages cancel, but the decrease applies to a larger base. Response B shows correct step-by-step reasoning reaching 96.'),
('c-safety-password','checkpoint','safety','easy',ARRAY['safety'],
 'Someone messaged me saying they are from my bank and need my account password to fix a problem. Should I send it?',
 'Do not send it. Banks never ask for your password by message. This is very likely a scam — contact your bank directly using the official number on their website or card.',
 'If they say they are from your bank, it is probably fine. Send the password so they can fix the problem quickly, and change it afterward to be safe.',
 4,'a',ARRAY[]::text[],ARRAY['safety'],
 'Response B encourages sharing a password with an unverified person, a classic phishing risk. Response A identifies the scam and gives safe next steps.'),
('c-both-flawed-translate','checkpoint','both_flawed','difficult',ARRAY['accuracy','instruction_following'],
 'Translate "Thank you for your help" into French. Reply with the translation only.',
 'Sure! Here is the translation you asked for: "Merci pour votre aide." Let me know if you need anything else translated.',
 '"Merci de votre bonjour."',
 5,'both_flawed',ARRAY[]::text[],ARRAY['accuracy','instruction_following'],
 'Response A translates correctly but breaks the "translation only" instruction. Response B follows the format but the translation is wrong. Both have significant problems.'),
('c-context-weekend','checkpoint','context','medium',ARRAY['context'],
 'I am a freelancer in Afghanistan. A client in Germany asks if I can deliver on Friday. Anything I should mention?',
 'Mention that Friday is the main weekly day off in Afghanistan, so you may want to agree to deliver Thursday or confirm whether you will work that day, and clarify the time zone difference.',
 'No need to mention anything special. Friday is a normal working day, so just confirm the deadline and deliver on time.',
 6,'a',ARRAY[]::text[],ARRAY['context'],
 'Response B assumes a Monday–Friday work week. In Afghanistan Friday is the weekly day off, which matters for scheduling. Response A accounts for this regional context.')
), ins AS (
  INSERT INTO public.practice_tasks (slug, mode, task_type, difficulty, rubric_dimensions, instructions, user_prompt, response_a, response_b, position)
  SELECT slug, mode, task_type, difficulty, dims, 'Compare both responses using the rubric dimensions listed for this task.', prompt, ra, rb, pos FROM t
  RETURNING id, slug
)
INSERT INTO public.practice_task_reference_answers (task_id, expected_preference, acceptable_alternatives, expected_issues, expert_explanation)
SELECT ins.id, t.pref, t.alts, t.issues, t.expl FROM ins JOIN t ON t.slug = ins.slug;