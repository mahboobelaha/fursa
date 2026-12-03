CREATE OR REPLACE FUNCTION public.guard_project_response() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE a public.project_assignments; deadline timestamptz;
BEGIN
 SELECT * INTO a FROM public.project_assignments WHERE id=NEW.assignment_id FOR UPDATE;
 IF NOT FOUND OR a.worker_id<>NEW.worker_id OR a.status NOT IN ('accepted','in_progress','revision_requested') THEN RAISE EXCEPTION 'This assignment cannot be edited'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.production_tasks t WHERE t.id=NEW.task_id AND t.opportunity_id=a.opportunity_id AND t.active) THEN RAISE EXCEPTION 'Task is not part of this assignment'; END IF;
 SELECT submission_deadline INTO deadline FROM public.opportunities WHERE id=a.opportunity_id;
 IF a.status<>'revision_requested' AND deadline IS NOT NULL AND deadline<=now() THEN RAISE EXCEPTION 'The submission deadline has passed'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER project_response_guard BEFORE INSERT OR UPDATE ON public.project_task_responses FOR EACH ROW EXECUTE FUNCTION public.guard_project_response();
CREATE OR REPLACE FUNCTION public.guard_project_submission() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE deadline timestamptz; task_total integer; response_total integer;
BEGIN
 IF NEW.status='submitted' AND OLD.status IS DISTINCT FROM NEW.status THEN
  IF OLD.status NOT IN ('accepted','in_progress','revision_requested') THEN RAISE EXCEPTION 'Assignment cannot be submitted'; END IF;
  SELECT submission_deadline INTO deadline FROM public.opportunities WHERE id=NEW.opportunity_id;
  IF OLD.status<>'revision_requested' AND deadline IS NOT NULL AND deadline<=now() THEN RAISE EXCEPTION 'The submission deadline has passed'; END IF;
  SELECT count(*) INTO task_total FROM public.production_tasks WHERE opportunity_id=NEW.opportunity_id AND active;
  SELECT count(*) INTO response_total FROM public.project_task_responses r JOIN public.production_tasks t ON t.id=r.task_id WHERE r.assignment_id=NEW.id AND r.worker_id=NEW.worker_id AND t.opportunity_id=NEW.opportunity_id AND t.active;
  IF task_total=0 OR response_total<>task_total THEN RAISE EXCEPTION 'Complete every task before submitting'; END IF;
 END IF;
 IF NEW.agreed_payment_sats IS DISTINCT FROM OLD.agreed_payment_sats THEN RAISE EXCEPTION 'Agreed compensation cannot change'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER project_submission_guard BEFORE UPDATE ON public.project_assignments FOR EACH ROW EXECUTE FUNCTION public.guard_project_submission();
CREATE OR REPLACE FUNCTION public.confirm_project_payment(_payment uuid,_provider text,_receipt text,_succeeded boolean,_error text) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE pay public.project_payments; a public.project_assignments;
BEGIN
 SELECT * INTO pay FROM public.project_payments WHERE id=_payment FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
 IF pay.payment_status='paid' THEN RETURN; END IF;
 IF pay.payment_status<>'processing' THEN RAISE EXCEPTION 'Payment is not processing'; END IF;
 IF _succeeded AND (length(trim(coalesce(_receipt,'')))=0 OR length(trim(coalesce(_provider,'')))=0) THEN RAISE EXCEPTION 'Confirmed provider receipt required'; END IF;
 SELECT * INTO a FROM public.project_assignments WHERE id=pay.assignment_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'approved' OR a.agreed_payment_sats<>pay.amount_sats THEN RAISE EXCEPTION 'Approved work and agreed compensation required'; END IF;
 UPDATE public.project_payments SET payment_status=CASE WHEN _succeeded THEN 'paid' ELSE 'failed' END,payment_provider=_provider,external_payment_id=nullif(_receipt,''),payment_error=CASE WHEN _succeeded THEN NULL ELSE left(coalesce(_error,'Payment failed'),500) END,paid_at=CASE WHEN _succeeded THEN now() ELSE NULL END WHERE id=pay.id;
 IF _succeeded THEN UPDATE public.project_assignments SET status='paid',paid_at=now() WHERE id=pay.assignment_id; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_project_response(),public.guard_project_submission() FROM PUBLIC,anon,authenticated;