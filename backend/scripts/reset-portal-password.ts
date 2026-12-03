/**
 * One-off: set a known password on a portal user (same Atlas DB as local .env).
 * Usage: npx tsx scripts/reset-portal-password.ts [email] [password]
 */
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

dotenv.config();

const email = (process.argv[2] || "shahmeer@azfsllc.com").toLowerCase();
const password = process.argv[3] || "ChangeMe123!";

async function main() {
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/phoenix_wms");
  const hash = await bcrypt.hash(password, 10);
  const result = await mongoose.connection.db!.collection("users").findOneAndUpdate(
    { email, role: "customer" },
    {
      $set: {
        passwordHash: hash,
        inviteTokenHash: null,
        inviteExpiresAt: null,
      },
    },
    { returnDocument: "after", projection: { email: 1, role: 1, customerId: 1 } }
  );
  if (!result) {
    console.error(`No customer user found for ${email}`);
    process.exit(1);
  }
  console.log(`Password updated for ${result.email} (customer ${result.customerId})`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});