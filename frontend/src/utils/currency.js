export const toCents = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100);
};

export const roundCurrency = (amount) => {
  return toCents(amount) / 100;
};

export const calculateLineTotal = (quantity, unitPrice) => {
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  const priceCents = toCents(unitPrice);
  return Math.round(qty * priceCents) / 100;
};

export const calculateGrandTotal = (items = []) => {
  const totalCents = items.reduce((sum, item) => sum + toCents(item.lineTotal), 0);
  return totalCents / 100;
};

export const formatCurrency = (amount) => {
  const value = roundCurrency(amount);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};
