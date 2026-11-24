import { queryOptions } from "@tanstack/react-query";
import { getWorkerProfile } from "./worker.functions";
export const workerProfileQuery = queryOptions({ queryKey: ["worker-profile"], queryFn: () => getWorkerProfile() });
