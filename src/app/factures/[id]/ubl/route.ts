import { prisma } from "@/lib/prisma";
import { getCoordonneesEntreprise } from "@/lib/entreprise";
import {
  calculerTotaux,
  totalLigne,
  prixVenteLigne,
  arrondir2,
  type LigneSaisie,
} from "@/lib/lignes";
import { totalPaye, totalAvoirs, totalAcomptes } from "@/lib/soldes";
import { formatEuros } from "@/lib/format";

export const dynamic = "force-dynamic";

// Export UBL 2.1 (Peppol) d'une facture — téléchargement XML, sans
// envoi (point d'accès requis pour l'envoi, phase ultérieure).
// Protégé par le middleware (session PIN). Bloqué si la TVA ou
// l'IBAN de l'entreprise ne sont pas renseignés dans Paramètres.
// Le montant exporté est le total TTC de la facture ; acomptes,
// avoirs et paiements déjà reçus sont mentionnés dans une note.

function echapperXml(texte: string): string {
  return texte
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function montant(n: number): string {
  return n.toFixed(2);
}

function dateIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Quantité sans zéros superflus (ex. 1, 1.5). */
function quantite(n: number): string {
  return String(parseFloat(n.toFixed(3)));
}

function blocAdresse(
  adresse: string | null,
  codePostal: string | null,
  ville: string | null,
  pays: string | null,
): string {
  if (!adresse && !codePostal && !ville && !pays) return "";
  const lignes: string[] = ["      <cac:PostalAddress>"];
  if (adresse) {
    lignes.push(`        <cbc:StreetName>${echapperXml(adresse)}</cbc:StreetName>`);
  }
  if (codePostal) {
    lignes.push(`        <cbc:PostalZone>${echapperXml(codePostal)}</cbc:PostalZone>`);
  }
  if (ville) {
    lignes.push(`        <cbc:CityName>${echapperXml(ville)}</cbc:CityName>`);
  }
  if (pays) {
    lignes.push("        <cac:Country>");
    if (pays.toLowerCase() === "belgique") {
      lignes.push("          <cbc:IdentificationCode>BE</cbc:IdentificationCode>");
    }
    lignes.push(`          <cbc:Name>${echapperXml(pays)}</cbc:Name>`);
    lignes.push("        </cac:Country>");
  }
  lignes.push("      </cac:PostalAddress>");
  return lignes.join("\n");
}

export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
): Promise<Response> {
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return new Response("Facture introuvable.", { status: 404 });
  }
  const facture = await prisma.facture.findUnique({
    where: { id },
    include: {
      client: true,
      lignes: { orderBy: { ordre: "asc" } },
      paiements: { select: { montant: true } },
      avoirs: { select: { montant: true } },
      acomptes: { select: { montant: true } },
    },
  });
  if (!facture) {
    return new Response("Facture introuvable.", { status: 404 });
  }
  const entreprise = await getCoordonneesEntreprise();
  if (!entreprise["entreprise_tva"] || !entreprise["entreprise_iban"]) {
    return new Response(
      "Renseignez vos coordonnées d'entreprise dans Paramètres (TVA et IBAN requis pour l'export Peppol).",
      { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }

  // Totaux recalculés depuis les lignes quand il y en a, comme sur
  // le détail de la facture ; sinon les totaux enregistrés.
  const lignesSaisies: LigneSaisie[] = facture.lignes.map((l) => ({
    type: l.type,
    designation: l.designation,
    description: l.description,
    quantite: l.quantite === null ? null : Number(l.quantite),
    unite: l.unite,
    prixAchatHt: l.prixAchatHt === null ? null : Number(l.prixAchatHt),
    marge: l.marge === null ? null : Number(l.marge),
    prixVenteHt: l.prixVenteHt === null ? null : Number(l.prixVenteHt),
    remise: Number(l.remise),
    tauxTva: l.tauxTva,
    produitId: l.produitId,
  }));
  const totaux =
    lignesSaisies.length > 0
      ? calculerTotaux(lignesSaisies)
      : {
          totalHt: Number(facture.totalHt),
          totalTva: Number(facture.totalTva),
          totalTtc: Number(facture.totalTtc),
          htParTaux: { [facture.tauxTva]: Number(facture.totalHt) },
          tvaParTaux: { [facture.tauxTva]: Number(facture.totalTva) },
        };

  // Note : acomptes, avoirs et paiements déjà reçus (le PayableAmount
  // reste le total TTC, fidèle au document comptable).
  const montantPaye = totalPaye(facture);
  const montantAvoirs = totalAvoirs(facture);
  const montantAcomptes = totalAcomptes(facture);
  const notes: string[] = [];
  if (montantAcomptes > 0) {
    notes.push(`Acompte(s) versé(s) : ${formatEuros(montantAcomptes)}`);
  }
  if (montantAvoirs > 0) {
    notes.push(`Avoir(s) émis : ${formatEuros(montantAvoirs)}`);
  }
  if (montantPaye > 0) {
    notes.push(`Déjà payé : ${formatEuros(montantPaye)}`);
  }

  const bce = entreprise["entreprise_bce"];
  const nomEntreprise = entreprise["entreprise_nom"];
  const tvaEntreprise = entreprise["entreprise_tva"];
  const iban = entreprise["entreprise_iban"];

  const xml: string[] = [];
  xml.push('<?xml version="1.0" encoding="UTF-8"?>');
  xml.push(
    '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2">',
  );
  xml.push(
    "  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>",
  );
  xml.push(
    "  <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>",
  );
  xml.push(`  <cbc:ID>${echapperXml(facture.numero)}</cbc:ID>`);
  xml.push(`  <cbc:IssueDate>${dateIso(facture.dateEmission)}</cbc:IssueDate>`);
  if (facture.dateEcheance) {
    xml.push(`  <cbc:DueDate>${dateIso(facture.dateEcheance)}</cbc:DueDate>`);
  }
  xml.push("  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>");
  if (notes.length > 0) {
    xml.push(
      `  <cbc:Note>${echapperXml(notes.join(" — "))}</cbc:Note>`,
    );
  }
  xml.push("  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>");

  // Fournisseur (entreprise).
  xml.push("  <cac:AccountingSupplierParty>");
  xml.push("    <cac:Party>");
  if (bce) {
    xml.push(
      `      <cbc:EndpointID schemeID="0208">${echapperXml(bce)}</cbc:EndpointID>`,
    );
  }
  if (nomEntreprise) {
    xml.push("      <cac:PartyName>");
    xml.push(`        <cbc:Name>${echapperXml(nomEntreprise)}</cbc:Name>`);
    xml.push("      </cac:PartyName>");
  }
  const adresseFournisseur = blocAdresse(
    entreprise["entreprise_adresse"] || null,
    entreprise["entreprise_code_postal"] || null,
    entreprise["entreprise_ville"] || null,
    entreprise["entreprise_pays"] || null,
  );
  if (adresseFournisseur) xml.push(adresseFournisseur);
  xml.push("      <cac:PartyTaxScheme>");
  xml.push(
    `        <cbc:CompanyID>${echapperXml(tvaEntreprise)}</cbc:CompanyID>`,
  );
  xml.push("        <cac:TaxScheme>");
  xml.push("          <cbc:ID>VAT</cbc:ID>");
  xml.push("        </cac:TaxScheme>");
  xml.push("      </cac:PartyTaxScheme>");
  if (nomEntreprise || bce) {
    xml.push("      <cac:PartyLegalEntity>");
    if (nomEntreprise) {
      xml.push(
        `        <cbc:RegistrationName>${echapperXml(nomEntreprise)}</cbc:RegistrationName>`,
      );
    }
    if (bce) {
      xml.push(
        `        <cbc:CompanyID schemeID="0208">${echapperXml(bce)}</cbc:CompanyID>`,
      );
    }
    xml.push("      </cac:PartyLegalEntity>");
  }
  if (entreprise["entreprise_telephone"] || entreprise["entreprise_email"]) {
    xml.push("      <cac:Contact>");
    if (entreprise["entreprise_telephone"]) {
      xml.push(
        `        <cbc:Telephone>${echapperXml(entreprise["entreprise_telephone"])}</cbc:Telephone>`,
      );
    }
    if (entreprise["entreprise_email"]) {
      xml.push(
        `        <cbc:ElectronicMail>${echapperXml(entreprise["entreprise_email"])}</cbc:ElectronicMail>`,
      );
    }
    xml.push("      </cac:Contact>");
  }
  xml.push("    </cac:Party>");
  xml.push("  </cac:AccountingSupplierParty>");

  // Client.
  const client = facture.client;
  const nomClient = `${client.prenom ? `${client.prenom} ` : ""}${client.nom}`;
  const bceClient =
    client.numeroTva && /^\d{10}$/.test(client.numeroTva)
      ? client.numeroTva
      : null;
  xml.push("  <cac:AccountingCustomerParty>");
  xml.push("    <cac:Party>");
  if (bceClient) {
    xml.push(
      `      <cbc:EndpointID schemeID="0208">${echapperXml(bceClient)}</cbc:EndpointID>`,
    );
  }
  xml.push("      <cac:PartyName>");
  xml.push(`        <cbc:Name>${echapperXml(nomClient)}</cbc:Name>`);
  xml.push("      </cac:PartyName>");
  const adresseClient = blocAdresse(
    client.adresse,
    client.codePostal,
    client.ville,
    client.pays,
  );
  if (adresseClient) xml.push(adresseClient);
  if (client.numeroTva) {
    xml.push("      <cac:PartyTaxScheme>");
    xml.push(
      `        <cbc:CompanyID>${echapperXml(client.numeroTva)}</cbc:CompanyID>`,
    );
    xml.push("        <cac:TaxScheme>");
    xml.push("          <cbc:ID>VAT</cbc:ID>");
    xml.push("        </cac:TaxScheme>");
    xml.push("      </cac:PartyTaxScheme>");
  }
  xml.push("      <cac:PartyLegalEntity>");
  xml.push(
    `        <cbc:RegistrationName>${echapperXml(nomClient)}</cbc:RegistrationName>`,
  );
  xml.push("      </cac:PartyLegalEntity>");
  xml.push("    </cac:Party>");
  xml.push("  </cac:AccountingCustomerParty>");

  // Paiement par virement, avec la référence structurée.
  xml.push("  <cac:PaymentMeans>");
  xml.push('    <cbc:PaymentMeansCode name="Virement">30</cbc:PaymentMeansCode>');
  if (facture.referenceStructuree) {
    xml.push(
      `    <cbc:PaymentID>${echapperXml(facture.referenceStructuree)}</cbc:PaymentID>`,
    );
  }
  xml.push("    <cac:PayeeFinancialAccount>");
  xml.push(`      <cbc:ID schemeID="IBAN">${echapperXml(iban)}</cbc:ID>`);
  xml.push("    </cac:PayeeFinancialAccount>");
  xml.push("  </cac:PaymentMeans>");

  // TVA par taux.
  xml.push("  <cac:TaxTotal>");
  xml.push(
    `    <cbc:TaxAmount currencyID="EUR">${montant(totaux.totalTva)}</cbc:TaxAmount>`,
  );
  for (const [taux, ht] of Object.entries(totaux.htParTaux)) {
    const tva = totaux.tvaParTaux[Number(taux)] ?? 0;
    xml.push("    <cac:TaxSubtotal>");
    xml.push(
      `      <cbc:TaxableAmount currencyID="EUR">${montant(ht)}</cbc:TaxableAmount>`,
    );
    xml.push(
      `      <cbc:TaxAmount currencyID="EUR">${montant(tva)}</cbc:TaxAmount>`,
    );
    xml.push("      <cac:TaxCategory>");
    xml.push("        <cbc:ID>S</cbc:ID>");
    xml.push(`        <cbc:Percent>${Number(taux)}</cbc:Percent>`);
    xml.push("        <cac:TaxScheme>");
    xml.push("          <cbc:ID>VAT</cbc:ID>");
    xml.push("        </cac:TaxScheme>");
    xml.push("      </cac:TaxCategory>");
    xml.push("    </cac:TaxSubtotal>");
  }
  xml.push("  </cac:TaxTotal>");

  // Montants.
  xml.push("  <cac:LegalMonetaryAmount>");
  xml.push(
    `    <cbc:LineExtensionAmount currencyID="EUR">${montant(totaux.totalHt)}</cbc:LineExtensionAmount>`,
  );
  xml.push(
    `    <cbc:TaxExclusiveAmount currencyID="EUR">${montant(totaux.totalHt)}</cbc:TaxExclusiveAmount>`,
  );
  xml.push(
    `    <cbc:TaxInclusiveAmount currencyID="EUR">${montant(totaux.totalTtc)}</cbc:TaxInclusiveAmount>`,
  );
  xml.push(
    `    <cbc:PayableAmount currencyID="EUR">${montant(totaux.totalTtc)}</cbc:PayableAmount>`,
  );
  xml.push("  </cac:LegalMonetaryAmount>");

  // Une ligne par ligne de facture.
  lignesSaisies.forEach((ligne, index) => {
    const sansPrix = ligne.type === "TEXTE" || ligne.type === "SECTION";
    const prixUnitaire = sansPrix ? 0 : prixVenteLigne(ligne);
    const extension = sansPrix ? 0 : totalLigne(ligne);
    const qte = sansPrix ? 1 : (ligne.quantite ?? 0);
    xml.push("  <cac:InvoiceLine>");
    xml.push(`    <cbc:ID>${index + 1}</cbc:ID>`);
    xml.push(
      `    <cbc:InvoicedQuantity unitCode="C62">${quantite(qte)}</cbc:InvoicedQuantity>`,
    );
    xml.push(
      `    <cbc:LineExtensionAmount currencyID="EUR">${montant(extension)}</cbc:LineExtensionAmount>`,
    );
    if (!sansPrix && (ligne.remise ?? 0) > 0) {
      const remiseMontant = arrondir2(
        qte * prixUnitaire * ((ligne.remise ?? 0) / 100),
      );
      xml.push("    <cac:AllowanceCharge>");
      xml.push("      <cbc:ChargeIndicator>false</cbc:ChargeIndicator>");
      xml.push("      <cbc:AllowanceChargeReason>Remise</cbc:AllowanceChargeReason>");
      xml.push(
        `      <cbc:Amount currencyID="EUR">${montant(remiseMontant)}</cbc:Amount>`,
      );
      xml.push("    </cac:AllowanceCharge>");
    }
    xml.push("    <cac:Item>");
    if (ligne.description) {
      xml.push(
        `      <cbc:Description>${echapperXml(ligne.description)}</cbc:Description>`,
      );
    }
    xml.push(`      <cbc:Name>${echapperXml(ligne.designation)}</cbc:Name>`);
    xml.push("      <cac:ClassifiedTaxCategory>");
    xml.push("        <cbc:ID>S</cbc:ID>");
    xml.push(`        <cbc:Percent>${ligne.tauxTva}</cbc:Percent>`);
    xml.push("        <cac:TaxScheme>");
    xml.push("          <cbc:ID>VAT</cbc:ID>");
    xml.push("        </cac:TaxScheme>");
    xml.push("      </cac:ClassifiedTaxCategory>");
    xml.push("    </cac:Item>");
    xml.push("    <cac:Price>");
    xml.push(
      `      <cbc:PriceAmount currencyID="EUR">${montant(prixUnitaire)}</cbc:PriceAmount>`,
    );
    xml.push("    </cac:Price>");
    xml.push("  </cac:InvoiceLine>");
  });
  xml.push("</Invoice>");

  const nomFichier = `Facture-${facture.numero}.xml`;
  return new Response(xml.join("\n"), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nomFichier}"`,
    },
  });
}
