import { ShieldCheck, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ORGANIZATION_STATUS, type OrganizationStatus } from "@/lib/employer-rules";
export function OrganizationStatusBadge({ status }: { status: string | undefined }) {
  const key =
    status && status in ORGANIZATION_STATUS ? (status as OrganizationStatus) : "not_submitted";
  return (
    <Badge variant={key === "verified" ? "default" : "secondary"} className="gap-1.5">
      {key === "verified" ? <ShieldCheck size={14} /> : <Clock size={14} />}
      {ORGANIZATION_STATUS[key]}
    </Badge>
  );
}
