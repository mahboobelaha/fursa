import { useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function SignOutButton() {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await cache.cancelQueries();
      cache.clear();
      const result = await supabase.auth.signOut();
      if (result.error) throw result.error;
      cache.clear();
      await navigate({ to: "/auth", replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign out. Please try again.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2 shrink-0">
      <Button variant="outline" size="sm" disabled={busy} onClick={signOut}>
        {busy ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <LogOut />}
        {busy ? "Signing out…" : "Sign out"}
      </Button>
      {error && <p role="alert" className="text-sm text-destructive max-w-64 break-words">{error}</p>}
    </div>
  );
}