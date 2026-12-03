import { useId } from 'react';
export function DashboardPattern() {
  const id = useId();
  return <svg className="ds-pattern" aria-hidden="true"><defs><pattern id={id} width="96" height="96" patternUnits="userSpaceOnUse"><path d="M48,8 L60,36 L88,48 L60,60 L48,88 L36,60 L8,48 L36,36Z M20,20 L76,20 L76,76 L20,76Z" stroke="currentColor" strokeWidth="1.2" fill="none"/></pattern></defs><rect width="100%" height="100%" fill={`url(#${id})`}/></svg>;
}
