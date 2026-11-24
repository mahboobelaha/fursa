CREATE TABLE public.worker_profiles (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  city_region text,
  preferred_language text NOT NULL DEFAULT '',
  other_languages text[] NOT NULL DEFAULT '{}',
  timezone text NOT NULL DEFAULT '',
  education_level text NOT NULL DEFAULT '',
  field_of_study text NOT NULL DEFAULT '',
  school text,
  graduation_status text NOT NULL DEFAULT '',
  certifications text,
  experience_areas text[] NOT NULL DEFAULT '{}',
  experience_description text,
  skills text[] NOT NULL DEFAULT '{}',
  work_interests text[] NOT NULL DEFAULT '{}',
  weekly_hours text NOT NULL DEFAULT '',
  has_internet boolean NOT NULL DEFAULT false,
  has_computer boolean NOT NULL DEFAULT false,
  has_smartphone boolean NOT NULL DEFAULT false,
  professional_display_name text,
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.worker_profiles TO authenticated;
GRANT ALL ON public.worker_profiles TO service_role;
ALTER TABLE public.worker_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workers read own profile" ON public.worker_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Workers create own profile" ON public.worker_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND public.has_role(auth.uid(), 'worker'));
CREATE POLICY "Workers update own profile" ON public.worker_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER worker_profiles_updated BEFORE UPDATE ON public.worker_profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();