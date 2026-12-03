import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { LogOut, Sprout, Building2, ShieldCheck, LockKeyhole, ArrowRight } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { accountQuery } from "@/lib/account-query";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { organizationsAdminQuery } from "@/lib/employer-query";
import { AdminOrganizationSummary } from "@/components/employer/admin-organization-summary";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () =>
    pageHead(
      "Your dashboard",
      "Your private Fursa workspace for the next chapter of your professional future.",
    ),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery);
    if (account.role === "worker") throw redirect({ to: "/worker" });
    if (account.role === "employer") throw redirect({ to: "/employer" });
    if (account.role === "admin") await context.queryClient.ensureQueryData(organizationsAdminQuery);
  },
  component: Dashboard,
});

function Dashboard() {
  const { data } = useSuspenseQuery(accountQuery);
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const role = data.role;
  const content =
    role === "admin"
      ? {
          icon: ShieldCheck,
          name: "Admin / Trusted Partner",
          title: "Building opportunity, together.",
          copy: "Your partner workspace is ready. Participant verification, program management, and progress monitoring will be introduced here.",
        }
      : role === "employer"
        ? {
            icon: Building2,
            name: "Employer / Organization",
            title: "A new world of talent.",
            copy: "Welcome to your organization workspace. Opportunities, qualified talent, and project collaboration will be introduced here.",
          }
        : {
            icon: Sprout,
            name: "Worker",
            title: "Your future starts with you.",
            copy: "Welcome to your private workspace. Your learning pathway, verified skills, and work opportunities will grow here.",
          };
  async function signOut() {
    setBusy(true);
    await cache.cancelQueries();
    cache.clear();
    const result = await supabase.auth.signOut();
    if (result.error) {
      setError(result.error.message);
      setBusy(false);
      return;
    }
    await navigate({ to: "/auth", replace: true });
  }
  return (
    <main className="page-width py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <p className="eyebrow">{role ? content.name : "Account access"}</p>
        <Button variant="outline" onClick={signOut} disabled={busy}>
          <LogOut />
          {busy ? "Signing out…" : "Sign out"}
        </Button>
      </div>
      {error && (
        <p className="text-destructive mt-4" role="alert">
          {error}
        </p>
      )}
      {!role ? (
        <div className="py-16">
          <LockKeyhole className="text-primary" size={36} />
          <h1 className="section-title mt-6">Your access needs a quick review.</h1>
          <p className="section-copy mt-4">
            Your account has no assigned role. Please contact your trusted Fursa partner.
          </p>
        </div>
      ) : (
        <>
          <div className="py-12 max-w-2xl">
            <content.icon className="text-primary" size={38} strokeWidth={1.5} />
            <p className="text-sm text-muted-foreground mt-7">
              Welcome{data.displayName ? `, ${data.displayName}` : " to Fursa"}
            </p>
            <h1 className="section-title mt-3">{content.title}</h1>
            <p className="section-copy mt-4">{content.copy}</p>
            {role === "admin" && (
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild><Link to="/admin/verification">Open verification queue</Link></Button>
                <Button variant="outline" asChild><Link to="/admin/training">Training performance</Link></Button>
                <Button variant="outline" asChild><Link to="/admin/work">Project submissions</Link></Button>
                <Button variant="outline" asChild><Link to="/admin/organizations">Organizations & employers</Link></Button>
              </div>
            )}
          </div>
          {role === "admin" && <OrganizationSummary />}
          <div className="border-t border-border py-8 flex items-start gap-4">
            <LockKeyhole size={22} className="text-primary" />
            <div>
              <h2 className="font-semibold text-sm">Private identity. Verified ability.</h2>
              <p className="section-copy text-xs mt-2">
                Your profile is private. Personal information is not shared with employers by
                default.
              </p>
            </div>
          </div>
          <div className="bg-secondary rounded-md p-6 flex items-center gap-4 max-w-2xl">
            <ArrowRight size={20} className="text-primary" />
            <p className="text-sm">
              You’re part of Fursa’s first chapter. More opportunities are on the way.
            </p>
          </div>
        </>
      )}
    </main>
  );
}
function OrganizationSummary() {
  const { data } = useSuspenseQuery(organizationsAdminQuery);
  return <section className="pb-8" aria-label="Organizations summary"><AdminOrganizationSummary organizations={data} /></section>;
}
