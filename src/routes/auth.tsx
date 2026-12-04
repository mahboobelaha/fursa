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
import { FzMark } from "@/components/fz-site";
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

const SHOW_AUTH_PRIVACY_FOOTERS = false;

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
        <Link
          to="/"
          aria-label="Fursa home"
          className="inline-flex items-center gap-2.5 self-start no-underline"
        >
          <FzMark size={24} />
          <span style={{ fontSize: "26px", fontWeight: 600, letterSpacing: "-0.8px" }}>fursa.</span>
        </Link>

        <div className="max-w-md my-auto py-8">
          <h2 className="section-title">
            A world of ability.
            <br />A future of opportunity.
          </h2>
          <p className="section-copy mt-4">
            Whether you’re building your professional future or looking for exceptional talent,
            you’re in the right place.
          </p>
        </div>

        {SHOW_AUTH_PRIVACY_FOOTERS ? (
          <div className="flex gap-3 pt-6 border-t border-[#D3DDD5] items-start max-w-md">
            <ShieldCheck className="text-primary shrink-0 mt-0.5" size={20} strokeWidth={1.8} />
            <div>
              <h3 className="text-sm font-medium text-[#101A15]">
                Private identity. Verified ability.
              </h3>
              <p className="section-copy text-xs mt-1">
                Your potential is public. Your personal information isn’t.
              </p>
            </div>
          </div>
        ) : (
          <div aria-hidden="true" />
        )}
      </aside>

      <div className="auth-panel-wrap">
        <div className="auth-panel">
          <Link
            to="/"
            aria-label="Fursa home"
            className="auth-mobile-brand items-center gap-2.5 no-underline"
          >
            <FzMark size={24} />
            <span style={{ fontSize: "26px", fontWeight: 600, letterSpacing: "-0.8px" }}>
              fursa.
            </span>
          </Link>

          <h1 className="section-title">
            {forgot ? "Reset your password." : signup ? "Your first step forward." : "Welcome back."}
          </h1>
          <p className="section-copy mt-2.5">
            {forgot
              ? "We’ll send a secure link to your email."
              : signup
                ? "Create your account and become part of Fursa."
                : "Sign in to continue your journey."}
          </p>

          {signup && (
            <div className="auth-role-group mt-6" role="group" aria-label="Account type">
              {(["worker", "employer"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  className="auth-role-btn"
                  aria-pressed={role === r}
                  onClick={() => {
                    setSuccess("");
                    void navigate({ to: "/auth", search: { mode, role: r } });
                  }}
                >
                  {r === "worker" ? <BriefcaseBusiness size={16} /> : <Building2 size={16} />}
                  {r === "worker" ? "Worker" : "Organization"}
                </button>
              ))}
            </div>
          )}

          {success ? (
            <div className="mt-7 border border-border bg-white p-6 rounded-xl">
              <CheckCircle2 className="text-primary mb-3" size={22} />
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
                  <div className="flex items-baseline justify-between">
                    <label className="form-label" htmlFor="password">
                      Password
                    </label>
                    {!signup && (
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs text-muted-foreground hover:text-primary"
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
                      className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 text-muted-foreground hover:text-foreground"
                      onClick={() => setVisible(!visible)}
                      aria-label={visible ? "Hide password" : "Show password"}
                    >
                      {visible ? <EyeOff size={17} /> : <Eye size={17} />}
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
                <ArrowUpRight size={17} />
              </Button>
            </form>
          )}

          <p className="text-sm text-muted-foreground text-center mt-6">
            {signup ? "Already part of Fursa?" : "New to Fursa?"}{" "}
            <Button
              variant="link"
              className="h-auto p-0 text-sm font-medium"
              onClick={() => switchMode(signup ? "signin" : "signup")}
            >
              {signup ? "Sign in" : "Create an account"}
            </Button>
          </p>
          {SHOW_AUTH_PRIVACY_FOOTERS && (
            <div className="mt-7 pt-5 border-t border-border flex items-center gap-2 justify-center text-xs text-muted-foreground">
              <ShieldCheck size={14} />
              <Link to="/about" className="hover:text-foreground transition-colors">
                Your privacy is part of our foundation.
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
