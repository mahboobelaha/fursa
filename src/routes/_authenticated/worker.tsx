import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { accountQuery } from "@/lib/account-query";
import { workerProfileQuery } from "@/lib/worker-query";

export const NAV = [
  { to: "/worker", label: "Home", exact: true },
  { to: "/worker/$section", section: "pathway", label: "My Pathway" },
  { to: "/worker/$section", section: "training", label: "Training" },
  { to: "/worker/$section", section: "credentials", label: "Credentials" },
  { to: "/worker/$section", section: "opportunities", label: "Opportunities" },
  { to: "/worker/$section", section: "work", label: "My Work" },
  { to: "/worker/$section", section: "earnings", label: "Earnings" },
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
      <nav aria-label="Worker" className="flex gap-1 overflow-x-auto border-b border-border pb-3">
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
      <Outlet />
    </div>
  );
}
