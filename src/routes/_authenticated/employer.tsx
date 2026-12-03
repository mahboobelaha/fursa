import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
import { accountQuery } from "@/lib/account-query";
import { organizationQuery } from "@/lib/employer-query";
import { OrganizationStatusBadge } from "@/components/employer/organization-status";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/components/sign-out-button";
export const Route = createFileRoute("/_authenticated/employer")({
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery);
    if (account.role !== "employer") throw redirect({ to: "/dashboard" });
    await context.queryClient.ensureQueryData(organizationQuery);
  },
  component: EmployerLayout,
});
const tabs = [
  ["Home", "/employer"],
  ["My Organization", "/employer/organization"],
  ["Projects", "/employer/projects"],
  ["Talent", "/employer/talent"],
  ["Submissions", "/employer/submissions"],
  ["Payments", "/employer/payments"],
] as const;
function EmployerLayout() {
  const { data } = useSuspenseQuery(organizationQuery);
  return (
    <main className="page-width pb-12">
      <header className="py-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-3 items-center min-w-0">
          <Building2 size={26} className="text-primary shrink-0" />
          <div>
            <p className="eyebrow">Organization workspace</p>
            <p className="text-xl font-semibold break-words mt-1">
              {data.organization?.organization_name || "Your organization"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OrganizationStatusBadge status={data.verification?.verification_status} />
          <SignOutButton />
        </div>
      </header>
      <nav
        aria-label="Employer navigation"
        className="flex gap-1 flex-wrap border-y border-border py-2"
      >
        {tabs.map(([label, to]) => (
          <Button asChild variant="ghost" size="sm" key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === "/employer" }}
              activeProps={{ className: "bg-secondary text-primary" }}
            >
              {label}
            </Link>
          </Button>
        ))}
      </nav>
      <Outlet />
    </main>
  );
}
