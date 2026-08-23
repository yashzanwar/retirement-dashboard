export const LAKH = 100_000;
export const CRORE = 10_000_000;

export function formatINR(rupees: number): string {
  const abs = Math.abs(rupees);
  if (abs >= CRORE) return `₹${(rupees / CRORE).toFixed(2)} Cr`;
  if (abs >= LAKH) return `₹${(rupees / LAKH).toFixed(1)} L`;
  return `₹${Math.round(rupees).toLocaleString('en-IN')}`;
}

export function toCr(rupees: number): number {
  return rupees / CRORE;
}
