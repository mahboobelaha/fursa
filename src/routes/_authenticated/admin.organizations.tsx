import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, ExternalLink, ArrowRight } from "lucide-react";
import { accountQuery } from "@/lib/account-query";
import { organizationsAdminQuery } from "@/lib/employer-query";
import { ORGANIZATION_STATUS } from "@/lib/employer-rules";
import { organizationWebsite } from "@/lib/admin-organization-rules";
import { OrganizationStatusBadge } from "@/components/employer/organization-status";
import { AdminOrganizationSummary } from "@/components/employer/admin-organization-summary";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/admin/organizations")({
  head: () => pageHead("DCF organizations & employers", "DCF organization directory, employer verification decisions and paid project oversight."),
  loader: async ({ context }) => {
    const account = await context.queryClient.ensureQueryData(accountQuery);
    if (account.role !== "admin") throw redirect({ to: "/dashboard" });
    await context.queryClient.ensureQueryData(organizationsAdminQuery);
  },
  component: Organizations,
});
function Organizations() {
  const { data } = useSuspenseQuery(organizationsAdminQuery);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);
  const filtered = data.filter((org) =>
    (status === "all" || (org.verification?.verification_status ?? "not_submitted") === status) &&
    [org.organization_name, org.organization_type, org.country, org.website].join(" ").toLowerCase().includes(search.trim().toLowerCase()),
  ).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const visible = filtered.slice(page * 20, (page + 1) * 20);
  return <main className="page-width py-10 space-y-8">
    <Link to="/dashboard" className="text-sm text-muted-foreground">← Admin dashboard</Link>
    <header><p className="eyebrow">Digital Citizen Fund · Admin</p><h1 className="section-title mt-2">Organizations & employers</h1></header>
    <AdminOrganizationSummary organizations={data} />
    <section className="space-y-5" aria-label="Organization directory">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1"><Search size={18} className="absolute left-3 top-3 text-muted-foreground" /><Input aria-label="Search organizations" value={search} placeholder="Search organizations, countries or websites" className="pl-10" onChange={(e) => { setSearch(e.target.value); setPage(0); }} /></div>
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(0); }}>
          <SelectTrigger className="w-full sm:w-64" aria-label="Filter verification status"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All verification statuses</SelectItem>{Object.entries(ORGANIZATION_STATUS).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="border-y border-border">
        <Table>
          <TableHeader><TableRow>{["Organization", "Type", "Country", "Website", "Registered", "Verification", "Published projects", "Active assignments", ""].map((label) => <TableHead key={label} className="whitespace-nowrap">{label}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{visible.map((org) => {
            const website = organizationWebsite(org.website);
            return <TableRow key={org.employer_id}>
              <TableCell className="min-w-44 max-w-64 break-words font-medium"><Link className="text-primary underline-offset-4 hover:underline" to="/admin/organizations/$id" params={{ id: org.employer_id }}>{org.organization_name}</Link></TableCell>
              <TableCell className="min-w-32">{org.organization_type}</TableCell><TableCell>{org.country}</TableCell>
              <TableCell>{website ? <Button variant="ghost" size="icon" asChild><a href={website} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${org.organization_name} website`} title={org.website}><ExternalLink size={16} /></a></Button> : "Not available"}</TableCell>
              <TableCell className="whitespace-nowrap">{new Date(org.created_at).toLocaleDateString("en-GB")}</TableCell>
              <TableCell><OrganizationStatusBadge status={org.verification?.verification_status} /></TableCell>
              <TableCell className="tabular-nums">{org.publishedProjects}</TableCell><TableCell className="tabular-nums">{org.activeAssignments}</TableCell>
              <TableCell><Button variant="ghost" size="icon" asChild><Link to="/admin/organizations/$id" params={{ id: org.employer_id }} aria-label={`Review ${org.organization_name}`} title="Review organization"><ArrowRight size={18} /></Link></Button></TableCell>
            </TableRow>;
          })}</TableBody>
        </Table>
        {!visible.length && <p className="py-12 text-center text-sm text-muted-foreground">{data.length ? "No organizations match your search or filters." : "No organization profiles have been registered yet."}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>{filtered.length} organization{filtered.length === 1 ? "" : "s"}</p>
        {filtered.length > 20 && <div className="flex items-center gap-3"><Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page + 1} of {Math.ceil(filtered.length / 20)}</span><Button variant="outline" disabled={(page + 1) * 20 >= filtered.length} onClick={() => setPage(page + 1)}>Next</Button></div>}
      </div>
    </section>
  </main>;
}
