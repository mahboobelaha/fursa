import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "./site-header";

export function SiteFooter() {
  return (
    <footer className="border-t border-border py-8">
      <div className="page-width flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Brand />
          <p className="text-xs text-muted-foreground mt-2">
            A world of ability. A future of opportunity.
          </p>
        </div>
        <div className="flex flex-wrap gap-6 text-xs text-muted-foreground">
          <Link to="/about">About Fursa</Link>
          <Link to="/partners" className="flex items-center gap-1">
            Partner with us <ArrowUpRight size={13} />
          </Link>
          <span>© {new Date().getUTCFullYear()} Fursa</span>
        </div>
      </div>
    </footer>
  );
}
