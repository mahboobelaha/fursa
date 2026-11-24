import { queryOptions } from "@tanstack/react-query";
import { getMyVerification, listVerificationQueue } from "./verification.functions";
export const myVerificationQuery = queryOptions({ queryKey: ["my-verification"], queryFn: () => getMyVerification() });
export const verificationQueueQuery = queryOptions({ queryKey: ["verification-queue"], queryFn: () => listVerificationQueue() });
export const STATUS_TEXT = {
  not_submitted: "Not submitted",
  pending: "Pending review",
  verified: "Verified",
  needs_more_info: "Needs more information",
  rejected: "Not approved",
} as const;
