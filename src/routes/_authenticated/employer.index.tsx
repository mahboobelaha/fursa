import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus, ArrowRight } from "lucide-react";
import { employerDashboardQuery } from "@/lib/review-query";
import { organizationQuery } from "@/lib/employer-query";
import { EmployerDashboard } from "@/components/employer-dashboard";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/metadata";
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
      <header className="flex flex-wrap justify-between gap-4 items-end">
        <div>
          <p className="eyebrow">Home</p>
          <h1 className="section-title mt-2">Work that opens doors.</h1>
        </div>
        <Button asChild>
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
