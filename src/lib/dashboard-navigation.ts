import { Home, GraduationCap, BadgeCheck, BriefcaseBusiness, Wallet, Building2, Users, ClipboardCheck, ShieldCheck, BookOpen } from 'lucide-react';
export const workerMenu = [
  { label: 'Home', to: '/worker', icon: Home, matches: ['/worker'] },
  { label: 'Learn', to: '/worker/training', icon: GraduationCap, matches: ['/worker/training', '/worker/pathway', '/worker/practice', '/worker/checkpoint'] },
  { label: 'Skill Passport', to: '/worker/credentials', icon: BadgeCheck, matches: ['/worker/credentials', '/worker/verification'] },
  { label: 'Opportunities', to: '/worker/opportunities', icon: BriefcaseBusiness, matches: ['/worker/opportunities', '/worker/work'] },
  { label: 'Earnings', to: '/worker/earnings', icon: Wallet, matches: ['/worker/earnings'] },
] as const;
export const employerMenu = [
  { label: 'Home', to: '/employer', icon: Home, matches: ['/employer'] },
  { label: 'Organization', to: '/employer/organization', icon: Building2, matches: ['/employer/organization'] },
  { label: 'Projects', to: '/employer/projects', icon: BriefcaseBusiness, matches: ['/employer/projects'] },
  { label: 'Talent', to: '/employer/talent', icon: Users, matches: ['/employer/talent'] },
  { label: 'Submissions', to: '/employer/submissions', icon: ClipboardCheck, matches: ['/employer/submissions', '/employer/review'] },
  { label: 'Payments', to: '/employer/payments', icon: Wallet, matches: ['/employer/payments'] },
] as const;
export const adminMenu = [
  { label: 'Home', to: '/dashboard', icon: Home, matches: ['/dashboard'] },
  { label: 'Organizations', to: '/admin/organizations', icon: Building2, matches: ['/admin/organizations'] },
  { label: 'Verification', to: '/admin/verification', icon: ShieldCheck, matches: ['/admin/verification'] },
  { label: 'Training', to: '/admin/training', icon: BookOpen, matches: ['/admin/training'] },
  { label: 'Submissions', to: '/admin/work', icon: ClipboardCheck, matches: ['/admin/work'] },
] as const;
export function menuIsActive(path: string, matches: readonly string[]) {
  return matches.some(prefix => path === prefix || (prefix !== '/worker' && prefix !== '/employer' && prefix !== '/dashboard' && path.startsWith(`${prefix}/`)));
}
export const journeyLabels = ['Learn', 'Assess', 'Verify', 'Work', 'Earn'] as const;
export type DashboardLanguage = 'en' | 'fa' | 'ps';
export function languageDirection(language: DashboardLanguage) { return language === 'en' ? 'ltr' : 'rtl'; }
