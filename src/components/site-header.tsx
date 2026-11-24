import { Link } from "@tanstack/react-router";
import { Menu, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/components/auth-provider";

export function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Fursa home">
      <span className="brand-symbol" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="wordmark">
        fursa<span className="text-primary">.</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { user } = useAccount();
  return (
    <header className="site-header bg-background relative z-20">
      <div className="page-width flex h-full items-center justify-between gap-4">
        <Brand />
        <nav aria-label="Main navigation" className="desktop-nav flex items-center gap-8">
          <Link to="/pathways" className="nav-link">
            How it works
          </Link>
          <Link to="/pathways" className="nav-link">
            Our pathways
          </Link>
          <Link to="/partners" className="nav-link">
            For organizations
          </Link>
          <Link to="/about" className="nav-link">
            About Fursa
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <Button variant="ghost" asChild>
            <Link to={user ? "/dashboard" : "/auth"}>{user ? "My dashboard" : "Sign in"}</Link>
          </Button>
          {!user && (
            <Button asChild className="header-join">
              <Link to="/auth" search={{ mode: "signup", role: "worker" }}>
                Join Fursa <ArrowUpRight />
              </Link>
            </Button>
          )}
          <Button
            className="mobile-nav"
            variant="ghost"
            size="icon"
            aria-label="Open navigation"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Menu />
          </Button>
        </div>
      </div>
      {open && (
        <nav
          aria-label="Mobile navigation"
          className="absolute top-full w-full border-b border-border bg-background p-5 flex flex-col gap-5 md:hidden"
        >
          <Link to="/pathways" onClick={() => setOpen(false)}>
            How it works & pathways
          </Link>
          <Link to="/partners" onClick={() => setOpen(false)}>
            For organizations
          </Link>
          <Link to="/about" onClick={() => setOpen(false)}>
            About Fursa
          </Link>
        </nav>
      )}
    </header>
  );
}
