import { Link, useRouterState } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Bell, ChevronDown, HelpCircle, ShieldCheck, X } from 'lucide-react';
import { accountQuery } from '@/lib/account-query';
import { workerMenu, employerMenu, adminMenu, menuIsActive, languageDirection, type DashboardLanguage } from '@/lib/dashboard-navigation';
import { Button } from '@/components/ui/button';
import { SignOutButton } from '@/components/sign-out-button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export function DashboardShell({ children }: { children: ReactNode }) {
  const { data: account } = useSuspenseQuery(accountQuery);
  const path = useRouterState({ select: s => s.location.pathname });
  const [language, setLanguage] = useState<DashboardLanguage>('en');
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    try { const saved = localStorage.getItem('fursa-language'); if (saved === 'fa' || saved === 'ps' || saved === 'en') setLanguage(saved); } catch { /* Storage can be unavailable. */ }
    return () => { document.documentElement.dir = 'ltr'; document.documentElement.lang = 'en'; };
  }, []);
  useEffect(() => { document.documentElement.dir = languageDirection(language); document.documentElement.lang = language; }, [language]);
  useEffect(() => { setAccountOpen(false); setNotifications(false); }, [path]);
  useEffect(() => {
    function dismiss(event: KeyboardEvent) { if (event.key === 'Escape') { setAccountOpen(false); setNotifications(false); } }
    function outside(event: PointerEvent) { if (event.target instanceof Element && !event.target.closest('.ds-popover-anchor')) { setAccountOpen(false); setNotifications(false); } }
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', outside);
    return () => { document.removeEventListener('keydown', dismiss); document.removeEventListener('pointerdown', outside); };
  }, []);
  function chooseLanguage(value: DashboardLanguage) { setLanguage(value); try { localStorage.setItem('fursa-language', value); } catch { /* Keep the session preference. */ } }
  const menu = account.role === 'worker' ? workerMenu : account.role === 'employer' ? employerMenu : adminMenu;
  const firstName = account.displayName?.trim().split(/\s+/)[0] || 'Account';
  const profileTo = account.role === 'worker' ? '/worker/profile' : account.role === 'employer' ? '/employer/organization' : '/dashboard';
  const group = account.role === 'worker' ? workerMenu.find(item => menuIsActive(path, item.matches))?.label : null;
  return <div className="ds-shell">
    <header className="ds-topbar">
      <Link to={account.role === 'worker' ? '/worker' : account.role === 'employer' ? '/employer' : '/dashboard'} className="ds-logo" aria-label="Fursa home"><span className="ds-logo-grid" aria-hidden="true"><i/><i/><i/><i/></span>fursa.</Link>
      <div className="ds-top-actions">
        <div className="ds-languages" role="group" aria-label="Language direction">
          {([['en', 'English'], ['fa', 'دری'], ['ps', 'پښتو']] as const).map(([value, label]) => <Button key={value} variant="ghost" aria-pressed={language === value} onClick={() => chooseLanguage(value)}>{label}</Button>)}
        </div>
        <div className="ds-popover-anchor">
          <Button variant="ghost" size="icon" aria-label="Notifications" title="Notifications" aria-expanded={notifications} onClick={() => { setNotifications(!notifications); setAccountOpen(false); }}><Bell/></Button>
          {notifications && <div className="ds-popover"><div className="flex items-center justify-between gap-4"><h2>Notifications</h2><Button variant="ghost" size="icon" aria-label="Close notifications" onClick={() => setNotifications(false)}><X/></Button></div><p className="section-copy">Updates appear in your workspace.</p><Button asChild variant="outline"><Link to={account.role === 'worker' ? '/worker/work' : account.role === 'employer' ? '/employer/submissions' : '/admin/organizations'}>View updates</Link></Button></div>}
        </div>
        <div className="ds-popover-anchor">
          <Button variant="ghost" className="ds-account" aria-expanded={accountOpen} aria-label="Account menu" onClick={() => { setAccountOpen(!accountOpen); setNotifications(false); }}><span className="ds-avatar">{firstName.charAt(0).toUpperCase()}</span><span className="ds-account-copy"><strong>{firstName}</strong><small>Private profile</small></span><ChevronDown size={16}/></Button>
          {accountOpen && <div className="ds-popover ds-account-menu"><Button variant="ghost" asChild><Link to={profileTo}><ShieldCheck/>Profile & privacy</Link></Button><Button variant="ghost" onClick={() => { setHelp(true); setAccountOpen(false); }}><HelpCircle/>Help</Button><SignOutButton/></div>}
        </div>
      </div>
    </header>
    <div className="ds-body">
      <aside className="ds-sidebar"><p className="ds-workspace-label">{account.role === 'worker' ? 'Your workspace' : account.role === 'employer' ? 'Organization workspace' : 'DCF administration'}</p><nav aria-label="Workspace navigation">{menu.map(item => <Button variant="ghost" asChild key={item.to}><Link to={item.to} className={menuIsActive(path, item.matches) ? 'ds-nav-active' : ''} aria-current={menuIsActive(path, item.matches) ? 'page' : undefined}><item.icon/>{item.label}</Link></Button>)}</nav><div className="ds-sidebar-footer"><Button variant="ghost" asChild><Link to={profileTo}><ShieldCheck/>Profile & privacy</Link></Button><Button variant="ghost" onClick={() => setHelp(true)}><HelpCircle/>Help</Button><SignOutButton/></div></aside>
      <main className="ds-main">
        {group === 'Skill Passport' && <nav className="ds-subtabs" aria-label="Skill Passport sections"><Button variant="ghost" asChild><Link to="/worker/credentials" activeProps={{className:'ds-nav-active'}}>Skill Passport</Link></Button><Button variant="ghost" asChild><Link to="/worker/verification" activeProps={{className:'ds-nav-active'}}>Verification</Link></Button></nav>}
        {group === 'Opportunities' && <nav className="ds-subtabs" aria-label="Opportunity sections"><Button variant="ghost" asChild><Link to="/worker/opportunities" activeProps={{className:'ds-nav-active'}}>Opportunities</Link></Button><Button variant="ghost" asChild><Link to="/worker/work" activeProps={{className:'ds-nav-active'}}>My Work</Link></Button></nav>}
        {children}
        <div className="ds-footer-wrap">
          <footer className="ds-footer" aria-label="Workspace footer">
            <div className="ds-footer-brand">
              <Link to={account.role === 'worker' ? '/worker' : account.role === 'employer' ? '/employer' : '/dashboard'} className="ds-footer-logo" aria-label="Fursa home">
                <svg width="14" height="14" viewBox="0 0 26 26" aria-hidden="true">
                  <rect width="11" height="11" rx="3" fill="var(--fz-forest)" />
                  <rect x="14" width="11" height="11" rx="3" fill="var(--ds-logo-light)" />
                  <rect y="14" width="11" height="11" rx="3" fill="var(--fz-forest)" />
                  <rect x="14" y="14" width="11" height="11" rx="3" fill="var(--fz-forest)" />
                </svg>
                <span>fursa.</span>
              </Link>
              <span aria-hidden="true">·</span>
              <span>
                An initiative by{' '}
                <a href="https://digitalcitizenfund.org/" target="_blank" rel="noopener noreferrer" className="ds-footer-dcf">
                  Digital Citizen Fund
                </a>{' '}
                · © 2026
              </span>
            </div>
            <nav className="ds-footer-nav" aria-label="Footer links">
              <Link to="/about">About</Link>
              <Link to={profileTo}>Privacy</Link>
              <button type="button" onClick={() => setHelp(true)}>Help</button>
            </nav>
          </footer>
        </div>
      </main>
    </div>
    <nav className="ds-bottom-nav" aria-label="Mobile workspace navigation">{menu.map(item => <Button variant="ghost" asChild key={item.to}><Link to={item.to} className={menuIsActive(path, item.matches) ? 'ds-nav-active' : ''} aria-current={menuIsActive(path, item.matches) ? 'page' : undefined}><item.icon/><span>{item.label}</span></Link></Button>)}</nav>
    <Dialog open={help} onOpenChange={setHelp}><DialogContent className="ds-help"><DialogTitle>Fursa help</DialogTitle><DialogDescription>Contact your <a href="https://digitalcitizenfund.org/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 text-primary">Digital Citizen Fund</a> partner for account, verification or project support.</DialogDescription><p>Your personal details stay private. Never share your password or wallet recovery phrase.</p><Button asChild variant="outline"><Link to="/about">About Fursa</Link></Button></DialogContent></Dialog>
  </div>;
}
