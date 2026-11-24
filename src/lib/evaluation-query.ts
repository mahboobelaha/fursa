import { queryOptions } from "@tanstack/react-query";
import { getCheckpoint, getPracticeOverview, getPracticeTask, getTrainingAdmin } from "./evaluation.functions";
export const practiceOverviewQuery = queryOptions({ queryKey: ["practice-overview"], queryFn: () => getPracticeOverview() });
export const practiceTaskQuery = (slug: string) => queryOptions({ queryKey: ["practice-task", slug], queryFn: () => getPracticeTask({ data: { slug } }), staleTime: Infinity });
export const checkpointQuery = (sessionId: string) => queryOptions({ queryKey: ["checkpoint", sessionId], queryFn: () => getCheckpoint({ data: { sessionId } }) });
export const trainingAdminQuery = queryOptions({ queryKey: ["training-admin"], queryFn: () => getTrainingAdmin() });
