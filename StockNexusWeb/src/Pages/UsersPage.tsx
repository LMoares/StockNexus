import { useState, type FormEvent } from "react";
import { FiUserPlus, FiUsers } from "react-icons/fi";
import { messagesFor } from "../api/apiRequest";
import type { Role } from "../api/tokenUtils";
import { Notice, PageHeading } from "../components/Workspace";
import { useApi, useSession } from "../useSession";

export default function UsersPage() {
  const api = useApi();
  const { session } = useSession();
  const [role, setRole] = useState<Role>("Employee");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const account = {
      firstName: String(form.get("firstName")).trim(),
      lastName: String(form.get("lastName")).trim(),
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
      confirmPassword: String(form.get("confirmPassword")),
    };

    setBusy(true);
    setErrors([]);
    setSuccess("");
    try {
      if (role === "Admin") {
        await api("/users/admins", { method: "POST", body: JSON.stringify(account) });
      } else {
        const managerId = form.get("managerId");
        await api("/users", {
          method: "POST",
          body: JSON.stringify({ ...account, role: role === "Manager" ? 1 : 0, managerId: managerId ? Number(managerId) : null }),
        });
      }
      element.reset();
      setRole("Employee");
      setSuccess((role === "Admin" ? "Administrator" : role) + " account created for " + account.email + ".");
    } catch (error) {
      setErrors(messagesFor(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading icon={FiUsers} title="User accounts" description="Create workspace accounts and assign roles." />
      <section className="panel form-panel" aria-labelledby="create-user">
        <h2 id="create-user">New account</h2>
        <Notice messages={errors} />
        <Notice tone="success" messages={success ? [success] : undefined} />
        <form onSubmit={submit}>
          <fieldset className="form-stack" disabled={busy}>
            <div className="form-columns">
              <label>First name<input name="firstName" required maxLength={100} /></label>
              <label>Last name<input name="lastName" required maxLength={100} /></label>
            </div>
            <label>Email address<input name="email" type="email" required maxLength={256} /></label>
            <label>Role
              <select name="role" value={role} onChange={(event) => setRole(event.target.value as Role)}>
                <option value="Employee">Employee</option>
                <option value="Manager">Manager</option>
                {session?.role === "Admin" && <option value="Admin">Administrator</option>}
              </select>
            </label>
            {role !== "Admin" && <label>Manager ID <span className="optional">(optional)</span>
              <input name="managerId" type="number" min={1} max={2147483647} />
              <span className="field-note">Employees need an assigned manager to submit requests. Managers can find their ID under My account.</span>
            </label>}
            <div className="form-columns">
              <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
              <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required /></label>
            </div>
            <p className="field-note">Use at least eight characters with an uppercase letter, a number, a special character, and no spaces.</p>
            <div className="form-actions">
              <button className="button button-primary" disabled={busy}><FiUserPlus aria-hidden="true" />{busy ? "Creating…" : "Create account"}</button>
            </div>
          </fieldset>
        </form>
      </section>
    </>
  );
}
