import { queryOptions } from "@tanstack/react-query";
import { getAssignment, getPayoutSettings, getOpportunity, getPassport, listMyWork, listOpportunities, listSubmissionsAdmin } from "./work.functions";
export const passportQuery = queryOptions({ queryKey: ["passport"], queryFn: () => getPassport() });
export const opportunitiesQuery = queryOptions({ queryKey: ["opportunities"], queryFn: () => listOpportunities() });
export const opportunityQuery = (slug: string) => queryOptions({ queryKey: ["opportunity", slug], queryFn: () => getOpportunity({ data: { slug } }) });
export const assignmentQuery = (id: string) => queryOptions({ queryKey: ["assignment", id], queryFn: () => getAssignment({ data: { id } }) });
export const myWorkQuery = queryOptions({ queryKey: ["my-work"], queryFn: () => listMyWork() });
export const submissionsAdminQuery = queryOptions({ queryKey: ["submissions-admin"], queryFn: () => listSubmissionsAdmin() });
export const payoutQuery = queryOptions({ queryKey: ["payout"], queryFn: () => getPayoutSettings() });
