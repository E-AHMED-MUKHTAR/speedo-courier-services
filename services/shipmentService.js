// Matching and formulas moved verbatim from the old controller. Keep the operation order.
const calculateShipping = require("../utils/calculateShipping");
const getFixedShippingCost = require("../utils/getFixedShippingCost");
const getTypeColor = require("../utils/getTypeColor");

const num = v => Math.abs(parseFloat(v || 0));

function indexByWaybill(rows) {
  const map = {};
  for (const row of rows) {
    const waybill = row["Waybill No."]?.toString().trim();
    if (waybill) map[waybill] = row;
  }
  return map;
}

function toShipment(row, speedafRow, waybill) {
  const keys = Object.keys(row);
  const shippingColumn = keys.find(k => k.includes("شحن"));
  const senderColumn = keys.find(k => k.includes("اسم الراسل") || k.includes("إسم الراسل"));
  const receiverColumn = keys.find(k => k.includes("اسم الراسل إليه") || k.includes("إسم المرسل إليه"));

  const sheetShipping = num(row[shippingColumn]);
  const sender = senderColumn ? row[senderColumn].toString().trim() : "غير معروف";
  const receiver = receiverColumn ? row[receiverColumn].toString().trim() : "غير معروف";

  const commission = num(speedafRow["Freight"]);
  const total = num(speedafRow["COD"]);
  const claim = num(speedafRow["Claim Amount"]);
  const fuel = num(speedafRow["Fuel surcharge"]);
  const weight = num(speedafRow["Chargeable weight"]);
  const type = speedafRow["Type"] || "";

  const fixed = getFixedShippingCost(sender, type);
  const shipping = fixed !== null ? fixed : calculateShipping(sheetShipping, weight, sender, total);

  const adjustedClaim = claim < 70 ? 0 : claim;
  const profit = shipping - commission - 0.1 * commission;
  const collectionName = (total + adjustedClaim) - shipping;
  const supply = (total + adjustedClaim) - commission - 0.1 * commission;

  return { waybill, sender, shipping, commission, total, profit, collectionName, supply,
    weight, type, typeColor: getTypeColor(type), receiver, fuel, createdAt: new Date() };
}

function processShipments(speedafRows, speedoRows) {
  const speedaf = indexByWaybill(speedafRows);
  const result = [];
  for (const row of speedoRows) {
    const waybill = row["البوليصة"]?.toString().trim();
    if (waybill && speedaf[waybill]) result.push(toShipment(row, speedaf[waybill], waybill));
  }
  return result;
}

module.exports = { processShipments };
