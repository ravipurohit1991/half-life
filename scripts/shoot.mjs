import { chromium } from "playwright";

const BASE = "http://localhost:5173";
const OUT = "C:/Users/rpurushottam/Documents/personal/newapp/docs/screenshots";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 880 } });
const page = await ctx.newPage();

// Login via the UI.
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.fill('input[type="email"]', "demo@halflife.local");
await page.fill('input[type="password"]', "demo1234");
await page.getByRole("button", { name: /sign in/i }).click();
await page.waitForURL(/\/$/, { timeout: 15000 });
await page.waitForTimeout(1200);

// Dashboard
await page.screenshot({ path: `${OUT}/dashboard.png`, fullPage: true });

// Beliefs list
await page.goto(`${BASE}/beliefs`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/beliefs.png`, fullPage: true });

// Belief detail (first belief id 1)
await page.goto(`${BASE}/beliefs/1`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/belief-detail.png`, fullPage: true });

// Login screen (logout)
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/login.png`, fullPage: true });

await browser.close();
console.log("screenshots done");