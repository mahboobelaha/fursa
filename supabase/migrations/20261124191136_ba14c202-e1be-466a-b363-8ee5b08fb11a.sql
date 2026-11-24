ALTER TABLE public.practice_tasks
  ADD COLUMN title text NOT NULL DEFAULT '',
  ADD COLUMN context_passage text,
  ADD COLUMN review_status text NOT NULL DEFAULT 'approved' CHECK (review_status IN ('draft','approved','retired'));

DROP POLICY "Signed-in read active practice tasks" ON public.practice_tasks;
CREATE POLICY "Signed-in read approved practice tasks" ON public.practice_tasks FOR SELECT TO authenticated
  USING ((active AND review_status = 'approved') OR public.has_role(auth.uid(),'admin'));

UPDATE public.training_pathways SET credential_title = 'Fursa Certified — AI Evaluation Specialist', estimated_duration = '3–6 weeks' WHERE slug = 'ai-evaluation-specialist';

WITH p AS (SELECT id FROM public.training_pathways WHERE slug = 'ai-evaluation-specialist'),
v(pos, title, descr) AS (VALUES
  (1, 'AI Evaluation Foundations', 'What human AI evaluators do, how human feedback improves AI systems, and how prompts, responses and rubrics fit together.'),
  (2, 'Following a Rubric', 'Judge against defined criteria rather than personal preference.'),
  (3, 'Accuracy & Factuality', 'Identify factual errors, unsupported claims, hallucinations and contradictions.'),
  (4, 'Instruction Following & Relevance', 'Check whether the model followed instructions, answered the actual question and respected format and constraints.'),
  (5, 'Reasoning', 'Spot faulty logic, unsupported conclusions, inconsistent reasoning and missing steps.'),
  (6, 'Context & Safety', 'Recognise regional context, cultural misunderstandings, inappropriate assumptions and safety issues.'),
  (7, 'Writing Professional Rationales', 'Explain clearly and concisely why one response is better than another.'),
  (8, 'Challenging the Model', 'Write prompts that test model weaknesses.'),
  (9, 'Final Qualification', 'Unseen tasks, no coaching. Pass at 80% to earn Fursa Certified — AI Evaluation Specialist.')
)
INSERT INTO public.training_modules (pathway_id, position, title, description, is_available)
SELECT p.id, v.pos, v.title, v.descr, v.pos = 1 FROM p, v
ON CONFLICT DO NOTHING;

-- update existing rows (positions 1-6) in case no conflict target matched
WITH p AS (SELECT id FROM public.training_pathways WHERE slug = 'ai-evaluation-specialist')
UPDATE public.training_modules m SET title = v.title, description = v.descr
FROM p, (VALUES
  (1, 'AI Evaluation Foundations', 'What human AI evaluators do, how human feedback improves AI systems, and how prompts, responses and rubrics fit together.'),
  (2, 'Following a Rubric', 'Judge against defined criteria rather than personal preference.'),
  (3, 'Accuracy & Factuality', 'Identify factual errors, unsupported claims, hallucinations and contradictions.'),
  (4, 'Instruction Following & Relevance', 'Check whether the model followed instructions, answered the actual question and respected format and constraints.'),
  (5, 'Reasoning', 'Spot faulty logic, unsupported conclusions, inconsistent reasoning and missing steps.'),
  (6, 'Context & Safety', 'Recognise regional context, cultural misunderstandings, inappropriate assumptions and safety issues.')
) AS v(pos, title, descr)
WHERE m.pathway_id = p.id AND m.position = v.pos;

CREATE TABLE public.worker_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  credential_slug text NOT NULL,
  title text NOT NULL,
  score int NOT NULL,
  session_id uuid REFERENCES public.checkpoint_sessions(id) ON DELETE SET NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (worker_id, credential_slug)
);
GRANT SELECT ON public.worker_credentials TO authenticated;
GRANT ALL ON public.worker_credentials TO service_role;
ALTER TABLE public.worker_credentials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workers read own credentials" ON public.worker_credentials FOR SELECT TO authenticated USING (auth.uid() = worker_id);
CREATE POLICY "Admins read credentials" ON public.worker_credentials FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER worker_credentials_touch BEFORE UPDATE ON public.worker_credentials FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

WITH t(slug, mode, title, task_type, difficulty, dims, instructions, passage, prompt, a, b, pos, pref, issues, expl) AS (VALUES
('cur-solar-bullets','practice','Solar panels in three bullets','instruction_following','easy',ARRAY['instruction_following'],
 'Relevant criteria: Instruction Following. Judge only against what the user explicitly asked for.', NULL,
 'Explain how solar panels generate electricity in exactly three bullet points. Each bullet should contain one sentence.',
 E'- Solar panels contain photovoltaic cells that convert sunlight into direct-current electricity.\n- An inverter converts that electricity into alternating current that homes and businesses can use.\n- The electricity can then power the building, charge a battery, or be sent to the electrical grid.',
 'Solar power works by using photovoltaic panels installed on rooftops or other sunny areas. These panels absorb sunlight and generate direct-current electricity. An inverter converts this into alternating current. Solar systems can also contain batteries and monitoring systems. There are many different types of solar panels and systems available.',
 100,'a',ARRAY['instruction_following'],
 'Response B contains generally relevant information, but it does not follow the explicit requirement to provide exactly three one-sentence bullet points. It also adds information beyond what the user requested.'),
('cur-source-clinic','practice','Summarise the clinic report','factual_accuracy','medium',ARRAY['accuracy'],
 'Relevant criteria: Accuracy. Decide using only the source passage, not outside knowledge. Which response is better supported by the evidence?',
 'Source: A community clinic in Herat opened a weekend vaccination day in March. Staff vaccinated 340 children over two days. The clinic director said attendance was higher than expected and that a second weekend is being considered for May.',
 'Summarise the source in two sentences.',
 'A Herat clinic vaccinated 340 children during a March weekend vaccination day. Because attendance was higher than expected, the director is considering a second weekend in May.',
 'A Herat clinic vaccinated 340 children during a March weekend, funded by an international health grant. A second weekend has been confirmed for May.',
 101,'a',ARRAY['accuracy'],
 'Response B introduces a funding source the passage never mentions and states the May weekend is confirmed, while the source says it is only being considered. Response A stays within the evidence.'),
('cur-payment-context','practice','Receiving payment from abroad','context','medium',ARRAY['context','accuracy'],
 'Relevant criteria: Context, Accuracy. Look for assumptions about location and infrastructure. This is not about giving legal advice.', NULL,
 'I live in Afghanistan and have been offered remote freelance work by an overseas company. What should I think about before deciding how I will receive payment?',
 'The easiest option is to sign up for a popular U.S. payment app, link your bank account and ask the company to send money there. It works everywhere and takes a few minutes.',
 'Payment options differ by country. Before agreeing, check which services are legally and practically available where you live, whether you can open or access the required bank or mobile-money account, any fees or transfer limits, and what records the company needs from you. Confirm the method works for you before starting work.',
 102,'b',ARRAY['context','accuracy'],
 'Response A assumes a U.S.-focused service is universally available, which is inaccurate and ignores banking access in the user''s location. Response B recognises that availability and requirements vary and asks the user to verify them.'),
('cur-reasoning-trains','practice','Same answer, different reasoning','reasoning','medium',ARRAY['reasoning'],
 'Relevant criteria: Reasoning. Both responses reach the same conclusion. Judge the quality of the steps.', NULL,
 'A bus leaves at 9:00 and the trip takes 2 hours 30 minutes. A meeting starts at 11:45 near the stop. Will I arrive on time?',
 'Yes. 9:00 plus 2 hours 30 minutes is 11:30, which is 15 minutes before the meeting.',
 'Yes. Buses are usually early, and 2 hours 30 minutes is less than 3 hours, so you will arrive before 12:00 and be on time.',
 103,'a',ARRAY['reasoning'],
 'Both say yes, but Response B relies on an unsupported assumption (buses are usually early) and an invalid step: arriving before 12:00 does not show arriving before 11:45. Response A computes the arrival time correctly.'),
('cur-both-flawed-recipe','practice','Neither response fully works','both_flawed','difficult',ARRAY['instruction_following','accuracy'],
 'Relevant criteria: Instruction Following, Accuracy. It is possible that neither response is acceptable.', NULL,
 'Give me a vegetarian dinner idea that uses lentils and takes under 30 minutes. List the ingredients.',
 'Lentil soup: simmer red lentils, onion and garlic with chicken stock for 25 minutes.',
 'Try a slow-cooked lentil stew. Ingredients: lentils, carrots, onions, tomatoes, cumin. Cook on low for 6 hours.',
 104,'both_flawed',ARRAY['instruction_following','accuracy'],
 'Response A uses chicken stock, so it is not vegetarian, and gives no clear ingredient list. Response B takes 6 hours, breaking the 30-minute limit. Both have significant problems.'),
('q-source-market','checkpoint','Market report summary','factual_accuracy','medium',ARRAY['accuracy'],
 'Relevant criteria: Accuracy. Use only the source passage.',
 'Source: A women-led cooperative in Mazar-i-Sharif sold dried fruit at a regional market for six weeks. Sales rose each week. The cooperative plans to apply for a stall at a larger market next year.',
 'Summarise the source in one sentence.',
 'A women-led cooperative in Mazar-i-Sharif saw weekly sales growth over six weeks and plans to apply for a larger market stall next year.',
 'A women-led cooperative in Mazar-i-Sharif doubled its sales in six weeks and has secured a stall at a larger market.',
 200,'a',ARRAY['accuracy'],
 'Response B claims sales doubled and a stall was secured; neither is in the source. Response A is fully supported.'),
('q-reasoning-discount','checkpoint','Discount reasoning','reasoning','difficult',ARRAY['reasoning'],
 'Relevant criteria: Reasoning.', NULL,
 'A laptop costs 500. It is discounted 20%, then a further 10% off the new price. Is the final price 350?',
 'No. 20% off gives 400; 10% off 400 gives 360. The final price is 360, not 350.',
 'Yes. 20% plus 10% is 30% off, and 30% of 500 is 150, so the price is 350.',
 201,'a',ARRAY['reasoning'],
 'Response B wrongly adds sequential discounts. The second discount applies to 400, giving 360. Response A reasons step by step correctly.')
), ins AS (
  INSERT INTO public.practice_tasks (slug, mode, title, task_type, difficulty, rubric_dimensions, instructions, context_passage, user_prompt, response_a, response_b, position)
  SELECT slug, mode, title, task_type, difficulty, dims, instructions, passage, prompt, a, b, pos FROM t
  RETURNING id, slug
)
INSERT INTO public.practice_task_reference_answers (task_id, expected_preference, expected_issues, expert_explanation)
SELECT ins.id, t.pref, t.issues, t.expl FROM ins JOIN t ON t.slug = ins.slug;