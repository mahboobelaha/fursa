import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { accountQuery } from "@/lib/account-query";
import { workerProfileQuery } from "@/lib/worker-query";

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
  return <Outlet />;
}
