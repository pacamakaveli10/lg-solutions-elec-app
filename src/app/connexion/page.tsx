import { pinEstConfigure } from "@/lib/pin-stockage";
import FormulaireConnexion from "./formulaire-connexion";

export const dynamic = "force-dynamic";

// Première ouverture : aucun PIN n'existe encore, la page propose
// de créer le code. Ensuite, elle demande le code existant.
export default async function Connexion() {
  const configurationRequise = !(await pinEstConfigure());
  return <FormulaireConnexion configurationRequise={configurationRequise} />;
}
