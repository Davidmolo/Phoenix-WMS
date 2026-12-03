import mongoose from "mongoose";
import { env } from "./env";

export async function connectDb(): Promise<void> {
  mongoose.set("strictQuery", true);
  const attempts = 12;
  for (let i = 1; i <= attempts; i++) {
    try {
      await mongoose.connect(env.mongoUri, {
        serverSelectionTimeoutMS: 8000,
      });
      console.log(`[db] connected: ${env.mongoUri}`);
      return;
    } catch (err) {
      console.error(`[db] connect attempt ${i}/${attempts} failed`, err);
      if (i === attempts) throw err;
      await new Promise((r) => setTimeout(r, Math.min(i * 1500, 8000)));
    }
  }
}
