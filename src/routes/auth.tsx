import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { zodValidator } from "@tanstack/zod-adapter";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/metadata";
import { signupRole } from "@/lib/roles";

export const Route = createFileRoute("/auth")({
  validateSearch: zodValidator(
    z.object({
      mode: z.enum(["signin", "signup", "forgot"]).optional(),
      role: z.enum(["worker", "employer"]).optional(),
    }),
  ),
  head: () =>
    pageHead(
      "Join your next chapter",
      "Create your private Fursa account or sign in to your worker or organization workspace.",
    ),
  component: Auth,
});

function Auth() {
  const { mode = "signin", role = "worker" } = Route.useSearch();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const signup = mode === "signup";
  const forgot = mode === "forgot";
  async function switchMode(next: "signin" | "signup" | "forgot") {
    setError("");
    setSuccess("");
    await navigate({ to: "/auth", search: { mode: next, role } });
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      if (forgot) {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (result.error) throw result.error;
        setSuccess("If an account exists for this email, you’ll receive a password reset link.");
      } else if (signup) {
        const result = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: name.trim(), account_type: signupRole(role) },
          },
        });
        if (result.error) throw result.error;
        if (result.data.session) await navigate({ to: "/dashboard" });
        else setSuccess("Check your email to confirm your account. Then return here to sign in.");
      } else {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
        await navigate({ to: "/dashboard" });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-layout fz-page">
      <aside className="auth-aside">
        <p className="eyebrow">Your next chapter</p>
        <h2 className="section-title mt-6 max-w-sm">
          A world of ability.
          <br />A future of opportunity.
        </h2>
        <p className="section-copy mt-5 max-w-sm">
          Whether you’re building your professional future or looking for exceptional talent, you’re
          in the right place.
        </p>
        <div className="flex gap-3 mt-14 items-start">
          <ShieldCheck className="text-primary" size={24} />
          <div>
            <h3 className="text-sm font-bold">Private identity. Verified ability.</h3>
            <p className="section-copy text-xs mt-2">
              Your potential is public.
              <br />
              Your personal information isn’t.
            </p>
          </div>
        </div>
      </aside>
      <div className="auth-panel">
        <p className="eyebrow">Fursa</p>
        <h1 className="section-title mt-4">
          {forgot ? "Reset your password." : signup ? "Your first step forward." : "Welcome back."}
        </h1>
        <p className="section-copy mt-3">
          {forgot
            ? "We’ll send a secure link to your email."
            : signup
              ? "Create your account and become part of Fursa."
              : "Sign in to continue your journey."}
        </p>
        {signup && (
          <div className="grid grid-cols-2 gap-3 mt-7" aria-label="Account type">
            {(["worker", "employer"] as const).map((r) => (
              <Button
                key={r}
                variant={role === r ? "secondary" : "outline"}
                className="h-14"
                onClick={() => {
                  setSuccess("");
                  void navigate({ to: "/auth", search: { mode, role: r } });
                }}
              >
                {r === "worker" ? <BriefcaseBusiness /> : <Building2 />}
                {r === "worker" ? "Worker" : "Organization"}
              </Button>
            ))}
          </div>
        )}
        {success ? (
          <div className="mt-8 border border-border p-6 rounded-md">
            <CheckCircle2 className="text-primary mb-4" />
            <p className="section-copy" role="status">
              {success}
            </p>
            <Button className="mt-5" onClick={() => switchMode("signin")}>
              Return to sign in
            </Button>
          </div>
        ) : (
          <form className="mt-7 space-y-5" onSubmit={submit}>
            {signup && (
              <div>
                <label className="form-label" htmlFor="display-name">
                  Display name
                </label>
                <Input
                  id="display-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={80}
                  autoComplete="nickname"
                  placeholder="How you’d like to be known"
                />
              </div>
            )}
            <div>
              <label className="form-label" htmlFor="email">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </div>
            {!forgot && (
              <div>
                <div className="flex justify-between">
                  <label className="form-label" htmlFor="password">
                    Password
                  </label>
                  {!signup && (
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto p-0 mb-2 text-xs"
                      onClick={() => switchMode("forgot")}
                    >
                      Forgot password?
                    </Button>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={visible ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={signup ? 8 : 1}
                    autoComplete={signup ? "new-password" : "current-password"}
                    className="pr-11"
                    placeholder={signup ? "At least 8 characters" : "Your password"}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0"
                    onClick={() => setVisible(!visible)}
                    aria-label={visible ? "Hide password" : "Show password"}
                  >
                    {visible ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
              </div>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button className="w-full h-11" type="submit" disabled={busy}>
              {busy
                ? "Please wait…"
                : forgot
                  ? "Send reset link"
                  : signup
                    ? "Create account"
                    : "Sign in"}
              <ArrowUpRight />
            </Button>
          </form>
        )}
        <p className="text-xs text-muted-foreground text-center mt-7">
          {signup ? "Already part of Fursa?" : "New to Fursa?"}{" "}
          <Button
            variant="link"
            className="h-auto p-0 text-xs"
            onClick={() => switchMode(signup ? "signin" : "signup")}
          >
            {signup ? "Sign in" : "Create an account"}
          </Button>
        </p>
        <div className="mt-8 pt-6 border-t border-border flex items-center gap-2 justify-center text-xs text-muted-foreground">
          <ShieldCheck size={14} />
          <Link to="/about">Your privacy is part of our foundation.</Link>
        </div>
      </div>
    </main>
  );
}
