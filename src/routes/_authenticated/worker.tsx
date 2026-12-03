import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { accountQuery } from "@/lib/account-query";
import { workerProfileQuery } from "@/lib/worker-query";
import { SignOutButton } from "@/components/sign-out-button";

export const NAV = [
  { to: "/worker", label: "Home", exact: true },
  { to: "/worker/$section", section: "pathway", label: "My Pathway" },
  { to: "/worker/training", label: "Training" },
  { to: "/worker/credentials", label: "Skill Passport" },
  { to: "/worker/opportunities", label: "Opportunities" },
  { to: "/worker/work", label: "My Work" },
  { to: "/worker/earnings", label: "Earnings" },
  { to: "/worker/verification", label: "Verification" },
  { to: "/worker/profile", label: "Profile" },
] as const;

export const Route = createFileRoute("/_authenticated/worker")({
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery);
    if (account.role !== "worker") throw redirect({ to: "/dashboard" });
    const profile = await context.queryClient.ensureQueryData(workerProfileQuery);
    if (!profile?.onboarding_completed) throw redirect({ to: "/onboarding" });
  },
  component: WorkerLayout,
});

function WorkerLayout() {
  return (
    <div className="page-width py-8">
      <div className="flex flex-wrap items-start gap-3 border-b border-border pb-3">
      <nav aria-label="Worker" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
        {NAV.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            params={"section" in item ? { section: item.section } : {}}
            activeOptions={{ exact: "exact" in item }}
            className="whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
            activeProps={{ className: "bg-secondary text-foreground font-medium" }}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <SignOutButton />
      </div>
      <Outlet />
    </div>
  );
}
