/**
 * Currency helpers using integer-cent arithmetic to prevent floating-point rounding drift.
 */

const toCents = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100);
};

const roundCurrency = (amount) => {
  return toCents(amount) / 100;
};

const calculateLineTotal = (quantity, unitPrice) => {
  const qty = Number(quantity);
  const priceCents = toCents(unitPrice);
  return Math.round(qty * priceCents) / 100;
};

const calculateGrandTotal = (items) => {
  const totalCents = items.reduce((sum, item) => sum + toCents(item.lineTotal), 0);
  return totalCents / 100;
};

module.exports = {
  toCents,
  roundCurrency,
  calculateLineTotal,
  calculateGrandTotal,
};
