import express from "express";
import { z } from "zod";
import fs from "node:fs/promises";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { CsvRepository } from "./repositories/csvRepository.js";
import { ProductRepository, productInputSchema, productLifecycleStatuses, angleStatuses, exploreExploitValues } from "./repositories/productRepository.js";
import { commissionBy, sumPerformance } from "./services/metrics.js";
import { storeProductScreenshot } from "./services/screenshots.js";
import { evidenceLevels, productSignalTypes } from "./services/evidence.js";
import { persuasionMechanisms } from "./services/persuasion.js";
import { rankAngles } from "./services/ranking.js";
import { buildBriefContext } from "./services/briefContext.js";
import { strategyStatuses, productionStatuses, creativeOwners, nextActionFor } from "./services/production.js";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const app = express();
const port = Number(process.env.PORT ?? 8787);
const upload = multer({ dest: path.join(repoRoot, ".tmp-uploads") });

app.use(express.json({ limit: "1mb" }));

const csv = (relativePath: string) => new CsvRepository(repoRoot, relativePath);
const productsRepo = new ProductRepository(repoRoot);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/meta/statuses", (_req, res) => {
  res.json({ productLifecycleStatuses });
});

app.get("/api/meta/evidence-levels", (_req, res) => {
  res.json({ evidenceLevels, productSignalTypes });
});

app.get("/api/meta/persuasion-mechanisms", (_req, res) => {
  res.json({ persuasionMechanisms });
});

app.get("/api/meta/angle-statuses", (_req, res) => {
  res.json({ angleStatuses });
});

app.get("/api/meta/creative-statuses", (_req, res) => {
  res.json({ strategyStatuses, productionStatuses, exploreExploit: exploreExploitValues, owners: creativeOwners });
});

app.get("/api/meta/niches", async (_req, res, next) => {
  try {
    const rows = await csv("data/niche_taxonomy.csv").all();
    const map = new Map<string, string[]>();
    for (const row of rows) {
      if ((row.status || "active") !== "active") continue;
      const niche = (row.niche || "").trim();
      if (!niche) continue;
      const list = map.get(niche) ?? [];
      const category = (row.category || "").trim();
      if (category) list.push(category);
      map.set(niche, list);
    }
    res.json({ niches: Array.from(map.entries()).map(([niche, categories]) => ({ niche, categories })) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/mission", async (_req, res, next) => {
  try {
    const rows = await csv("data/mission.csv").all();
    const active = rows.find((row) => (row.status || "").toLowerCase() === "active") ?? rows[0] ?? null;
    res.json({ mission: active, all: rows });
  } catch (error) {
    next(error);
  }
});

app.get("/api/benchmarks", async (_req, res, next) => {
  try {
    res.json(await csv("data/benchmarks.csv").all());
  } catch (error) {
    next(error);
  }
});

app.post("/api/products/quick-add/preview", async (req, res, next) => {
  try {
    const originalUrl = String(req.body.original_url ?? req.body.source_url ?? "").trim();
    if (!originalUrl || !URL.canParse(originalUrl)) {
      res.status(400).json({ error: "Invalid URL", issues: { original_url: ["Shopee URL must be a valid URL"] } });
      return;
    }

    const duplicate = await productsRepo.duplicateFor({ original_url: originalUrl });
    if (duplicate) {
      res.json({ duplicate, nextProductId: null, required: [] });
      return;
    }

    res.json({
      duplicate: null,
      nextProductId: await productsRepo.nextProductId(),
      required: ["affiliate_url", "name", "price"],
      recommended: ["commission_rate", "sales_count", "rating", "review_count", "seller", "brand", "category", "screenshot", "notes"]
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/dashboard", async (_req, res, next) => {
  try {
    const [products, creativeIdeas, production, published, experiments, performance, winners] = await Promise.all([
      csv("data/products.csv").all(),
      csv("data/creative_ideas.csv").all(),
      csv("data/production_queue.csv").all(),
      csv("data/published_content.csv").all(),
      csv("data/experiments.csv").all(),
      csv("data/performance.csv").all(),
      csv("data/winners.csv").all()
    ]);

    const statusCount = (rows: Record<string, string>[], statuses: string[]) =>
      rows.filter((row) => statuses.includes((row.lifecycle_status || row.status || "").toUpperCase())).length;

    const creativeRows = [...creativeIdeas, ...production, ...published];
    const performanceSummary = sumPerformance(performance);

    res.json({
      products: {
        total: products.length,
        candidates: statusCount(products, ["DISCOVERED", "RESEARCHING"]),
        testing: statusCount(products, ["TESTING"]),
        promising: statusCount(products, ["PROMISING", "VALIDATED"]),
        winners: statusCount(products, ["WINNER"]),
        scaling: statusCount(products, ["SCALING"])
      },
      creatives: {
        ideas: creativeIdeas.length,
        ready: production.filter((row) => ["READY", "READY_TO_POST"].includes((row.status || "").toUpperCase())).length,
        testing: creativeRows.filter((row) => ["TESTING", "PUBLISHED"].includes((row.status || "").toUpperCase())).length,
        winners: winners.filter((row) => (row.winner_type || "").toLowerCase() === "creative").length
      },
      experiments: {
        active: experiments.filter((row) => ["ACTIVE", "TESTING", "MEASURING"].includes((row.status || "").toUpperCase())).length,
        completed: experiments.filter((row) => ["COMPLETED", "CONCLUDED", "STOPPED", "SCALED"].includes((row.status || "").toUpperCase())).length
      },
      performance: performanceSummary
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/products", async (req, res, next) => {
  try {
    let products = await productsRepo.all();
    const search = String(req.query.search ?? "").toLowerCase();
    const status = String(req.query.status ?? "");
    const niche = String(req.query.niche ?? "");
    const category = String(req.query.category ?? "");
    const platform = String(req.query.platform ?? "");

    if (search) {
      products = products.filter((product) =>
        [product.product_id, product.name, product.category, product.seller, product.brand]
          .join(" ")
          .toLowerCase()
          .includes(search)
      );
    }
    if (status) products = products.filter((product) => (product.lifecycle_status || product.status) === status);
    if (niche) products = products.filter((product) => product.niche === niche);
    if (category) products = products.filter((product) => product.category === category);
    if (platform) products = products.filter((product) => product.platform === platform);

    res.json(products);
  } catch (error) {
    next(error);
  }
});

app.post("/api/products", upload.single("screenshot"), async (req, res, next) => {
  try {
    const duplicate = await productsRepo.duplicateFor({
      original_url: String(req.body.original_url ?? ""),
      affiliate_url: String(req.body.affiliate_url ?? "")
    });
    if (duplicate) {
      if (req.file) await fs.unlink(req.file.path).catch(() => undefined);
      res.status(409).json({ error: "Duplicate product", duplicate });
      return;
    }

    const nextId = await productsRepo.nextProductId();
    const screenshotPath = await storeProductScreenshot(repoRoot, nextId, req.file);
    const parsed = productInputSchema.safeParse({ ...req.body, screenshot_path: screenshotPath });
    if (!parsed.success) {
      if (screenshotPath) await fs.rm(path.join(repoRoot, "products", nextId), { recursive: true, force: true }).catch(() => undefined);
      res.status(400).json({ error: "Validation failed", issues: parsed.error.flatten().fieldErrors });
      return;
    }
    const product = await productsRepo.create(parsed.data);
    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
});

app.put("/api/products/:productId", async (req, res, next) => {
  try {
    const parsed = productInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Validation failed", issues: parsed.error.flatten().fieldErrors });
      return;
    }
    const product = await productsRepo.update(req.params.productId, stringifyValues(parsed.data));
    res.json(product);
  } catch (error) {
    next(error);
  }
});

app.post("/api/products/:productId/lifecycle", async (req, res, next) => {
  try {
    const product = await productsRepo.changeLifecycle(req.params.productId, String(req.body.to_status ?? ""), {
      criteria_met: String(req.body.criteria_met ?? ""),
      evidence_url: String(req.body.evidence_url ?? ""),
      owner: String(req.body.owner ?? ""),
      notes: String(req.body.notes ?? "")
    });
    res.json(product);
  } catch (error) {
    next(error);
  }
});

app.post("/api/products/:productId/signals", async (req, res, next) => {
  try {
    const signal = await productsRepo.addSignal(req.params.productId, req.body);
    res.status(201).json(signal);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Validation failed", issues: error.flatten().fieldErrors });
      return;
    }
    next(error);
  }
});

app.post("/api/products/:productId/buyer-hypotheses", async (req, res, next) => {
  try {
    const hypothesis = await productsRepo.addBuyerHypothesis(req.params.productId, req.body);
    res.status(201).json(hypothesis);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Validation failed", issues: error.flatten().fieldErrors });
      return;
    }
    next(error);
  }
});

app.post("/api/products/:productId/angles", async (req, res, next) => {
  try {
    const angle = await productsRepo.addAngle(req.params.productId, req.body);
    res.status(201).json(angle);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Validation failed", issues: error.flatten().fieldErrors });
      return;
    }
    next(error);
  }
});

app.get("/api/products/:productId/angles/:angleId/brief-context", async (req, res, next) => {
  try {
    const product = await productsRepo.find(req.params.productId);
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    const angles = await productsRepo.anglesFor(product.product_id);
    const angle = angles.find((row) => row.angle_id === req.params.angleId);
    if (!angle) {
      res.status(404).json({ error: "Angle not found" });
      return;
    }
    const [signals, hypotheses, learnings] = await Promise.all([
      productsRepo.signalsFor(product.product_id),
      productsRepo.buyerHypothesesFor(product.product_id),
      csv("data/learnings.csv").all()
    ]);
    const hypothesis = hypotheses.find((h) => h.buyer_hypothesis_id === angle.buyer_hypothesis_id) ?? null;
    res.json(buildBriefContext(product, signals, hypothesis, angle, learnings));
  } catch (error) {
    next(error);
  }
});

app.post("/api/products/:productId/creatives", async (req, res, next) => {
  try {
    const creative = await productsRepo.addCreative(req.params.productId, req.body);
    res.status(201).json(creative);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Validation failed", issues: error.flatten().fieldErrors });
      return;
    }
    next(error);
  }
});

app.post("/api/products/:productId/creatives/:creativeId", async (req, res, next) => {
  try {
    const creative = await productsRepo.updateCreative(req.params.productId, req.params.creativeId, req.body);
    res.json(creative);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Validation failed", issues: error.flatten().fieldErrors });
      return;
    }
    next(error);
  }
});

app.get("/api/creatives/board", async (_req, res, next) => {
  try {
    const creatives = await productsRepo.allCreatives();
    const board = creatives.map((creative) => ({ ...creative, next_action: nextActionFor(creative.production_status) }));
    res.json({ creatives: board, productionStatuses });
  } catch (error) {
    next(error);
  }
});

app.get("/api/products/:productId", async (req, res, next) => {
  try {
    const product = await productsRepo.find(req.params.productId);
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const [events, buyerHypotheses, angles, creativePacks, affiliateLinks, signals, creativeIdeas, creatives, experiments, performance, winners, learnings] =
      await Promise.all([
        productsRepo.lifecycleFor(product.product_id),
        productsRepo.buyerHypothesesFor(product.product_id),
        productsRepo.anglesFor(product.product_id),
        productsRepo.creativesFor(product.product_id),
        csv("data/affiliate_links.csv").all(),
        csv("data/product_signals.csv").all(),
        csv("data/creative_ideas.csv").all(),
        csv("data/creative_database.csv").all(),
        csv("data/experiments.csv").all(),
        csv("data/performance.csv").all(),
        csv("data/winners.csv").all(),
        csv("data/learnings.csv").all()
      ]);

    const byProduct = (rows: Record<string, string>[]) => rows.filter((row) => row.product_id === product.product_id);
    const productLearnings = byProduct(learnings);
    res.json({
      product,
      lifecycleEvents: events,
      buyerHypotheses,
      angles,
      angleRanking: rankAngles(angles, buyerHypotheses, productLearnings),
      creativePacks: creativePacks.map((c) => ({ ...c, next_action: nextActionFor(c.production_status) })),
      affiliateLinks: byProduct(affiliateLinks),
      signals: byProduct(signals),
      creativeIdeas: byProduct(creativeIdeas),
      creatives: byProduct(creatives),
      experiments: byProduct(experiments),
      performance: byProduct(performance),
      winners: byProduct(winners),
      learnings: learnings.filter((row) => byProduct(experiments).some((experiment) => experiment.learning_id === row.learning_id))
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/creatives", async (_req, res, next) => {
  try {
    const [ideas, database, production, published, performance] = await Promise.all([
      csv("data/creative_ideas.csv").all(),
      csv("data/creative_database.csv").all(),
      csv("data/production_queue.csv").all(),
      csv("data/published_content.csv").all(),
      csv("data/performance.csv").all()
    ]);
    res.json({ ideas, database, production, published, performance });
  } catch (error) {
    next(error);
  }
});

app.get("/api/experiments", async (_req, res, next) => {
  try {
    res.json(await csv("data/experiments.csv").all());
  } catch (error) {
    next(error);
  }
});

app.get("/api/tasks", async (_req, res, next) => {
  try {
    res.json(await csv("data/tasks.csv").all());
  } catch (error) {
    next(error);
  }
});

app.get("/api/research", async (_req, res, next) => {
  try {
    res.json(await csv("data/research_tools.csv").all());
  } catch (error) {
    next(error);
  }
});

app.get("/api/analytics", async (_req, res, next) => {
  try {
    const performance = await csv("data/performance.csv").all();
    res.json({
      summary: sumPerformance(performance),
      byCreative: commissionBy(performance, "creative_id"),
      byProduct: commissionBy(performance, "product_id")
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/git/status", async (_req, res) => {
  const safeGit = async (args: string[]) => {
    try {
      const { stdout } = await execFileAsync("git", args, { cwd: repoRoot });
      return stdout.trim();
    } catch {
      return "";
    }
  };

  const [branch, porcelain, lastCommit, remote] = await Promise.all([
    safeGit(["branch", "--show-current"]),
    safeGit(["status", "--short"]),
    safeGit(["log", "-1", "--pretty=%h %s"]),
    safeGit(["status", "-sb"])
  ]);

  const lines = porcelain ? porcelain.split(/\r?\n/) : [];
  res.json({
    branch,
    modified: lines.filter((line) => line.trim() && !line.startsWith("??")),
    untracked: lines.filter((line) => line.startsWith("??")),
    lastCommit,
    remoteStatus: remote
  });
});

const distPath = path.join(repoRoot, "dist");
app.use(express.static(distPath));
app.use((req, res, next) => {
  if (req.path.startsWith("/api")) {
    next();
    return;
  }
  res.sendFile(path.join(distPath, "index.html"));
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : "Unexpected error";
  res.status(message.includes("not found") ? 404 : 500).json({ error: message });
});

app.listen(port, "127.0.0.1", () => {
  console.log(`AI Commerce OS running at http://127.0.0.1:${port}`);
});

function stringifyValues(input: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(input).map(([key, value]) => [key, value == null ? "" : String(value)]));
}
