import type { LanguageCode } from "@/types/database";

export interface AfricanCountry {
  code: string;
  name: string;
  dialCode: string;
  defaultLanguage: LanguageCode;
  suggestedCities: string[];
}

export const AFRICAN_COUNTRIES: AfricanCountry[] = [
  {
    code: "SN",
    name: "Sénégal",
    dialCode: "+221",
    defaultLanguage: "fr",
    suggestedCities: ["Dakar", "Thiès", "Saint-Louis", "Saly", "Touba"],
  },
  {
    code: "CI",
    name: "Côte d'Ivoire",
    dialCode: "+225",
    defaultLanguage: "fr",
    suggestedCities: ["Abidjan", "Bouaké", "Yamoussoukro", "San-Pédro"],
  },
  {
    code: "CM",
    name: "Cameroun",
    dialCode: "+237",
    defaultLanguage: "fr",
    suggestedCities: ["Douala", "Yaoundé", "Bafoussam", "Garoua"],
  },
  {
    code: "MA",
    name: "Maroc",
    dialCode: "+212",
    defaultLanguage: "fr",
    suggestedCities: ["Casablanca", "Rabat", "Marrakech", "Tanger"],
  },
  {
    code: "NG",
    name: "Nigeria",
    dialCode: "+234",
    defaultLanguage: "en",
    suggestedCities: ["Lagos", "Abuja", "Port Harcourt", "Ibadan"],
  },
  {
    code: "ML",
    name: "Mali",
    dialCode: "+223",
    defaultLanguage: "fr",
    suggestedCities: ["Bamako", "Sikasso", "Ségou"],
  },
  {
    code: "BF",
    name: "Burkina Faso",
    dialCode: "+226",
    defaultLanguage: "fr",
    suggestedCities: ["Ouagadougou", "Bobo-Dioulasso"],
  },
  {
    code: "BJ",
    name: "Bénin",
    dialCode: "+229",
    defaultLanguage: "fr",
    suggestedCities: ["Cotonou", "Porto-Novo", "Parakou"],
  },
  {
    code: "TG",
    name: "Togo",
    dialCode: "+228",
    defaultLanguage: "fr",
    suggestedCities: ["Lomé", "Kara", "Sokodé"],
  },
  {
    code: "GN",
    name: "Guinée",
    dialCode: "+224",
    defaultLanguage: "fr",
    suggestedCities: ["Conakry", "Kankan", "Labé"],
  },
  {
    code: "GA",
    name: "Gabon",
    dialCode: "+241",
    defaultLanguage: "fr",
    suggestedCities: ["Libreville", "Port-Gentil", "Franceville"],
  },
  {
    code: "CD",
    name: "RD Congo",
    dialCode: "+243",
    defaultLanguage: "fr",
    suggestedCities: ["Kinshasa", "Lubumbashi", "Goma"],
  },
  {
    code: "CG",
    name: "Congo",
    dialCode: "+242",
    defaultLanguage: "fr",
    suggestedCities: ["Brazzaville", "Pointe-Noire"],
  },
  {
    code: "TN",
    name: "Tunisie",
    dialCode: "+216",
    defaultLanguage: "fr",
    suggestedCities: ["Tunis", "Sfax", "Sousse"],
  },
  {
    code: "GH",
    name: "Ghana",
    dialCode: "+233",
    defaultLanguage: "en",
    suggestedCities: ["Accra", "Kumasi", "Takoradi"],
  },
  {
    code: "KE",
    name: "Kenya",
    dialCode: "+254",
    defaultLanguage: "en",
    suggestedCities: ["Nairobi", "Mombasa", "Kisumu"],
  },
  {
    code: "RW",
    name: "Rwanda",
    dialCode: "+250",
    defaultLanguage: "en",
    suggestedCities: ["Kigali", "Musanze"],
  },
  {
    code: "AO",
    name: "Angola",
    dialCode: "+244",
    defaultLanguage: "pt",
    suggestedCities: ["Luanda", "Benguela", "Lobito"],
  },
  {
    code: "CV",
    name: "Cap-Vert",
    dialCode: "+238",
    defaultLanguage: "pt",
    suggestedCities: ["Praia", "Mindelo"],
  },
  {
    code: "MZ",
    name: "Mozambique",
    dialCode: "+258",
    defaultLanguage: "pt",
    suggestedCities: ["Maputo", "Beira"],
  },
];

export const COUNTRY_BY_CODE = new Map<string, AfricanCountry>(
  AFRICAN_COUNTRIES.map((country) => [country.code, country])
);

export function getCountryByCode(code: string): AfricanCountry | undefined {
  return COUNTRY_BY_CODE.get(code.toUpperCase());
}
