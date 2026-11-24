import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ShieldCheck, LockKeyhole, Check } from "lucide-react";
import { pageHead } from "@/lib/metadata";
import { myVerificationQuery, STATUS_TEXT } from "@/lib/verification-query";
import { submitVerification } from "@/lib/verification.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/worker/verification")({
  head: () => pageHead("Verify your profile", "Get verified by a trusted Fursa partner while keeping your personal information private."),
  loader: ({ context }) => context.queryClient.ensureQueryData(myVerificationQuery),
  component: VerificationPage,
});

function VerificationPage() {
  const { data: v } = useSuspenseQuery(myVerificationQuery);
  const submit = useServerFn(submitVerification);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canSubmit = v.status === "not_submitted" || v.status === "needs_more_info" || v.status === "rejected";

  async function onSubmit() {
    setBusy(true);
    setError("");
    try {
      await submit();
      await qc.invalidateQueries({ queryKey: ["my-verification"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="py-10 max-w-2xl space-y-8">
      <header>
        <p className="eyebrow">Verification</p>
        <h1 className="section-title mt-3">Verify your profile</h1>
        <p className="section-copy mt-3">
          Verification helps employers trust that Fursa workers are real, qualified participants while allowing you to keep unnecessary personal information private.
        </p>
      </header>

      <article className="rounded-lg border border-border bg-card p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-primary" size={26} strokeWidth={1.5} />
            <div>
              <p className="text-xs text-muted-foreground">Verification partner</p>
              <p className="font-semibold">{v.organization}</p>
            </div>
          </div>
          <Badge variant={v.status === "verified" ? "default" : "secondary"} className="gap-1">
            {v.status === "verified" && <Check size={12} />}
            {STATUS_TEXT[v.status]}
          </Badge>
        </div>

        <div className="mt-6 text-sm section-copy">
          {v.status === "pending" && <p>{v.organization} will review your profile and confirm your participation.</p>}
          {v.status === "verified" && (
            <p>
              Verified by {v.organization}
              {v.verifiedAt ? ` on ${new Date(v.verifiedAt).toLocaleDateString()}` : ""}. Your training pathway is now open.
            </p>
          )}
          {v.status === "needs_more_info" && <p>{v.organization} needs more information. They may contact you, then you can submit again.</p>}
          {v.status === "rejected" && <p>Your verification was not approved. Please contact {v.organization} if you think this is a mistake.</p>}
          {v.status === "not_submitted" && <p>When you submit, {v.organization} reviews your profile and confirms they know you.</p>}
        </div>

        {canSubmit && (
          <Button className="mt-6" onClick={onSubmit} disabled={busy}>
            {busy ? "Submitting…" : "Submit for Verification"}
          </Button>
        )}
        {error && <p className="text-destructive text-sm mt-3" role="alert">{error}</p>}
      </article>

      <div className="flex items-start gap-3 text-sm">
        <LockKeyhole className="text-primary shrink-0" size={20} />
        <p className="section-copy">
          No passports, ID documents, selfies or biometric data are needed. Employers will only see your first name and “Verified by {v.organization} ✓”.
        </p>
      </div>
    </div>
  );
}
