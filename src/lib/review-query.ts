import { queryOptions } from "@tanstack/react-query";
import { getEmployerDashboard, getSubmissionForReview } from "./review.functions";
export const employerDashboardQuery = queryOptions({ queryKey: ["employer-dashboard"], queryFn: () => getEmployerDashboard() });
export const submissionReviewQuery = (id: string) => queryOptions({ queryKey: ["submission-review", id], queryFn: () => getSubmissionForReview({ data: { id } }) });
