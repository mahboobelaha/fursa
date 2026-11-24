ALTER TABLE public.project_assignments DROP CONSTRAINT IF EXISTS project_assignments_status_check;
ALTER TABLE public.project_assignments ADD CONSTRAINT project_assignments_status_check CHECK (status IN ('accepted','in_progress','submitted','revision_requested','approved','paid'));
ALTER TABLE public.project_assignments ADD COLUMN IF NOT EXISTS quality_rating text CHECK (quality_rating IN ('excellent','good','needs_revision','reject')),
  ADD COLUMN IF NOT EXISTS employer_note text,
  ADD COLUMN IF NOT EXISTS revision_feedback text,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
ALTER TABLE public.opportunities ADD COLUMN IF NOT EXISTS employer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE TABLE public.worker_payout_settings (
  worker_id uuid PRIMARY KEY REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  lightning_address text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.worker_payout_settings TO authenticated;
GRANT ALL ON public.worker_payout_settings TO service_role;
ALTER TABLE public.worker_payout_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workers read own payout settings" ON public.worker_payout_settings FOR SELECT TO authenticated USING (worker_id = auth.uid());
CREATE TRIGGER worker_payout_settings_touch BEFORE UPDATE ON public.worker_payout_settings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.project_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL UNIQUE REFERENCES public.project_assignments(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  amount_sats integer NOT NULL CHECK (amount_sats > 0),
  lightning_address text,
  payment_status text NOT NULL DEFAULT 'not_ready' CHECK (payment_status IN ('not_ready','ready','processing','paid','failed')),
  approved_at timestamptz,
  paid_at timestamptz,
  payment_provider text,
  external_payment_id text,
  payment_hash text,
  payment_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.project_payments TO authenticated;
GRANT ALL ON public.project_payments TO service_role;
ALTER TABLE public.project_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workers read own payments" ON public.project_payments FOR SELECT TO authenticated USING (worker_id = auth.uid());
CREATE POLICY "Admins read all payments" ON public.project_payments FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE INDEX project_payments_worker_idx ON public.project_payments(worker_id);
CREATE TRIGGER project_payments_touch BEFORE UPDATE ON public.project_payments FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();