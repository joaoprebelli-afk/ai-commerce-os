import fs from "node:fs/promises";
import path from "node:path";

export async function storeProductScreenshot(repoRoot: string, productId: string, file?: Express.Multer.File): Promise<string> {
  if (!file) return "";

  const safeExtension = extensionFor(file.originalname);
  const targetDir = path.join(repoRoot, "products", productId, "source");
  await fs.mkdir(targetDir, { recursive: true });

  const targetPath = path.join(targetDir, `screenshot${safeExtension}`);
  await fs.rename(file.path, targetPath);

  return path.relative(repoRoot, targetPath).replace(/\\/g, "/");
}

function extensionFor(filename: string) {
  const ext = path.extname(filename).toLowerCase();
  return [".png", ".jpg", ".jpeg", ".webp"].includes(ext) ? ext : ".png";
}
