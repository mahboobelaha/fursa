import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { LockKeyhole, Eye, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { workerProfileQuery } from "@/lib/worker-query";
import { employerDisplayName } from "@/lib/worker-options";
import { pageHead } from "@/lib/metadata";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/worker/profile")({
  head: () => pageHead("Your profile", "Your private Fursa worker profile."),
  component: Profile,
});

function Profile() {
  const { data: p } = useSuspenseQuery(workerProfileQuery);
  const navigate = useNavigate();
  const cache = useQueryClient();
  if (!p) return null;
  async function signOut() {
    await cache.cancelQueries();
    cache.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  const yes = (b: boolean) => (b ? "Yes" : "No");
  const groups: [string, [string, string][]][] = [
    ["Basic information", [["Name", `${p.first_name} ${p.last_name}`], ["Country", p.country], ["City / region", p.city_region ?? ""], ["Preferred language", p.preferred_language], ["Other languages", p.other_languages.join(", ")], ["Time zone", p.timezone]]],
    ["Education", [["Level", p.education_level], ["Field", p.field_of_study], ["School", p.school ?? ""], ["Status", p.graduation_status], ["Certifications", p.certifications ?? ""]]],
    ["Background & skills", [["Areas", p.experience_areas.join(", ")], ["Experience", p.experience_description ?? ""], ["Skills", p.skills.join(", ")], ["Work interests", p.work_interests.join(", ")]]],
    ["Availability", [["Weekly hours", p.weekly_hours], ["Reliable internet", yes(p.has_internet)], ["Laptop / computer", yes(p.has_computer)], ["Smartphone", yes(p.has_smartphone)]]],
  ];
  return (
    <div className="py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Profile</p>
          <h1 className="section-title mt-3">Your private profile</h1>
        </div>
        <div className="flex gap-2"><Button variant="outline" onClick={signOut}><LogOut />Sign out</Button><Button asChild><Link to="/onboarding">Edit Profile</Link></Button></div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg bg-secondary p-5 flex gap-3">
          <Eye className="text-primary shrink-0" size={20} />
          <div>
            <p className="text-sm font-semibold">Employers will see: {employerDisplayName(p)}</p>
            <p className="text-xs text-muted-foreground mt-1">Only your first name and verified skills. You'll be able to choose a professional name later.</p>
          </div>
        </div>
        <div className="rounded-lg border border-border p-5 flex gap-3">
          <LockKeyhole className="text-primary shrink-0" size={20} />
          <p className="text-xs text-muted-foreground">Your last name, contact details, exact location and other personal details stay private.</p>
        </div>
      </div>
      {groups.map(([title, rows]) => (
        <section key={title} className="rounded-lg border border-border p-6">
          <h2 className="font-semibold">{title}</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[10rem_1fr] gap-3"><dt className="text-muted-foreground">{k}</dt><dd>{v || "Not available"}</dd></div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
