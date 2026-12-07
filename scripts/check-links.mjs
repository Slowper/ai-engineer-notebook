// Checks every resource URL in data/*.js. Usage: node scripts/check-links.mjs
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const ctx = { window: {} };
vm.createContext(ctx);
for (const f of readdirSync("data").filter(f => f.endsWith(".js")).sort())
  vm.runInContext(readFileSync(`data/${f}`, "utf8"), ctx, { filename: f });

const pages = ctx.window.PAGES;
const links = pages.flatMap(p => (p.resources || []).map(r => ({ page: p.id, label: r[1], url: r[2] })));
const unique = [...new Map(links.map(l => [l.url, l])).values()];

const check = async ({ url }) => {
  for (const method of ["HEAD", "GET"]) {
    try {
      const r = await fetch(url, { method, redirect: "follow", headers: { "user-agent": "Mozilla/5.0 link-check" }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return r.status;
      if (method === "GET") return r.status;
    } catch (e) { if (method === "GET") return "ERR " + (e.cause?.code || e.name); }
  }
};

let bad = 0;
const results = await Promise.all(unique.map(async l => ({ ...l, status: await check(l) })));
for (const r of results) {
  const ok = r.status === 200;
  if (!ok) bad++;
  console.log(`${ok ? "ok " : "BAD"} ${r.status}  ${r.url}  (${r.page})`);
}
console.log(`\n${pages.length} pages · ${unique.length} unique links · ${bad} failing`);
process.exit(bad ? 1 : 0);
