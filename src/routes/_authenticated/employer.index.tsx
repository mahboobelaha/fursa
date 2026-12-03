import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus, ArrowRight } from "lucide-react";
import { employerDashboardQuery } from "@/lib/review-query";
import { organizationQuery } from "@/lib/employer-query";
import { EmployerDashboard } from "@/components/employer-dashboard";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/metadata";
import { DashboardPattern } from "@/components/dashboard-pattern";
export const Route = createFileRoute("/_authenticated/employer/")({
  head: () =>
    pageHead(
      "Organization home",
      "Manage Fursa projects, participating workers, reviews and Lightning payment readiness.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(employerDashboardQuery),
  component: EmployerHome,
});
function EmployerHome() {
  const { data } = useSuspenseQuery(organizationQuery);
  return (
    <div className="py-9 space-y-8">
      <header className="ds-hero">
        <DashboardPattern />
        <div>
          <p className="eyebrow">Home</p>
          <h1>Welcome back.<span>Work that opens doors.</span></h1>
          <p className="ds-hero-copy">Connect verified ability with meaningful work. Manage your projects, submissions and participating workers.</p>
        </div>
        <Button asChild className="ds-continue">
          <Link to="/employer/projects/new">
            <Plus />
            Create Project
          </Link>
        </Button>
      </header>
      {data.verification?.verification_status !== "verified" && (
        <div className="border-l-2 border-primary bg-secondary px-5 py-4 flex flex-wrap gap-4 justify-between items-center">
          <p className="text-sm">
            Prepare project drafts now. DCF approval is required to publish or engage workers.
          </p>
          <Button asChild variant="outline">
            <Link to="/employer/organization">
              {data.organization ? "View organization" : "Complete organization"}
              <ArrowRight />
            </Link>
          </Button>
        </div>
      )}
      <EmployerDashboard />
    </div>
  );
}
