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

type AngleFactor = { level: string; reason: string };
type RankedAngle = { angle_id: string; factors: Record<string, AngleFactor>; signal: number };

type ProductDetail = {
  product: Row;
  lifecycleEvents: Row[];
  buyerHypotheses: Row[];
  angles: Row[];
  angleRanking: RankedAngle[];
  creativePacks: Row[];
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
  { id: "workspace", label: "Creative Workspace", icon: LayoutGrid },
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
  if (page === "workspace") return <WorkspacePage />;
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

function EvidenceBadge({ level }: { level?: string }) {
  const known = ["FACT", "SUPPORTED", "INFERENCE", "ASSUMPTION", "UNKNOWN"];
  const l = (level || "UNKNOWN").toUpperCase();
  const cls = known.includes(l) ? l.toLowerCase() : "unknown";
  return <span className={`ev ev-${cls}`}>{l}</span>;
}

function ProductIntelligence({ productId, signals, onSaved }: { productId: string; signals: Row[]; onSaved: () => void }) {
  const { data: meta } = useApi<{ evidenceLevels: string[]; productSignalTypes: string[] }>("/api/meta/evidence-levels");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ signal_type: "", value: "", evidence_level: "", source: "" });
  const [error, setError] = useState("");
  const levels = meta?.evidenceLevels ?? ["FACT", "SUPPORTED", "INFERENCE", "ASSUMPTION", "UNKNOWN"];
  const types = meta?.productSignalTypes ?? [];

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const response = await fetch(`/api/products/${productId}/signals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) {
      setError(body ? JSON.stringify(body.issues ?? body.error) : `Request failed (${response.status})`);
      return;
    }
    setForm({ signal_type: "", value: "", evidence_level: "", source: "" });
    setOpen(false);
    onSaved();
  };

  return (
    <div className="panel intel">
      <div className="intelHead">
        <h3>Product Intelligence</h3>
        <button className="ghost" type="button" onClick={() => setOpen((v) => !v)}>{open ? "Cancel" : "+ Add signal"}</button>
      </div>
      <p className="muted intelNote">O que sabemos sobre este produto. Cada linha carrega seu nivel de evidencia — inferencias nunca aparecem como fato.</p>
      {open && (
        <form className="intelForm" onSubmit={submit}>
          <label className="field"><span>Type</span>
            <input list="signalTypes" value={form.signal_type} onChange={(e) => setForm({ ...form, signal_type: e.target.value })} placeholder="demand, buyer_pain..." required />
            <datalist id="signalTypes">{types.map((t) => <option key={t} value={t} />)}</datalist>
          </label>
          <label className="field"><span>Evidence</span>
            <select value={form.evidence_level} onChange={(e) => setForm({ ...form, evidence_level: e.target.value })} required>
              <option value="">Select</option>
              {levels.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          <label className="field wide"><span>Value / what we believe</span>
            <input value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} required />
          </label>
          <label className="field"><span>Source</span>
            <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="shopee listing, review, hunch..." />
          </label>
          <button className="primary" type="submit">Add</button>
          {error && <p className="error">{error}</p>}
        </form>
      )}
      {signals.length === 0 ? (
        <p className="muted">No signals yet. Add the first thing you know (or assume) about this product.</p>
      ) : (
        <div className="intelList">
          {signals.map((s) => (
            <div key={s.signal_id} className="intelRow">
              <EvidenceBadge level={s.evidence_level} />
              <div className="intelBody">
                <span className="intelType">{s.signal_type}</span>
                <strong>{s.value}</strong>
                <span className="intelMeta">{[s.source, s.observed_date].filter(Boolean).join(" · ") || "no source"}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BuyerHypotheses({ productId, hypotheses, signals, onSaved }: { productId: string; hypotheses: Row[]; signals: Row[]; onSaved: () => void }) {
  const { data: meta } = useApi<{ persuasionMechanisms: { name: string; requires_evidence: boolean }[] }>("/api/meta/persuasion-mechanisms");
  const { data: levelsMeta } = useApi<{ evidenceLevels: string[] }>("/api/meta/evidence-levels");
  const mechanisms = meta?.persuasionMechanisms ?? [];
  const levels = levelsMeta?.evidenceLevels ?? ["FACT", "SUPPORTED", "INFERENCE", "ASSUMPTION", "UNKNOWN"];
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [form, setForm] = useState({ statement: "", problem: "", desire: "", motivation: "", objection: "", trigger: "", evidence_level: "", source: "" });
  const [error, setError] = useState("");

  const hasHardEvidence = signals.some((s) => ["FACT", "SUPPORTED"].includes((s.evidence_level || "").toUpperCase()));
  const evidenceMechSelected = selected.filter((name) => mechanisms.find((m) => m.name === name)?.requires_evidence);
  const showWarning = evidenceMechSelected.length > 0 && !hasHardEvidence;

  const toggle = (name: string) => setSelected((cur) => (cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name]));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (selected.length === 0) { setError("Select at least one mechanism"); return; }
    const response = await fetch(`/api/products/${productId}/buyer-hypotheses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, mechanism: selected.join("+") })
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) {
      setError(body ? JSON.stringify(body.issues ?? body.error) : `Request failed (${response.status})`);
      return;
    }
    setForm({ statement: "", problem: "", desire: "", motivation: "", objection: "", trigger: "", evidence_level: "", source: "" });
    setSelected([]);
    setOpen(false);
    onSaved();
  };

  return (
    <div className="panel intel">
      <div className="intelHead">
        <h3>Buyer Hypotheses</h3>
        <button className="ghost" type="button" onClick={() => setOpen((v) => !v)}>{open ? "Cancel" : "+ Add hypothesis"}</button>
      </div>
      <p className="muted intelNote">Quem compraria e por que — hipoteses acionaveis para angles, nao personas. Cada uma carrega evidencia + mecanismo.</p>
      {open && (
        <form className="intelForm" onSubmit={submit}>
          <label className="field wide"><span>Statement</span><input value={form.statement} onChange={(e) => setForm({ ...form, statement: e.target.value })} placeholder="Donos que gostam de compartilhar conteudo divertido com pets" required /></label>
          <label className="field"><span>Evidence</span>
            <select value={form.evidence_level} onChange={(e) => setForm({ ...form, evidence_level: e.target.value })} required>
              <option value="">Select</option>
              {levels.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          <label className="field"><span>Problem</span><input value={form.problem} onChange={(e) => setForm({ ...form, problem: e.target.value })} /></label>
          <label className="field"><span>Desire</span><input value={form.desire} onChange={(e) => setForm({ ...form, desire: e.target.value })} /></label>
          <label className="field"><span>Motivation</span><input value={form.motivation} onChange={(e) => setForm({ ...form, motivation: e.target.value })} /></label>
          <label className="field"><span>Objection</span><input value={form.objection} onChange={(e) => setForm({ ...form, objection: e.target.value })} /></label>
          <label className="field"><span>Trigger</span><input value={form.trigger} onChange={(e) => setForm({ ...form, trigger: e.target.value })} /></label>
          <label className="field"><span>Source</span><input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} /></label>
          <div className="field wide">
            <span>Mechanisms <small className="muted">(* exige evidencia)</small></span>
            <div className="mechPick">
              {mechanisms.map((m) => (
                <button type="button" key={m.name} className={`mechChip${selected.includes(m.name) ? " on" : ""}${m.requires_evidence ? " req" : ""}`} onClick={() => toggle(m.name)}>{m.name}{m.requires_evidence ? " *" : ""}</button>
              ))}
            </div>
          </div>
          {showWarning && <p className="warnLine">Mecanismo que exige evidencia ({evidenceMechSelected.join(", ")}) selecionado sem signal FACT/SUPPORTED de apoio. Registre a evidencia antes de usar como claim.</p>}
          <button className="primary" type="submit">Add hypothesis</button>
          {error && <p className="error">{error}</p>}
        </form>
      )}
      {hypotheses.length === 0 ? (
        <p className="muted">No buyer hypotheses yet. Add who would buy this and why.</p>
      ) : (
        <div className="hypList">
          {hypotheses.map((h) => (
            <div key={h.buyer_hypothesis_id} className="hypCard">
              <div className="hypTop">
                <span className="hypId">{h.buyer_hypothesis_id}</span>
                <EvidenceBadge level={h.evidence_level} />
                <span className="hypStatus">{h.status || "PROPOSED"}</span>
              </div>
              <strong>{h.statement}</strong>
              <div className="mechRow">{(h.mechanism || "").split("+").filter(Boolean).map((mm) => <span key={mm} className="mechTag">{mm.trim()}</span>)}</div>
              {(h.problem || h.desire || h.objection || h.trigger) && (
                <div className="hypMeta">
                  {h.problem && <span><b>problem</b> {h.problem}</span>}
                  {h.desire && <span><b>desire</b> {h.desire}</span>}
                  {h.objection && <span><b>objection</b> {h.objection}</span>}
                  {h.trigger && <span><b>trigger</b> {h.trigger}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FactorChip({ label, factor }: { label: string; factor?: AngleFactor }) {
  const lvl = (factor?.level || "UNKNOWN").toUpperCase();
  return <span className={`factor factor-${lvl.toLowerCase()}`} title={factor?.reason || ""}>{label}: {lvl}</span>;
}

function Angles({ productId, angles, ranking, hypotheses, signals, onSaved }: { productId: string; angles: Row[]; ranking: RankedAngle[]; hypotheses: Row[]; signals: Row[]; onSaved: () => void }) {
  const { data: mechMeta } = useApi<{ persuasionMechanisms: { name: string; requires_evidence: boolean }[] }>("/api/meta/persuasion-mechanisms");
  const { data: levelsMeta } = useApi<{ evidenceLevels: string[] }>("/api/meta/evidence-levels");
  const mechanisms = mechMeta?.persuasionMechanisms ?? [];
  const levels = levelsMeta?.evidenceLevels ?? ["FACT", "SUPPORTED", "INFERENCE", "ASSUMPTION", "UNKNOWN"];
  const rankingById = new Map(ranking.map((r) => [r.angle_id, r]));
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [form, setForm] = useState({ buyer_hypothesis_id: "", name: "", description: "", hook_direction: "", promise: "", creative_hypothesis: "", evidence_level: "", priority: "", success_metric: "", source: "" });
  const [error, setError] = useState("");

  const hasHardEvidence = signals.some((s) => ["FACT", "SUPPORTED"].includes((s.evidence_level || "").toUpperCase()));
  const evidenceMechSelected = selected.filter((name) => mechanisms.find((m) => m.name === name)?.requires_evidence);
  const showWarning = evidenceMechSelected.length > 0 && !hasHardEvidence;
  const toggle = (name: string) => setSelected((cur) => (cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name]));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!form.buyer_hypothesis_id) { setError("Select a buyer hypothesis"); return; }
    if (selected.length === 0) { setError("Select at least one mechanism"); return; }
    const response = await fetch(`/api/products/${productId}/angles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, mechanism: selected.join("+") })
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) {
      setError(body ? JSON.stringify(body.issues ?? body.error) : `Request failed (${response.status})`);
      return;
    }
    setForm({ buyer_hypothesis_id: "", name: "", description: "", hook_direction: "", promise: "", creative_hypothesis: "", evidence_level: "", priority: "", success_metric: "", source: "" });
    setSelected([]);
    setOpen(false);
    onSaved();
  };

  const ordered = [...angles].sort((a, b) => (rankingById.get(b.angle_id)?.signal ?? 0) - (rankingById.get(a.angle_id)?.signal ?? 0));

  return (
    <div className="panel intel">
      <div className="intelHead">
        <h3>Angles</h3>
        <button className="ghost" type="button" onClick={() => setOpen((v) => !v)} disabled={hypotheses.length === 0}>{open ? "Cancel" : "+ Add angle"}</button>
      </div>
      <p className="muted intelNote">Hipoteses de comunicacao (nascem de uma buyer hypothesis). Angle nao e format nem hook. Ordenados por ranking explicavel.</p>
      {hypotheses.length === 0 && <p className="muted">Adicione uma buyer hypothesis primeiro — todo angle nasce de uma.</p>}
      {open && (
        <form className="intelForm" onSubmit={submit}>
          <label className="field"><span>Buyer hypothesis</span>
            <select value={form.buyer_hypothesis_id} onChange={(e) => setForm({ ...form, buyer_hypothesis_id: e.target.value })} required>
              <option value="">Select</option>
              {hypotheses.map((h) => <option key={h.buyer_hypothesis_id} value={h.buyer_hypothesis_id}>{h.buyer_hypothesis_id} - {(h.statement || "").slice(0, 40)}</option>)}
            </select>
          </label>
          <label className="field"><span>Evidence</span>
            <select value={form.evidence_level} onChange={(e) => setForm({ ...form, evidence_level: e.target.value })} required>
              <option value="">Select</option>
              {levels.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          <label className="field wide"><span>Name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Transformacao divertida" required /></label>
          <label className="field wide"><span>Description</span><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <label className="field"><span>Hook direction</span><input value={form.hook_direction} onChange={(e) => setForm({ ...form, hook_direction: e.target.value })} /></label>
          <label className="field"><span>Promise</span><input value={form.promise} onChange={(e) => setForm({ ...form, promise: e.target.value })} /></label>
          <label className="field wide"><span>Creative hypothesis</span><input value={form.creative_hypothesis} onChange={(e) => setForm({ ...form, creative_hypothesis: e.target.value })} /></label>
          <label className="field"><span>Priority (1 = first)</span><input value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} /></label>
          <label className="field"><span>Success metric</span><input value={form.success_metric} onChange={(e) => setForm({ ...form, success_metric: e.target.value })} /></label>
          <div className="field wide">
            <span>Mechanisms <small className="muted">(* exige evidencia)</small></span>
            <div className="mechPick">{mechanisms.map((m) => <button type="button" key={m.name} className={`mechChip${selected.includes(m.name) ? " on" : ""}${m.requires_evidence ? " req" : ""}`} onClick={() => toggle(m.name)}>{m.name}{m.requires_evidence ? " *" : ""}</button>)}</div>
          </div>
          {showWarning && <p className="warnLine">Mecanismo que exige evidencia ({evidenceMechSelected.join(", ")}) sem signal FACT/SUPPORTED de apoio. Mantenha o claim honesto ate haver evidencia.</p>}
          <button className="primary" type="submit">Add angle</button>
          {error && <p className="error">{error}</p>}
        </form>
      )}
      {angles.length === 0 ? (
        <p className="muted">No angles yet. Turn a buyer hypothesis into a testable communication idea.</p>
      ) : (
        <div className="hypList">
          {ordered.map((a) => {
            const r = rankingById.get(a.angle_id);
            return (
              <div key={a.angle_id} className="hypCard">
                <div className="hypTop">
                  <span className="hypId">{a.angle_id}</span>
                  <EvidenceBadge level={a.evidence_level} />
                  {a.priority && <span className="prio">P{a.priority}</span>}
                  <span className="hypStatus">{a.status || "PROPOSED"}</span>
                </div>
                <strong>{a.name}</strong>
                {a.description && <span className="aDesc">{a.description}</span>}
                <div className="mechRow">{(a.mechanism || "").split("+").filter(Boolean).map((mm) => <span key={mm} className="mechTag">{mm.trim()}</span>)}</div>
                {(a.hook_direction || a.promise) && <div className="hypMeta">{a.hook_direction && <span><b>hook</b> {a.hook_direction}</span>}{a.promise && <span><b>promise</b> {a.promise}</span>}</div>}
                {r && (
                  <div className="scorecard">
                    <FactorChip label="Buyer" factor={r.factors.relevanceToBuyer} />
                    <FactorChip label="Evidence" factor={r.factors.evidenceStrength} />
                    <FactorChip label="Testability" factor={r.factors.testability} />
                    <FactorChip label="Novelty" factor={r.factors.novelty} />
                    <FactorChip label="History" factor={r.factors.historicalPerformance} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through to legacy path */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function CopyButton({ text, label = "Copy", small }: { text: string; label?: string; small?: boolean }) {
  const [done, setDone] = useState(false);
  const onClick = async () => {
    const ok = await copyText(text || "");
    setDone(ok);
    setTimeout(() => setDone(false), 1400);
  };
  return (
    <button type="button" className={`copyBtn${small ? " copyBtnSm" : ""}`} onClick={onClick} disabled={!text}>
      {done ? "Copied ✓" : label}
    </button>
  );
}

// Full operational sheet for a single creative pack. Renders EVERY populated
// field (no truncation) with copy buttons + a production view. Pure display of
// data already returned by the API — no schema/data changes.
function CreativePackDetail({ c, angles, hypotheses }: { c: BoardCreative; angles?: Row[]; hypotheses?: Row[] }) {
  const angle = (angles || []).find((a) => a.angle_id === c.angle_id);
  const hyp = (hypotheses || []).find((h) => h.buyer_hypothesis_id === c.buyer_hypothesis_id);
  const angleLabel = angle ? `${angle.angle_id} — ${angle.name}` : (c.angle_id || "—");
  const hypLabel = hyp ? `${hyp.buyer_hypothesis_id} — ${hyp.statement}` : (c.buyer_hypothesis_id || "—");
  const na = c.next_action;
  const scenes = (c.scenes || "").split(/\r?\n|;\s*/).map((s) => s.trim()).filter(Boolean);

  const copyAll = [
    `Creative ID: ${c.creative_id}`,
    `Product: ${c.product_id}`,
    `Buyer: ${hypLabel}`,
    `Angle: ${angleLabel}`,
    `Mechanism: ${c.mechanism || "—"}`,
    `Hypothesis: ${c.hypothesis || "—"}`,
    `Expected Learning: ${c.expected_learning || "—"}`,
    "",
    `HOOK (${c.hook_seconds || "0-3"}s): ${c.hook || "—"}`,
    "",
    `SCRIPT:\n${c.script || "—"}`,
    "",
    `SCENES:\n${c.scenes || "—"}`,
    "",
    `VISUAL DIRECTION:\n${c.visual_direction || "—"}`,
    "",
    `IMAGE PROMPT (Nano Banana):\n${c.image_prompt || "—"}`,
    "",
    `ANIMATION PROMPT (Higgsfield):\n${c.animation_prompt || "—"}`,
    "",
    `VOICEOVER:\n${c.voiceover || "—"}`,
    `ON-SCREEN TEXT: ${c.on_screen_text || "—"}`,
    `CTA: ${c.cta || "—"}`,
    "",
    `Platform: ${c.platform || "—"}`,
    `Duration: ${c.duration_seconds || "—"}`,
    `Success Metric: ${c.success_metric || "—"}`
  ].join("\n");

  return (
    <div className="packDetail">
      {/* 1. HEADER */}
      <div className="pdHeadRow">
        <div className="pdIds">
          <span className="hypId">{c.creative_id}</span>
          <span className="mut">{c.product_id}</span>
          {c.mechanism && <span className="mechTag">{c.mechanism}</span>}
          <span className={`ee ee-${(c.explore_or_exploit || "explore").toLowerCase()}`}>{c.explore_or_exploit || "EXPLORE"}</span>
          <EvidenceBadge level={c.evidence_level} />
          {c.owner && <span className={`who w-${c.owner.toLowerCase()}`}>{c.owner}</span>}
        </div>
        <CopyButton text={copyAll} label="Copy all" />
      </div>

      <div className="pdStatus">
        <span className="stratChip">Strategy: {c.strategy_status || "DRAFT"}</span>
        <span className="prodChip">Production: {c.production_status || "BRIEF"}</span>
        {na && <span className="wsNext">Next: {na.action}{na.tool ? ` · ${na.tool}` : ""}</span>}
      </div>

      <div className="pdGrid">
        <div><b>Buyer hypothesis</b><span>{hypLabel}</span></div>
        <div><b>Angle</b><span>{angleLabel}</span></div>
        <div><b>Mechanism</b><span>{c.mechanism || "—"}</span></div>
        <div><b>Platform</b><span>{c.platform || "—"}</span></div>
        <div><b>Duration</b><span>{c.duration_seconds || "—"}s</span></div>
        <div><b>Success metric</b><span>{c.success_metric || "—"}</span></div>
      </div>

      {/* 11. WHY THIS CREATIVE */}
      <div className="pdWhy">
        <h5>Why are we testing this?</h5>
        <p><b>Hypothesis:</b> {c.hypothesis || "—"}</p>
        <p><b>Expected learning:</b> {c.expected_learning || "—"}</p>
        <p className="mut">{angleLabel} · {hypLabel} · {c.mechanism || "—"}</p>
      </div>

      {/* 2. HOOK */}
      <section className="pdSec">
        <div className="pdSecHead"><h5>Hook <span className="mut">({c.hook_seconds || "0-3"}s · os 0–3s são críticos)</span></h5><CopyButton small text={c.hook || ""} label="Copy hook" /></div>
        <div className="pdHook">{c.hook || "—"}</div>
      </section>

      {/* 3. SCRIPT */}
      <section className="pdSec">
        <div className="pdSecHead"><h5>Script</h5><CopyButton small text={c.script || ""} label="Copy script" /></div>
        <pre className="pdText">{c.script || "—"}</pre>
      </section>

      {/* 4. SCENES */}
      <section className="pdSec">
        <div className="pdSecHead"><h5>Scenes</h5><CopyButton small text={c.scenes || ""} label="Copy scenes" /></div>
        {scenes.length > 1 ? (
          <ol className="pdScenes">{scenes.map((s, i) => <li key={i}>{s}</li>)}</ol>
        ) : (
          <pre className="pdText">{c.scenes || "—"}</pre>
        )}
      </section>

      {/* 5. VISUAL DIRECTION */}
      <section className="pdSec">
        <div className="pdSecHead"><h5>Visual direction</h5><CopyButton small text={c.visual_direction || ""} label="Copy" /></div>
        <pre className="pdText">{c.visual_direction || "—"}</pre>
      </section>

      {/* 6. NANO BANANA */}
      <section className="pdSec pdTool">
        <div className="pdSecHead"><h5>Image generation · <span className="toolName">Nano Banana</span></h5><CopyButton small text={c.image_prompt || ""} label="Copy image prompt" /></div>
        <p className="mut pdToolNote">Prompt da IMAGEM BASE. Copie e cole no Nano Banana — não é executado automaticamente.</p>
        <pre className="pdPrompt">{c.image_prompt || "—"}</pre>
      </section>

      {/* 7. HIGGSFIELD */}
      <section className="pdSec pdTool">
        <div className="pdSecHead"><h5>Animation · <span className="toolName">Higgsfield</span></h5><CopyButton small text={c.animation_prompt || ""} label="Copy animation prompt" /></div>
        <p className="mut pdToolNote">Prompt para animar a imagem base. Copie e cole no Higgsfield — não é executado automaticamente.</p>
        <pre className="pdPrompt">{c.animation_prompt || "—"}</pre>
      </section>

      {/* 8. VOICEOVER */}
      <section className="pdSec">
        <div className="pdSecHead"><h5>Voiceover</h5><CopyButton small text={c.voiceover || ""} label="Copy voiceover" /></div>
        <pre className="pdText">{c.voiceover || "—"}</pre>
      </section>

      {/* 9. ON-SCREEN TEXT */}
      <section className="pdSec">
        <div className="pdSecHead"><h5>On-screen text</h5><CopyButton small text={c.on_screen_text || ""} label="Copy text" /></div>
        <pre className="pdText">{c.on_screen_text || "—"}</pre>
      </section>

      {/* 10. CTA */}
      <section className="pdSec">
        <div className="pdSecHead"><h5>CTA</h5><CopyButton small text={c.cta || ""} label="Copy CTA" /></div>
        <div className="pdCta">{c.cta || "—"}</div>
      </section>

      {/* 12. PRODUCTION VIEW */}
      <section className="pdSec pdProd">
        <h5>Production view</h5>
        <div className="pdStep">
          <div className="pdStepHead"><b>STEP 1 — IMAGE</b><span className="toolName">Nano Banana</span><CopyButton small text={c.image_prompt || ""} label="Copy prompt" /></div>
          <div className="mut">Action: Generate base image · Status atual: {c.production_status || "BRIEF"}</div>
          <pre className="pdPrompt sm">{c.image_prompt || "—"}</pre>
        </div>
        <div className="pdStep">
          <div className="pdStepHead"><b>STEP 2 — ANIMATION</b><span className="toolName">Higgsfield</span><CopyButton small text={c.animation_prompt || ""} label="Copy prompt" /></div>
          <div className="mut">Action: Animate the image</div>
          <pre className="pdPrompt sm">{c.animation_prompt || "—"}</pre>
        </div>
        <div className="pdStep">
          <div className="pdStepHead"><b>STEP 3 — EDIT</b><span className="toolName">CapCut</span></div>
          <div className="pdEditGrid">
            <div><b>Script</b><pre className="pdText sm">{c.script || "—"}</pre></div>
            <div><b>Voiceover</b><pre className="pdText sm">{c.voiceover || "—"}</pre></div>
            <div><b>On-screen text</b><pre className="pdText sm">{c.on_screen_text || "—"}</pre></div>
            <div><b>CTA</b><pre className="pdText sm">{c.cta || "—"}</pre></div>
          </div>
        </div>
        <div className="pdStep">
          <div className="pdStepHead"><b>STEP 4 — READY TO POST</b></div>
          <div className="mut">Platform: {c.platform || "—"} · Duration: {c.duration_seconds || "—"}s · Success metric: {c.success_metric || "—"}</div>
        </div>
      </section>
    </div>
  );
}

function CreativePacks({ productId, packs, angles, hypotheses, onSaved }: { productId: string; packs: Row[]; angles: Row[]; hypotheses: Row[]; onSaved: () => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: levelsMeta } = useApi<{ evidenceLevels: string[] }>("/api/meta/evidence-levels");
  const { data: statusMeta } = useApi<{ exploreExploit: string[] }>("/api/meta/creative-statuses");
  const levels = levelsMeta?.evidenceLevels ?? ["FACT", "SUPPORTED", "INFERENCE", "ASSUMPTION", "UNKNOWN"];
  const modes = statusMeta?.exploreExploit ?? ["EXPLORE", "EXPLOIT"];
  const [open, setOpen] = useState(false);
  const [brief, setBrief] = useState("");
  const [error, setError] = useState("");
  const empty = { angle_id: "", hook: "", evidence_level: "", explore_or_exploit: "EXPLORE", platform: "TikTok", hook_seconds: "0-3", duration_seconds: "", script: "", scenes: "", visual_direction: "", image_prompt: "", animation_prompt: "", voiceover: "", on_screen_text: "", cta: "", success_metric: "", hypothesis: "", expected_learning: "", ai_operator: "claude-code" };
  const [form, setForm] = useState(empty);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const loadBrief = async () => {
    setError("");
    setBrief("");
    if (!form.angle_id) { setError("Select an angle first"); return; }
    const res = await fetch(`/api/products/${productId}/angles/${form.angle_id}/brief-context`);
    const body = await res.json().catch(() => null);
    setBrief(body ? JSON.stringify(body, null, 2) : `Failed (${res.status})`);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!form.angle_id) { setError("Select an angle"); return; }
    const res = await fetch(`/api/products/${productId}/creatives`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body) {
      setError(body ? JSON.stringify(body.issues ?? body.error) : `Request failed (${res.status})`);
      return;
    }
    setForm(empty);
    setBrief("");
    setOpen(false);
    onSaved();
  };

  return (
    <div className="panel intel">
      <div className="intelHead">
        <h3>Creative Packs</h3>
        <button className="ghost" type="button" onClick={() => setOpen((v) => !v)} disabled={angles.length === 0}>{open ? "Cancel" : "+ Add creative pack"}</button>
      </div>
      <p className="muted intelNote">A receita testavel de um criativo (nasce de um angle). Hook de 0-3s, roteiro, cenas, prompts Nano Banana/Higgsfield. Estrategia e hipotese ate o experimento.</p>
      {angles.length === 0 && <p className="muted">Crie um angle primeiro — todo creative pack nasce de um.</p>}
      {open && (
        <form className="intelForm" onSubmit={submit}>
          <label className="field"><span>Angle</span>
            <select value={form.angle_id} onChange={(e) => set("angle_id", e.target.value)} required>
              <option value="">Select</option>
              {angles.map((a) => <option key={a.angle_id} value={a.angle_id}>{a.angle_id} - {(a.name || "").slice(0, 34)}</option>)}
            </select>
          </label>
          <label className="field"><span>Evidence</span>
            <select value={form.evidence_level} onChange={(e) => set("evidence_level", e.target.value)} required>
              <option value="">Select</option>
              {levels.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          <label className="field"><span>Explore / Exploit</span>
            <select value={form.explore_or_exploit} onChange={(e) => set("explore_or_exploit", e.target.value)}>
              {modes.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label className="field"><span>Platform</span><input value={form.platform} onChange={(e) => set("platform", e.target.value)} /></label>
          <div className="field wide"><button className="ghost" type="button" onClick={loadBrief}>Load brief context (for Claude Code)</button></div>
          {brief && <pre className="briefBox">{brief}</pre>}
          <label className="field wide"><span>Hook (0-3s)</span><input value={form.hook} onChange={(e) => set("hook", e.target.value)} placeholder="Meu cachorro entrou normal... e saiu outra pessoa" required /></label>
          <label className="field"><span>Hook seconds</span><input value={form.hook_seconds} onChange={(e) => set("hook_seconds", e.target.value)} /></label>
          <label className="field"><span>Duration (s)</span><input value={form.duration_seconds} onChange={(e) => set("duration_seconds", e.target.value)} /></label>
          <label className="field wide"><span>Script</span><textarea value={form.script} onChange={(e) => set("script", e.target.value)} /></label>
          <label className="field wide"><span>Scenes</span><textarea value={form.scenes} onChange={(e) => set("scenes", e.target.value)} /></label>
          <label className="field wide"><span>Visual direction</span><textarea value={form.visual_direction} onChange={(e) => set("visual_direction", e.target.value)} /></label>
          <label className="field wide"><span>Image prompt (Nano Banana)</span><textarea value={form.image_prompt} onChange={(e) => set("image_prompt", e.target.value)} /></label>
          <label className="field wide"><span>Animation prompt (Higgsfield)</span><textarea value={form.animation_prompt} onChange={(e) => set("animation_prompt", e.target.value)} /></label>
          <label className="field"><span>Voiceover</span><input value={form.voiceover} onChange={(e) => set("voiceover", e.target.value)} /></label>
          <label className="field"><span>On-screen text</span><input value={form.on_screen_text} onChange={(e) => set("on_screen_text", e.target.value)} /></label>
          <label className="field"><span>CTA</span><input value={form.cta} onChange={(e) => set("cta", e.target.value)} /></label>
          <label className="field"><span>Success metric</span><input value={form.success_metric} onChange={(e) => set("success_metric", e.target.value)} /></label>
          <label className="field wide"><span>Hypothesis</span><input value={form.hypothesis} onChange={(e) => set("hypothesis", e.target.value)} /></label>
          <label className="field wide"><span>Expected learning</span><input value={form.expected_learning} onChange={(e) => set("expected_learning", e.target.value)} /></label>
          <button className="primary" type="submit">Add creative pack</button>
          {error && <p className="error">{error}</p>}
        </form>
      )}
      {packs.length === 0 ? (
        <p className="muted">No creative packs yet. Turn an angle into a testable creative recipe.</p>
      ) : (
        <div className="hypList">
          {packs.map((c) => (
            <div key={c.creative_id} className="hypCard">
              <div className="hypTop">
                <span className="hypId">{c.creative_id}</span>
                <span className="mechTag">{c.angle_id}</span>
                <span className={`ee ee-${(c.explore_or_exploit || "explore").toLowerCase()}`}>{c.explore_or_exploit || "EXPLORE"}</span>
                <EvidenceBadge level={c.evidence_level} />
                {c.owner && <span className={`who w-${c.owner.toLowerCase()}`}>{c.owner}</span>}
              </div>
              <strong>{c.hook}</strong>
              <div className="mechRow">
                <span className="stratChip">strategy: {c.strategy_status || "DRAFT"}</span>
                <span className="prodChip">prod: {c.production_status || "BRIEF"}</span>
              </div>
              {(c as BoardCreative).next_action && <div className="wsNext">Next: {(c as BoardCreative).next_action!.action}</div>}
              <div className="hypMeta">
                {c.platform && <span><b>platform</b> {c.platform}</span>}
                {c.cta && <span><b>cta</b> {c.cta}</span>}
                {c.success_metric && <span><b>metric</b> {c.success_metric}</span>}
              </div>
              <div className="pdOpenRow">
                <button type="button" className="ghost pdOpenBtn" onClick={() => setOpenId(openId === c.creative_id ? null : c.creative_id)}>
                  {openId === c.creative_id ? "Close creative" : "Open creative"}
                </button>
              </div>
              {openId === c.creative_id && <CreativePackDetail c={c as BoardCreative} angles={angles} hypotheses={hypotheses} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

type BoardCreative = Row & { next_action?: { tool: string; action: string } };

function WorkspaceCard({ creative, statuses, owners, onUpdate }: { creative: BoardCreative; statuses: string[]; owners: string[]; onUpdate: (patch: Record<string, string>) => void }) {
  const [openAssets, setOpenAssets] = useState(false);
  const [assets, setAssets] = useState({
    image_asset: creative.image_asset ?? "",
    video_asset: creative.video_asset ?? "",
    final_asset: creative.final_asset ?? "",
    production_notes: creative.production_notes ?? ""
  });
  const [openFull, setOpenFull] = useState(false);
  const na = creative.next_action;
  return (
    <div className="wsCard">
      <div className="wsTop">
        <b>{creative.creative_id}</b>
        <span className="mut">{creative.product_id}</span>
        {creative.owner && <span className={`who w-${creative.owner.toLowerCase()}`}>{creative.owner}</span>}
      </div>
      <div className="wsHook">{creative.hook}</div>
      <div className="mechRow">
        <span className="stratChip">strategy: {creative.strategy_status || "DRAFT"}</span>
        <span className="prodChip">prod: {creative.production_status || "BRIEF"}</span>
      </div>
      {na && <div className="wsNext">{na.action}{na.tool ? ` · ${na.tool}` : ""}</div>}
      <div className="pdOpenRow">
        <button type="button" className="ghost pdOpenBtn" onClick={() => setOpenFull((v) => !v)}>{openFull ? "Close creative" : "Open creative"}</button>
      </div>
      {openFull && <CreativePackDetail c={creative} />}
      <div className="wsControls">
        <select value={creative.production_status || "BRIEF"} onChange={(e) => onUpdate({ production_status: e.target.value })}>
          {statuses.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
        <select value={creative.owner || ""} onChange={(e) => onUpdate({ owner: e.target.value })}>
          <option value="">owner</option>
          {owners.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <button type="button" className="ghost wsAssetsBtn" onClick={() => setOpenAssets((v) => !v)}>{openAssets ? "Hide" : "Assets"}</button>
      </div>
      {openAssets && (
        <div className="wsAssets">
          <input placeholder="image_asset (Nano Banana)" value={assets.image_asset} onChange={(e) => setAssets({ ...assets, image_asset: e.target.value })} />
          <input placeholder="video_asset (Higgsfield)" value={assets.video_asset} onChange={(e) => setAssets({ ...assets, video_asset: e.target.value })} />
          <input placeholder="final_asset (CapCut)" value={assets.final_asset} onChange={(e) => setAssets({ ...assets, final_asset: e.target.value })} />
          <input placeholder="production_notes" value={assets.production_notes} onChange={(e) => setAssets({ ...assets, production_notes: e.target.value })} />
          <button type="button" className="primary" onClick={() => { onUpdate(assets); setOpenAssets(false); }}>Save assets</button>
        </div>
      )}
    </div>
  );
}

function WorkspacePage() {
  const [refresh, setRefresh] = useState(0);
  const { data } = useApi<{ creatives: BoardCreative[]; productionStatuses: string[] }>("/api/creatives/board", refresh);
  const { data: meta } = useApi<{ owners: string[] }>("/api/meta/creative-statuses");
  const statuses = data?.productionStatuses ?? ["BRIEF", "IMAGE", "ANIMATION", "EDIT", "READY_TO_POST", "PUBLISHED", "BLOCKED"];
  const owners = meta?.owners ?? ["JOAO", "PIETRA"];
  const creatives = data?.creatives ?? [];

  const update = async (productId: string, creativeId: string, patch: Record<string, string>) => {
    await fetch(`/api/products/${productId}/creatives/${creativeId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch)
    });
    setRefresh((n) => n + 1);
  };

  return (
    <section>
      <Header title="Creative Workspace" subtitle="Esteira de producao. Strategy e production sao separados. Who / What / Next action por creative." />
      {creatives.length === 0 ? (
        <Empty title="No creatives in production." action="Aprove creative packs de um produto para preencher o quadro." />
      ) : (
        <div className="wsBoard">
          {statuses.map((s) => {
            const cards = creatives.filter((c) => (c.production_status || "BRIEF") === s);
            return (
              <div key={s} className="wsCol">
                <h4>{s} <span>{cards.length}</span></h4>
                {cards.map((c) => (
                  <WorkspaceCard key={c.creative_id} creative={c} statuses={statuses} owners={owners} onUpdate={(patch) => update(c.product_id, c.creative_id, patch)} />
                ))}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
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
      <ProductIntelligence productId={p.product_id} signals={data.signals} onSaved={() => setRefresh((n) => n + 1)} />
      <BuyerHypotheses productId={p.product_id} hypotheses={data.buyerHypotheses} signals={data.signals} onSaved={() => setRefresh((n) => n + 1)} />
      <Angles productId={p.product_id} angles={data.angles} ranking={data.angleRanking} hypotheses={data.buyerHypotheses} signals={data.signals} onSaved={() => setRefresh((n) => n + 1)} />
      <CreativePacks productId={p.product_id} packs={data.creativePacks} angles={data.angles} hypotheses={data.buyerHypotheses} onSaved={() => setRefresh((n) => n + 1)} />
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
