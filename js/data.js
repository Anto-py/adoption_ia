// Données européennes sourcées et datées pour adoption_IA
// Chaque courbe démarre à son lancement commercial (year_offset = 0).
// L'affichage tronque chaque courbe au franchissement exact du seuil de 50 %
// (interpolation linéaire) ; l'IA générative, sous le seuil, est tracée intégralement.

const ADOPTION_DATA = {
  threshold_percent: 50,
  max_years: 65,
  unit_note:
    "Données européennes (UE, EU5, France/INSEE). Les technologies anciennes (voiture, ordinateur) mesurent le taux d'équipement des ménages en France ; les technologies récentes mesurent l'usage ou l'équipement des individus (16-74 ans dans l'UE pour Eurostat, abonnés mobiles EU5 pour Comscore). L'IA générative atteint 47,9 % dans l'UE en 2026 (juste sous le seuil de 50 %).",
  technologies: [
    {
      id: "car",
      name: "Voiture",
      launch_year: 1908,
      years_to_50: 58,
      reached_50: true,
      latest_years: 58,
      latest_percent: 50,
      badge_label: "58 ans",
      color: "#0B4E4E",
      stroke_width: 3.5,
      points: [
        { year_offset: 0, adoption: 1 },
        { year_offset: 20, adoption: 5 },
        { year_offset: 45, adoption: 21 },
        { year_offset: 52, adoption: 30 },
        { year_offset: 58, adoption: 50 }
      ]
    },
    {
      id: "pc",
      name: "Ordinateur personnel",
      launch_year: 1981,
      years_to_50: 24,
      reached_50: true,
      latest_years: 24,
      latest_percent: 50,
      badge_label: "24 ans",
      color: "#127676",
      stroke_width: 3.5,
      points: [
        { year_offset: 0, adoption: 1 },
        { year_offset: 9, adoption: 10 },
        { year_offset: 14, adoption: 13 },
        { year_offset: 19, adoption: 27 },
        { year_offset: 24, adoption: 50 }
      ]
    },
    {
      id: "social_media",
      name: "Réseaux sociaux",
      launch_year: 2004,
      years_to_50: 11,
      reached_50: true,
      latest_years: 11,
      latest_percent: 51,
      badge_label: "11 ans",
      color: "#8C5E0A",
      stroke_width: 3.5,
      points: [
        { year_offset: 0, adoption: 1 },
        { year_offset: 4, adoption: 18 },
        { year_offset: 7, adoption: 36 },
        { year_offset: 11, adoption: 51 }
      ]
    },
    {
      id: "smartphone",
      name: "Smartphone",
      launch_year: 2007,
      years_to_50: 5,
      reached_50: true,
      latest_years: 5,
      latest_percent: 50,
      badge_label: "5 ans",
      color: "#B8431A",
      stroke_width: 3.5,
      points: [
        { year_offset: 0, adoption: 2 },
        { year_offset: 3, adoption: 22 },
        { year_offset: 5, adoption: 50 },
        { year_offset: 6, adoption: 55 }
      ]
    },
    {
      id: "genai",
      name: "IA générative",
      launch_year: 2022,
      years_to_50: null,
      reached_50: false,
      latest_years: 4,
      latest_percent: 47.9,
      badge_label: "47,9 % en 4 ans",
      color: "#E4632E",
      stroke_width: 5,
      points: [
        { year_offset: 0, adoption: 1 },
        { year_offset: 1.5, adoption: 18 },
        { year_offset: 3, adoption: 32.7 },
        { year_offset: 4, adoption: 47.9 }
      ]
    }
  ],
  sources: [
    {
      technology_id: "car",
      metric_detail: "Part des ménages équipés d'au moins une voiture (France, INSEE ; repère comparatif Grande-Bretagne : 52 % en 1971).",
      references: [
        {
          label: "INSEE - Équipement des ménages en biens durables",
          url: "https://www.insee.fr/fr/statistiques/"
        },
        {
          label: "UK Department for Transport - National Travel Survey (NTS02)",
          url: "https://www.gov.uk/government/statistical-data-sets/nts02-driving-licences-and-vehicles"
        }
      ]
    },
    {
      technology_id: "pc",
      metric_detail: "Part des ménages équipés d'un micro-ordinateur (France, INSEE : 13 % en 1995, 50 % en 2005, 70 % en 2010).",
      references: [
        {
          label: "INSEE - Équipement informatique des ménages",
          url: "https://www.insee.fr/fr/statistiques/"
        },
        {
          label: "Eurostat - Accès numérique des ménages (isoc_ci_in_h)",
          url: "https://ec.europa.eu/eurostat/databrowser/view/isoc_ci_in_h/default/table?lang=en"
        }
      ]
    },
    {
      technology_id: "social_media",
      metric_detail: "Individus de 16 à 74 ans participant aux réseaux sociaux dans l'UE (Eurostat : 36 % en 2011, ~51 % en 2015, 57 % en 2020).",
      references: [
        {
          label: "Eurostat - Individuals: internet activities (isoc_ci_ac_i)",
          url: "https://ec.europa.eu/eurostat/databrowser/view/isoc_ci_ac_i/default/table?lang=en"
        },
        {
          label: "Eurostat - Digital Economy and Society",
          url: "https://ec.europa.eu/eurostat/web/digital-economy-and-society/overview"
        }
      ]
    },
    {
      technology_id: "smartphone",
      metric_detail: "Taux de pénétration du smartphone dans les cinq grands marchés européens (EU5 : DE, ES, FR, IT, UK ; 50 % franchi mi/fin 2012).",
      references: [
        {
          label: "Comscore MobiLens EU5 - Press Releases",
          url: "https://www.comscore.com/Insights/Press-Releases"
        },
        {
          label: "Pew Research Center - Global Attitudes & Technology",
          url: "https://www.pewresearch.org/global/"
        }
      ]
    },
    {
      technology_id: "genai",
      metric_detail: "Individus de 16 à 74 ans ayant utilisé un outil d'IA générative dans les 3 derniers mois dans l'UE (32,7 % en 2025, 47,9 % en 2026).",
      references: [
        {
          label: "Eurostat - Use of generative AI tools (isoc_ai_iaiu)",
          url: "https://ec.europa.eu/eurostat/databrowser/view/isoc_ai_iaiu/default/table?lang=en"
        },
        {
          label: "Eurostat - Products Eurostat News",
          url: "https://ec.europa.eu/eurostat/web/products-eurostat-news"
        }
      ]
    }
  ]
};
