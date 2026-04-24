export function formatIQD(amount: number): string {
  return new Intl.NumberFormat("en-IQ", {
    style: "currency",
    currency: "IQD",
    minimumFractionDigits: 0,
  }).format(amount);
}
