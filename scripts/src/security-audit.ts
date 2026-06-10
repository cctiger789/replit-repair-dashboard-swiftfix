import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");
let issues = 0;

function check(name: string, ok: boolean, detail: string) {
  if (!ok) {
    console.error(`✗ ${name}: ${detail}`);
    issues++;
  } else {
    console.log(`✓ ${name}`);
  }
}

const envExample = readFileSync(resolve(ROOT, ".env.example"), "utf8");
check("SESSION_SECRET documented", envExample.includes("SESSION_SECRET"), "missing from .env.example");
check("ADMIN_TOKEN documented", envExample.includes("ADMIN_TOKEN"), "missing from .env.example");

const appTs = readFileSync(resolve(ROOT, "artifacts/api-server/src/app.ts"), "utf8");
check("Helmet enabled", appTs.includes("helmet"), "helmet not in app.ts");
check("Rate limiting enabled", appTs.includes("rateLimit"), "rate limit not in app.ts");

const ordersTs = readFileSync(resolve(ROOT, "artifacts/api-server/src/routes/orders.ts"), "utf8");
check("Admin routes protected", ordersTs.includes("requireAdmin"), "admin auth missing on orders");

check("Error handler exists", existsSync(resolve(ROOT, "artifacts/api-server/src/middlewares/error-handler.ts")), "missing error handler");

console.log(`\nSecurity audit: ${issues} issue(s) found`);
process.exit(issues > 0 ? 1 : 0);