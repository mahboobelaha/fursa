import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead("Reset your password", "Securely set a new password for your private Fursa account."),
  component: ResetPassword,
});
function ResetPassword() {
  const [recovery, setRecovery] = useState(false);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.substring(1));
    const valid = params.get("type") === "recovery";
    const token = params.get("access_token");
    const refresh = params.get("refresh_token");
    if (valid && token && refresh) {
      void supabase.auth
        .setSession({ access_token: token, refresh_token: refresh })
        .then(({ error: sessionError }) => {
          setRecovery(!sessionError);
          setReady(true);
          window.history.replaceState(null, "", "/reset-password");
        });
    } else {
      setReady(true);
    }
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    const result = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (result.error) setError(result.error.message);
    else setDone(true);
  }
  return (
    <main className="auth-panel fz-page">
      <p className="eyebrow">Account security</p>
      <h1 className="section-title mt-4">A fresh start.</h1>
      {!ready ? (
        <p className="section-copy mt-5">Checking your reset link…</p>
      ) : done ? (
        <div className="mt-6">
          <p role="status">Your password has been updated.</p>
          <Button className="mt-5" asChild>
            <Link to="/dashboard">Go to your dashboard</Link>
          </Button>
        </div>
      ) : !recovery ? (
        <div className="mt-6">
          <p className="section-copy">
            This reset link is missing or has expired. Request a new one to continue.
          </p>
          <Button className="mt-5" asChild>
            <Link to="/auth" search={{ mode: "forgot" }}>
              Request a reset link
            </Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-7 space-y-5">
          <div>
            <label className="form-label" htmlFor="new-password">
              New password
            </label>
            <Input
              type="password"
              id="new-password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="confirm-password">
              Confirm new password
            </label>
            <Input
              id="confirm-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "Updating…" : "Update password"}
          </Button>
        </form>
      )}
    </main>
  );
}
