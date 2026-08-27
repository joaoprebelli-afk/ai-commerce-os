import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BarChart3,
  Beaker,
  CheckCircle2,
  ClipboardList,
  GitBranch,
  Home,
  LayoutGrid,
  Lightbulb,
  Package,
  Plus,
  Search,
  Settings,
  Sparkles,
  ExternalLink
} from "lucide-react";
import "./styles/app.css";

type Row = Record<string, string>;

type Dashboard = {
  products: Record<string, number>;
  creatives: Record<string, number>;
  experiments: Record<string, number>;
  performance: {
    views: number;
    clicks: number;
    orders: number;
    commission: number;
    ctr: number;
    conversionRate: number;
    commissionPer1000Views: number;
  };
};

type ProductDetail = {
  product: Row;
  lifecycleEvents: Row[];
  affiliateLinks: Row[];
  signals: Row[];
  creativeIdeas: Row[];
  creatives: Row[];
  experiments: Row[];
  performance: Row[];
  winners: Row[];
  learnings: Row[];
};

const productStatuses = [
  "DISCOVERED",
  "RESEARCHING",
  "TESTING",
  "PROMISING",
  "VALIDATED",
  "WINNER",
  "SCALING",
  "SUPPLIER_RESEARCH",
  "WHITE_LABEL_CANDIDATE",
  "OWN_BRAND_CANDIDATE",
  "REJECTED",
  "SATURATED",
  "COMPLIANCE_RISK",
  "OUT_OF_STOCK",
  "LOW_MARGIN"
];

const nav = [
  { id: "home", label: "Home", icon: Home },
  { id: "products", label: "All Products", icon: Package },
  { id: "discovery", label: "Discovery", icon: Search },
  { id: "testing", label: "Testing", icon: Beaker },
  { id: "winners", label: "Winners", icon: CheckCircle2 },
  { id: "creatives", label: "Creative Pipeline", icon: Sparkles },
  { id: "experiments", label: "Experiments", icon: LayoutGrid },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "tasks", label: "Tasks", icon: ClipboardList },
  { id: "research", label: "Research", icon: Lightbulb },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "git", label: "Git / Sync", icon: GitBranch }
];

function App() {
  const [page, setPage] = useState("home");
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="mark">AC</div>
          <div>
            <strong>AI Commerce OS</strong>
            <span>Local operations</span>
          </div>
        </div>
        <nav>
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={page === item.id ? "active" : ""}
                onClick={() => {
                  setSelectedProduct(null);
                  setPage(item.id);
                }}
              >
                <Icon size={17} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>
      <main>
        {selectedProduct ? (
          <ProductDetailPage productId={selectedProduct} onBack={() => setSelectedProduct(null)} />
        ) : (
          <Route page={page} openProduct={setSelectedProduct} />
        )}
      </main>
    </div>
  );
}

function Route({ page, openProduct }: { page: string; openProduct: (id: string) => void }) {
  if (page === "home") return <HomePage />;
  if (["products", "discovery", "testing", "winners"].includes(page)) return <ProductsPage mode={page} openProduct={openProduct} />;
  if (page === "creatives") return <CreativePipeline />;
  if (page === "experiments") return <ExperimentsPage />;
  if (page === "analytics") return <AnalyticsPage />;
  if (page === "tasks") return <SimpleTablePage title="Tasks" endpoint="/api/tasks" empty="No tasks yet." />;
  if (page === "research") return <SimpleTablePage title="Research Tools" endpoint="/api/research" empty="No research tools registered." />;
  if (page === "git") return <GitPage />;
  return <SettingsPage />;
}

function HomePage() {
  const { data } = useApi<Dashboard>("/api/dashboard");
  return (
    <section>
      <Header title="Business overview" subtitle="Numbers come directly from repository CSV files." />
      <div className="grid four">
        <Metric title="Products" value={data?.products.total ?? 0} detail={`${data?.products.testing ?? 0} testing`} />
        <Metric title="Candidates" value={data?.products.candidates ?? 0} detail={`${data?.products.promising ?? 0} promising`} />
        <Metric title="Winners" value={data?.products.winners ?? 0} detail={`${data?.products.scaling ?? 0} scaling`} />
        <Metric title="Commission" value={money(data?.performance.commission ?? 0)} detail={`${data?.performance.orders ?? 0} orders`} />
      </div>
      <div className="grid two">
        <Panel title="Creatives">
          <StatLine label="Ideas" value={data?.creatives.ideas ?? 0} />
          <StatLine label="Ready" value={data?.creatives.ready ?? 0} />
          <StatLine label="Testing" value={data?.creatives.testing ?? 0} />
          <StatLine label="Winners" value={data?.creatives.winners ?? 0} />
        </Panel>
        <Panel title="Performance">
          <StatLine label="Views" value={data?.performance.views ?? 0} />
          <StatLine label="Clicks" value={data?.performance.clicks ?? 0} />
          <StatLine label="CTR" value={percent(data?.performance.ctr ?? 0)} />
          <StatLine label="Commission / 1k views" value={money(data?.performance.commissionPer1000Views ?? 0)} />
        </Panel>
      </div>
    </section>
  );
}

function ProductsPage({ mode, openProduct }: { mode: string; openProduct: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("discovered_date");
  const [showForm, setShowForm] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const { data } = useApi<Row[]>(`/api/products?search=${encodeURIComponent(query)}${status ? `&status=${status}` : ""}`, refresh);
  const rows = useMemo(() => {
    const filtered = (data ?? []).filter((product) => {
      const s = product.lifecycle_status || product.status;
      if (mode === "discovery") return ["DISCOVERED", "RESEARCHING", "PROMISING", "REJECTED"].includes(s);
      if (mode === "testing") return ["TESTING", "PROMISING", "VALIDATED"].includes(s);
      if (mode === "winners") return ["WINNER", "SCALING"].includes(s);
      return true;
    });
    return [...filtered].sort((a, b) => String(b[sort] ?? "").localeCompare(String(a[sort] ?? "")));
  }, [data, mode, sort]);

  return (
    <section>
      <Header title={mode === "products" ? "Products" : titleCase(mode)} subtitle="Add, edit, filter and move products through lifecycle." />
      <div className="toolbar">
        <label className="searchbox">
          <Search size={16} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" />
        </label>
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {productStatuses.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="discovered_date">Date</option>
          <option value="product_score">Score</option>
          <option value="name">Name</option>
          <option value="category">Category</option>
        </select>
        <button className="primary" onClick={() => setShowForm(true)}><Plus size={16} /> Add Product</button>
      </div>
      {showForm && <ProductForm onClose={() => setShowForm(false)} onSaved={() => setRefresh((n) => n + 1)} />}
      <ProductsTable rows={rows} openProduct={openProduct} onRefresh={() => setRefresh((n) => n + 1)} />
    </section>
  );
}

function ProductsTable({ rows, openProduct, onRefresh }: { rows: Row[]; openProduct: (id: string) => void; onRefresh: () => void }) {
  if (rows.length === 0) return <Empty title="No products yet." action="Add your first product." />;
  return (
    <div className="tableWrap">
      <table>
        <thead>
          <tr>
            <th>ID</th><th>Name</th><th>Category</th><th>Platform</th><th>Price</th><th>Commission</th><th>Sales</th><th>Rating</th><th>Status</th><th>Score</th><th>Links</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((product) => (
            <tr key={product.product_id} onClick={() => openProduct(product.product_id)}>
              <td>{product.product_id}</td>
              <td><strong>{product.name}</strong><span>{product.seller || product.brand}</span></td>
              <td>{product.category}</td>
              <td>{product.platform}</td>
              <td>{money(Number(product.price || 0))}</td>
              <td>{product.commission_rate}</td>
              <td>{product.sales_count || 0}</td>
              <td>{product.rating || "No data"}</td>
              <td onClick={(event) => event.stopPropagation()}><StatusSelect product={product} onSaved={onRefresh} /></td>
              <td>{product.product_score || "No data"}</td>
              <td className="linkCell" onClick={(event) => event.stopPropagation()}><OpenUrl url={product.original_url} /><OpenUrl url={product.affiliate_url} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProductForm({ onClose, onSaved, product }: { onClose: () => void; onSaved: () => void; product?: Row }) {
  const [step, setStep] = useState<"url" | "form" | "confirm">(product ? "form" : "url");
  const [previewId, setPreviewId] = useState(product?.product_id ?? "");
  const [duplicate, setDuplicate] = useState<Row | null>(null);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [form, setForm] = useState({
    name: product?.name ?? "",
    price: product?.price ?? "",
    original_url: product?.original_url ?? "",
    affiliate_url: product?.affiliate_url ?? "",
    commission_rate: product?.commission_rate ?? "",
    sales_count: product?.sales_count ?? "",
    rating: product?.rating ?? "",
    review_count: product?.review_count ?? "",
    seller: product?.seller ?? "",
    brand: product?.brand ?? "",
    niche: product?.niche ?? "",
    category: product?.category ?? "",
    platform: product?.platform ?? "Shopee",
    notes: product?.notes ?? ""
  });
  const { data: nicheData } = useApi<{ niches: { niche: string; categories: string[] }[] }>("/api/meta/niches");
  const niches = nicheData?.niches ?? [];
  const categoriesForNiche = niches.find((item) => item.niche === form.niche)?.categories ?? [];
  const [error, setError] = useState("");

  const preview = async () => {
    setError("");
    setDuplicate(null);
    const response = await fetch("/api/products/quick-add/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ original_url: form.original_url })
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) {
      setError(body ? JSON.stringify(body.issues ?? body.error) : `Request failed (${response.status})`);
      return;
    }
    if (body.duplicate) {
      setDuplicate(body.duplicate);
      return;
    }
    setPreviewId(body.nextProductId);
    setStep("form");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const response = product
      ? await fetch(`/api/products/${product.product_id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form)
        })
      : await fetch("/api/products", {
          method: "POST",
          body: formData(form, screenshot)
        });
    if (!response.ok) {
      const body = await response.json();
      if (response.status === 409 && body.duplicate) {
        setDuplicate(body.duplicate);
        return;
      }
      setError(JSON.stringify(body.issues ?? body.error));
      return;
    }
    onSaved();
    onClose();
  };

  return (
    <form className="editor quickAdd" onSubmit={submit}>
      <div className="editorHead"><strong>{product ? "Edit product" : "New product"}</strong><button type="button" onClick={onClose}>Close</button></div>
      {!product && step === "url" && (
        <div className="urlStep">
          <Input label="Paste Shopee URL" value={form.original_url} set={(value) => setForm({ ...form, original_url: value })} required />
          <button className="primary" type="button" onClick={preview}>Continue</button>
          {duplicate && (
            <div className="notice">
              <strong>Este produto ja esta cadastrado como {duplicate.product_id}.</strong>
              <span>{duplicate.name || duplicate.original_url}</span>
            </div>
          )}
        </div>
      )}
      {step === "form" && (
        <>
          {!product && <div className="draftId">Draft product ID: <strong>{previewId}</strong></div>}
          <FormSection title="Essential">
            <Input label="Shopee URL" value={form.original_url} set={(value) => setForm({ ...form, original_url: value })} required />
            <Input label="Affiliate URL" value={form.affiliate_url} set={(value) => setForm({ ...form, affiliate_url: value })} required />
            <Input label="Product name" value={form.name} set={(value) => setForm({ ...form, name: value })} required />
            <Input label="Price" value={form.price} set={(value) => setForm({ ...form, price: value })} required />
          </FormSection>
          <FormSection title="Commercial">
            <Input label="Commission" value={form.commission_rate} set={(value) => setForm({ ...form, commission_rate: value })} />
            <Input label="Sales" value={form.sales_count} set={(value) => setForm({ ...form, sales_count: value })} />
            <Input label="Rating" value={form.rating} set={(value) => setForm({ ...form, rating: value })} />
            <Input label="Reviews" value={form.review_count} set={(value) => setForm({ ...form, review_count: value })} />
          </FormSection>
          <FormSection title="Identification">
            <label className="field"><span>Niche</span>
              <select value={form.niche} onChange={(event) => setForm({ ...form, niche: event.target.value, category: "" })}>
                <option value="">Select niche</option>
                {niches.map((item) => <option key={item.niche} value={item.niche}>{item.niche}</option>)}
              </select>
            </label>
            <label className="field"><span>Category</span>
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} disabled={!form.niche}>
                <option value="">{form.niche ? "Select category" : "Select niche first"}</option>
                {categoriesForNiche.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <Input label="Seller" value={form.seller} set={(value) => setForm({ ...form, seller: value })} />
            <Input label="Brand" value={form.brand} set={(value) => setForm({ ...form, brand: value })} />
            <Input label="Platform" value={form.platform} set={(value) => setForm({ ...form, platform: value })} required />
          </FormSection>
          {!product && (
            <FormSection title="Research">
              <label className="field"><span>Screenshot</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setScreenshot(event.target.files?.[0] ?? null)} /></label>
              <label className="field wide"><span>Notes</span><textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
            </FormSection>
          )}
          {product && <label className="field wide"><span>Notes</span><textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>}
          {!product && <button className="primary" type="button" onClick={() => setStep("confirm")}>Review</button>}
          {product && <button className="primary" type="submit">Save</button>}
        </>
      )}
      {step === "confirm" && (
        <div className="confirmBox">
          <h3>PRODUCT {previewId}</h3>
          <StatLine label="Nome" value={form.name || "No data"} />
          <StatLine label="Preco" value={form.price || "No data"} />
          <StatLine label="Comissao" value={form.commission_rate || "No data"} />
          <StatLine label="Vendas" value={form.sales_count || "No data"} />
          <StatLine label="Rating" value={form.rating || "No data"} />
          <StatLine label="Reviews" value={form.review_count || "No data"} />
          <StatLine label="Niche" value={form.niche || "No data"} />
          <StatLine label="Categoria" value={form.category || "No data"} />
          <StatLine label="Seller" value={form.seller || "No data"} />
          <StatLine label="Source" value="Shopee" />
          <StatLine label="Affiliate" value={form.affiliate_url || "No data"} />
          <StatLine label="Status" value="DISCOVERED" />
          <div className="toolbar confirmActions">
            <button className="ghost" type="button" onClick={() => setStep("form")}>No, edit</button>
            <button className="primary" type="submit">SIM, confirmar cadastro</button>
          </div>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </form>
  );
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <fieldset className="formSection"><legend>{title}</legend><div className="formGrid">{children}</div></fieldset>;
}

function ProductDetailPage({ productId, onBack }: { productId: string; onBack: () => void }) {
  const [refresh, setRefresh] = useState(0);
  const [editing, setEditing] = useState(false);
  const { data } = useApi<ProductDetail>(`/api/products/${productId}`, refresh);
  if (!data) return <Empty title="Loading product." action="Reading repository files." />;
  const p = data.product;
  return (
    <section>
      <button className="ghost" onClick={onBack}>Back</button>
      <Header title={p.name} subtitle={`${p.product_id} - ${p.category || "No category"} - ${p.platform || "No platform"}`} />
      <div className="toolbar"><button className="primary" onClick={() => setEditing(true)}>Edit Product</button></div>
      {editing && <ProductForm product={p} onClose={() => setEditing(false)} onSaved={() => setRefresh((n) => n + 1)} />}
      <Lifecycle current={p.lifecycle_status || p.status} />
      <div className="grid two">
        <Panel title="Product information">
          <StatLine label="Price" value={money(Number(p.price || 0))} />
          <StatLine label="Commission" value={p.commission_rate || "No data"} />
          <StatLine label="Sales" value={p.sales_count || 0} />
          <StatLine label="Reviews" value={p.review_count || 0} />
          <StatLine label="Seller" value={p.seller || "No data"} />
          <StatLine label="Brand" value={p.brand || "No data"} />
          <StatLine label="Compliance Risk" value={p.compliance_notes || "No data"} />
          <div className="linkRow"><OpenUrl url={p.original_url} label="Open URL" /><OpenUrl url={p.affiliate_url} label="Open affiliate URL" /></div>
        </Panel>
        <Panel title="Lifecycle change">
          <StatusSelect product={p} onSaved={() => setRefresh((n) => n + 1)} />
          <MiniTable rows={data.lifecycleEvents} empty="No lifecycle events yet." />
        </Panel>
      </div>
      <div className="grid two">
        <Panel title="Affiliate links"><MiniTable rows={data.affiliateLinks} empty="No affiliate links yet." /></Panel>
        <Panel title="Demand signals"><MiniTable rows={data.signals} empty="No demand signals yet." /></Panel>
        <Panel title="Creative ideas"><MiniTable rows={data.creativeIdeas} empty="No creative ideas yet." /></Panel>
        <Panel title="Creatives"><MiniTable rows={data.creatives} empty="No creatives yet." /></Panel>
        <Panel title="Experiments"><MiniTable rows={data.experiments} empty="No experiments yet." /></Panel>
        <Panel title="Performance"><MiniTable rows={data.performance} empty="No performance data yet." /></Panel>
        <Panel title="Winners"><MiniTable rows={data.winners} empty="No winners yet." /></Panel>
        <Panel title="Learnings"><MiniTable rows={data.learnings} empty="No learnings yet." /></Panel>
      </div>
    </section>
  );
}

function CreativePipeline() {
  const { data } = useApi<{ ideas: Row[]; database: Row[]; production: Row[]; published: Row[]; performance: Row[] }>("/api/creatives");
  const stages = [
    { label: "IDEA", rows: data?.ideas ?? [] },
    { label: "BRIEF", rows: (data?.production ?? []).filter((row) => (row.status || "").toUpperCase() === "BRIEF") },
    { label: "IN_PRODUCTION", rows: (data?.production ?? []).filter((row) => ["PRODUCING", "IN_PRODUCTION", "EDITING"].includes((row.status || "").toUpperCase())) },
    { label: "READY_TO_POST", rows: (data?.production ?? []).filter((row) => ["READY", "READY_TO_POST"].includes((row.status || "").toUpperCase())) },
    { label: "PUBLISHED", rows: data?.published ?? [] },
    { label: "TESTING", rows: (data?.published ?? []).filter((row) => (row.status || "").toUpperCase() === "TESTING") },
    { label: "WINNER", rows: (data?.database ?? []).filter((row) => (row.adaptation_status || "").toUpperCase() === "WINNER") }
  ];
  return (
    <section>
      <Header title="Creative pipeline" subtitle="Built from creative ideas, database, production queue and published content." />
      <div className="pipeline">{stages.map((stage) => <Panel key={stage.label} title={stage.label}><MiniTable rows={stage.rows} empty="Empty" /></Panel>)}</div>
    </section>
  );
}

function ExperimentsPage() {
  return <SimpleTablePage title="Experiments" endpoint="/api/experiments" empty="No experiments yet." />;
}

function AnalyticsPage() {
  const { data } = useApi<{ summary: Dashboard["performance"]; byCreative: { id: string; commission: number }[]; byProduct: { id: string; commission: number }[] }>("/api/analytics");
  return (
    <section>
      <Header title="Analytics" subtitle="Simple economic metrics from performance.csv." />
      <div className="grid four">
        <Metric title="Views" value={data?.summary.views ?? 0} detail="Total" />
        <Metric title="Clicks" value={data?.summary.clicks ?? 0} detail={percent(data?.summary.ctr ?? 0)} />
        <Metric title="Orders" value={data?.summary.orders ?? 0} detail={percent(data?.summary.conversionRate ?? 0)} />
        <Metric title="Commission" value={money(data?.summary.commission ?? 0)} detail={`${money(data?.summary.commissionPer1000Views ?? 0)} / 1k views`} />
      </div>
      <div className="grid two">
        <Panel title="Commission by creative"><MiniTable rows={(data?.byCreative ?? []).map((row) => ({ creative_id: row.id, commission: money(row.commission) }))} empty="No data" /></Panel>
        <Panel title="Commission by product"><MiniTable rows={(data?.byProduct ?? []).map((row) => ({ product_id: row.id, commission: money(row.commission) }))} empty="No data" /></Panel>
      </div>
    </section>
  );
}

function GitPage() {
  const { data } = useApi<{ branch: string; modified: string[]; untracked: string[]; lastCommit: string; remoteStatus: string }>("/api/git/status");
  return (
    <section>
      <Header title="Git / Sync" subtitle="Read-only status. Commit and push stay manual in this phase." />
      <div className="grid two">
        <Panel title="Repository">
          <StatLine label="Branch" value={data?.branch || "No data"} />
          <StatLine label="Last commit" value={data?.lastCommit || "No commits yet"} />
          <pre>{data?.remoteStatus || "No remote status available."}</pre>
        </Panel>
        <Panel title="Changes">
          <h4>Modified</h4>
          {(data?.modified.length ?? 0) === 0 ? <p className="muted">No modified tracked files.</p> : data?.modified.map((line) => <code key={line}>{line}</code>)}
          <h4>Untracked</h4>
          {(data?.untracked.length ?? 0) === 0 ? <p className="muted">No untracked files.</p> : data?.untracked.map((line) => <code key={line}>{line}</code>)}
        </Panel>
      </div>
    </section>
  );
}

function SettingsPage() {
  return (
    <section>
      <Header title="Settings" subtitle="Localhost dashboard settings will live here later." />
      <Empty title="No settings yet." action="CSV files remain the source of truth." />
    </section>
  );
}

function SimpleTablePage({ title, endpoint, empty }: { title: string; endpoint: string; empty: string }) {
  const { data } = useApi<Row[]>(endpoint);
  return (
    <section>
      <Header title={title} subtitle="Data is loaded from repository CSV files." />
      <Panel title={title}><MiniTable rows={data ?? []} empty={empty} /></Panel>
    </section>
  );
}

function StatusSelect({ product, onSaved }: { product: Row; onSaved: () => void }) {
  const [value, setValue] = useState(product.lifecycle_status || product.status || "DISCOVERED");
  const save = async (next: string) => {
    setValue(next);
    await fetch(`/api/products/${product.product_id}/lifecycle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to_status: next, criteria_met: "Changed from dashboard" })
    });
    onSaved();
  };
  return <select value={value} onChange={(event) => save(event.target.value)}>{productStatuses.map((status) => <option key={status}>{status}</option>)}</select>;
}

function Lifecycle({ current }: { current: string }) {
  return <div className="lifecycle">{productStatuses.slice(0, 10).map((status) => <span key={status} className={status === current ? "now" : ""}>{status}</span>)}</div>;
}

function MiniTable({ rows, empty }: { rows: Row[]; empty: string }) {
  if (rows.length === 0) return <p className="muted">{empty}</p>;
  const keys = Object.keys(rows[0]).slice(0, 6);
  return (
    <div className="miniTable">
      {rows.slice(0, 8).map((row, index) => (
        <div key={index} className="miniRow">{keys.map((key) => <span key={key}><b>{key}</b>{row[key] || "No data"}</span>)}</div>
      ))}
    </div>
  );
}

function Input({ label, value, set, required }: { label: string; value: string; set: (value: string) => void; required?: boolean }) {
  return <label className="field"><span>{label}</span><input value={value} onChange={(event) => set(event.target.value)} required={required} /></label>;
}

function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return <header className="pageHeader"><h1>{title}</h1><p>{subtitle}</p></header>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="panel"><h3>{title}</h3>{children}</div>;
}

function Metric({ title, value, detail }: { title: string; value: React.ReactNode; detail: string }) {
  return <div className="metric"><span>{title}</span><strong>{value}</strong><small>{detail}</small></div>;
}

function StatLine({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="statLine"><span>{label}</span><strong>{value}</strong></div>;
}

function Empty({ title, action }: { title: string; action: string }) {
  return <div className="empty"><strong>{title}</strong><span>{action}</span></div>;
}

function OpenUrl({ url, label }: { url?: string; label?: string }) {
  if (!url) return <span className="muted">No link</span>;
  return <a href={url} target="_blank" rel="noreferrer" title={label ?? "Open link"}><ExternalLink size={15} />{label}</a>;
}

function useApi<T>(endpoint: string, refresh = 0) {
  const [data, setData] = useState<T | null>(null);
  useEffect(() => {
    let active = true;
    fetch(endpoint).then((res) => res.json()).then((body) => { if (active) setData(body); });
    return () => { active = false; };
  }, [endpoint, refresh]);
  return { data };
}

function money(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function percent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

function titleCase(value: string) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formData(form: Record<string, string>, screenshot: File | null) {
  const data = new FormData();
  Object.entries(form).forEach(([key, value]) => data.append(key, value ?? ""));
  if (screenshot) data.append("screenshot", screenshot);
  return data;
}

createRoot(document.getElementById("root")!).render(<App />);
