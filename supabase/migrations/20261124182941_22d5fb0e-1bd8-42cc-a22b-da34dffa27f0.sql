CREATE TABLE public.worker_verifications (
  worker_id uuid PRIMARY KEY REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  organization_name text NOT NULL DEFAULT 'Digital Citizen Fund',
  verification_status text NOT NULL DEFAULT 'not_submitted',
  verification_method text NOT NULL DEFAULT 'trusted_partner',
  submitted_at timestamptz,
  verified_at timestamptz,
  verified_by uuid REFERENCES public.profiles(id),
  internal_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT verification_status_valid CHECK (verification_status IN ('not_submitted','pending','verified','needs_more_info','rejected'))
);
GRANT SELECT ON public.worker_verifications TO authenticated;
GRANT ALL ON public.worker_verifications TO service_role;
ALTER TABLE public.worker_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read verifications" ON public.worker_verifications FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER worker_verifications_updated BEFORE UPDATE ON public.worker_verifications FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE POLICY "Admins read worker profiles" ON public.worker_profiles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Worker's own status, without internal notes or verifier id
CREATE FUNCTION public.my_verification()
RETURNS TABLE(organization_name text, verification_status text, submitted_at timestamptz, verified_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.organization_name, v.verification_status, v.submitted_at, v.verified_at
  FROM public.worker_verifications v WHERE v.worker_id = auth.uid();
$$;

CREATE FUNCTION public.submit_verification()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.worker_profiles WHERE user_id = auth.uid() AND onboarding_completed) THEN
    RAISE EXCEPTION 'Complete your profile first';
  END IF;
  INSERT INTO public.worker_verifications (worker_id, verification_status, submitted_at)
  VALUES (auth.uid(), 'pending', now())
  ON CONFLICT (worker_id) DO UPDATE SET verification_status = 'pending', submitted_at = now()
  WHERE public.worker_verifications.verification_status IN ('not_submitted','needs_more_info','rejected');
END; $$;

CREATE FUNCTION public.review_verification(_worker_id uuid, _status text, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF _status NOT IN ('verified','needs_more_info','rejected') THEN RAISE EXCEPTION 'Invalid status'; END IF;
  UPDATE public.worker_verifications SET
    verification_status = _status,
    verified_at = CASE WHEN _status = 'verified' THEN now() ELSE NULL END,
    verified_by = auth.uid(),
    internal_notes = COALESCE(NULLIF(trim(_note), ''), internal_notes)
  WHERE worker_id = _worker_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'No verification request'; END IF;
END; $$;

-- Employer-safe view of a worker: first name (or alias) + verification result only
CREATE FUNCTION public.employer_worker_badge(_worker_id uuid)
RETURNS TABLE(display_name text, verified boolean, verified_by_organization text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(NULLIF(trim(p.professional_display_name), ''), trim(p.first_name)),
         COALESCE(v.verification_status = 'verified', false),
         CASE WHEN v.verification_status = 'verified' THEN v.organization_name END
  FROM public.worker_profiles p LEFT JOIN public.worker_verifications v ON v.worker_id = p.user_id
  WHERE p.user_id = _worker_id
    AND (public.has_role(auth.uid(), 'employer') OR public.has_role(auth.uid(), 'admin'));
$$;

REVOKE ALL ON FUNCTION public.my_verification(), public.submit_verification(), public.review_verification(uuid, text, text), public.employer_worker_badge(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_verification(), public.submit_verification(), public.review_verification(uuid, text, text), public.employer_worker_badge(uuid) TO authenticated;