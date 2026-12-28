import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://gyxjytykxzivbtmymtek.supabase.co";
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  "sb_publishable_NQhEUCQp7vP04rcMcO9jTA_Zd0wtfJi";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const jsonPath = path.resolve(process.cwd(), "src/lib/default-products.json");

const PRICE_MAP: Record<number, number> = {
  999: 699,
  1099: 799,
  899: 599,
};

async function run() {
  console.log("Updating src/lib/default-products.json...");
  const products = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  const jsonUpdated: Record<string, number> = { "999->699": 0, "1099->799": 0, "899->599": 0 };

  for (const p of products) {
    const num = Number(p.price);
    if (PRICE_MAP[num] !== undefined) {
      const next = PRICE_MAP[num];
      jsonUpdated[`${num}->${next}`] += 1;
      p.price = next;
    }
  }

  fs.writeFileSync(jsonPath, JSON.stringify(products, null, 2) + "\n", "utf-8");
  console.log("JSON updates:", jsonUpdated);

  console.log("Updating Supabase products table...");
  for (const [fromStr, to] of Object.entries(PRICE_MAP)) {
    const from = Number(fromStr);
    const { data, error } = await supabase
      .from("products")
      .update({ price: to })
      .eq("price", from)
      .select("id");

    if (error) {
      console.error(`Supabase error updating ₹${from} -> ₹${to}:`, error.message);
    } else {
      console.log(`Supabase updated ₹${from} -> ₹${to}: ${data?.length || 0} rows`);
    }
  }

  const { data: verify, error: vErr } = await supabase.from("products").select("price");
  if (vErr) {
    console.error("Verify error:", vErr.message);
  } else {
    const dist: Record<string, number> = {};
    for (const r of verify || []) dist[String(r.price)] = (dist[String(r.price)] || 0) + 1;
    console.log("Supabase live price distribution:", dist);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
