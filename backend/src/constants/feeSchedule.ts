/** Phoenix published rates — CT_Warehouse_Lease_Proforma §8 + Marketing plan rate sheet. */
export const DEFAULT_FEE_SCHEDULE = {
  crossDockPerPallet: 25,
  crossDockFreeDwellHours: 48,
  crossDockPerTrailer: 425,
  crossDockMinimum: 150,
  unloadLoadMinimum: 125,
  unloadLoadPerPallet: 14,
  unloadLoadPerTrailer: 200,
  handStackPerHour: 65,
  floorStoragePerPalletMo: 20,
  rackStoragePerPalletMo: 26,
  parcelStoragePerBoxDay: 0.05,
  parcelReceivePerBox: 0.75,
  parcelOutboundPerBox: 0.5,
  parcelOversizePerPalletDay: 1.65,
  inOutHandlingPerPallet: 14,
  afterFreeDwellPerPalletDay: 10,
  accountMinimumPallets: 15,
  accountMinimumMonthlyFee: 300,
  longTermStorageCapPct: 45,
  sortRelabelPerHour: 65,
  /** Cesar: trailer rework bills at least 1 hour @ sortRelabelPerHour. */
  trailerReworkMinimumHours: 1,
  sortRelabelPerCase: 2,
  /** Shrink wrap / banding consumed on rework. Cesar sets the live rate on Fee Schedule. */
  shrinkWrapBanding: 0,
  afterHoursSurchargePct: 35,
  bookingDepositPct: 50,
  /** Portal card payments — pass through processor cost (3.5% min). */
  portalCardProcessingFeePct: 3.5,
  noShowFee: 100,
  detentionPerHour: 90,
  detentionFreeHours: 2,
  notes:
    "From CT_Warehouse_Lease_Proforma §8 + Marketing plan rate sheet (cross-dock ~$25/pallet; hybrid storage ~$20/pallet/mo).",
  customItems: [] as Array<{ key: string; label: string; amount: number; group: string }>,
} as const;
