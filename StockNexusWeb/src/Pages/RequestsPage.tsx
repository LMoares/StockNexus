import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { FiBox, FiCheck, FiChevronRight, FiClipboard, FiPlus, FiRefreshCw, FiX } from "react-icons/fi";
import { Link } from "react-router-dom";
import { ApiError, messagesFor } from "../api/apiRequest";
import { requestStatuses, type ProductRequest, type RequestStatus } from "../api/types";
import { EmptyState, Loading, Modal, Notice, PageHeading, Pagination, StatusBadge } from "../components/Workspace";
import { formatDate, pageSize } from "../presentation";
import { useApi, useSession } from "../useSession";
import { useResource } from "../useResource";

type Filter = "All" | RequestStatus;
type Decision = "Approve" | "Deny";

function RequestDetails({ id, onClose }: { id: number; onClose: () => void }) {
  const api = useApi();
  const load = useCallback((signal: AbortSignal) =>
    api<ProductRequest>("/productRequests/" + id, { signal }), [api, id]);
  const { data: request, errors, loading, refresh } = useResource(load);

  return (
    <Modal title={"Request #" + id} onClose={onClose}>
      {loading && <Loading>Loading request…</Loading>}
      <Notice messages={errors} />
      {errors && <button className="button" onClick={refresh}>Try again</button>}
      {request && (
        <>
          <div className="detail-title"><h3>{request.productName}</h3><StatusBadge status={request.status} /></div>
          <dl className="details-grid">
            <div><dt>Quantity</dt><dd>{request.quantity}</dd></div>
            <div><dt>Submitted</dt><dd>{formatDate(request.createdAt)}</dd></div>
            <div><dt>Requested by</dt><dd>{request.employeeName}</dd></div>
            <div><dt>Assigned manager</dt><dd>{request.managerName}</dd></div>
            {request.reviewedAt && <div><dt>Reviewed</dt><dd>{formatDate(request.reviewedAt)}</dd></div>}
          </dl>
          {request.managerRemarks && <div className="detail-note"><h3>Manager message</h3><p>{request.managerRemarks}</p></div>}
        </>
      )}
    </Modal>
  );
}

interface ReviewResult {
  reviewed: number;
  failures: string[];
  failedIds: number[];
}

function ReviewDialog({ ids, decision, onClose, onComplete }: {
  ids: number[];
  decision: Decision;
  onClose: () => void;
  onComplete: (result: ReviewResult) => void;
}) {
  const api = useApi();
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const count = ids.length + (ids.length === 1 ? " request" : " requests");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const result: ReviewResult = { reviewed: 0, failures: [], failedIds: [] };

    for (const [index, id] of ids.entries()) {
      try {
        await api<void>("/productRequests", {
          method: "PUT",
          body: JSON.stringify({ requestId: id, approve: decision === "Approve", remarks: remarks.trim() || null }),
        });
        result.reviewed++;
      } catch (error) {
        result.failedIds.push(id);
        result.failures.push("#" + id + " · " + messagesFor(error).join(" "));
        if (error instanceof ApiError && (error.status === 401 || error.status === 429)) {
          const remaining = ids.slice(index + 1);
          result.failedIds.push(...remaining);
          if (remaining.length) result.failures.push(remaining.length + " selected requests still need a decision.");
          break;
        }
      }
    }

    onComplete(result);
  }

  return (
    <Modal title={decision + " " + count} onClose={onClose} busy={busy}>
      <p className="dialog-intro">The same decision and message will apply to each selected request.</p>
      <form className="form-stack" onSubmit={submit}>
        <label>Message to employee <span className="optional">(optional)</span>
          <textarea rows={4} maxLength={500} placeholder="Add context for this decision…" value={remarks}
            onChange={(event) => setRemarks(event.target.value)} disabled={busy} />
        </label>
        <span className="character-count">{remarks.length} / 500</span>
        <div className="dialog-actions">
          <button type="button" className="button" disabled={busy} onClick={onClose}>Cancel</button>
          <button className={"button " + (decision === "Approve" ? "button-primary" : "button-danger-solid")} disabled={busy}>
            {busy ? "Saving decisions…" : decision + " " + count}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function RequestsPage() {
  const api = useApi();
  const { session } = useSession();
  const isManager = session?.role === "Manager";
  const [filter, setFilter] = useState<Filter>("All");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number[]>([]);
  const [decision, setDecision] = useState<Decision>();
  const [detailsId, setDetailsId] = useState<number>();
  const [outcome, setOutcome] = useState<ReviewResult>();
  const selectAll = useRef<HTMLInputElement>(null);

  const load = useCallback((signal: AbortSignal) => {
    const params = new URLSearchParams({ pageNumber: String(page), pageSize: String(pageSize) });
    if (filter !== "All") params.set("statusFilter", filter);
    return api<ProductRequest[]>("/productRequests/" + (isManager ? "manager" : "employee") + "?" + params, { signal });
  }, [api, filter, isManager, page]);
  const { data, errors, loading, refresh } = useResource(load);
  const pending = data?.filter((request) => request.status === "Pending").map((request) => request.id) ?? [];
  const selectedIds = pending.filter((id) => selected.includes(id));
  const allSelected = pending.length > 0 && selectedIds.length === pending.length;
  const partiallySelected = selectedIds.length > 0 && !allSelected;

  useEffect(() => {
    if (selectAll.current) selectAll.current.indeterminate = partiallySelected;
  }, [partiallySelected]);

  function changePage(next: number) {
    setSelected([]);
    setPage(next);
  }

  function changeFilter(next: Filter) {
    if (next === filter) return;
    changePage(1);
    setFilter(next);
  }

  function completeReview(result: ReviewResult) {
    setOutcome(result);
    setDecision(undefined);
    setSelected(result.failedIds);
    refresh();
  }

  const title = isManager ? "Product requests" : "My requests";

  return (
    <>
      <PageHeading icon={FiClipboard} title={title}
        description={isManager ? "Review and decide on product requests assigned to you." : "Track your product requests and read your manager’s decisions."}
        actions={isManager
          ? <button className="button" onClick={refresh} disabled={loading}><FiRefreshCw aria-hidden="true" /> Refresh</button>
          : <Link className="button button-primary" to="/catalog"><FiPlus aria-hidden="true" /> New request</Link>}
      />
      <Notice tone="success" messages={outcome?.reviewed ? [
        outcome.reviewed + (outcome.reviewed === 1 ? " request reviewed." : " requests reviewed."),
      ] : undefined} />
      <Notice messages={outcome?.failures} />

      <section className="panel" aria-label={title} aria-busy={loading}>
        <div className="request-toolbar">
          <div className="filters" role="group" aria-label="Filter by status">
            {(["All", ...requestStatuses] as const).map((status) => (
              <button key={status} className="filter" type="button" aria-pressed={status === filter} onClick={() => changeFilter(status)}>
                {status !== "All" && <span className={"filter-dot filter-" + status.toLowerCase()} />}
                {status === "All" ? "All requests" : status}
              </button>
            ))}
          </div>
          {isManager && <span className="toolbar-note" aria-live="polite">{selectedIds.length} selected</span>}
        </div>

        {isManager && selectedIds.length > 0 && (
          <div className="selection-bar">
            <button type="button" className="text-button" onClick={() => setSelected([])}>Clear selection</button>
            <div className="selection-actions">
              <button className="button button-danger" disabled={loading} onClick={() => setDecision("Deny")}><FiX aria-hidden="true" /> Deny</button>
              <button className="button button-primary" disabled={loading} onClick={() => setDecision("Approve")}><FiCheck aria-hidden="true" /> Approve</button>
            </div>
          </div>
        )}

        {loading && !data && <Loading>Loading requests…</Loading>}
        {errors && <div className="panel-message"><Notice messages={errors} /><button className="button" onClick={refresh}>Try again</button></div>}
        {data && data.length === 0 && <EmptyState title="No requests to display">
          {filter === "All" ? "Requests will appear here as they are submitted." : "There are no requests with this status on this page."}
        </EmptyState>}
        {data && data.length > 0 && (
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Product requests table">
            <table className="data-table request-table">
              <thead>
                <tr>
                  {isManager && <th className="checkbox-cell" scope="col">
                    <input type="checkbox" ref={selectAll} aria-label="Select all pending requests on this page"
                      checked={allSelected} disabled={pending.length === 0 || loading}
                      onChange={() => setSelected(allSelected ? [] : pending)} />
                  </th>}
                  <th scope="col">Product / Request</th>
                  <th scope="col" className="request-owner">{isManager ? "Requested by" : "Assigned manager"}</th>
                  <th scope="col" className="quantity-cell">Qty</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="date-cell">Submitted</th>
                  <th scope="col"><span className="sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody>
                {data.map((request) => {
                  const checked = selectedIds.includes(request.id);
                  return (
                    <tr key={request.id} className={checked ? "row-selected" : undefined}>
                      {isManager && <td className="checkbox-cell">
                        {request.status === "Pending" && <input type="checkbox" aria-label={"Select request #" + request.id}
                          checked={checked} disabled={loading}
                          onChange={() => setSelected(checked
                            ? selectedIds.filter((id) => id !== request.id)
                            : [...selectedIds, request.id])} />}
                      </td>}
                      <td><div className="table-identity">
                        <span className="table-icon"><FiBox aria-hidden="true" /></span>
                        <span><strong>{request.productName}</strong><small>#{request.id}</small></span>
                      </div></td>
                      <td className="request-owner">{isManager ? request.employeeName : request.managerName}</td>
                      <td className="quantity-cell">{request.quantity}</td>
                      <td><StatusBadge status={request.status} /></td>
                      <td className="date-cell">{formatDate(request.createdAt)}</td>
                      <td className="table-end"><button className="icon-button" onClick={() => setDetailsId(request.id)}
                        aria-label={"View request #" + request.id}><FiChevronRight aria-hidden="true" /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={page} count={data.length} loading={loading} onPage={changePage} />}
      </section>
      {detailsId !== undefined && <RequestDetails id={detailsId} onClose={() => setDetailsId(undefined)} />}
      {decision && <ReviewDialog decision={decision} ids={selectedIds} onClose={() => setDecision(undefined)} onComplete={completeReview} />}
    </>
  );
}
