/** Montant en euros, format belge (1 234,56 €). */
export function formatEuros(montant: unknown): string {
  const n = Number(montant);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("fr-BE", { style: "currency", currency: "EUR" });
}

/** Date courte (15/01/2027). */
export function formatDate(
  date: Date | string | null | undefined,
): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("fr-BE");
}
