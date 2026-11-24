import { createFileRoute, notFound } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { pageHead } from "@/lib/metadata";

const SECTIONS: Record<string, { title: string; body: string }> = {
  pathway: { title: "My Pathway", body: "Your recommended pathway — starting with AI Evaluation Specialist — will map each step from verification to paid work." },
};

export const Route = createFileRoute("/_authenticated/worker/$section")({
  loader: ({ params }) => {
    const s = SECTIONS[params.section];
    if (!s) throw notFound();
    return s;
  },
  head: ({ loaderData }) => pageHead(loaderData?.title ?? "Worker", loaderData?.body ?? "Your Fursa worker workspace."),
  component: Section,
});

function Section() {
  const s = Route.useLoaderData();
  return (
    <div className="py-16 max-w-xl">
      <Lock className="text-primary" size={28} strokeWidth={1.5} />
      <h1 className="section-title mt-5">{s.title}</h1>
      <p className="section-copy mt-4">{s.body}</p>
      <p className="text-sm text-muted-foreground mt-6">Coming soon as you progress through your journey.</p>
    </div>
  );
}
