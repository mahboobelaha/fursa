ALTER TABLE public.employer_verifications DROP CONSTRAINT employer_verifications_verification_status_check;
ALTER TABLE public.employer_verifications ADD CONSTRAINT employer_verifications_verification_status_check CHECK (verification_status IN ('not_submitted','pending','verified','needs_more_info','rejected','suspended','revoked'));
CREATE TABLE public.organization_review_history (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 employer_id uuid NOT NULL REFERENCES public.employer_organizations(employer_id),
 actor_id uuid REFERENCES public.profiles(id),
 entry_type text NOT NULL CHECK (entry_type IN ('decision','submission','note','baseline')),
 previous_status text,
 verification_status text NOT NULL,
 feedback text NOT NULL DEFAULT '',
 internal_note text NOT NULL DEFAULT '' CHECK (length(internal_note)<=4000),
 organization_snapshot jsonb,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.organization_review_history TO authenticated;
GRANT ALL ON public.organization_review_history TO service_role;
ALTER TABLE public.organization_review_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "DCF admins read private organization history" ON public.organization_review_history FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE INDEX organization_review_history_employer_idx ON public.organization_review_history(employer_id,created_at DESC);
CREATE INDEX organization_review_history_actor_idx ON public.organization_review_history(actor_id);
CREATE TRIGGER organization_history_touch BEFORE UPDATE ON public.organization_review_history FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
INSERT INTO public.organization_review_history(employer_id,actor_id,entry_type,verification_status,feedback,organization_snapshot,created_at,updated_at)
 SELECT v.employer_id,v.reviewed_by,'baseline',v.verification_status,v.feedback,to_jsonb(o),v.updated_at,v.updated_at FROM public.employer_verifications v JOIN public.employer_organizations o USING(employer_id);
CREATE FUNCTION public.audit_organization_verification() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' AND NEW.verification_status IS NOT DISTINCT FROM OLD.verification_status AND NEW.submitted_at IS NOT DISTINCT FROM OLD.submitted_at THEN RETURN NEW; END IF;
 INSERT INTO public.organization_review_history(employer_id,actor_id,entry_type,previous_status,verification_status,feedback,organization_snapshot)
 SELECT NEW.employer_id,CASE WHEN NEW.verification_status IN ('pending','not_submitted') THEN NEW.employer_id ELSE NEW.reviewed_by END,
 CASE WHEN NEW.verification_status IN ('pending','not_submitted') THEN 'submission' ELSE 'decision' END,
 CASE WHEN TG_OP='UPDATE' THEN OLD.verification_status ELSE NULL END,NEW.verification_status,NEW.feedback,to_jsonb(o)
 FROM public.employer_organizations o WHERE o.employer_id=NEW.employer_id;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.audit_organization_verification() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.audit_organization_verification() TO service_role;
CREATE TRIGGER audit_organization_verification AFTER INSERT OR UPDATE ON public.employer_verifications FOR EACH ROW EXECUTE FUNCTION public.audit_organization_verification();
CREATE OR REPLACE FUNCTION public.review_employer_organization(_admin uuid,_employer uuid,_status text,_feedback text) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE current_status text;
BEGIN
 IF NOT public.has_role(_admin,'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
 IF _status NOT IN ('verified','needs_more_info','rejected','suspended','revoked') OR (_status<>'verified' AND length(trim(_feedback))<10) THEN RAISE EXCEPTION 'Invalid organization review'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_employer::text,0));
 SELECT verification_status INTO current_status FROM public.employer_verifications WHERE employer_id=_employer FOR UPDATE;
 IF current_status IS NULL OR current_status='not_submitted' OR current_status=_status THEN RAISE EXCEPTION 'Organization is not awaiting this decision'; END IF;
 IF _status='suspended' AND current_status<>'verified' THEN RAISE EXCEPTION 'Only verified employers can be suspended'; END IF;
 IF _status='revoked' AND current_status NOT IN ('verified','suspended') THEN RAISE EXCEPTION 'Only verified or suspended employers can be revoked'; END IF;
 UPDATE public.employer_verifications SET verification_status=_status,feedback=left(trim(_feedback),2000),verified_at=CASE WHEN _status='verified' THEN now() ELSE NULL END,reviewed_by=_admin WHERE employer_id=_employer;
END $$;
REVOKE ALL ON FUNCTION public.review_employer_organization(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.review_employer_organization(uuid,uuid,text,text) TO service_role;
CREATE FUNCTION public.admin_review_organization(_admin uuid,_employer uuid,_status text,_feedback text,_internal_note text,_expected_status text) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NOT public.has_role(_admin,'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
 IF length(trim(_internal_note))>4000 THEN RAISE EXCEPTION 'Internal note is too long'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_employer::text,0));
 IF NOT EXISTS(SELECT 1 FROM public.employer_verifications WHERE employer_id=_employer AND verification_status=_expected_status) THEN RAISE EXCEPTION 'Review status changed; reload before deciding'; END IF;
 PERFORM public.review_employer_organization(_admin,_employer,_status,_feedback);
 IF length(trim(_internal_note))>0 THEN
  INSERT INTO public.organization_review_history(employer_id,actor_id,entry_type,verification_status,internal_note) VALUES(_employer,_admin,'note',_status,trim(_internal_note));
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.admin_review_organization(uuid,uuid,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_organization(uuid,uuid,text,text,text,text) TO service_role;
CREATE FUNCTION public.add_organization_review_note(_admin uuid,_employer uuid,_note text) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE current_status text;
BEGIN
 IF NOT public.has_role(_admin,'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
 IF length(trim(_note))<1 OR length(trim(_note))>4000 THEN RAISE EXCEPTION 'Enter a private note'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_employer::text,0));
 SELECT COALESCE(v.verification_status,'not_submitted') INTO current_status FROM public.employer_organizations o LEFT JOIN public.employer_verifications v USING(employer_id) WHERE o.employer_id=_employer;
 IF current_status IS NULL THEN RAISE EXCEPTION 'Organization not found'; END IF;
 INSERT INTO public.organization_review_history(employer_id,actor_id,entry_type,verification_status,internal_note) VALUES(_employer,_admin,'note',current_status,trim(_note));
END $$;
REVOKE ALL ON FUNCTION public.add_organization_review_note(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.add_organization_review_note(uuid,uuid,text) TO service_role;
CREATE OR REPLACE FUNCTION public.guard_employer_project() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.employer_id IS NOT NULL AND NEW.status='open' AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'open') THEN
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.employer_id::text,0));
  IF NOT EXISTS (SELECT 1 FROM public.employer_verifications WHERE employer_id=NEW.employer_id AND verification_status='verified') THEN RAISE EXCEPTION 'DCF organization approval is required to publish.'; END IF;
  IF NEW.submission_deadline IS NULL OR NEW.submission_deadline<=now() THEN RAISE EXCEPTION 'A future submission deadline is required.'; END IF;
  IF NEW.payment_sats<=0 THEN RAISE EXCEPTION 'Compensation must be positive.'; END IF;
 END IF;
 IF TG_OP='UPDATE' AND OLD.employer_id IS NOT NULL AND OLD.status<>'draft' AND (NEW.payment_sats IS DISTINCT FROM OLD.payment_sats OR NEW.employer_id IS DISTINCT FROM OLD.employer_id OR NEW.task_count IS DISTINCT FROM OLD.task_count) THEN RAISE EXCEPTION 'Published project terms cannot be changed.'; END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION public.guard_assignment_organization_approval() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE employer uuid;
BEGIN
 SELECT employer_id INTO employer FROM public.opportunities WHERE id=NEW.opportunity_id;
 IF employer IS NOT NULL THEN
  PERFORM pg_advisory_xact_lock(hashtextextended(employer::text,0));
  IF NOT EXISTS(SELECT 1 FROM public.employer_verifications WHERE employer_id=employer AND verification_status='verified') THEN RAISE EXCEPTION 'DCF organization approval is required for new assignments'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_assignment_organization_approval() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.guard_assignment_organization_approval() TO service_role;
CREATE TRIGGER guard_new_assignment_organization BEFORE INSERT ON public.project_assignments FOR EACH ROW EXECUTE FUNCTION public.guard_assignment_organization_approval();