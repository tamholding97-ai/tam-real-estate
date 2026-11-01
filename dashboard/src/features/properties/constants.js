// Unit statuses and their badge colours. Leased, managed and sold will follow the unit's client once
// Clients is built; until then staff set them.
export const UNIT_STATUSES = ["available", "leased", "reserved", "managed", "sold"];
export const STATUS_TONES = {
  available: "success",
  leased: "brand",
  reserved: "warning",
  managed: "neutral",
  sold: "neutral",
};
