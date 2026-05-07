export const paymentMethodLabelKeys: Record<string, string> = {
  cash: "Cash",
  fib: "FIB",
  zaincash: "ZainCash",
  asia_hawala: "AsiaHawala",
  online: "Online Payment",
};

export const paymentMethodColors: Record<string, string> = {
  cash: "#22c55e",
  fib: "#0ea5e9",
  zaincash: "#ef4444",
  asia_hawala: "#f59e0b",
  online: "#818cf8",
};

export function getPaymentMethodLabel(method: string, t?: (key: string) => string) {
  const key = paymentMethodLabelKeys[method] ?? method;
  return t ? t(key) : key;
}
