// Référence de paiement structurée belge (12 chiffres, norme RF belge).
// Les 10 premiers chiffres dérivent du numéro de facture, les 2 derniers
// sont les chiffres de contrôle : 97 - (base mod 97), 97 si le reste est 0.
// Format affiché : +++000/0000/00000+++

export function calculerReferenceStructuree(
  numeroFacture: number,
): string {
  const base = BigInt(1_000_000_000 + numeroFacture);
  const reste = base % 97n;
  const controle = reste === 0n ? 97n : 97n - reste;
  const douze = `${base}${controle.toString().padStart(2, "0")}`;
  return `+++${douze.slice(0, 3)}/${douze.slice(3, 7)}/${douze.slice(7, 12)}+++`;
}
