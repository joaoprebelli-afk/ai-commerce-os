import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CsvRepository } from "../repositories/csvRepository.js";
import { ProductRepository, productInputSchema } from "../repositories/productRepository.js";
import { nextStableId } from "../services/ids.js";
import { sumPerformance } from "../services/metrics.js";

const productsHeader = "product_id,name,category,subcategory,original_url,affiliate_url,commission_rate,price,currency,seller,brand,rating,review_count,sales_count,estimated_margin,platform,market,discovered_date,lifecycle_status,status,product_score,opportunity_score,white_label_score,owner,related_creative_ids,compliance_notes,notes,niche,status_reason";
const lifecycleHeader = "event_id,product_id,from_status,to_status,event_date,criteria_met,evidence_url,owner,notes";
const affiliateLinksHeader = "link_id,product_id,platform,affiliate_url,sub_id,campaign,source_platform,creative_id,created_date,status,notes";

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
