import { createFileRoute } from "@tanstack/react-router";
import { Journey, Pathways } from "@/components/pathway-content";
import { SiteFooter } from "@/components/site-footer";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/pathways")({
  head: () =>
    pageHead(
      "Your path to remote work",
      "Learn, prove your skills, work, and earn. Explore Fursa’s first pathway into human-centered AI work.",
    ),
  component: PathwayPage,
});
function PathwayPage() {
  return (
    <main>
      <div className="page-width pt-12">
        <p className="eyebrow">The Fursa journey</p>
        <h1 className="section-title mt-4">From existing skills to new opportunity.</h1>
        <p className="section-copy mt-4 max-w-2xl">
          Your education, experience, and potential matter. Fursa is building a structured pathway
          from what you already know to the skills modern remote work needs.
        </p>
      </div>
      <Journey />
      <Pathways />
      <SiteFooter />
    </main>
  );
}
