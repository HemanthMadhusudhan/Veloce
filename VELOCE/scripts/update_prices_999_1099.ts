import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

const SUPABASE_URL = "https://gyxjytykxzivbtmymtek.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_NQhEUCQp7vP04rcMcO9jTA_Zd0wtfJi";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const jsonPath = path.resolve(process.cwd(), "src/lib/default-products.json");

async function run() {
  console.log("Reading default-products.json...");
  const rawData = fs.readFileSync(jsonPath, "utf-8");
  const products = JSON.parse(rawData);

  let count699 = 0;
  let count749 = 0;

  for (const p of products) {
    if (p.price === 699) {
      p.price = 999.0;
      count699++;
    } else if (p.price === 749) {
      p.price = 1099.0;
      count749++;
    }
  }

  fs.writeFileSync(jsonPath, JSON.stringify(products, null, 2) + "\n", "utf-8");
  console.log(`Updated JSON: ${count699} products from ₹699 -> ₹999, ${count749} products from ₹749 -> ₹1099.`);

  console.log("Updating Supabase database products table...");

  // Update in Supabase
  const { data: updated699, error: err699 } = await supabase
    .from("products")
    .update({ price: 999 })
    .eq("price", 699)
    .select("id, name, price");

  if (err699) {
    console.error("Error updating 699 -> 999 in Supabase:", err699);
  } else {
    console.log(`Supabase: Updated ${updated699?.length || 0} products from ₹699 -> ₹999.`);
  }

  const { data: updated749, error: err749 } = await supabase
    .from("products")
    .update({ price: 1099 })
    .eq("price", 749)
    .select("id, name, price");

  if (err749) {
    console.error("Error updating 749 -> 1099 in Supabase:", err749);
  } else {
    console.log(`Supabase: Updated ${updated749?.length || 0} products from ₹749 -> ₹1099.`);
  }

  // Also verify DB counts
  const { data: remaining699 } = await supabase.from("products").select("id").eq("price", 699);
  const { data: remaining749 } = await supabase.from("products").select("id").eq("price", 749);
  const { data: new999 } = await supabase.from("products").select("id").eq("price", 999);
  const { data: new1099 } = await supabase.from("products").select("id").eq("price", 1099);

  console.log(`Verification:
  Remaining ₹699 in DB: ${remaining699?.length || 0}
  Remaining ₹749 in DB: ${remaining749?.length || 0}
  Total ₹999 in DB: ${new999?.length || 0}
  Total ₹1099 in DB: ${new1099?.length || 0}
  `);
}

run().catch(console.error);
