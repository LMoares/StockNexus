import { useEffect, useRef, type ReactNode } from "react";
import type { IconType } from "react-icons";
import {
  FiAlertCircle, FiCheckCircle, FiChevronLeft, FiChevronRight, FiInbox, FiLayers, FiX,
} from "react-icons/fi";
import { Link } from "react-router-dom";
import type { RequestStatus } from "../api/types";
import { pageSize } from "../presentation";

export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="StockNexus home">
      <span className="brand-mark"><FiLayers aria-hidden="true" /></span>
      <span>Stock<span className="brand-accent">Nexus</span></span>
    </Link>
  );
}

export function PageHeading({ icon: Icon, title, description, actions }: {
  icon: IconType;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div className="page-heading-main">
        <span className="page-icon"><Icon aria-hidden="true" /></span>
        <div><h1>{title}</h1><p>{description}</p></div>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function Notice({ messages, tone = "error" }: { messages?: string[]; tone?: "error" | "success" }) {
  if (!messages?.length) return null;
  const Icon = tone === "success" ? FiCheckCircle : FiAlertCircle;
  return (
    <div className={"notice notice-" + tone} role={tone === "success" ? "status" : "alert"}>
      <Icon aria-hidden="true" />
      {messages.length === 1
        ? <p>{messages[0]}</p>
        : <ul>{messages.map((message) => <li key={message}>{message}</li>)}</ul>}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><FiInbox aria-hidden="true" /></span>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

export function Loading({ children = "Loading…" }: { children?: ReactNode }) {
  return <div className="loading" role="status"><span className="spinner" />{children}</div>;
}

export function Pagination({ page, count, loading, onPage }: {
  page: number;
  count: number;
  loading: boolean;
  onPage: (page: number) => void;
}) {
  const first = (page - 1) * pageSize + 1;
  return (
    <div className="pagination">
      <span>{count > 0 ? "Showing " + first + "–" + (first + count - 1) : "Page " + page}</span>
      <nav aria-label="Pagination">
        <button className="button button-small" disabled={loading || page === 1} onClick={() => onPage(page - 1)}>
          <FiChevronLeft aria-hidden="true" /> Previous
        </button>
        <button className="button button-small" disabled={loading || count < pageSize} onClick={() => onPage(page + 1)}>
          Next <FiChevronRight aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <span className={"status-badge status-" + status.toLowerCase()}><span />{status}</span>;
}

export function Modal({ title, children, busy = false, onClose }: {
  title: string;
  children: ReactNode;
  busy?: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="dialog"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="dialog-heading">
        <h2>{title}</h2>
        <button type="button" className="icon-button" disabled={busy} onClick={onClose} aria-label="Close dialog">
          <FiX aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
