import { useState, type FormEvent } from "react";
import { FiArrowRight, FiEye, FiEyeOff, FiGrid } from "react-icons/fi";
import { Navigate } from "react-router-dom";
import { messagesFor } from "../api/apiRequest";
import { login } from "../api/login";
import { Brand, Notice } from "../components/Workspace";
import { useSession } from "../useSession";

export default function LoginPage() {
  const { session, signIn } = useSession();
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  if (session) return <Navigate to="/" replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setErrors([]);
    try {
      signIn(await login(String(form.get("email")).trim(), String(form.get("password"))));
    } catch (error) {
      setErrors(messagesFor(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <div className="login-aside">
        <Brand />
        <div className="login-aside-content">
          <span className="login-workspace-icon"><FiGrid aria-hidden="true" /></span>
          <h1>Inventory workspace</h1>
          <p>Browse your catalog, submit product requests, and keep track of decisions in one place.</p>
        </div>
      </div>
      <section className="login-content" aria-labelledby="sign-in">
        <div className="login-form">
          <div className="login-mobile-brand"><Brand /></div>
          <h2 id="sign-in">Sign in</h2>
          <p>Use your StockNexus work account.</p>
          <Notice messages={errors} />
          <form onSubmit={submit} className="form-stack">
            <label>Email address
              <input name="email" type="email" autoComplete="username" required maxLength={256} placeholder="you@company.com" />
            </label>
            <label>Password
              <span className="password-field">
                <input name="password" type={visible ? "text" : "password"} autoComplete="current-password" required />
                <button type="button" className="icon-button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>
                  {visible ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
                </button>
              </span>
            </label>
            <button className="button button-primary login-submit" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"} <FiArrowRight aria-hidden="true" />
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
