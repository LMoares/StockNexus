import { Link } from "react-router-dom";
import { EmptyState } from "../components/Workspace";

export default function NotFoundPage({ forbidden = false }: { forbidden?: boolean }) {
  return (
    <section className="panel missing-page">
      <EmptyState title={forbidden ? "Access restricted" : "Page not found"}>
        {forbidden ? "This page is unavailable to your role." : "Check the address or return to your workspace."}
      </EmptyState>
      <Link to="/" className="button button-primary">Back to workspace</Link>
    </section>
  );
}
