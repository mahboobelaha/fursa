import { formatBtc } from "@/lib/bitcoin-format";
import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ASSIGNMENT_LABEL,
  PAYMENT_LABEL,
  type AssignmentStatus,
  type PaymentStatus,
} from "@/lib/opportunity-requirements";
export type SubmissionItem = {
  id: string;
  status: AssignmentStatus;
  project: string;
  worker: string;
  payment: number;
  paymentStatus: PaymentStatus | null;
  done: number;
  total: number;
  submittedAt: string | null;
  isDemo: boolean;
};
export function SubmissionList({ items }: { items: SubmissionItem[] }) {
  return items.length ? (
    <div className="divide-y divide-border border-y border-border">
      {items.map((i) => (
        <article key={i.id} className="py-5 flex flex-wrap justify-between gap-4 items-center">
          <div className="space-y-2 min-w-0">
            <p className="font-semibold break-words">{i.project}</p>
            <p className="text-sm text-muted-foreground">
              {i.worker} · {i.done}/{i.total} tasks · {formatBtc(i.payment)}
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">
                {i.status === "approved" && i.paymentStatus !== "paid"
                  ? "Approved – Awaiting Payment"
                  : ASSIGNMENT_LABEL[i.status]}
              </Badge>
              {i.isDemo && <Badge variant="outline">Demonstration</Badge>}
              {i.paymentStatus && <Badge variant="outline">{PAYMENT_LABEL[i.paymentStatus]}</Badge>}
            </div>
          </div>
          <Button variant="outline" asChild>
            <Link to="/employer/review/$id" params={{ id: i.id }}>
              {i.status === "submitted" ? "Review submission" : "View assignment"}
            </Link>
          </Button>
        </article>
      ))}
    </div>
  ) : (
    <p className="py-10 text-sm text-muted-foreground">No assignments in this view yet.</p>
  );
}
