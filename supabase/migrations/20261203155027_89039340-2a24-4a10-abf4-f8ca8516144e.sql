CREATE OR REPLACE FUNCTION public.save_employer_organization(_employer uuid,_profile jsonb) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(_employer::text,0));
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_employer AND role='employer') THEN RAISE EXCEPTION 'Employer access required'; END IF;
 IF EXISTS(SELECT 1 FROM public.employer_verifications WHERE employer_id=_employer AND verification_status IN ('verified','pending')) THEN RAISE EXCEPTION 'Organization details are locked during approval'; END IF;
 INSERT INTO public.employer_organizations(employer_id,organization_name,organization_type,website,contact_person,business_email,country,description,work_types) VALUES(_employer,_profile->>'organization_name',_profile->>'organization_type',_profile->>'website',_profile->>'contact_person',_profile->>'business_email',_profile->>'country',_profile->>'description',ARRAY(SELECT jsonb_array_elements_text(_profile->'work_types'))) ON CONFLICT(employer_id) DO UPDATE SET organization_name=EXCLUDED.organization_name,organization_type=EXCLUDED.organization_type,website=EXCLUDED.website,contact_person=EXCLUDED.contact_person,business_email=EXCLUDED.business_email,country=EXCLUDED.country,description=EXCLUDED.description,work_types=EXCLUDED.work_types;
END $$;
CREATE OR REPLACE FUNCTION public.submit_employer_verification(_employer uuid) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(_employer::text,0));
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_employer AND role='employer') OR NOT EXISTS(SELECT 1 FROM public.employer_organizations WHERE employer_id=_employer) THEN RAISE EXCEPTION 'Complete your organization profile first'; END IF;
 INSERT INTO public.employer_verifications(employer_id,verification_status,submitted_at) VALUES(_employer,'pending',now()) ON CONFLICT(employer_id) DO UPDATE SET verification_status='pending',submitted_at=now(),feedback='' WHERE employer_verifications.verification_status IN ('not_submitted','needs_more_info','rejected');
END $$;
CREATE OR REPLACE FUNCTION public.review_employer_organization(_admin uuid,_employer uuid,_status text,_feedback text) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_admin AND role='admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
 IF _status NOT IN ('verified','needs_more_info','rejected') OR (_status<>'verified' AND length(trim(_feedback))<10) THEN RAISE EXCEPTION 'Invalid organization review'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_employer::text,0));
 UPDATE public.employer_verifications SET verification_status=_status,feedback=left(_feedback,2000),verified_at=CASE WHEN _status='verified' THEN now() ELSE NULL END,reviewed_by=_admin WHERE employer_id=_employer AND verification_status IN ('pending','verified');
 IF NOT FOUND THEN RAISE EXCEPTION 'Organization is not awaiting review'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.save_employer_project(_employer uuid,_id uuid,_project jsonb,_tasks jsonb) RETURNS uuid LANGUAGE plpgsql SET search_path=public AS $$
DECLARE pid uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_employer AND role='employer') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF _id IS NOT NULL AND _id<>'00000000-0000-0000-0000-000000000000'::uuid THEN
  SELECT id INTO pid FROM public.opportunities WHERE id=_id AND employer_id=_employer AND status='draft' FOR UPDATE;
  IF pid IS NULL THEN RAISE EXCEPTION 'Draft not found'; END IF;
 ELSE pid:=gen_random_uuid(); END IF;
 IF jsonb_array_length(_tasks)<1 OR jsonb_array_length(_tasks)>50 THEN RAISE EXCEPTION 'Supply 1 to 50 tasks'; END IF;
 IF NOT COALESCE((_project->>'is_demo')::boolean,false) AND (_project->>'required_credential_slug') LIKE '%-demo' THEN RAISE EXCEPTION 'Demo credentials cannot qualify for production'; END IF;
 INSERT INTO public.opportunities(id,slug,employer_id,title,description,work_category,required_credential_slug,requires_verification,required_language,required_skills,evaluation_criteria,task_count,estimated_time,payment_sats,status,is_demo,assignment_capacity,task_instructions,submission_deadline)
 VALUES(pid,'project-'||pid::text,_employer,_project->>'title',_project->>'description',_project->>'work_category',nullif(_project->>'required_credential_slug',''),true,nullif(_project->>'required_language',''),ARRAY(SELECT jsonb_array_elements_text(_project->'required_skills')),ARRAY['accuracy','instruction_following','relevance','reasoning','context_safety'],jsonb_array_length(_tasks),_project->>'estimated_time',(_project->>'payment_sats')::integer,'draft',COALESCE((_project->>'is_demo')::boolean,false),(_project->>'assignment_capacity')::integer,_project->>'task_instructions',nullif(_project->>'submission_deadline','')::timestamptz)
 ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,description=EXCLUDED.description,work_category=EXCLUDED.work_category,required_credential_slug=EXCLUDED.required_credential_slug,required_language=EXCLUDED.required_language,required_skills=EXCLUDED.required_skills,task_count=EXCLUDED.task_count,estimated_time=EXCLUDED.estimated_time,payment_sats=EXCLUDED.payment_sats,is_demo=EXCLUDED.is_demo,assignment_capacity=EXCLUDED.assignment_capacity,task_instructions=EXCLUDED.task_instructions,submission_deadline=EXCLUDED.submission_deadline;
 DELETE FROM public.production_tasks WHERE opportunity_id=pid;
 INSERT INTO public.production_tasks(opportunity_id,position,title,instructions,user_prompt,response_a,response_b,rubric_dimensions,difficulty)
 SELECT pid,ord::integer,item->>'title',_project->>'task_instructions',item->>'user_prompt',item->>'response_a',item->>'response_b',ARRAY['accuracy','instruction_following','relevance','reasoning','context_safety'],'standard' FROM jsonb_array_elements(_tasks) WITH ORDINALITY AS x(item,ord);
 RETURN pid;
END $$;
REVOKE EXECUTE ON FUNCTION public.save_employer_organization(uuid,jsonb),public.review_employer_organization(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_employer_organization(uuid,jsonb),public.review_employer_organization(uuid,uuid,text,text) TO service_role;