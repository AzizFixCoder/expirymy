import { useState, type FormEvent } from "react";
import { Button } from "../components/ui";
import { googleEnabled, supabase } from "../lib/supabase";

function authError(message: string) {
  if (/invalid login credentials/i.test(message)) return "Wrong email or password.";
  if (/already registered|already exists/i.test(message))
    return "This email already has an account. Sign in instead.";
  if (/email not confirmed/i.test(message)) return "Confirm your email before signing in.";
  if (/rate limit|too many|security purposes/i.test(message))
    return "Too many attempts. Try again in a few minutes.";
  if (/fetch|network/i.test(message)) return "Check your internet connection and try again.";
  return message;
}

export function AuthPage({ loading }: { loading: boolean }) {
  const [registering, setRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const title = registering ? "Create your account" : "Sign in to ExpiryMY";

  const switchMode = (next: boolean) => {
    if (registering === next) return;
    setRegistering(next);
    setPassword("");
    setShowPassword(false);
    setError("");
    setNotice("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    const credentials = { email: email.trim(), password };
    try {
      const { data, error } = registering
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials);
      if (error) setError(authError(error.message));
      else if (registering && !data.session) {
        switchMode(false);
        setNotice("Check your email for a confirmation link, then sign in.");
      }
    } catch {
      setError("Couldn’t connect. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const signInWithGoogle = async () => {
    if (!supabase || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}${window.location.pathname}` },
      });
      if (error) setError(authError(error.message));
    } catch {
      setError("Couldn’t connect. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <img src="/icon-512.png?v=3" width={512} height={512} alt="ExpiryMY" />
        </div>
        <section className="auth-panel" aria-labelledby="auth-title">
          <h1 id="auth-title">{loading ? "Opening ExpiryMY" : title}</h1>
          {loading ? (
            <p className="auth-intro" role="status">
              Checking your session…
            </p>
          ) : (
            <>
              <p className="auth-intro">
                {registering
                  ? "Set up an account to start tracking your groceries."
                  : "Sign in to access your kitchen."}
              </p>
              <div className="segmented auth-modes" role="group" aria-label="Account options">
                <button
                  type="button"
                  className={registering ? "" : "selected"}
                  aria-pressed={!registering}
                  disabled={busy}
                  onClick={() => switchMode(false)}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className={registering ? "selected" : ""}
                  aria-pressed={registering}
                  disabled={busy}
                  onClick={() => switchMode(true)}
                >
                  Register
                </button>
              </div>
              {!supabase && (
                <p role="status" className="auth-notice">
                  Account access is unavailable until Supabase is configured.
                </p>
              )}
              <form className="auth-form" onSubmit={submit} aria-busy={busy}>
                <label className="field" htmlFor="auth-email">
                  Email
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={busy || !supabase}
                  required
                />
                <label className="field" htmlFor="auth-password">
                  Password
                </label>
                <div className="password">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={registering ? "new-password" : "current-password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={registering ? 6 : undefined}
                    aria-describedby={registering ? "auth-password-hint" : undefined}
                    disabled={busy || !supabase}
                    required
                  />
                  <button
                    type="button"
                    className="show-password"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    disabled={busy || !supabase}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {registering && (
                  <p id="auth-password-hint" className="auth-hint">
                    Use at least 6 characters.
                  </p>
                )}
                {error && (
                  <p className="error" role="alert">
                    {error}
                  </p>
                )}
                {notice && (
                  <p className="auth-notice" role="status">
                    {notice}
                  </p>
                )}
                <Button type="submit" className="full auth-submit" disabled={busy || !supabase}>
                  {busy ? "Please wait…" : registering ? "Create account" : "Sign in"}
                </Button>
                {supabase && googleEnabled && (
                  <>
                    <div className="or">or</div>
                    <Button
                      variant="outline"
                      className="full"
                      onClick={signInWithGoogle}
                      disabled={busy}
                    >
                      <span className="g-logo" aria-hidden="true">
                        G
                      </span>{" "}
                      Continue with Google
                    </Button>
                  </>
                )}
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
