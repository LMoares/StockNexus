import { useCallback, useState, type FormEvent } from "react";
import { FiBox, FiPlus, FiSearch, FiTrash2 } from "react-icons/fi";
import { messagesFor } from "../api/apiRequest";
import type { Product } from "../api/types";
import { EmptyState, Loading, Modal, Notice, PageHeading, Pagination } from "../components/Workspace";
import { formatPrice, pageSize } from "../presentation";
import { useApi, useSession } from "../useSession";
import { useResource } from "../useResource";

type CatalogMutation = { type: "add" } | { type: "request" | "delete"; product: Product };
type CatalogAction = CatalogMutation | { type: "details"; product: Product };

function ProductDetails({ id, onClose }: { id: number; onClose: () => void }) {
  const api = useApi();
  const load = useCallback((signal: AbortSignal) => api<Product>("/products/" + id, { signal }), [api, id]);
  const { data: product, errors, loading, refresh } = useResource(load);

  return (
    <Modal title={product?.name || "Product details"} onClose={onClose}>
      {loading && <Loading>Loading product…</Loading>}
      <Notice messages={errors} />
      {errors && <button className="button" onClick={refresh}>Try again</button>}
      {product && <>
        <p className="product-description">{product.description}</p>
        <dl className="details-grid">
          <div><dt>Product ID</dt><dd>{product.id}</dd></div>
          <div><dt>Unit price</dt><dd>{formatPrice(product.unitPrice)}</dd></div>
        </dl>
      </>}
    </Modal>
  );
}

function CatalogDialog({ action, onClose, onComplete }: {
  action: CatalogMutation;
  onClose: () => void;
  onComplete: (message: string) => void;
}) {
  const api = useApi();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const adding = action.type === "add";
  const deleting = action.type === "delete";
  const title = adding ? "Add product" : deleting ? "Delete product" : "Request product";
  const submitLabel = adding ? "Add product" : deleting ? "Delete product" : "Submit request";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setErrors([]);

    try {
      if (action.type === "add") {
        const unitPrice = Number(form.get("unitPrice"));
        if (unitPrice <= 0) throw new Error("Unit price must be greater than zero.");
        await api("/products", {
          method: "POST",
          body: JSON.stringify({
            name: String(form.get("name")).trim(),
            description: String(form.get("description")).trim(),
            unitPrice,
          }),
        });
        onComplete("Product added to the catalog.");
      } else if (action.type === "delete") {
        await api("/products/" + action.product.id, { method: "DELETE" });
        onComplete("Product deleted.");
      } else {
        const { id } = await api<{ id: number }>("/productRequests", {
          method: "POST",
          body: JSON.stringify({ productId: action.product.id, quantity: Number(form.get("quantity")) }),
        });
        onComplete("Request #" + id + " sent to your manager.");
      }
    } catch (error) {
      setErrors(messagesFor(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose} busy={busy}>
      {!adding && <p className="dialog-intro">
        {deleting ? <>Delete <strong>{action.product.name}</strong> and its associated request history?</> : action.product.name}
      </p>}
      <Notice messages={errors} />
      <form className="form-stack" onSubmit={submit}>
        <fieldset className="form-stack" disabled={busy}>
          {adding ? <>
            <label>Product name<input name="name" required maxLength={100} /></label>
            <label>Description<textarea name="description" rows={3} required maxLength={500} /></label>
            <label>Unit price<input name="unitPrice" type="number" step="any" inputMode="decimal" required /></label>
          </> : !deleting && (
            <label>Quantity<input name="quantity" type="number" min={1} max={2147483647} step={1} defaultValue={1} required /></label>
          )}
          <div className="dialog-actions">
            <button type="button" className="button" onClick={onClose}>Cancel</button>
            <button className={"button " + (deleting ? "button-danger-solid" : "button-primary")}>
              {busy ? "Saving…" : submitLabel}
            </button>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

export default function CatalogPage() {
  const api = useApi();
  const { session } = useSession();
  const employee = session?.role === "Employee";
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [action, setAction] = useState<CatalogAction>();
  const [success, setSuccess] = useState("");

  const load = useCallback((signal: AbortSignal) => {
    const params = new URLSearchParams({ pageNumber: String(page), pageSize: String(pageSize) });
    if (term) params.set("searchTerm", term);
    return api<Product[]>("/products?" + params, { signal });
  }, [api, page, term]);
  const { data, errors, loading, refresh } = useResource(load);

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTerm(search.trim());
    setPage(1);
  }

  function complete(message: string) {
    setSuccess(message);
    setAction(undefined);
    if (action?.type === "delete" && data?.length === 1 && page > 1) setPage(page - 1);
    else if (!employee) refresh();
  }

  return (
    <>
      <PageHeading icon={FiBox} title="Product catalog"
        description={employee ? "Browse available products and submit a request to your manager." : "Browse and manage the products available to employees."}
        actions={!employee && <button className="button button-primary" onClick={() => setAction({ type: "add" })}>
          <FiPlus aria-hidden="true" /> Add product
        </button>}
      />
      <Notice tone="success" messages={success ? [success] : undefined} />
      <section className="panel" aria-label="Product catalog" aria-busy={loading}>
        <div className="catalog-toolbar">
          <form className="search" role="search" onSubmit={applySearch}>
            <label className="search-field">
              <span className="sr-only">Search product descriptions</span>
              <FiSearch aria-hidden="true" />
              <input type="search" maxLength={100} placeholder="Search product descriptions" value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  if (!event.target.value) {
                    setTerm("");
                    setPage(1);
                  }
                }} />
            </label>
            <button className="button">Search</button>
          </form>
        </div>
        {loading && !data && <Loading>Loading catalog…</Loading>}
        {errors && <div className="panel-message"><Notice messages={errors} /><button className="button" onClick={refresh}>Try again</button></div>}
        {data && data.length === 0 && <EmptyState title={term ? "No matching products" : "No products on this page"}>
          {term ? "Try a different search term." : "Products appear here once they are added to the catalog."}
        </EmptyState>}
        {data && data.length > 0 && (
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Products table">
            <table className="data-table catalog-table">
              <thead><tr>
                <th scope="col">Product</th><th scope="col">Description</th>
                <th scope="col" className="price-cell">Unit price</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr></thead>
              <tbody>
                {data.map((product) => (
                  <tr key={product.id}>
                    <td><div className="table-identity">
                      <span className="table-icon"><FiBox aria-hidden="true" /></span>
                      <span>
                        <button className="table-link" onClick={() => setAction({ type: "details", product })}>{product.name}</button>
                        <small>#{product.id}</small>
                      </span>
                    </div></td>
                    <td className="description-cell">{product.description}</td>
                    <td className="price-cell">{formatPrice(product.unitPrice)}</td>
                    <td className="table-end">{employee
                      ? <button className="button button-small" aria-label={"Request " + product.name} onClick={() => setAction({ type: "request", product })}>Request</button>
                      : <button className="icon-button delete-action" aria-label={"Delete " + product.name} onClick={() => setAction({ type: "delete", product })}>
                        <FiTrash2 aria-hidden="true" />
                      </button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={page} count={data.length} loading={loading} onPage={setPage} />}
      </section>
      {action?.type === "details" && <ProductDetails id={action.product.id} onClose={() => setAction(undefined)} />}
      {action && action.type !== "details" && <CatalogDialog action={action} onClose={() => setAction(undefined)} onComplete={complete} />}
    </>
  );
}
