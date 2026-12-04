import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Check, Lock, ArrowRight, ChevronRight, ShieldCheck, Zap } from 'lucide-react';
import { workerProfileQuery } from '@/lib/worker-query';
import { pageHead } from '@/lib/metadata';
import { myVerificationQuery, STATUS_TEXT } from '@/lib/verification-query';
import { trainingQuery } from '@/lib/training-query';
import { passportQuery, payoutQuery, myWorkQuery } from '@/lib/work-query';
import { currentTrainingModule } from '@/lib/dashboard-training';
import { journeyLabels } from '@/lib/dashboard-navigation';
import { Button } from '@/components/ui/button';
import { DemoJourney } from '@/components/demo-journey';
import { demoAcademyQuery } from '@/lib/demo-query';
import { DashboardPattern } from '@/components/dashboard-pattern';
import { formatBtc } from "@/lib/bitcoin-format";

export const Route = createFileRoute('/_authenticated/worker/')({
  head: () => pageHead('Worker home', 'Your Fursa journey from verification to paid digital work.'),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(myVerificationQuery), context.queryClient.ensureQueryData(trainingQuery), context.queryClient.ensureQueryData(demoAcademyQuery), context.queryClient.ensureQueryData(passportQuery), context.queryClient.ensureQueryData(payoutQuery), context.queryClient.ensureQueryData(myWorkQuery)]),
  component: WorkerHome,
});

function WorkerHome() {
  const { data: p } = useSuspenseQuery(workerProfileQuery);
  const { data: v } = useSuspenseQuery(myVerificationQuery);
  const { data: t } = useSuspenseQuery(trainingQuery);
  const { data: passport } = useSuspenseQuery(passportQuery);
  const { data: earnings } = useSuspenseQuery(payoutQuery);
  const { data: work } = useSuspenseQuery(myWorkQuery);
  if (!p) return null;
  const verified = v.status === 'verified';
  const credential = passport.credentials.find((c: { slug: string; isDemo: boolean }) => c.slug === 'ai-evaluation-specialist' && !c.isDemo);
  const current = currentTrainingModule(t.modules, t.progress.perModule);
  const lastCompleted = [...t.modules].reverse().find(module => t.progress.perModule.find(item => item.id === module.id)?.complete);
  const percentages = [t.progress.overall, credential ? 100 : 0, credential ? 100 : 0, work.length ? 100 : 0, earnings.paid > 0 ? 100 : 0];
  const descriptions = [current ? `In progress · Module ${current.position} of ${t.modules.length} next` : 'Training complete', credential ? 'Qualification passed' : 'Final qualification after training', credential ? 'Fursa credential earned' : 'Earn your Fursa credential', work.length ? `${work.length} assignment${work.length === 1 ? '' : 's'}` : 'Paid remote projects', 'Bitcoin to your own wallet'];
  return <div className="ds-home">
    <section className="ds-hero">
      <DashboardPattern/>
      <div><p className="eyebrow">{t.pathway.title} pathway</p><h1>Welcome back, {p.first_name}.<span>{current ? 'Your next step is ready.' : 'Your next chapter is ready.'}</span></h1><p className="ds-hero-copy">{lastCompleted ? `You finished Module ${lastCompleted.position}, ${lastCompleted.title}. ` : 'Your learning journey starts here. '}{current ? `Up next: Module ${current.position} of ${t.modules.length}.` : 'Your training is complete. Explore evaluation practice and your Skill Passport.'}</p>
        <div className="ds-hero-actions"><Button asChild className="ds-continue">{t.nextLessonSlug ? <Link to="/worker/training/$lesson" params={{lesson:t.nextLessonSlug}}>{current ? `Continue to Module ${current.position}` : 'View training'}<span><ChevronRight/></span></Link> : <Link to="/worker/training">View training<span><ChevronRight/></span></Link>}</Button><Button asChild variant="outline" className="ds-practice"><Link to="/worker/practice">Open evaluation practice</Link></Button></div>
      </div>
      <div className="ds-hero-stats"><div className="ds-ring" role="img" aria-label={`${t.progress.overall}% training complete`}><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" strokeWidth="7" className="ds-ring-track"/><circle cx="60" cy="60" r="52" fill="none" strokeWidth="7" className="ds-ring-value" pathLength="100" strokeDasharray={`${t.progress.overall} 100`}/></svg><strong>{t.progress.overall}%</strong></div><dl><div><dt>Modules complete</dt><dd>{t.progress.modulesCompleted} of {t.modules.length}</dd></div><div><dt>Estimated time</dt><dd>{t.pathway.estimated_duration}</dd></div></dl></div>
    </section>
    <section className="ds-card"><div className="ds-card-header"><h2>Your journey</h2>{p.onboarding_completed && verified ? <span className="ds-pill"><Check size={14}/>Set up complete: profile done, verified by {v.organization}</span> : <Link className="ds-pill" to="/worker/verification">{v.status === 'not_submitted' ? 'Next: complete verification' : `Verification: ${STATUS_TEXT[v.status]}`}<ArrowRight size={14}/></Link>}</div><ol className="ds-journey">{journeyLabels.map((label,i) => <li key={label}><div className={`ds-progress ${i === 4 ? 'ds-gold' : ''}`}><progress max={100} value={percentages[i] ?? 0} aria-label={`${label} progress`}/></div><small>{String(i+1).padStart(2,'0')}</small><h3>{label}{i === 4 && <span className="ds-bitcoin"> ₿</span>}</h3><p>{descriptions[i]}</p></li>)}</ol></section>
    <section className="ds-home-grid">
      <article className="ds-card ds-featured"><div className="ds-card-header"><span>Skill Passport</span><span className="ds-pill">{credential ? 'Earned' : 'In progress'}</span></div><h2>{t.pathway.credential_title.replace(/\s*—\s*/g, ': ')}</h2><p className="flex items-start gap-2 text-sm"><ShieldCheck size={20} className="text-primary"/>{verified ? `Identity verified by ${v.organization}` : 'Identity verification pending'}</p><p className="section-copy">{credential ? 'Your credential demonstrates your verified AI evaluation skills.' : 'Finish training and pass the final qualification to earn this credential.'}</p><Link to="/worker/credentials">View your passport <ArrowRight size={16}/></Link></article>
      <article className="ds-card"><div className="ds-card-header"><span>Earnings</span><Zap size={22} className="ds-bitcoin"/></div><h2 className="ds-balance">{formatBtc(earnings.paid)}</h2><p className="text-sm text-muted-foreground">Paid earnings{earnings.ready > 0 && ` · ${formatBtc(earnings.ready)} ready for payment`}</p><p className="section-copy">Paid in Bitcoin to a wallet you control. No bank account needed. Payments start once you are certified and working on projects.</p><Link to="/worker/earnings">How Bitcoin payments work <ArrowRight size={16}/></Link></article>
      <article className="ds-card"><div className="ds-card-header"><span>Opportunities</span>{!credential && <span className="ds-pill"><Lock size={12}/>After certification</span>}</div><h2>Paid AI evaluation projects</h2><p className="section-copy">Remote projects from employer partners, matched to your verified skills and languages.</p><Link to="/worker/opportunities">{credential ? 'Explore opportunities' : 'See what to expect'} <ArrowRight size={16}/></Link></article>
    </section>
    <section className="ds-privacy"><span className="ds-privacy-icon"><ShieldCheck/></span><div><strong>Private identity. Verified ability.</strong><p>Employers see your first name or chosen display name and professional skills, not your last name, contact details or exact location.</p></div><Link to="/worker/profile">Privacy settings <ArrowRight size={16}/></Link></section>
    <DemoJourney/>
  </div>;
}
