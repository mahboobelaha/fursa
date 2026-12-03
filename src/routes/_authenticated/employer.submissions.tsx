import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { employerDashboardQuery } from "@/lib/review-query";
import { organizationQuery } from "@/lib/employer-query";
import { SubmissionList } from "@/components/employer/submission-list";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/_authenticated/employer/submissions")({
  head: () =>
    pageHead(
      "Worker submissions",
      "Review, revise and approve Fursa project work from qualified workers.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(employerDashboardQuery),
  component: Submissions,
});
function Submissions() {
  const { data } = useSuspenseQuery(employerDashboardQuery);
  const { data: org } = useSuspenseQuery(organizationQuery);
  const [filter, setFilter] = useState("submitted");
  return (
    <div className="py-9 space-y-7">
      <h1 className="section-title">Submissions</h1>
      {org.verification?.verification_status !== "verified" ? (
        <p className="text-sm text-muted-foreground">
          DCF approval is required to review work.{" "}
          <Link to="/employer/organization" className="text-primary underline">
            View organization
          </Link>
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Submission status">
            {[
              ["submitted", "Awaiting review"],
              ["revision_requested", "Revisions"],
              ["approved", "Approved"],
              ["all", "All assignments"],
            ].map(([key, label]) => (
              <Button
                key={key}
                variant={filter === key ? "default" : "outline"}
                aria-pressed={filter === key}
                onClick={() => setFilter(key ?? "all")}
              >
                {label}
              </Button>
            ))}
          </div>
          <SubmissionList
            items={data.items.filter(
              (i) =>
                filter === "all" ||
                i.status === filter ||
                (filter === "approved" && i.status === "paid"),
            )}
          />
        </>
      )}
    </div>
  );
}
