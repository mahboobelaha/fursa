import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Send, Save } from "lucide-react";
import { organizationQuery } from "@/lib/employer-query";
import { saveOrganization, submitOrganization } from "@/lib/employer.functions";
import { organizationDraftSchema } from "@/lib/employer-rules";
import { OrganizationStatusBadge } from "@/components/employer/organization-status";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
export const Route = createFileRoute("/_authenticated/employer/organization")({
  head: () =>
    pageHead(
      "My organization",
      "Your Fursa organization profile and Digital Citizen Fund verification.",
    ),
  component: OrganizationPage,
});
function OrganizationPage() {
  const { data } = useSuspenseQuery(organizationQuery);
  const [form, setForm] = useState({
    organization_name: data.organization?.organization_name ?? "",
    organization_type: data.organization?.organization_type ?? "",
    website: data.organization?.website ?? "",
    contact_person: data.organization?.contact_person ?? "",
    business_email: data.organization?.business_email ?? "",
    country: data.organization?.country ?? "",
    description: data.organization?.description ?? "",
    work_types: data.organization?.work_types.join(", ") ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = useServerFn(saveOrganization);
  const submit = useServerFn(submitOrganization);
  const qc = useQueryClient();
  const status = data.verification?.verification_status ?? "not_submitted";
  const locked = ["verified", "pending", "suspended", "revoked"].includes(status);
  async function act(send: boolean) {
    setBusy(true);
    setError("");
    try {
      const parsed = organizationDraftSchema.safeParse({
        ...form,
        work_types: form.work_types
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Please check your organization details.");
        return;
      }
      await save({ data: parsed.data });
      if (send) await submit();
      await qc.invalidateQueries({ queryKey: organizationQuery.queryKey });
      toast.success(send ? "Organization submitted to DCF." : "Organization saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="py-9 max-w-3xl space-y-7">
      <header>
        <p className="eyebrow">My Organization</p>
        <h1 className="section-title mt-2">A trusted partnership.</h1>
      </header>
      <OrganizationStatusBadge status={status} />
      {["suspended", "revoked"].includes(status) && <p className="text-sm text-muted-foreground">DCF review is required before new projects or assignments can be created. Existing compensation and payment records remain unchanged.</p>}
      {data.verification?.feedback && (
        <p className="border-l-2 border-primary bg-secondary p-4 text-sm">
          DCF feedback: {data.verification.feedback}
        </p>
      )}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void act(false);
        }}
        className="space-y-5"
      >
        <fieldset disabled={locked || busy} className="grid gap-5 sm:grid-cols-2">
          {(
            [
              ["organization_name", "Organization name"],
              ["organization_type", "Organization type"],
              ["website", "Website (optional)"],
              ["contact_person", "Contact person"],
              ["business_email", "Business email"],
              ["country", "Country"],
              ["work_types", "Types of work (comma-separated)"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className={key === "work_types" ? "sm:col-span-2" : ""}>
              <label htmlFor={key} className="text-sm font-medium">
                {label}
              </label>
              <Input
                id={key}
                className="mt-2"
                type={key === "business_email" ? "email" : "text"}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </div>
          ))}
          <div className="sm:col-span-2">
            <label htmlFor="description" className="text-sm font-medium">
              Organization description
            </label>
            <Textarea
              id="description"
              className="mt-2"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {!locked && (
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="outline" disabled={busy}>
              <Save />
              Save profile
            </Button>
            <Button type="button" disabled={busy} onClick={() => void act(true)}>
              <Send />
              Submit to DCF
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
