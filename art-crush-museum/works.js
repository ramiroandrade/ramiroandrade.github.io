// The 30 works in the Art Crush Museum.
// Sources:
// - The Met Open Access: public-domain works, images released under CC0 1.0
//   (https://www.metmuseum.org/about-the-met/policies-and-documents/open-access)
// - MoMA works and most posters: public-domain images from Wikimedia Commons (file page in `source`)
// - "Nature study of catalan fruits": © 2026 Kristina Kon, provided by Ramiro for this play-test (not openly licensed)
// Images were resized to 1600 px on the long edge.

const MET_CC0 = "CC0 1.0 — The Met Open Access (public domain)";
const COMMONS_PD = "Public domain — Wikimedia Commons";

window.WORKS = [
  // Paintings — The Met
  { title: "Wheat Field with Cypresses", artist: "Vincent van Gogh", technique: "Oil on canvas", date: "1889", collection: "The Met", image: "images/wheat-field-with-cypresses.jpg", source: "https://www.metmuseum.org/art/collection/search/436535", licence: MET_CC0 },
  { title: "Young Woman with a Water Pitcher", artist: "Johannes Vermeer", technique: "Oil on canvas", date: "c. 1662", collection: "The Met", image: "images/young-woman-with-a-water-pitcher.jpg", source: "https://www.metmuseum.org/art/collection/search/437881", licence: MET_CC0 },
  { title: "The Harvesters", artist: "Pieter Bruegel the Elder", technique: "Oil on oak", date: "1565", collection: "The Met", image: "images/the-harvesters.jpg", source: "https://www.metmuseum.org/art/collection/search/435809", licence: MET_CC0 },
  { title: "Madame X (Virginie Amélie Avegno Gautreau)", artist: "John Singer Sargent", technique: "Oil on canvas", date: "1883–84", collection: "The Met", image: "images/madame-x.jpg", source: "https://www.metmuseum.org/art/collection/search/12127", licence: MET_CC0 },
  { title: "The Card Players", artist: "Paul Cézanne", technique: "Oil on canvas", date: "1890–92", collection: "The Met", image: "images/the-card-players.jpg", source: "https://www.metmuseum.org/art/collection/search/435868", licence: MET_CC0 },
  { title: "Circus Sideshow (Parade de cirque)", artist: "Georges Seurat", technique: "Oil on canvas", date: "1887–88", collection: "The Met", image: "images/circus-sideshow-parade-de-cirque.jpg", source: "https://www.metmuseum.org/art/collection/search/437654", licence: MET_CC0 },
  { title: "The Death of Socrates", artist: "Jacques Louis David", technique: "Oil on canvas", date: "1787", collection: "The Met", image: "images/the-death-of-socrates.jpg", source: "https://www.metmuseum.org/art/collection/search/436105", licence: MET_CC0 },
  { title: "Ia Orana Maria (Hail Mary)", artist: "Paul Gauguin", technique: "Oil on canvas", date: "1891", collection: "The Met", image: "images/ia-orana-maria-hail-mary.jpg", source: "https://www.metmuseum.org/art/collection/search/438821", licence: MET_CC0 },
  { title: "Washington Crossing the Delaware", artist: "Emanuel Leutze", technique: "Oil on canvas", date: "1851", collection: "The Met", image: "images/washington-crossing-the-delaware.jpg", source: "https://www.metmuseum.org/art/collection/search/11417", licence: MET_CC0 },
  { title: "Aristotle with a Bust of Homer", artist: "Rembrandt van Rijn", technique: "Oil on canvas", date: "1653", collection: "The Met", image: "images/aristotle-with-a-bust-of-homer.jpg", source: "https://www.metmuseum.org/art/collection/search/437394", licence: MET_CC0 },
  { title: "Whalers", artist: "Joseph Mallord William Turner", technique: "Oil on canvas", date: "c. 1845", collection: "The Met", image: "images/whalers.jpg", source: "https://www.metmuseum.org/art/collection/search/437854", licence: MET_CC0 },

  // Paintings — MoMA
  { title: "The Starry Night", artist: "Vincent van Gogh", technique: "Oil on canvas", date: "1889", collection: "MoMA", image: "images/starry-night.jpg", source: "https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg", licence: COMMONS_PD },
  { title: "The Sleeping Gypsy", artist: "Henri Rousseau", technique: "Oil on canvas", date: "1897", collection: "MoMA", image: "images/the-sleeping-gypsy.jpg", source: "https://commons.wikimedia.org/wiki/File:La_Boh%C3%A9mienne_endormie.jpg", licence: COMMONS_PD },
  { title: "Hope, II", artist: "Gustav Klimt", technique: "Oil, gold and platinum on canvas", date: "1907–08", collection: "MoMA", image: "images/hope-ii.jpg", source: "https://commons.wikimedia.org/wiki/File:Gustav_Klimt_-_Hope,_II_-_Google_Art_Project.jpg", licence: COMMONS_PD },
  { title: "Suprematist Composition: White on White", artist: "Kazimir Malevich", technique: "Oil on canvas", date: "1918", collection: "MoMA", image: "images/white-on-white.jpg", source: "https://commons.wikimedia.org/wiki/File:White_on_White_(Malevich,_1918).png", licence: COMMONS_PD },
  { title: "Portrait of Félix Fénéon (Opus 217)", artist: "Paul Signac", technique: "Oil on canvas", date: "1890", collection: "MoMA", image: "images/signac-opus-217.jpg", source: "https://commons.wikimedia.org/wiki/File:Signac_-_Portrait_de_F%C3%A9lix_F%C3%A9n%C3%A9on.jpg", licence: COMMONS_PD },

  // Sculptures
  { title: "The Little Fourteen-Year-Old Dancer", artist: "Edgar Degas", technique: "Tinted bronze, cotton and silk", date: "Modelled 1881, cast 1922", collection: "The Met", image: "images/the-little-fourteen-year-old-dancer.jpg", source: "https://www.metmuseum.org/art/collection/search/196439", licence: MET_CC0 },
  { title: "The Thinker", artist: "Auguste Rodin", technique: "Bronze", date: "Modelled c. 1880, cast c. 1910", collection: "The Met", image: "images/the-thinker.jpg", source: "https://www.metmuseum.org/art/collection/search/191811", licence: MET_CC0 },
  { title: "Marble Statue of a Kouros (Youth)", artist: "Unknown artist, Greek (Attic)", technique: "Naxian marble", date: "c. 590–580 BCE", collection: "The Met", image: "images/marble-statue-of-a-kouros-youth.jpg", source: "https://www.metmuseum.org/art/collection/search/253370", licence: MET_CC0 },
  { title: "Perseus with the Head of Medusa", artist: "Antonio Canova", technique: "Marble", date: "1804–06", collection: "The Met", image: "images/perseus-with-the-head-of-medusa.jpg", source: "https://www.metmuseum.org/art/collection/search/204758", licence: MET_CC0 },
  { title: "Hippopotamus (“William”)", artist: "Unknown artist, Ancient Egypt", technique: "Faience", date: "c. 1961–1878 BCE", collection: "The Met", image: "images/hippopotamus-william.jpg", source: "https://www.metmuseum.org/art/collection/search/544227", licence: MET_CC0 },
  { title: "Ugolino and His Sons", artist: "Jean-Baptiste Carpeaux", technique: "Saint-Béat marble", date: "1865–67", collection: "The Met", image: "images/ugolino-and-his-sons.jpg", source: "https://www.metmuseum.org/art/collection/search/204812", licence: MET_CC0 },
  { title: "Bacchanal: A Faun Teased by Children", artist: "Gian Lorenzo Bernini", technique: "Marble", date: "c. 1616–17", collection: "The Met", image: "images/bacchanal-a-faun-teased-by-children.jpg", source: "https://www.metmuseum.org/art/collection/search/206399", licence: MET_CC0 },
  { title: "Unique Forms of Continuity in Space", artist: "Umberto Boccioni", technique: "Bronze", date: "1913", collection: "MoMA", image: "images/unique-forms-of-continuity-in-space.jpg", source: "https://commons.wikimedia.org/wiki/File:%27Unique_Forms_of_Continuity_in_Space%27,_1913_bronze_by_Umberto_Boccioni.jpg", licence: "Public domain — photo by Wmpearl, Wikimedia Commons" },

  // Posters
  { title: "Moulin Rouge: La Goulue", artist: "Henri de Toulouse-Lautrec", technique: "Color lithograph", date: "1891", collection: "The Met", image: "images/moulin-rouge-la-goulue.jpg", source: "https://www.metmuseum.org/art/collection/search/333990", licence: MET_CC0 },
  { title: "Beat the Whites with the Red Wedge", artist: "El Lissitzky", technique: "Lithograph", date: "1919", collection: "", image: "images/beat-the-whites-with-the-red-wedge.jpg", source: "https://commons.wikimedia.org/wiki/File:Klinom_Krasnym_Bej_Belych.JPG", licence: COMMONS_PD },
  { title: "Tournée du Chat Noir", artist: "Théophile-Alexandre Steinlen", technique: "Color lithograph", date: "1896", collection: "", image: "images/tournee-du-chat-noir.jpg", source: "https://commons.wikimedia.org/wiki/File:Th%C3%A9ophile-Alexandre_Steinlen_-_Tourn%C3%A9e_du_Chat_Noir_de_Rodolphe_Salis_(Tour_of_Rodolphe_Salis%27_Chat_Noir)_-_Google_Art_Project.jpg", licence: COMMONS_PD },
  { title: "Gismonda", artist: "Alphonse Mucha", technique: "Color lithograph", date: "1894", collection: "", image: "images/gismonda.jpg", source: "https://commons.wikimedia.org/wiki/File:Alfons_Mucha_-_1894_-_Gismonda.jpg", licence: COMMONS_PD },
  { title: "Bières de la Meuse", artist: "Alphonse Mucha", technique: "Color lithograph", date: "1897", collection: "", image: "images/bieres-de-la-meuse.jpg", source: "https://commons.wikimedia.org/wiki/File:Alfons_Mucha_-_1897_-_Bi%C3%A8res_de_la_Meuse.jpg", licence: COMMONS_PD },

  // Watercolor
  { title: "Nature study of catalan fruits", artist: "Kristina Kon", technique: "Watercolor on paper", date: "2026", collection: "Private collection", image: "images/nature-study-of-catalan-fruits.jpg", source: "", licence: "© 2026 Kristina Kon — shared by Ramiro for this play-test, not openly licensed" },
];
