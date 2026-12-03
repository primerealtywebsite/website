/**
 * Spanish and German overview pages (/es, /de), added 3 Dec 2026. The rest of the site is in English.
 * Keep every fact here identical to the English pages (services, licensing, phone, hours, address).
 * Never claim that staff speak Spanish or German unless the office confirms it.
 */

export type Locale = "en" | "es" | "de";

export const LOCALES: { code: Locale; label: string; short: string; href: string; hreflang: string }[] = [
  { code: "en", label: "English", short: "EN", href: "/", hreflang: "en-US" },
  { code: "es", label: "Español", short: "ES", href: "/es", hreflang: "es" },
  { code: "de", label: "Deutsch", short: "DE", href: "/de", hreflang: "de" },
];

/** hreflang map shared by the three homepages. */
export const HOME_LANGUAGES: Record<string, string> = {
  ...Object.fromEntries(LOCALES.map((l) => [l.hreflang, l.href])),
  "x-default": "/",
};

export const localeFromPath = (path: string): Locale => (path === "/es" || path.startsWith("/es/") ? "es" : path === "/de" || path.startsWith("/de/") ? "de" : "en");

export type LocalizedHome = {
  lang: "es" | "de";
  ogLocale: string;
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  lede: string;
  primary: string;
  call: string;
  siteNote: string;
  servicesTitle: string;
  services: { title: string; body: string; href: string }[];
  more: string;
  whoQ: string;
  whoA: string;
  facts: string[];
  areasTitle: string;
  areasIntro: string;
  allAreas: string;
  contactTitle: string;
  phoneLabel: string;
  callsOnly: string;
  emailLabel: string;
  hoursLabel: string;
  hours: string;
  emergency: string;
  officeLabel: string;
  faqTitle: string;
  faqs: { q: string; a: string }[];
  ctaTitle: string;
  ctaBody: string;
};

export const ES: LocalizedHome = {
  lang: "es",
  ogLocale: "es_US",
  title: "Prime 1 | Bienes raíces y administración de propiedades en Florida",
  description:
    "Correduría inmobiliaria residencial y comercial con licencia en Florida, y administración de asociaciones de propietarios (HOA), condominios y propiedades comerciales en todo el estado.",
  eyebrow: "Prime 1 Realty · Prime 1 Property Management",
  h1: "Bienes raíces y administración de propiedades en Florida",
  lede: "Prime 1 Realty es una correduría inmobiliaria con licencia en Florida y Prime 1 Property Management es una empresa con licencia de administración de asociaciones comunitarias. Atendemos a clientes en todo el estado.",
  primary: "Empezar (formulario en inglés)",
  call: "Llamar",
  siteNote: "Esta página resume nuestros servicios en español. El resto del sitio web, incluidos los formularios, está en inglés.",
  servicesTitle: "¿En qué le podemos ayudar?",
  services: [
    { title: "Vender una vivienda", body: "Análisis de la propiedad preparado por un corredor, con ventas comparables y un rango de precio.", href: "/sell-your-home" },
    { title: "Comprar una vivienda", body: "Representación del comprador, búsqueda en el MLS y ayuda con inundaciones, seguros y negociación.", href: "/residential" },
    { title: "Alquilar", body: "Casas y condominios en alquiler en Florida.", href: "/rent" },
    { title: "Bienes raíces comerciales", body: "Adquisiciones, ventas, inversiones, arrendamiento comercial y representación de inquilinos y propietarios.", href: "/commercial" },
    { title: "Administración de HOA y condominios", body: "Asociaciones de propietarios, de condominios y de propietarios comerciales, con una empresa CAM con licencia.", href: "/property_management" },
    { title: "Administración de propiedades comerciales", body: "Relación con inquilinos, cobro de rentas, proveedores, mantenimiento y presupuestos.", href: "/commercial_property_management" },
  ],
  more: "Más información (en inglés)",
  whoQ: "¿Quién es Prime 1?",
  whoA: "Prime 1 Realty es una correduría inmobiliaria con licencia en Florida que atiende a clientes residenciales y comerciales. Prime 1 Property Management es una empresa con licencia de administración de asociaciones comunitarias (CAM) que atiende a juntas directivas de asociaciones y a propietarios comerciales. Ambas atienden a clientes en todo el estado de Florida.",
  facts: ["Correduría inmobiliaria con licencia en Florida", "Empresa CAM con licencia en Florida", "Servicio en todo el estado"],
  areasTitle: "Guías del mercado por ciudad",
  areasIntro: "Barrios, inundaciones, seguros, reglas de asociaciones y el mercado comercial de cada ciudad (guías en inglés).",
  allAreas: "Todas las guías de Florida",
  contactTitle: "Contacto",
  phoneLabel: "Teléfono",
  callsOnly: "Solo llamadas, no recibe mensajes de texto",
  emailLabel: "Correo electrónico",
  hoursLabel: "Horario de oficina",
  hours: "Lunes a viernes, 9:00 a. m. a 5:00 p. m. (hora del Este)",
  emergency: "Atención telefónica 24/7 para emergencias de asociaciones comunitarias",
  officeLabel: "Oficina central",
  faqTitle: "Preguntas frecuentes",
  faqs: [
    { q: "¿En qué partes de Florida trabaja Prime 1?", a: "En todo el estado. Díganos dónde está la propiedad: atendemos solicitudes de cualquier lugar de Florida." },
    { q: "¿Prime 1 administra asociaciones pequeñas?", a: "Sí. Prime 1 Property Management administra asociaciones de propietarios, de condominios y comerciales en Florida. La cobertura para su propiedad forma parte de la propuesta de administración." },
    { q: "¿Cómo solicito una propuesta o una valoración?", a: "Llame al (813) 295-8215 en horario de oficina o use el formulario del sitio (en inglés). Normalmente respondemos en un día hábil." },
  ],
  ctaTitle: "¿Comprar, vender o administrar en Florida?",
  ctaBody: "Díganos qué necesita y un profesional con licencia le dará seguimiento.",
};

export const DE: LocalizedHome = {
  lang: "de",
  ogLocale: "de_DE",
  title: "Prime 1 | Immobilien & Hausverwaltung in Florida",
  description:
    "Lizenzierter Immobilienmakler für Wohn- und Gewerbeimmobilien in Florida sowie Verwaltung von Eigentümergemeinschaften (HOA), Condominiums und Gewerbeimmobilien im ganzen Bundesstaat.",
  eyebrow: "Prime 1 Realty · Prime 1 Property Management",
  h1: "Immobilien und Hausverwaltung in Florida",
  lede: "Prime 1 Realty ist ein in Florida lizenziertes Immobilienmaklerunternehmen, Prime 1 Property Management ein lizenziertes Unternehmen für die Verwaltung von Eigentümergemeinschaften. Wir betreuen Kunden in ganz Florida.",
  primary: "Anfrage starten (Formular auf Englisch)",
  call: "Anrufen",
  siteNote: "Diese Seite fasst unsere Leistungen auf Deutsch zusammen. Der Rest der Website, einschließlich der Formulare, ist auf Englisch.",
  servicesTitle: "Wie können wir helfen?",
  services: [
    { title: "Immobilie verkaufen", body: "Eine vom Makler erstellte Objektanalyse mit Vergleichsverkäufen und einer Preisspanne.", href: "/sell-your-home" },
    { title: "Immobilie kaufen", body: "Vertretung von Käufern, Suche im MLS und Hilfe bei Hochwasser, Versicherung und Verhandlung.", href: "/residential" },
    { title: "Mieten", body: "Häuser und Wohnungen zur Miete in Florida.", href: "/rent" },
    { title: "Gewerbeimmobilien", body: "Ankauf, Verkauf, Investmentobjekte, gewerbliche Vermietung sowie Mieter- und Eigentümervertretung.", href: "/commercial" },
    { title: "Verwaltung von HOAs und Condominiums", body: "Eigentümergemeinschaften, Condominium-Verbände und gewerbliche Eigentümergemeinschaften, durch ein lizenziertes CAM-Unternehmen.", href: "/property_management" },
    { title: "Verwaltung von Gewerbeimmobilien", body: "Mieterbetreuung, Mieteinzug, Dienstleister, Instandhaltung und Budgets.", href: "/commercial_property_management" },
  ],
  more: "Mehr erfahren (auf Englisch)",
  whoQ: "Wer ist Prime 1?",
  whoA: "Prime 1 Realty ist ein in Florida lizenziertes Immobilienmaklerunternehmen für Wohn- und Gewerbekunden. Prime 1 Property Management ist ein in Florida lizenziertes Unternehmen für die Verwaltung von Eigentümergemeinschaften (CAM) und betreut Vorstände von Eigentümergemeinschaften sowie Eigentümer von Gewerbeimmobilien. Beide Unternehmen sind in ganz Florida tätig.",
  facts: ["Lizenzierter Immobilienmakler in Florida", "Lizenziertes CAM-Unternehmen in Florida", "Tätig in ganz Florida"],
  areasTitle: "Marktberichte nach Stadt",
  areasIntro: "Stadtteile, Hochwasser, Versicherung, Regeln der Eigentümergemeinschaften und der Gewerbemarkt jeder Stadt (Berichte auf Englisch).",
  allAreas: "Alle Florida-Marktberichte",
  contactTitle: "Kontakt",
  phoneLabel: "Telefon",
  callsOnly: "Nur Anrufe, keine Textnachrichten",
  emailLabel: "E-Mail",
  hoursLabel: "Bürozeiten",
  hours: "Montag bis Freitag, 9:00 bis 17:00 Uhr (US-Ostküstenzeit)",
  emergency: "Telefonische Erreichbarkeit rund um die Uhr für Notfälle von Eigentümergemeinschaften",
  officeLabel: "Hauptsitz",
  faqTitle: "Häufige Fragen",
  faqs: [
    { q: "In welchen Teilen Floridas ist Prime 1 tätig?", a: "Im ganzen Bundesstaat. Nennen Sie uns den Standort der Immobilie: Anfragen aus ganz Florida sind willkommen." },
    { q: "Kann ich eine Immobilie in Florida aus dem Ausland kaufen?", a: "Ja, ausländische Käufer können in Florida Immobilien erwerben. Für bestimmte Käufer aus einigen Ländern gelten seit 2023 Einschränkungen nach Florida-Recht. Ein Makler und ein Anwalt in Florida helfen Ihnen, die Regeln für Ihren Fall zu prüfen." },
    { q: "Wie fordere ich ein Angebot oder eine Bewertung an?", a: "Rufen Sie während der Bürozeiten unter +1 (813) 295-8215 an oder nutzen Sie das Formular auf der Website (auf Englisch). Wir antworten in der Regel innerhalb eines Werktags." },
  ],
  ctaTitle: "Kaufen, verkaufen oder verwalten in Florida?",
  ctaBody: "Sagen Sie uns, was Sie brauchen, und ein lizenzierter Ansprechpartner meldet sich bei Ihnen.",
};
