import { z } from "zod";
import { CsvRepository, type CsvRecord } from "./csvRepository.js";
import { nextStableId } from "../services/ids.js";
import { normalizeOptionalNumber, parseInteger, parseMoney, parsePercent } from "../services/productParsing.js";
import { evidenceLevels } from "../services/evidence.js";
import { isValidMechanismList } from "../services/persuasion.js";
import { strategyStatuses, productionStatuses, creativeOwners } from "../services/production.js";

export const productSignalSchema = z.object({
  signal_type: z.string().trim().min(1, "Signal type is required"),
  value: z.string().trim().min(1, "Value is required"),
  evidence_level: z.enum(evidenceLevels),
  source: z.string().trim().optional().default(""),
  source_url: z.string().trim().optional().default(""),
  platform: z.string().trim().optional().default(""),
  confidence: z.string().trim().optional().default(""),
  notes: z.string().trim().optional().default("")
});

export type ProductSignalInput = z.input<typeof productSignalSchema>;

export const buyerHypothesisStatuses = ["PROPOSED", "TESTING", "SUPPORTED", "REJECTED"] as const;

export const buyerHypothesisSchema = z.object({
  statement: z.string().trim().min(1, "Statement is required"),
  mechanism: z.string().trim().min(1, "Mechanism is required").refine(isValidMechanismList, "Unknown persuasion mechanism"),
  evidence_level: z.enum(evidenceLevels),
  problem: z.string().trim().optional().default(""),
  desire: z.string().trim().optional().default(""),
  motivation: z.string().trim().optional().default(""),
  objection: z.string().trim().optional().default(""),
  trigger: z.string().trim().optional().default(""),
  confidence: z.string().trim().optional().default(""),
  source: z.string().trim().optional().default(""),
  status: z.enum(buyerHypothesisStatuses).optional().default("PROPOSED"),
  notes: z.string().trim().optional().default("")
});

export type BuyerHypothesisInput = z.input<typeof buyerHypothesisSchema>;

export const angleStatuses = ["PROPOSED", "SELECTED", "TESTING", "WINNER", "LOSER", "ITERATE"] as const;

export const angleSchema = z.object({
  buyer_hypothesis_id: z.string().trim().min(1, "Buyer hypothesis is required"),
  name: z.string().trim().min(1, "Name is required"),
  mechanism: z.string().trim().min(1, "Mechanism is required").refine(isValidMechanismList, "Unknown persuasion mechanism"),
  evidence_level: z.enum(evidenceLevels),
  description: z.string().trim().optional().default(""),
  problem: z.string().trim().optional().default(""),
  desire: z.string().trim().optional().default(""),
  hook_direction: z.string().trim().optional().default(""),
  promise: z.string().trim().optional().default(""),
  creative_hypothesis: z.string().trim().optional().default(""),
  confidence: z.string().trim().optional().default(""),
  source: z.string().trim().optional().default(""),
  priority: z.string().trim().optional().default(""),
  status: z.enum(angleStatuses).optional().default("PROPOSED"),
  success_metric: z.string().trim().optional().default(""),
  notes: z.string().trim().optional().default("")
});

export type AngleInput = z.input<typeof angleSchema>;

export const exploreExploitValues = ["EXPLORE", "EXPLOIT"] as const;

const optionalOwner = z.string().trim().optional().default("").refine(
  (v) => v === "" || (creativeOwners as readonly string[]).includes(v.toUpperCase()),
  "Owner must be JOAO or PIETRA"
);

export const creativeSchema = z.object({
  angle_id: z.string().trim().min(1, "Angle is required"),
  hook: z.string().trim().min(1, "Hook is required"),
  evidence_level: z.enum(evidenceLevels),
  mechanism: z.string().trim().optional().default("").refine((v) => v === "" || isValidMechanismList(v), "Unknown persuasion mechanism"),
  explore_or_exploit: z.enum(exploreExploitValues).optional().default("EXPLORE"),
  strategy_status: z.enum(strategyStatuses).optional().default("DRAFT"),
  production_status: z.enum(productionStatuses).optional().default("BRIEF"),
  owner: optionalOwner,
  hook_seconds: z.string().trim().optional().default("0-3"),
  script: z.string().trim().optional().default(""),
  scenes: z.string().trim().optional().default(""),
  visual_direction: z.string().trim().optional().default(""),
  image_prompt: z.string().trim().optional().default(""),
  animation_prompt: z.string().trim().optional().default(""),
  voiceover: z.string().trim().optional().default(""),
  on_screen_text: z.string().trim().optional().default(""),
  cta: z.string().trim().optional().default(""),
  platform: z.string().trim().optional().default(""),
  duration_seconds: z.string().trim().optional().default(""),
  success_metric: z.string().trim().optional().default(""),
  hypothesis: z.string().trim().optional().default(""),
  expected_learning: z.string().trim().optional().default(""),
  source: z.string().trim().optional().default(""),
  variation_of: z.string().trim().optional().default(""),
  test_group: z.string().trim().optional().default(""),
  image_asset: z.string().trim().optional().default(""),
  video_asset: z.string().trim().optional().default(""),
  final_asset: z.string().trim().optional().default(""),
  production_notes: z.string().trim().optional().default(""),
  ai_operator: z.string().trim().optional().default(""),
  notes: z.string().trim().optional().default("")
});

export type CreativeInput = z.input<typeof creativeSchema>;

export const creativeUpdateSchema = z.object({
  strategy_status: z.enum(strategyStatuses).optional(),
  production_status: z.enum(productionStatuses).optional(),
  owner: z.string().trim().refine((v) => v === "" || (creativeOwners as readonly string[]).includes(v.toUpperCase()), "Owner must be JOAO or PIETRA").optional(),
  image_asset: z.string().trim().optional(),
  video_asset: z.string().trim().optional(),
  final_asset: z.string().trim().optional(),
  production_notes: z.string().trim().optional()
});

export type CreativeUpdateInput = z.input<typeof creativeUpdateSchema>;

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
  private readonly signals: CsvRepository;
  private readonly buyerHypotheses: CsvRepository;
  private readonly angles: CsvRepository;
  private readonly creatives: CsvRepository;

  constructor(private readonly repoRoot: string) {
    this.products = new CsvRepository(repoRoot, "data/products.csv");
    this.lifecycleEvents = new CsvRepository(repoRoot, "data/product_lifecycle_events.csv");
    this.affiliateLinks = new CsvRepository(repoRoot, "data/affiliate_links.csv");
    this.signals = new CsvRepository(repoRoot, "data/product_signals.csv");
    this.buyerHypotheses = new CsvRepository(repoRoot, "data/buyer_hypotheses.csv");
    this.angles = new CsvRepository(repoRoot, "data/angles.csv");
    this.creatives = new CsvRepository(repoRoot, "data/creatives.csv");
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

  async signalsFor(productId: string): Promise<CsvRecord[]> {
    return (await this.signals.all()).filter((signal) => signal.product_id === productId);
  }

  async addSignal(productId: string, input: ProductSignalInput, today = new Date()): Promise<CsvRecord> {
    const data = productSignalSchema.parse(input);
    const product = await this.find(productId);
    if (!product) throw new Error("Product not found");

    const signals = await this.signals.all();
    const signal: CsvRecord = {
      signal_id: nextStableId(signals.map((item) => item.signal_id), "SIG"),
      product_id: productId,
      source: data.source,
      source_url: data.source_url,
      signal_type: data.signal_type,
      platform: data.platform,
      market: product.market || "BR",
      category: product.category || "",
      value: data.value,
      observed_date: toDate(today),
      confidence: data.confidence,
      notes: data.notes,
      evidence_level: data.evidence_level
    };
    await this.signals.append(signal);
    return signal;
  }

  async buyerHypothesesFor(productId: string): Promise<CsvRecord[]> {
    return (await this.buyerHypotheses.all()).filter((row) => row.product_id === productId);
  }

  async addBuyerHypothesis(productId: string, input: BuyerHypothesisInput): Promise<CsvRecord> {
    const data = buyerHypothesisSchema.parse(input);
    const product = await this.find(productId);
    if (!product) throw new Error("Product not found");

    const rows = await this.buyerHypotheses.all();
    const hypothesis: CsvRecord = {
      buyer_hypothesis_id: nextStableId(rows.map((row) => row.buyer_hypothesis_id), "H"),
      product_id: productId,
      statement: data.statement,
      problem: data.problem,
      desire: data.desire,
      motivation: data.motivation,
      objection: data.objection,
      trigger: data.trigger,
      mechanism: data.mechanism,
      evidence_level: data.evidence_level,
      confidence: data.confidence,
      source: data.source,
      status: data.status,
      notes: data.notes
    };
    await this.buyerHypotheses.append(hypothesis);
    return hypothesis;
  }

  async anglesFor(productId: string): Promise<CsvRecord[]> {
    return (await this.angles.all()).filter((row) => row.product_id === productId);
  }

  async addAngle(productId: string, input: AngleInput): Promise<CsvRecord> {
    const data = angleSchema.parse(input);
    const product = await this.find(productId);
    if (!product) throw new Error("Product not found");

    const hypotheses = await this.buyerHypothesesFor(productId);
    if (!hypotheses.some((h) => h.buyer_hypothesis_id === data.buyer_hypothesis_id)) {
      throw new Error("Buyer hypothesis not found for this product");
    }

    const rows = await this.angles.all();
    const angle: CsvRecord = {
      angle_id: nextStableId(rows.map((row) => row.angle_id), "A"),
      product_id: productId,
      buyer_hypothesis_id: data.buyer_hypothesis_id,
      name: data.name,
      description: data.description,
      problem: data.problem,
      desire: data.desire,
      mechanism: data.mechanism,
      hook_direction: data.hook_direction,
      promise: data.promise,
      creative_hypothesis: data.creative_hypothesis,
      evidence_level: data.evidence_level,
      confidence: data.confidence,
      source: data.source,
      priority: data.priority,
      status: data.status,
      success_metric: data.success_metric,
      notes: data.notes
    };
    await this.angles.append(angle);
    return angle;
  }

  async creativesFor(productId: string): Promise<CsvRecord[]> {
    return (await this.creatives.all()).filter((row) => row.product_id === productId);
  }

  async addCreative(productId: string, input: CreativeInput): Promise<CsvRecord> {
    const data = creativeSchema.parse(input);
    const product = await this.find(productId);
    if (!product) throw new Error("Product not found");

    const angles = await this.anglesFor(productId);
    const angle = angles.find((row) => row.angle_id === data.angle_id);
    if (!angle) throw new Error("Angle not found for this product");

    const rows = await this.creatives.all();
    const creative: CsvRecord = {
      creative_id: nextStableId(rows.map((row) => row.creative_id), "C"),
      product_id: productId,
      buyer_hypothesis_id: angle.buyer_hypothesis_id || "",
      angle_id: data.angle_id,
      mechanism: data.mechanism || angle.mechanism || "",
      hook: data.hook,
      hook_seconds: data.hook_seconds,
      script: data.script,
      scenes: data.scenes,
      visual_direction: data.visual_direction,
      image_prompt: data.image_prompt,
      animation_prompt: data.animation_prompt,
      voiceover: data.voiceover,
      on_screen_text: data.on_screen_text,
      cta: data.cta,
      platform: data.platform,
      duration_seconds: data.duration_seconds,
      success_metric: data.success_metric,
      hypothesis: data.hypothesis,
      expected_learning: data.expected_learning,
      explore_or_exploit: data.explore_or_exploit,
      evidence_level: data.evidence_level,
      source: data.source,
      variation_of: data.variation_of,
      test_group: data.test_group,
      strategy_status: data.strategy_status,
      production_status: data.production_status,
      owner: data.owner ? data.owner.toUpperCase() : "",
      image_asset: data.image_asset,
      video_asset: data.video_asset,
      final_asset: data.final_asset,
      production_notes: data.production_notes,
      ai_operator: data.ai_operator,
      notes: data.notes
    };
    await this.creatives.append(creative);
    return creative;
  }

  async updateCreative(productId: string, creativeId: string, input: CreativeUpdateInput): Promise<CsvRecord> {
    const data = creativeUpdateSchema.parse(input);
    const rows = await this.creatives.all();
    const index = rows.findIndex((row) => row.creative_id === creativeId && row.product_id === productId);
    if (index === -1) throw new Error("Creative not found for this product");

    const patch: CsvRecord = {};
    if (data.strategy_status !== undefined) patch.strategy_status = data.strategy_status;
    if (data.production_status !== undefined) patch.production_status = data.production_status;
    if (data.owner !== undefined) patch.owner = data.owner ? data.owner.toUpperCase() : "";
    if (data.image_asset !== undefined) patch.image_asset = data.image_asset;
    if (data.video_asset !== undefined) patch.video_asset = data.video_asset;
    if (data.final_asset !== undefined) patch.final_asset = data.final_asset;
    if (data.production_notes !== undefined) patch.production_notes = data.production_notes;

    const next = { ...rows[index], ...patch };
    rows[index] = next;
    await this.creatives.replaceAll(rows);
    return next;
  }

  async allCreatives(): Promise<CsvRecord[]> {
    return this.creatives.all();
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
