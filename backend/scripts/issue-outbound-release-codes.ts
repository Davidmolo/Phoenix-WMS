/**
 * Backfill pickup release codes on outbound expected shipments missing a code.
 * Usage: npx tsx scripts/issue-outbound-release-codes.ts [--dry-run]
 */
import dotenv from "dotenv";
import mongoose from "mongoose";
import { Shipment } from "../src/models/Shipment";
import { issueOutboundReleaseCode } from "../src/services/outboundRelease";

dotenv.config();

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/phoenix_wms");

  const rows = await Shipment.find({
    direction: "outbound",
    status: "expected",
    $or: [{ releaseCode: { $exists: false } }, { releaseCode: "" }],
  })
    .select("_id poNumber jobName")
    .lean();

  console.log(`Found ${rows.length} outbound expected without a release code.`);
  if (dryRun) {
    for (const r of rows) {
      console.log(`  ${r._id} ${r.jobName || r.poNumber || ""}`);
    }
    return;
  }

  let ok = 0;
  for (const r of rows) {
    const updated = await issueOutboundReleaseCode(String(r._id));
    if (updated) ok += 1;
  }
  console.log(`Issued codes for ${ok} shipment(s).`);
}

main()
  .then(() => mongoose.disconnect())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });