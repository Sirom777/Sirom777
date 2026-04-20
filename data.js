const LANG_NAMES = {
  de: "Deutsch",
  en: "Englisch",
  es: "Spanisch",
  cs: "Tschechisch"
};

// Seed vocabulary used to translate common terms detected in conversation notes.
// The prototype uses lightweight lexical matching — this is intentional MVP scope.
const SEED_VOCAB = {
  en: {
    arbeit: { translation: "work", example: "I need to finish this work by Friday." },
    besprechung: { translation: "meeting", example: "The meeting starts at ten." },
    termin: { translation: "appointment", example: "Can we schedule an appointment?" },
    kollege: { translation: "colleague", example: "My colleague will join us." },
    einkauf: { translation: "shopping", example: "I am going shopping later." },
    rechnung: { translation: "invoice", example: "Please send me the invoice." },
    freund: { translation: "friend", example: "He is a good friend of mine." },
    reise: { translation: "trip", example: "How was your trip?" },
    restaurant: { translation: "restaurant", example: "Let's meet at the restaurant." },
    bahnhof: { translation: "train station", example: "The train station is nearby." },
    hotel: { translation: "hotel", example: "Our hotel is in the city center." },
    projekt: { translation: "project", example: "The project is progressing well." },
    angebot: { translation: "offer", example: "I received a new offer." },
    vertrag: { translation: "contract", example: "We need to sign the contract." },
    nachbar: { translation: "neighbour", example: "My neighbour is very friendly." },
    wetter: { translation: "weather", example: "The weather is lovely today." },
    essen: { translation: "food", example: "The food was delicious." }
  },
  es: {
    arbeit: { translation: "trabajo", example: "Tengo que terminar este trabajo." },
    besprechung: { translation: "reunión", example: "La reunión empieza a las diez." },
    termin: { translation: "cita", example: "¿Podemos concertar una cita?" },
    kollege: { translation: "colega", example: "Mi colega se unirá a nosotros." },
    einkauf: { translation: "compra", example: "Voy a hacer la compra más tarde." },
    rechnung: { translation: "factura", example: "Por favor, envíeme la factura." },
    freund: { translation: "amigo", example: "Es un buen amigo mío." },
    reise: { translation: "viaje", example: "¿Qué tal el viaje?" },
    restaurant: { translation: "restaurante", example: "Nos vemos en el restaurante." },
    bahnhof: { translation: "estación de tren", example: "La estación está cerca." },
    hotel: { translation: "hotel", example: "Nuestro hotel está en el centro." },
    projekt: { translation: "proyecto", example: "El proyecto avanza bien." },
    angebot: { translation: "oferta", example: "Recibí una nueva oferta." },
    vertrag: { translation: "contrato", example: "Tenemos que firmar el contrato." },
    nachbar: { translation: "vecino", example: "Mi vecino es muy amable." },
    wetter: { translation: "tiempo", example: "Hoy hace buen tiempo." },
    essen: { translation: "comida", example: "La comida estaba deliciosa." }
  },
  cs: {
    arbeit: { translation: "práce", example: "Musím dokončit tuto práci." },
    besprechung: { translation: "schůzka", example: "Schůzka začíná v deset." },
    termin: { translation: "termín", example: "Můžeme si domluvit termín?" },
    kollege: { translation: "kolega", example: "Můj kolega se k nám přidá." },
    einkauf: { translation: "nákup", example: "Jdu později na nákup." },
    rechnung: { translation: "faktura", example: "Pošlete mi prosím fakturu." },
    freund: { translation: "přítel", example: "Je to můj dobrý přítel." },
    reise: { translation: "cesta", example: "Jaká byla cesta?" },
    restaurant: { translation: "restaurace", example: "Sejdeme se v restauraci." },
    bahnhof: { translation: "nádraží", example: "Nádraží je blízko." },
    hotel: { translation: "hotel", example: "Náš hotel je v centru." },
    projekt: { translation: "projekt", example: "Projekt postupuje dobře." },
    angebot: { translation: "nabídka", example: "Dostal jsem novou nabídku." },
    vertrag: { translation: "smlouva", example: "Musíme podepsat smlouvu." },
    nachbar: { translation: "soused", example: "Můj soused je velmi přátelský." },
    wetter: { translation: "počasí", example: "Dnes je krásné počasí." },
    essen: { translation: "jídlo", example: "Jídlo bylo vynikající." }
  },
  de: {
    arbeit: { translation: "Arbeit", example: "Die Arbeit muss bis Freitag fertig sein." },
    besprechung: { translation: "Besprechung", example: "Die Besprechung beginnt um zehn." },
    termin: { translation: "Termin", example: "Können wir einen Termin vereinbaren?" },
    kollege: { translation: "Kollege", example: "Mein Kollege kommt mit." },
    einkauf: { translation: "Einkauf", example: "Ich gehe später einkaufen." },
    rechnung: { translation: "Rechnung", example: "Bitte senden Sie mir die Rechnung." },
    freund: { translation: "Freund", example: "Er ist ein guter Freund." },
    reise: { translation: "Reise", example: "Wie war die Reise?" },
    restaurant: { translation: "Restaurant", example: "Wir treffen uns im Restaurant." },
    bahnhof: { translation: "Bahnhof", example: "Der Bahnhof ist in der Nähe." },
    hotel: { translation: "Hotel", example: "Unser Hotel liegt zentral." },
    projekt: { translation: "Projekt", example: "Das Projekt läuft gut." },
    angebot: { translation: "Angebot", example: "Ich habe ein neues Angebot bekommen." },
    vertrag: { translation: "Vertrag", example: "Wir müssen den Vertrag unterzeichnen." },
    nachbar: { translation: "Nachbar", example: "Mein Nachbar ist sehr freundlich." },
    wetter: { translation: "Wetter", example: "Heute ist schönes Wetter." },
    essen: { translation: "Essen", example: "Das Essen war sehr gut." }
  }
};

// Topics inferred from simple keyword heuristics.
const TOPIC_KEYWORDS = {
  "Arbeit & Beruf": ["arbeit", "besprechung", "kollege", "projekt", "termin", "vertrag", "angebot", "rechnung"],
  "Alltag & Einkauf": ["einkauf", "rechnung", "essen", "nachbar", "wetter"],
  "Reise & Freizeit": ["reise", "hotel", "bahnhof", "restaurant", "freund"],
  "Small Talk": ["wetter", "freund", "nachbar", "essen"]
};

// Adaptive pattern detectors: very small heuristic set for the MVP.
// Each detector inspects the note text and returns a list of pattern hits.
const PATTERN_DETECTORS = [
  {
    id: "article-uncertainty",
    label: "Unsicherheit bei Artikeln",
    severity: "strong",
    test: (text) => /\b(der|die|das|den|dem)\b.*\?/i.test(text) || /\bde(r|m|s|n)?\s*\/\s*da?s\b/i.test(text)
  },
  {
    id: "filler-words",
    label: "Häufige Füllwörter",
    severity: "soft",
    test: (text) => (text.match(/\b(ähm|öhm|also|halt|irgendwie)\b/gi) || []).length >= 2
  },
  {
    id: "past-tense",
    label: "Vergangenheitsformen verwechselt",
    severity: "strong",
    test: (text) => /\b(habe|hat)\s+\w+t\b/i.test(text) && /\b(war|waren)\b/i.test(text) === false && /gestern|letzte|vor(gestern)?/i.test(text)
  },
  {
    id: "word-order",
    label: "Unsichere Satzstellung",
    severity: "soft",
    test: (text) => /,\s*(weil|dass|ob)\s+\w+\s+(ich|du|er|sie|wir|ihr)\s+\w+\s+(ist|bin|bist|sind|habe|hat)/i.test(text)
  },
  {
    id: "limited-vocab",
    label: "Begrenzter thematischer Wortschatz",
    severity: "soft",
    test: (text) => {
      const words = text.toLowerCase().match(/\b\w+\b/g) || [];
      if (words.length < 20) return false;
      const unique = new Set(words);
      return unique.size / words.length < 0.45;
    }
  }
];

// Training templates keyed by pattern id, per target language.
const TRAINING_TEMPLATES = {
  "article-uncertainty": {
    context: "Artikelunsicherheiten tauchten in deinen letzten Gesprächen auf.",
    en: { prompt: "Wähle den korrekten Artikel: ___ meeting was productive.", options: ["the", "a", "an", "—"], answer: "the" },
    es: { prompt: "Wähle den korrekten Artikel: ___ reunión fue productiva.", options: ["la", "el", "los", "un"], answer: "la" },
    cs: { prompt: "Welche Form passt hier? ___ schůzka byla produktivní.", options: ["Ta", "Ten", "To", "—"], answer: "Ta" },
    de: { prompt: "Wähle den korrekten Artikel: ___ Besprechung war produktiv.", options: ["Die", "Der", "Das", "Den"], answer: "Die" }
  },
  "past-tense": {
    context: "Im Gespräch über die Vergangenheit war die Zeitform uneinheitlich.",
    en: { prompt: "Choose the correct past tense: Yesterday I ___ my colleague.", options: ["met", "meet", "meeted", "meets"], answer: "met" },
    es: { prompt: "Elige la forma correcta: Ayer ___ a mi colega.", options: ["vi", "veo", "veía", "vería"], answer: "vi" },
    cs: { prompt: "Vyber správný tvar: Včera jsem ___ kolegu.", options: ["potkal", "potkám", "potkávám", "potkávat"], answer: "potkal" },
    de: { prompt: "Wähle die passende Form: Gestern ___ ich meinen Kollegen.", options: ["traf", "treffe", "getroffen", "trifft"], answer: "traf" }
  },
  "word-order": {
    context: "In Nebensätzen war die Satzstellung mehrfach unsicher.",
    en: { prompt: "Pick the natural sentence.", options: [
      "I think that the project is going well.",
      "I think that goes the project well.",
      "I think the project that going well is.",
      "I think going well the project."
    ], answer: "I think that the project is going well." },
    es: { prompt: "Elige la frase correcta.", options: [
      "Creo que el proyecto va bien.",
      "Creo que va el proyecto bien.",
      "Creo el proyecto que va bien.",
      "Creo bien va el proyecto."
    ], answer: "Creo que el proyecto va bien." },
    cs: { prompt: "Zvol přirozenou větu.", options: [
      "Myslím, že projekt jde dobře.",
      "Myslím, projekt jde že dobře.",
      "Myslím jde projekt že dobře.",
      "Projekt myslím dobře jde."
    ], answer: "Myslím, že projekt jde dobře." },
    de: { prompt: "Wähle die korrekte Satzstellung.", options: [
      "Ich glaube, dass das Projekt gut läuft.",
      "Ich glaube, dass läuft das Projekt gut.",
      "Ich glaube, das Projekt gut läuft.",
      "Ich glaube, gut das Projekt läuft."
    ], answer: "Ich glaube, dass das Projekt gut läuft." }
  },
  "filler-words": {
    context: "Mehrere Füllwörter traten wiederholt auf. Ersetze sie durch klare Alternativen.",
    en: { prompt: "Replace the filler: 'Ähm, the meeting was, uh, productive.'", options: [
      "Overall, the meeting was productive.",
      "Ähm the meeting productive.",
      "Uh the meeting, um, productive.",
      "Like the meeting productive uh."
    ], answer: "Overall, the meeting was productive." },
    es: { prompt: "Sustituye el relleno: 'Eh, la reunión fue, o sea, productiva.'", options: [
      "En general, la reunión fue productiva.",
      "Eh la reunión productiva.",
      "O sea la reunión eh productiva.",
      "Como la reunión productiva eh."
    ], answer: "En general, la reunión fue productiva." },
    cs: { prompt: "Nahraď výplňové slovo: 'No, ta schůzka byla, jako, produktivní.'", options: [
      "Celkově byla schůzka produktivní.",
      "No ta schůzka produktivní.",
      "Jako ta schůzka no produktivní.",
      "Prostě schůzka produktivní no."
    ], answer: "Celkově byla schůzka produktivní." },
    de: { prompt: "Ersetze das Füllwort: 'Ähm, die Besprechung war, halt, gut.'", options: [
      "Insgesamt war die Besprechung gut.",
      "Ähm die Besprechung gut.",
      "Halt die Besprechung ähm gut.",
      "Also die Besprechung gut halt."
    ], answer: "Insgesamt war die Besprechung gut." }
  },
  "limited-vocab": {
    context: "Der thematische Wortschatz wirkte eingeschränkt. Erweitere gezielt das Repertoire.",
    en: { prompt: "Choose a more precise synonym for 'good' (in a work context).", options: ["effective", "okay", "nice", "fine"], answer: "effective" },
    es: { prompt: "Elige un sinónimo más preciso de 'bueno' (contexto laboral).", options: ["eficaz", "bien", "majo", "guay"], answer: "eficaz" },
    cs: { prompt: "Vyber přesnější synonymum slova 'dobrý' (pracovní kontext).", options: ["účinný", "fajn", "v pohodě", "dobrej"], answer: "účinný" },
    de: { prompt: "Wähle ein präziseres Synonym für 'gut' (Arbeitskontext).", options: ["effektiv", "okay", "nett", "ganz nett"], answer: "effektiv" }
  }
};
