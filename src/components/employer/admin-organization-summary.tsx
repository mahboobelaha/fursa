import { Building2, Clock, ShieldCheck, BriefcaseBusiness } from "lucide-react";
import { organizationSummary, type AdminOrganization } from "@/lib/admin-organization-rules";

export function AdminOrganizationSummary({ organizations }: { organizations: AdminOrganization[] }) {
  const summary = organizationSummary(organizations);
  return <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
    {[
      { label: "Registered organizations", value: summary.registered, icon: Building2 },
      { label: "Pending employer verifications", value: summary.pending, icon: Clock },
      { label: "Verified employers", value: summary.verified, icon: ShieldCheck },
      { label: "Active paid projects", value: summary.activePaidProjects, icon: BriefcaseBusiness },
    ].map((item) => <div key={item.label} className="border border-border rounded-md p-4 sm:p-5 bg-card">
      <item.icon className="text-primary mb-3" size={20} />
      <dt className="text-sm text-muted-foreground min-h-10">{item.label}</dt>
      <dd className="text-3xl font-semibold mt-2 tabular-nums">{item.value}</dd>
    </div>)}
  </dl>;
}