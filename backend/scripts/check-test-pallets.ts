import mongoose from "mongoose";
import { connectDb } from "../src/config/db";
import { Customer } from "../src/models/Customer";
import { Pallet } from "../src/models/Pallet";
import { Warehouse } from "../src/models/Warehouse";

const ACTIVE = ["received", "staged_for_store", "stored", "staged"] as const;

async function main() {
  await connectDb();
  const testCusts = await Customer.find({
    $or: [
      { testAccount: true },
      { name: /test/i },
      { email: /test|shahmeer|azfs/i },
    ],
  })
    .select("name email testAccount companyId creditPath creditLimit")
    .lean();
  console.log("likely test customers:", testCusts.length);
  for (const c of testCusts) {
    const active = await Pallet.find({
      customerId: c._id,
      status: { $in: [...ACTIVE] },
    })
      .select("externalId status warehouseId")
      .lean();
    console.log(`- ${c.name} (${c._id}): ${active.length} shippable`, active);
  }
  const wh = await Warehouse.findOne({}).select("_id code name companyId").lean();
  console.log("warehouse:", wh);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});