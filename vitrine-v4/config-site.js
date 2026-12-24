/* © 2026 Julien Tieufri, coach. Code et contenus originaux : tous droits réservés. Toute copie ou reprise sans accord écrit est interdite. */
/*
  FICHE ADMINISTRATIVE DU SITE — un seul endroit à remplir.
  Laissez une valeur vide ("") : la page affiche alors le rappel « À compléter ».
  Dès qu'une valeur est renseignée, elle apparaît automatiquement sur les pages.
*/
window.SITE_CONFIG = {
  identite: {
    adresse: "",                 // adresse postale professionnelle
    identifiant: "",             // statut et numéro d'identification exigé selon le statut
    assurance: ""                // assureur et numéro de contrat RC Pro
  },
  tva: {
    mention: ""                  // ex. « TVA non applicable, article 293 B du CGI » ou « TVA applicable »
  },
  hebergeur: {
    nom: ""                      // nom, adresse et contact de l'hébergeur retenu
  },
  illustrations: {
    origine: "Images et illustrations générées par intelligence artificielle, inspirées de situations du quotidien. Elles ne représentent aucune personne réelle identifiable."                  // créées pour le site ou acquises, avec la licence
  },
  donnees: {
    duree: "",                   // ex. « 3 ans après le dernier contact »
    region: ""                   // région de stockage des données (Google Firebase)
  },
  cookies: {
    confirmation: ""             // confirmation de l'absence de traceurs non essentiels
  },
  tarifs: {
    modesPaiement: "",           // modes de paiement acceptés
    validiteCycles: "",          // validité des cycles et report des séances
    delaiAnnulation: ""          // délai et conditions d'annulation ou de report
  },
  certification: {
    intitule: "",               // intitulé exact de la certification, une fois obtenue
    organisme: "",              // organisme certificateur
    date: "",                   // date d'obtention
    numeroRncp: ""              // numéro de fiche RNCP si applicable
  },
  entreprise: {
    atelierPrix: "",            // prix indicatif d’un atelier de cohésion (une demi-journée)
    accompagnementPrix: ""      // prix indicatif d’un accompagnement d’équipe (plusieurs séances)
  },
  mediateur: {
    nomEtCoordonnees: ""         // nom, adresse et site du médiateur de la consommation
  }
};
