CREATE TABLE public.employer_organizations (
 employer_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 organization_name text NOT NULL DEFAULT '', organization_type text NOT NULL DEFAULT '', website text NOT NULL DEFAULT '', contact_person text NOT NULL DEFAULT '', business_email text NOT NULL DEFAULT '', country text NOT NULL DEFAULT '', description text NOT NULL DEFAULT '', work_types text[] NOT NULL DEFAULT '{}',
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.employer_organizations TO authenticated;
GRANT ALL ON public.employer_organizations TO service_role;
ALTER TABLE public.employer_organizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Organization owner or admin reads" ON public.employer_organizations FOR SELECT TO authenticated USING (employer_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER employer_organizations_touch BEFORE UPDATE ON public.employer_organizations FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TABLE public.employer_verifications (
 employer_id uuid PRIMARY KEY REFERENCES public.employer_organizations(employer_id) ON DELETE CASCADE,
 verification_status text NOT NULL DEFAULT 'not_submitted' CHECK (verification_status IN ('not_submitted','pending','verified','needs_more_info','rejected')),
 feedback text NOT NULL DEFAULT '', submitted_at timestamptz, verified_at timestamptz, reviewed_by uuid REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.employer_verifications TO authenticated;
GRANT ALL ON public.employer_verifications TO service_role;
ALTER TABLE public.employer_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Organization verification owner or admin reads" ON public.employer_verifications FOR SELECT TO authenticated USING (employer_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER employer_verifications_touch BEFORE UPDATE ON public.employer_verifications FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
ALTER TABLE public.opportunities ADD COLUMN work_category text NOT NULL DEFAULT 'AI evaluation', ADD COLUMN assignment_capacity integer NOT NULL DEFAULT 100 CHECK (assignment_capacity>0), ADD COLUMN task_instructions text NOT NULL DEFAULT '', ADD COLUMN submission_deadline timestamptz;
ALTER TABLE public.project_assignments ADD COLUMN agreed_payment_sats integer;
UPDATE public.project_assignments a SET agreed_payment_sats=o.payment_sats FROM public.opportunities o WHERE a.opportunity_id=o.id;
ALTER TABLE public.project_assignments ALTER COLUMN agreed_payment_sats SET NOT NULL;
CREATE POLICY "Employers read their drafts" ON public.opportunities FOR SELECT TO authenticated USING (employer_id=auth.uid() AND public.has_role(auth.uid(),'employer'));
CREATE POLICY "Assigned workers read closed projects" ON public.opportunities FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.project_assignments a WHERE a.opportunity_id=opportunities.id AND a.worker_id=auth.uid()));
CREATE OR REPLACE FUNCTION public.guard_employer_project() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.employer_id IS NOT NULL AND NEW.status='open' AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'open') THEN
  IF NOT EXISTS (SELECT 1 FROM public.employer_verifications WHERE employer_id=NEW.employer_id AND verification_status='verified') THEN RAISE EXCEPTION 'DCF organization approval is required to publish.'; END IF;
  IF NEW.submission_deadline IS NULL OR NEW.submission_deadline<=now() THEN RAISE EXCEPTION 'A future submission deadline is required.'; END IF;
  IF NEW.payment_sats<=0 THEN RAISE EXCEPTION 'Compensation must be positive.'; END IF;
 END IF;
 IF TG_OP='UPDATE' AND OLD.employer_id IS NOT NULL AND OLD.status<>'draft' AND (NEW.payment_sats IS DISTINCT FROM OLD.payment_sats OR NEW.employer_id IS DISTINCT FROM OLD.employer_id OR NEW.task_count IS DISTINCT FROM OLD.task_count) THEN RAISE EXCEPTION 'Published project terms cannot be changed.'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER employer_project_guard BEFORE INSERT OR UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.guard_employer_project();
CREATE OR REPLACE FUNCTION public.save_employer_project(_employer uuid,_id uuid,_project jsonb,_tasks jsonb) RETURNS uuid LANGUAGE plpgsql SET search_path=public AS $$
DECLARE pid uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_employer AND role='employer') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF _id IS NOT NULL THEN
  SELECT id INTO pid FROM public.opportunities WHERE id=_id AND employer_id=_employer AND status='draft' FOR UPDATE;
  IF pid IS NULL THEN RAISE EXCEPTION 'Draft not found'; END IF;
 ELSE pid:=gen_random_uuid(); END IF;
 IF jsonb_array_length(_tasks)<1 OR jsonb_array_length(_tasks)>50 THEN RAISE EXCEPTION 'Supply 1 to 50 tasks'; END IF;
 INSERT INTO public.opportunities(id,slug,employer_id,title,description,work_category,required_credential_slug,requires_verification,required_language,required_skills,evaluation_criteria,task_count,estimated_time,payment_sats,status,is_demo,assignment_capacity,task_instructions,submission_deadline)
 VALUES(pid,'project-'||pid::text,_employer,_project->>'title',_project->>'description',_project->>'work_category',nullif(_project->>'required_credential_slug',''),true,nullif(_project->>'required_language',''),ARRAY(SELECT jsonb_array_elements_text(_project->'required_skills')),ARRAY['accuracy','instruction_following','relevance','reasoning','context_safety'],jsonb_array_length(_tasks),_project->>'estimated_time',(_project->>'payment_sats')::integer,'draft',COALESCE((_project->>'is_demo')::boolean,false),(_project->>'assignment_capacity')::integer,_project->>'task_instructions',nullif(_project->>'submission_deadline','')::timestamptz)
 ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,description=EXCLUDED.description,work_category=EXCLUDED.work_category,required_credential_slug=EXCLUDED.required_credential_slug,required_language=EXCLUDED.required_language,required_skills=EXCLUDED.required_skills,task_count=EXCLUDED.task_count,estimated_time=EXCLUDED.estimated_time,payment_sats=EXCLUDED.payment_sats,is_demo=EXCLUDED.is_demo,assignment_capacity=EXCLUDED.assignment_capacity,task_instructions=EXCLUDED.task_instructions,submission_deadline=EXCLUDED.submission_deadline;
 DELETE FROM public.production_tasks WHERE opportunity_id=pid;
 INSERT INTO public.production_tasks(opportunity_id,position,title,instructions,user_prompt,response_a,response_b,rubric_dimensions,difficulty)
 SELECT pid,ord::integer,item->>'title',_project->>'task_instructions',item->>'user_prompt',item->>'response_a',item->>'response_b',ARRAY['accuracy','instruction_following','relevance','reasoning','context_safety'],'standard' FROM jsonb_array_elements(_tasks) WITH ORDINALITY AS x(item,ord);
 RETURN pid;
END $$;
CREATE OR REPLACE FUNCTION public.publish_employer_project(_employer uuid,_id uuid) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE p public.opportunities;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_employer AND role='employer') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT * INTO p FROM public.opportunities WHERE id=_id AND employer_id=_employer FOR UPDATE;
 IF NOT FOUND OR p.status<>'draft' THEN RAISE EXCEPTION 'Draft not found'; END IF;
 IF (SELECT count(*) FROM public.production_tasks WHERE opportunity_id=p.id AND active)<>p.task_count THEN RAISE EXCEPTION 'Complete project tasks before publishing'; END IF;
 UPDATE public.opportunities SET status='open' WHERE id=p.id;
END $$;
CREATE OR REPLACE FUNCTION public.accept_project_assignment(_worker uuid,_opportunity uuid) RETURNS uuid LANGUAGE plpgsql SET search_path=public AS $$
DECLARE p public.opportunities; aid uuid; w public.worker_profiles;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_worker AND role='worker') THEN RAISE EXCEPTION 'Worker access required'; END IF;
 SELECT * INTO p FROM public.opportunities WHERE id=_opportunity FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Project not found'; END IF;
 SELECT id INTO aid FROM public.project_assignments WHERE worker_id=_worker AND opportunity_id=p.id;
 IF aid IS NOT NULL THEN RETURN aid; END IF;
 IF p.status<>'open' OR (p.submission_deadline IS NOT NULL AND p.submission_deadline<=now()) THEN RAISE EXCEPTION 'Project is not open'; END IF;
 IF p.employer_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.employer_verifications WHERE employer_id=p.employer_id AND verification_status='verified') THEN RAISE EXCEPTION 'Organization is not approved'; END IF;
 SELECT * INTO w FROM public.worker_profiles WHERE user_id=_worker AND onboarding_completed;
 IF NOT FOUND THEN RAISE EXCEPTION 'Complete your profile first'; END IF;
 IF p.requires_verification AND NOT EXISTS(SELECT 1 FROM public.worker_verifications WHERE worker_id=_worker AND verification_status='verified') THEN RAISE EXCEPTION 'Worker verification required'; END IF;
 IF p.required_credential_slug IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.worker_credentials WHERE worker_id=_worker AND credential_slug=p.required_credential_slug AND (p.is_demo OR NOT is_demo)) THEN RAISE EXCEPTION 'Credential required'; END IF;
 IF p.required_region IS NOT NULL AND lower(trim(w.country))<>lower(p.required_region) THEN RAISE EXCEPTION 'Region requirement not met'; END IF;
 IF p.required_language IS NOT NULL AND NOT EXISTS(SELECT 1 FROM unnest(w.other_languages||ARRAY[w.preferred_language]) l WHERE lower(trim(l))=lower(p.required_language)) THEN RAISE EXCEPTION 'Language requirement not met'; END IF;
 IF EXISTS(SELECT 1 FROM unnest(p.required_skills) req WHERE NOT EXISTS(SELECT 1 FROM unnest(w.skills) skill WHERE lower(trim(skill))=lower(trim(req)))) THEN RAISE EXCEPTION 'Skills requirement not met'; END IF;
 IF (SELECT count(*) FROM public.project_assignments WHERE opportunity_id=p.id)>=p.assignment_capacity THEN RAISE EXCEPTION 'All assignments have been taken'; END IF;
 INSERT INTO public.project_assignments(opportunity_id,worker_id,status,agreed_payment_sats) VALUES(p.id,_worker,'accepted',p.payment_sats) RETURNING id INTO aid;
 RETURN aid;
END $$;
CREATE OR REPLACE FUNCTION public.review_project_assignment(_employer uuid,_id uuid,_decision text,_rating text,_note text) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE a public.project_assignments; p public.opportunities; addr text;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_employer AND role='employer') OR NOT EXISTS(SELECT 1 FROM public.employer_verifications WHERE employer_id=_employer AND verification_status='verified') THEN RAISE EXCEPTION 'Approved employer required'; END IF;
 SELECT * INTO a FROM public.project_assignments WHERE id=_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'submitted' THEN RAISE EXCEPTION 'Submission is not awaiting review'; END IF;
 SELECT * INTO p FROM public.opportunities WHERE id=a.opportunity_id;
 IF p.employer_id IS NOT NULL AND p.employer_id<>_employer THEN RAISE EXCEPTION 'Submission not found'; END IF;
 IF _rating NOT IN ('excellent','good','needs_revision','reject') OR _decision NOT IN ('approve','revision') THEN RAISE EXCEPTION 'Invalid review'; END IF;
 IF _decision='revision' THEN
  IF length(trim(_note))<10 THEN RAISE EXCEPTION 'Explain what needs revising'; END IF;
  UPDATE public.project_assignments SET status='revision_requested',quality_rating=_rating,revision_feedback=_note,employer_note=NULL,reviewed_by=_employer,reviewed_at=now() WHERE id=a.id;
 ELSE
  SELECT lightning_address INTO addr FROM public.worker_payout_settings WHERE worker_id=a.worker_id;
  UPDATE public.project_assignments SET status='approved',approved_at=now(),quality_rating=_rating,employer_note=nullif(_note,''),reviewed_by=_employer,reviewed_at=now() WHERE id=a.id;
  INSERT INTO public.project_payments(assignment_id,worker_id,amount_sats,lightning_address,payment_status,approved_at) VALUES(a.id,a.worker_id,a.agreed_payment_sats,addr,'ready',now());
 END IF;
END $$;
CREATE UNIQUE INDEX project_payment_provider_receipt_unique ON public.project_payments(payment_provider,external_payment_id) WHERE external_payment_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.confirm_project_payment(_payment uuid,_provider text,_receipt text,_succeeded boolean,_error text) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE pay public.project_payments;
BEGIN
 SELECT * INTO pay FROM public.project_payments WHERE id=_payment FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
 IF pay.payment_status='paid' THEN RETURN; END IF;
 IF pay.payment_status<>'processing' THEN RAISE EXCEPTION 'Payment is not processing'; END IF;
 IF _succeeded AND (length(trim(_receipt))=0 OR length(trim(_provider))=0) THEN RAISE EXCEPTION 'Confirmed provider receipt required'; END IF;
 UPDATE public.project_payments SET payment_status=CASE WHEN _succeeded THEN 'paid' ELSE 'failed' END,payment_provider=_provider,external_payment_id=nullif(_receipt,''),payment_error=CASE WHEN _succeeded THEN NULL ELSE left(_error,500) END,paid_at=CASE WHEN _succeeded THEN now() ELSE NULL END WHERE id=pay.id;
 IF _succeeded THEN UPDATE public.project_assignments SET status='paid',paid_at=now() WHERE id=pay.assignment_id AND status='approved'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.save_employer_project(uuid,uuid,jsonb,jsonb),public.publish_employer_project(uuid,uuid),public.accept_project_assignment(uuid,uuid),public.review_project_assignment(uuid,uuid,text,text,text),public.confirm_project_payment(uuid,text,text,boolean,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_employer_project(uuid,uuid,jsonb,jsonb),public.publish_employer_project(uuid,uuid),public.accept_project_assignment(uuid,uuid),public.review_project_assignment(uuid,uuid,text,text,text),public.confirm_project_payment(uuid,text,text,boolean,text) TO service_role;