import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CsvRepository } from "../repositories/csvRepository.js";
import { ProductRepository, productInputSchema } from "../repositories/productRepository.js";
import { nextStableId } from "../services/ids.js";
import { sumPerformance } from "../services/metrics.js";
import { rankAngles } from "../services/ranking.js";
import { buildBriefContext } from "../services/briefContext.js";
import { nextActionFor } from "../services/production.js";

const productsHeader = "product_id,name,category,subcategory,original_url,affiliate_url,commission_rate,price,currency,seller,brand,rating,review_count,sales_count,estimated_margin,platform,market,discovered_date,lifecycle_status,status,product_score,opportunity_score,white_label_score,owner,related_creative_ids,compliance_notes,notes,niche,status_reason";
const lifecycleHeader = "event_id,product_id,from_status,to_status,event_date,criteria_met,evidence_url,owner,notes";
const affiliateLinksHeader = "link_id,product_id,platform,affiliate_url,sub_id,campaign,source_platform,creative_id,created_date,status,notes";
const productSignalsHeader = "signal_id,product_id,source,source_url,signal_type,platform,market,category,value,observed_date,confidence,notes,evidence_level";
const buyerHypothesesHeader = "buyer_hypothesis_id,product_id,statement,problem,desire,motivation,objection,trigger,mechanism,evidence_level,confidence,source,status,notes";
const anglesHeader = "angle_id,product_id,buyer_hypothesis_id,name,description,problem,desire,mechanism,hook_direction,promise,creative_hypothesis,evidence_level,confidence,source,priority,status,success_metric,notes";
const creativesHeader = "creative_id,product_id,buyer_hypothesis_id,angle_id,mechanism,hook,hook_seconds,script,scenes,visual_direction,image_prompt,animation_prompt,voiceover,on_screen_text,cta,platform,duration_seconds,success_metric,hypothesis,expected_learning,explore_or_exploit,evidence_level,source,variation_of,test_group,strategy_status,production_status,owner,image_asset,video_asset,final_asset,production_notes,ai_operator,notes";

describe("CSV repository", () => {
  it("reads an empty CSV as an empty array", async () => {
    const root = await testRepo();
    const repo = new CsvRepository(root, "data/products.csv");
    expect(await repo.all()).toEqual([]);
  });

  it("writes and reads CSV rows", async () => {
    const root = await testRepo();
    const repo = new CsvRepository(root, "data/products.csv");
    await repo.append({ product_id: "P001", name: "Test", category: "Beauty" });
    const rows = await repo.all();
    expect(rows).toHaveLength(1);
    expect(rows[0].product_id).toBe("P001");
  });
});

describe("Product repository", () => {
  it("generates stable product IDs", () => {
    expect(nextStableId(["P001", "P002", "CR009"], "P")).toBe("P003");
  });

  it("validates product input", () => {
    const result = productInputSchema.safeParse({
      name: "",
      category: "Beauty",
      platform: "Shopee",
      original_url: "not-url",
      price: "abc",
      commission_rate: "10"
    });
    expect(result.success).toBe(false);
  });

  it("creates a product and lifecycle event", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    const product = await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));

    expect(product.product_id).toBe("P001");
    expect(product.lifecycle_status).toBe("DISCOVERED");
    expect(product.discovered_date).toBe("2026-08-27");
    expect(product.niche).toBe("Pet");
    expect(await repo.lifecycleFor("P001")).toHaveLength(1);
  });

  it("updates product data", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct());
    const updated = await repo.update("P001", { name: "Updated product" });
    expect(updated.name).toBe("Updated product");
  });

  it("records lifecycle changes without losing history", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    await repo.changeLifecycle("P001", "TESTING", { criteria_met: "Ready to test" }, new Date("2026-08-28T00:00:00.000Z"));

    const events = await repo.lifecycleFor("P001");
    expect(events).toHaveLength(2);
    expect(events[1].from_status).toBe("DISCOVERED");
    expect(events[1].to_status).toBe("TESTING");
  });

  it("adds a product intelligence signal with an evidence level", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    const signal = await repo.addSignal(
      "P001",
      { signal_type: "buyer_pain", value: "Owners want cute photos of their dog", evidence_level: "INFERENCE", source: "product type + reviews" },
      new Date("2026-08-27T00:00:00.000Z")
    );

    expect(signal.signal_id).toBe("SIG001");
    expect(signal.evidence_level).toBe("INFERENCE");
    const signals = await repo.signalsFor("P001");
    expect(signals).toHaveLength(1);
    expect(signals[0].signal_type).toBe("buyer_pain");
  });

  it("rejects a signal with an invalid evidence level", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    await expect(
      repo.addSignal("P001", { signal_type: "demand", value: "high", evidence_level: "TOTALLY_TRUE" } as never)
    ).rejects.toThrow();
  });

  it("adds a buyer hypothesis with mechanisms and evidence level", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    const hypothesis = await repo.addBuyerHypothesis("P001", {
      statement: "Owners who love sharing fun content with their pets",
      mechanism: "IDENTITY+ENTERTAINMENT",
      evidence_level: "ASSUMPTION",
      desire: "Share cute content"
    });

    expect(hypothesis.buyer_hypothesis_id).toBe("H001");
    expect(hypothesis.mechanism).toBe("IDENTITY+ENTERTAINMENT");
    expect(hypothesis.status).toBe("PROPOSED");
    const rows = await repo.buyerHypothesesFor("P001");
    expect(rows).toHaveLength(1);
  });

  it("rejects a buyer hypothesis with an unknown mechanism", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    await expect(
      repo.addBuyerHypothesis("P001", { statement: "x", mechanism: "MIND_CONTROL", evidence_level: "ASSUMPTION" })
    ).rejects.toThrow();
  });

  it("adds an angle linked to a buyer hypothesis", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    const hyp = await repo.addBuyerHypothesis("P001", { statement: "Owners who love fun content", mechanism: "IDENTITY", evidence_level: "ASSUMPTION" });
    const angle = await repo.addAngle("P001", {
      buyer_hypothesis_id: hyp.buyer_hypothesis_id,
      name: "My dog became someone else",
      mechanism: "IDENTITY+ENTERTAINMENT",
      evidence_level: "ASSUMPTION",
      promise: "An unexpected visual transformation"
    });

    expect(angle.angle_id).toBe("A001");
    expect(angle.status).toBe("PROPOSED");
    expect((await repo.anglesFor("P001"))).toHaveLength(1);
  });

  it("rejects an angle referencing a non-existent buyer hypothesis", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    await expect(
      repo.addAngle("P001", { buyer_hypothesis_id: "H999", name: "x", mechanism: "IDENTITY", evidence_level: "ASSUMPTION" })
    ).rejects.toThrow();
  });

  it("adds a creative pack that inherits the angle chain", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    const hyp = await repo.addBuyerHypothesis("P001", { statement: "Owners who love fun content", mechanism: "IDENTITY", evidence_level: "ASSUMPTION" });
    const angle = await repo.addAngle("P001", { buyer_hypothesis_id: hyp.buyer_hypothesis_id, name: "Transformation", mechanism: "IDENTITY+ENTERTAINMENT", evidence_level: "ASSUMPTION" });
    const creative = await repo.addCreative("P001", {
      angle_id: angle.angle_id,
      hook: "My dog walked in normal and walked out someone else",
      evidence_level: "ASSUMPTION",
      platform: "TikTok"
    });

    expect(creative.creative_id).toBe("C001");
    expect(creative.buyer_hypothesis_id).toBe(hyp.buyer_hypothesis_id);
    expect(creative.mechanism).toBe("IDENTITY+ENTERTAINMENT");
    expect(creative.explore_or_exploit).toBe("EXPLORE");
    expect(creative.strategy_status).toBe("DRAFT");
    expect(creative.production_status).toBe("BRIEF");
    expect((await repo.creativesFor("P001"))).toHaveLength(1);
  });

  it("rejects a creative pack referencing a non-existent angle", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    await expect(
      repo.addCreative("P001", { angle_id: "A999", hook: "x", evidence_level: "ASSUMPTION" })
    ).rejects.toThrow();
  });

  it("moves production and owner independently of strategy", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    const hyp = await repo.addBuyerHypothesis("P001", { statement: "Fun content", mechanism: "IDENTITY", evidence_level: "ASSUMPTION" });
    const angle = await repo.addAngle("P001", { buyer_hypothesis_id: hyp.buyer_hypothesis_id, name: "T", mechanism: "IDENTITY", evidence_level: "ASSUMPTION" });
    await repo.addCreative("P001", { angle_id: angle.angle_id, hook: "hook", evidence_level: "ASSUMPTION" });
    const updated = await repo.updateCreative("P001", "C001", { strategy_status: "WINNER", production_status: "READY_TO_POST", owner: "PIETRA" });
    expect(updated.strategy_status).toBe("WINNER");
    expect(updated.production_status).toBe("READY_TO_POST");
    expect(updated.owner).toBe("PIETRA");
  });

  it("rejects an invalid owner", async () => {
    const root = await testRepo();
    const repo = new ProductRepository(root);
    await repo.create(validProduct(), new Date("2026-08-27T00:00:00.000Z"));
    const hyp = await repo.addBuyerHypothesis("P001", { statement: "Fun", mechanism: "IDENTITY", evidence_level: "ASSUMPTION" });
    const angle = await repo.addAngle("P001", { buyer_hypothesis_id: hyp.buyer_hypothesis_id, name: "T", mechanism: "IDENTITY", evidence_level: "ASSUMPTION" });
    await repo.addCreative("P001", { angle_id: angle.angle_id, hook: "hook", evidence_level: "ASSUMPTION" });
    await expect(repo.updateCreative("P001", "C001", { owner: "CARLOS" })).rejects.toThrow();
  });
});

describe("production next action", () => {
  it("maps production stage to tool and action", () => {
    expect(nextActionFor("IMAGE").tool).toBe("Nano Banana");
    expect(nextActionFor("ANIMATION").tool).toBe("Higgsfield");
    expect(nextActionFor("EDIT").tool).toBe("CapCut");
    expect(nextActionFor("READY_TO_POST").action).toContain("Publish");
  });
});

describe("brief context", () => {
  it("stays in explore mode when there are no learnings", () => {
    const context = buildBriefContext(
      { product_id: "P001", name: "Dog costume", niche: "Pet", category: "Roupas", price: "42.93", commission_rate: "10.5", rating: "4.8" },
      [],
      { buyer_hypothesis_id: "H001", statement: "Owners who love fun content" },
      { angle_id: "A001", mechanism: "IDENTITY+ENTERTAINMENT" },
      []
    );
    expect(context.mode).toBe("explore");
    expect(context.history.hasHistory).toBe(false);
    expect(context.evidenceReminder).toContain("hypothesis");
  });
});

describe("angle ranking", () => {
  it("marks historical performance UNKNOWN when there are no learnings", () => {
    const angles = [
      { angle_id: "A001", buyer_hypothesis_id: "H001", mechanism: "IDENTITY+ENTERTAINMENT", evidence_level: "ASSUMPTION" },
      { angle_id: "A002", buyer_hypothesis_id: "H001", mechanism: "DEMONSTRATION", evidence_level: "INFERENCE" }
    ];
    const hypotheses = [{ buyer_hypothesis_id: "H001", evidence_level: "INFERENCE" }];
    const ranked = rankAngles(angles as never, hypotheses as never, []);
    expect(ranked).toHaveLength(2);
    expect(ranked.every((r) => r.factors.historicalPerformance.level === "UNKNOWN")).toBe(true);
    // ranking returns a defined sort signal without inventing history
    expect(typeof ranked[0].signal).toBe("number");
  });
});

describe("metrics", () => {
  it("calculates basic performance metrics", () => {
    const result = sumPerformance([
      { views: "1000", clicks: "50", affiliate_orders: "5", commission: "100" },
      { views: "500", clicks: "10", affiliate_orders: "1", commission: "20" }
    ]);

    expect(result.views).toBe(1500);
    expect(result.clicks).toBe(60);
    expect(result.orders).toBe(6);
    expect(result.ctr).toBeCloseTo(0.04);
    expect(result.conversionRate).toBeCloseTo(0.1);
    expect(result.commissionPer1000Views).toBeCloseTo(80);
  });
});

async function testRepo() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "commerce-os-"));
  await fs.mkdir(path.join(root, "data"), { recursive: true });
  await fs.writeFile(path.join(root, "data/products.csv"), `${productsHeader}\n`, "utf8");
  await fs.writeFile(path.join(root, "data/product_lifecycle_events.csv"), `${lifecycleHeader}\n`, "utf8");
  await fs.writeFile(path.join(root, "data/affiliate_links.csv"), `${affiliateLinksHeader}\n`, "utf8");
  await fs.writeFile(path.join(root, "data/product_signals.csv"), `${productSignalsHeader}\n`, "utf8");
  await fs.writeFile(path.join(root, "data/buyer_hypotheses.csv"), `${buyerHypothesesHeader}\n`, "utf8");
  await fs.writeFile(path.join(root, "data/angles.csv"), `${anglesHeader}\n`, "utf8");
  await fs.writeFile(path.join(root, "data/creatives.csv"), `${creativesHeader}\n`, "utf8");
  return root;
}

function validProduct() {
  return {
    name: "Mini hair styler",
    category: "Beauty",
    platform: "Shopee",
    original_url: "https://shopee.com.br/product/1",
    affiliate_url: "https://shopee.com.br/affiliate/1",
    price: 49.9,
    commission_rate: 8,
    sales_count: 100,
    rating: 4.7,
    review_count: 32,
    seller: "Seller",
    brand: "Brand",
    niche: "Pet",
    screenshot_path: "",
    notes: "Good visual demo"
  };
}
