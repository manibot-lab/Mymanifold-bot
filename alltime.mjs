const USERNAME = process.argv[2] ?? "Fastcar99";
const get = async (p) => (await fetch("https://api.manifold.markets/v0" + p)).json();
const ID = (await get(`/user/${USERNAME}`)).id;
console.log("Analysing", USERNAME, ID);

const txns = [], seen = new Set();
for (let offset = 0; ; offset += 100) {
  const page = await get(`/txns?toId=${ID}&category=UNIQUE_BETTOR_BONUS&limit=100&offset=${offset}`);
  if (!Array.isArray(page) || !page.length) break;
  const fresh = page.filter((t) => !seen.has(t.id));
  if (!fresh.length) { console.warn("offset not supported, stopped early"); break; }
  fresh.forEach((t) => { seen.add(t.id); txns.push(t); });
  if (page.length < 100) break;
}

const sum = (o, k, v) => (o[k] = (o[k] ?? 0) + v);
const month = {}, market = {}, bettor = {};
let total = 0;
for (const t of txns) {
  total += t.amount;
  sum(month, new Date(t.createdTime).toISOString().slice(0, 7), t.amount);
  sum(market, t.data?.contractId, t.amount);
  sum(bettor, t.data?.uniqueNewBettorId, 1);
}
const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);

console.log(`ALL TIME: ${txns.length} bonuses, ${total} mana, ${Object.keys(bettor).length} unique bettors`);
console.log("By month:", JSON.stringify(month));
console.log("Top bettors by bonus count:", JSON.stringify(top(bettor, 5)));
for (const [id, amt] of top(market, 10)) {
  const m = await get(`/market/${id}`);
  console.log(amt, m.question);
}
