import { z } from "zod";
import { CsvRepository, type CsvRecord } from "./csvRepository.js";
import { nextStableId } from "../services/ids.js";
import { normalizeOptionalNumber, parseInteger, parseMoney, parsePercent } from "../services/productParsing.js";

export const productLifecycleStatuses = [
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
] as const;

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine((value) => value === "" || URL.canParse(value), "Invalid URL");

const optionalNumber = (parser: (value: unknown) => number | undefined) =>
  z.preprocess((value) => {
    const parsed = parser(value);
    return parsed == null ? undefined : parsed;
  }, z.number().optional());

export const productInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  niche: z.string().trim().optional().default(""),
  category: z.string().trim().optional().default(""),
  platform: z.string().trim().optional().default("Shopee"),
  original_url: z.string().trim().min(1, "Shopee URL is required").refine((value) => URL.canParse(value), "Invalid URL"),
  affiliate_url: z.string().trim().min(1, "Affiliate URL is required").refine((value) => URL.canParse(value), "Invalid affiliate URL"),
  price: optionalNumber(parseMoney).refine((value) => value != null && value >= 0, "Price must be numeric"),
  commission_rate: optionalNumber(parsePercent).refine((value) => value == null || value >= 0, "Commission must be numeric").default(undefined),
  sales_count: optionalNumber(parseInteger).refine((value) => value == null || Number.isInteger(value), "Sales must be an integer").default(undefined),
  rating: optionalNumber(parseMoney).refine((value) => value == null || (value >= 0 && value <= 5), "Rating must be between 0 and 5").default(undefined),
  review_count: optionalNumber(parseInteger).refine((value) => value == null || Number.isInteger(value), "Reviews must be an integer").default(undefined),
  seller: z.string().trim().optional().default(""),
  brand: z.string().trim().optional().default(""),
  screenshot_path: z.string().trim().optional().default(""),
  notes: z.string().trim().optional().default("")
});

export type ProductInput = z.infer<typeof productInputSchema>;

export class ProductRepository {
  private readonly products: CsvRepository;
  private readonly lifecycleEvents: CsvRepository;
  private readonly affiliateLinks: CsvRepository;

  constructor(private readonly repoRoot: string) {
    this.products = new CsvRepository(repoRoot, "data/products.csv");
    this.lifecycleEvents = new CsvRepository(repoRoot, "data/product_lifecycle_events.csv");
    this.affiliateLinks = new CsvRepository(repoRoot, "data/affiliate_links.csv");
  }

  async all(): Promise<CsvRecord[]> {
    return this.products.all();
  }

  async find(productId: string): Promise<CsvRecord | undefined> {
    return (await this.all()).find((product) => product.product_id === productId);
  }

  async duplicateFor(urls: { original_url?: string; affiliate_url?: string }): Promise<CsvRecord | undefined> {
    const original = urls.original_url?.trim();
    const affiliate = urls.affiliate_url?.trim();
    return (await this.all()).find((product) => {
      return Boolean(
        (original && product.original_url === original) ||
        (affiliate && product.affiliate_url === affiliate)
      );
    });
  }

  async nextProductId(): Promise<string> {
    const existing = await this.all();
    return nextStableId(existing.map((product) => product.product_id), "P");
  }

  async create(input: ProductInput, today = new Date()): Promise<CsvRecord> {
    const data = productInputSchema.parse(input);
    const duplicate = await this.duplicateFor({ original_url: data.original_url, affiliate_url: data.affiliate_url });
    if (duplicate) throw new Error(`Duplicate product: ${duplicate.product_id}`);
    const existing = await this.all();
    const productId = nextStableId(
      existing.map((product) => product.product_id),
      "P"
    );

    const product: CsvRecord = {
      product_id: productId,
      name: data.name,
      category: data.category,
      subcategory: "",
      original_url: data.original_url,
      affiliate_url: data.affiliate_url,
      commission_rate: normalizeOptionalNumber(data.commission_rate),
      price: String(data.price),
      currency: "BRL",
      seller: data.seller,
      brand: data.brand,
      rating: normalizeOptionalNumber(data.rating),
      review_count: normalizeOptionalNumber(data.review_count),
      sales_count: normalizeOptionalNumber(data.sales_count),
      estimated_margin: "",
      platform: data.platform,
      market: "BR",
      discovered_date: toDate(today),
      lifecycle_status: "DISCOVERED",
      status: "DISCOVERED",
      product_score: "",
      opportunity_score: "",
      white_label_score: "",
      owner: "",
      related_creative_ids: "",
      screenshot_path: data.screenshot_path,
      compliance_notes: "",
      notes: data.notes,
      created_at: toDateTime(today),
      updated_at: toDateTime(today),
      niche: data.niche,
      status_reason: ""
    };

    await this.products.append(product);
    await this.recordLifecycleEvent(productId, "", "DISCOVERED", "Initial product creation", today);
    await this.recordAffiliateLink(product, today);
    return product;
  }

  async update(productId: string, updates: Partial<CsvRecord>): Promise<CsvRecord> {
    const rows = await this.all();
    const index = rows.findIndex((product) => product.product_id === productId);
    if (index === -1) throw new Error("Product not found");

    const now = toDateTime(new Date());
    const next = { ...rows[index], ...updates, product_id: productId, updated_at: now };
    rows[index] = next;
    await this.products.replaceAll(rows);
    return next;
  }

  async changeLifecycle(productId: string, toStatus: string, details: { criteria_met?: string; evidence_url?: string; owner?: string; notes?: string }, today = new Date()) {
    if (!productLifecycleStatuses.includes(toStatus as (typeof productLifecycleStatuses)[number])) {
      throw new Error("Invalid lifecycle status");
    }

    const product = await this.find(productId);
    if (!product) throw new Error("Product not found");

    const fromStatus = product.lifecycle_status || product.status || "";
    const updated = await this.update(productId, {
      lifecycle_status: toStatus,
      status: toStatus
    });
    await this.recordLifecycleEvent(productId, fromStatus, toStatus, details.criteria_met ?? "", today, details);
    return updated;
  }

  async lifecycleFor(productId: string): Promise<CsvRecord[]> {
    return (await this.lifecycleEvents.all()).filter((event) => event.product_id === productId);
  }

  private async recordLifecycleEvent(productId: string, fromStatus: string, toStatus: string, criteria: string, today: Date, details: { evidence_url?: string; owner?: string; notes?: string } = {}) {
    const events = await this.lifecycleEvents.all();
    await this.lifecycleEvents.append({
      event_id: nextStableId(events.map((event) => event.event_id), "EVT"),
      product_id: productId,
      from_status: fromStatus,
      to_status: toStatus,
      event_date: toDate(today),
      criteria_met: criteria,
      evidence_url: details.evidence_url ?? "",
      owner: details.owner ?? "",
      notes: details.notes ?? ""
    });
  }

  private async recordAffiliateLink(product: CsvRecord, today: Date) {
    if (!product.affiliate_url) return;
    const links = await this.affiliateLinks.all();
    const exists = links.some((link) => link.affiliate_url === product.affiliate_url || (link.product_id === product.product_id && link.platform === product.platform));
    if (exists) return;

    await this.affiliateLinks.append({
      link_id: nextStableId(links.map((link) => link.link_id), "LINK"),
      product_id: product.product_id,
      platform: product.platform || "Shopee",
      affiliate_url: product.affiliate_url,
      sub_id: "",
      campaign: "",
      source_platform: product.platform || "Shopee",
      creative_id: "",
      created_date: toDate(today),
      status: "active",
      notes: "Created from product quick add"
    });
  }
}

function toDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function toDateTime(date: Date): string {
  return date.toISOString();
}
