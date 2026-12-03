import { Schema, model, type InferSchemaType, Types } from "mongoose";

const shipmentReleaseLogSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    shipmentId: { type: Schema.Types.ObjectId, ref: "Shipment", required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    userEmail: { type: String, default: "" },
    palletCount: { type: Number, default: 0 },
    carrier: { type: String, default: "" },
    trailerNumber: { type: String, default: "" },
    expectedShipmentId: { type: Schema.Types.ObjectId, ref: "Shipment", default: null },
    pickupVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export type ShipmentReleaseLogDoc = InferSchemaType<typeof shipmentReleaseLogSchema> & {
  _id: Types.ObjectId;
};
export const ShipmentReleaseLog = model("ShipmentReleaseLog", shipmentReleaseLogSchema);