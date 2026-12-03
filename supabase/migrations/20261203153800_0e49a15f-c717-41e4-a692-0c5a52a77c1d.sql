CREATE INDEX employer_verifications_reviewer_idx ON public.employer_verifications(reviewed_by);
DROP POLICY "Signed-in users read open opportunities" ON public.opportunities;
DROP POLICY "Employers read their drafts" ON public.opportunities;
DROP POLICY "Assigned workers read closed projects" ON public.opportunities;
CREATE POLICY "Project visibility" ON public.opportunities FOR SELECT TO authenticated USING (status='open' OR public.has_role(auth.uid(),'admin') OR (employer_id=auth.uid() AND public.has_role(auth.uid(),'employer')) OR EXISTS(SELECT 1 FROM public.project_assignments a WHERE a.opportunity_id=opportunities.id AND a.worker_id=auth.uid()));
CREATE OR REPLACE FUNCTION public.submit_employer_verification(_employer uuid) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_employer AND role='employer') OR NOT EXISTS(SELECT 1 FROM public.employer_organizations WHERE employer_id=_employer) THEN RAISE EXCEPTION 'Complete your organization profile first'; END IF;
 INSERT INTO public.employer_verifications(employer_id,verification_status,submitted_at) VALUES(_employer,'pending',now()) ON CONFLICT(employer_id) DO UPDATE SET verification_status='pending',submitted_at=now(),feedback='' WHERE employer_verifications.verification_status IN ('not_submitted','needs_more_info','rejected');
END $$;
CREATE OR REPLACE FUNCTION public.begin_project_payment(_employer uuid,_assignment uuid) RETURNS TABLE(payment_id uuid,amount_sats integer,lightning_address text) LANGUAGE plpgsql SET search_path=public AS $$
DECLARE a public.project_assignments; p public.opportunities; pay public.project_payments; addr text;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_employer AND role='employer') OR NOT EXISTS(SELECT 1 FROM public.employer_verifications WHERE employer_id=_employer AND verification_status='verified') THEN RAISE EXCEPTION 'Approved employer required'; END IF;
 SELECT * INTO a FROM public.project_assignments WHERE id=_assignment FOR UPDATE;
 IF NOT FOUND OR a.status<>'approved' THEN RAISE EXCEPTION 'Approved work required'; END IF;
 SELECT * INTO p FROM public.opportunities WHERE id=a.opportunity_id;
 IF (p.employer_id IS NOT NULL AND p.employer_id<>_employer) OR (p.employer_id IS NULL AND a.reviewed_by IS DISTINCT FROM _employer) THEN RAISE EXCEPTION 'Payment not found'; END IF;
 SELECT * INTO pay FROM public.project_payments WHERE assignment_id=a.id FOR UPDATE;
 IF NOT FOUND OR pay.payment_status NOT IN ('ready','failed') THEN RAISE EXCEPTION 'Payment is already processing or completed'; END IF;
 IF pay.amount_sats<>a.agreed_payment_sats OR pay.amount_sats<=0 THEN RAISE EXCEPTION 'Agreed compensation mismatch'; END IF;
 SELECT s.lightning_address INTO addr FROM public.worker_payout_settings s WHERE worker_id=a.worker_id;
 IF addr IS NULL THEN RAISE EXCEPTION 'Worker payout address required'; END IF;
 UPDATE public.project_payments SET payment_status='processing',lightning_address=addr,payment_error=NULL WHERE id=pay.id;
 RETURN QUERY SELECT pay.id,pay.amount_sats,addr;
END $$;
REVOKE EXECUTE ON FUNCTION public.submit_employer_verification(uuid),public.begin_project_payment(uuid,uuid),public.guard_employer_project() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_employer_verification(uuid),public.begin_project_payment(uuid,uuid) TO service_role;