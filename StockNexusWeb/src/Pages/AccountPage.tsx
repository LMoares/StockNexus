import { FiUser } from "react-icons/fi";
import { PageHeading } from "../components/Workspace";
import { useSession } from "../useSession";

export default function AccountPage() {
  const { session } = useSession();
  if (!session) return null;

  return (
    <>
      <PageHeading icon={FiUser} title="My account" description="Your profile and workspace access." />
      <section className="panel account-panel" aria-label="Profile">
        <div className="account-profile">
          <span className="avatar avatar-large" aria-hidden="true">{session.initials}</span>
          <div><h2>{session.name}</h2><p>{session.email}</p></div>
        </div>
        <dl className="details-grid">
          <div><dt>Role</dt><dd>{session.role === "Admin" ? "Administrator" : session.role}</dd></div>
          <div><dt>Account ID</dt><dd>{session.id}</dd></div>
        </dl>
        {session.role === "Manager" && <p className="field-note">Share your account ID when someone creates an employee account that should report to you.</p>}
      </section>
    </>
  );
}
