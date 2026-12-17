export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  amountXof: number;
  unitPriceXof: number;
  badge?: string;
  description: string;
  features: string[];
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "starter-100",
    name: "Starter",
    credits: 100,
    amountXof: 5000,
    unitPriceXof: 50,
    description: "Idéal pour tester un secteur sur une ville cible.",
    features: [
      "100 crédits (scraping + génération IA)",
      "Export CSV compatible Excel (UTF-8)",
      "Messages WhatsApp, SMS & Facebook",
      "Support Wave, Orange Money & Free Money",
    ],
  },
  {
    id: "growth-500",
    name: "Croissance",
    credits: 500,
    amountXof: 20000,
    unitPriceXof: 40,
    badge: "Populaire",
    description: "Pour les agences, commerciaux et PME en prospection active.",
    features: [
      "500 crédits (-20% par crédit)",
      "Multi-villes & multi-pays africains",
      "Personnalisation IA par profil vendeur",
      "Remboursement automatique des leads manquants",
    ],
  },
  {
    id: "scale-2000",
    name: "Agence",
    credits: 2000,
    amountXof: 65000,
    unitPriceXof: 32.5,
    badge: "Meilleure valeur",
    description: "Prospection B2B à grande échelle sur tout le continent.",
    features: [
      "2 000 crédits (-35% par crédit)",
      "Idéal pour équipes et campagnes mensuelles",
      "Historique illimité et exports illimités",
      "Priorité sur le traitement par lots IA",
    ],
  },
];

export function getCreditPack(packId: string): CreditPack | undefined {
  return CREDIT_PACKS.find((pack) => pack.id === packId);
}
