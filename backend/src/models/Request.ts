import { Schema, model, type InferSchemaType, Types } from "mongoose";

const requestSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: "Warehouse", default: null },
    type: { type: String, enum: ["Inbound", "Outbound"], required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "scheduled", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
    qty: { type: Number, default: 1 },
    palletCount: { type: Number, default: 1 },
    ref: { type: String, default: "" },
    jobName: { type: String, default: "" },
    poNumber: { type: String, default: "" },
    deliveryAddress: { type: String, default: "" },
    notes: { type: String, default: "" },
    /** Portal: are any pallets non-standard size? */
    abnormalPallets: { type: Boolean, default: false },
    /** Free-text sizes when abnormalPallets is true (e.g. 48x60, oversized). */
    abnormalPalletSize: { type: String, default: "" },
    weightLbs: { type: Number, default: null },
    /** Outbound: the customer's own pallets, when they pick them. */
    palletIds: [{ type: Schema.Types.ObjectId, ref: "Pallet" }],
    dateRequested: { type: Date, default: Date.now },
    scheduledDate: { type: Date, default: null },
    /** Phase 2 — portal outbound: who may pick up (copied to Expected on approve). */
    pickupAuth: {
      type: new Schema(
        {
          mcNumber: { type: String, default: "" },
          driverName: { type: String, default: "" },
          truckNumber: { type: String, default: "" },
          trailerNumber: { type: String, default: "" },
          pickupNumber: { type: String, default: "" },
          driverIdLast4: { type: String, default: "" },
        },
        { _id: false }
      ),
      default: () => ({}),
    },
  },
  { timestamps: true }
);

export type RequestDoc = InferSchemaType<typeof requestSchema> & { _id: Types.ObjectId };
export const Request = model("Request", requestSchema);
