# Art Crush Museum

A pretend museum for play-testing **Art Crush** without visiting a real one. Put it on the biggest screen you have, start a visit and walk through 30 full-screen works while you play the game on your phones.

- Welcome screen → **Start visit** → 30 slides in a new random order every visit (Fisher–Yates shuffle).
- Each slide: the artwork (fitted, never cropped) and a wall label with technique, title, artist and date.
- Navigation: on-screen buttons, ← / → (also Page Up/Down and Space), swipe on touch screens, `Esc` or **Exit** for the welcome screen. Full-screen button where the browser supports it.

## Run it

Plain HTML/CSS/JS, no build step. Fonts load from Google Fonts (Playfair Display, Jost).

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 (opening `index.html` directly also works).

## Files

- `index.html`, `styles.css`, `app.js` — the site
- `works.js` — the 30 works with title, artist, technique, date, image, source URL and licence
- `images/` — local copies, resized to 1600 px on the long edge

## Image credits

- **The Met**: public-domain works, images released under CC0 1.0 through The Met Open Access programme (https://www.metmuseum.org/about-the-met/policies-and-documents/open-access).
- **MoMA works and most posters**: public-domain images from Wikimedia Commons (MoMA doesn't release open-access images, so these are Commons scans/photos of works in its collection). The Boccioni photo is by Wmpearl, released into the public domain.
- **Nature study of catalan fruits**: © 2026 Kristina Kon, shared by Ramiro for this play-test. Not openly licensed: ask the artist before publishing the site.

| Technique | Title | Artist | Date | Collection | Licence | Source |
|------|-------|--------|------|------------|---------|--------|
| Oil on canvas | Wheat Field with Cypresses | Vincent van Gogh | 1889 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/436535) |
| Oil on canvas | Young Woman with a Water Pitcher | Johannes Vermeer | c. 1662 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/437881) |
| Oil on oak | The Harvesters | Pieter Bruegel the Elder | 1565 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/435809) |
| Oil on canvas | Madame X (Virginie Amélie Avegno Gautreau) | John Singer Sargent | 1883–84 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/12127) |
| Oil on canvas | The Card Players | Paul Cézanne | 1890–92 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/435868) |
| Oil on canvas | Circus Sideshow (Parade de cirque) | Georges Seurat | 1887–88 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/437654) |
| Oil on canvas | The Death of Socrates | Jacques Louis David | 1787 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/436105) |
| Oil on canvas | Ia Orana Maria (Hail Mary) | Paul Gauguin | 1891 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/438821) |
| Oil on canvas | Washington Crossing the Delaware | Emanuel Leutze | 1851 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/11417) |
| Oil on canvas | Aristotle with a Bust of Homer | Rembrandt van Rijn | 1653 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/437394) |
| Oil on canvas | Whalers | Joseph Mallord William Turner | c. 1845 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/437854) |
| Oil on canvas | The Starry Night | Vincent van Gogh | 1889 | MoMA | Public domain (Wikimedia Commons) | [link](https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg) |
| Oil on canvas | The Sleeping Gypsy | Henri Rousseau | 1897 | MoMA | Public domain (Wikimedia Commons) | [link](https://commons.wikimedia.org/wiki/File:La_Boh%C3%A9mienne_endormie.jpg) |
| Oil, gold and platinum on canvas | Hope, II | Gustav Klimt | 1907–08 | MoMA | Public domain (Wikimedia Commons) | [link](https://commons.wikimedia.org/wiki/File:Gustav_Klimt_-_Hope,_II_-_Google_Art_Project.jpg) |
| Oil on canvas | Suprematist Composition: White on White | Kazimir Malevich | 1918 | MoMA | Public domain (Wikimedia Commons) | [link](https://commons.wikimedia.org/wiki/File:White_on_White_(Malevich,_1918).png) |
| Oil on canvas | Portrait of Félix Fénéon (Opus 217) | Paul Signac | 1890 | MoMA | Public domain (Wikimedia Commons) | [link](https://commons.wikimedia.org/wiki/File:Signac_-_Portrait_de_F%C3%A9lix_F%C3%A9n%C3%A9on.jpg) |
| Tinted bronze, cotton and silk | The Little Fourteen-Year-Old Dancer | Edgar Degas | Modelled 1881, cast 1922 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/196439) |
| Bronze | The Thinker | Auguste Rodin | Modelled c. 1880, cast c. 1910 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/191811) |
| Naxian marble | Marble Statue of a Kouros (Youth) | Unknown artist, Greek (Attic) | c. 590–580 BCE | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/253370) |
| Marble | Perseus with the Head of Medusa | Antonio Canova | 1804–06 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/204758) |
| Faience | Hippopotamus (“William”) | Unknown artist, Ancient Egypt | c. 1961–1878 BCE | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/544227) |
| Saint-Béat marble | Ugolino and His Sons | Jean-Baptiste Carpeaux | 1865–67 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/204812) |
| Marble | Bacchanal: A Faun Teased by Children | Gian Lorenzo Bernini | c. 1616–17 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/206399) |
| Bronze | Unique Forms of Continuity in Space | Umberto Boccioni | 1913 | MoMA | Public domain — photo by Wmpearl, Wikimedia Commons | [link](https://commons.wikimedia.org/wiki/File:%27Unique_Forms_of_Continuity_in_Space%27,_1913_bronze_by_Umberto_Boccioni.jpg) |
| Color lithograph | Moulin Rouge: La Goulue | Henri de Toulouse-Lautrec | 1891 | The Met | CC0 (The Met Open Access) | [link](https://www.metmuseum.org/art/collection/search/333990) |
| Lithograph | Beat the Whites with the Red Wedge | El Lissitzky | 1919 | — | Public domain (Wikimedia Commons) | [link](https://commons.wikimedia.org/wiki/File:Klinom_Krasnym_Bej_Belych.JPG) |
| Color lithograph | Tournée du Chat Noir | Théophile-Alexandre Steinlen | 1896 | — | Public domain (Wikimedia Commons) | [link](https://commons.wikimedia.org/wiki/File:Th%C3%A9ophile-Alexandre_Steinlen_-_Tourn%C3%A9e_du_Chat_Noir_de_Rodolphe_Salis_(Tour_of_Rodolphe_Salis%27_Chat_Noir)_-_Google_Art_Project.jpg) |
| Color lithograph | Gismonda | Alphonse Mucha | 1894 | — | Public domain (Wikimedia Commons) | [link](https://commons.wikimedia.org/wiki/File:Alfons_Mucha_-_1894_-_Gismonda.jpg) |
| Color lithograph | Bières de la Meuse | Alphonse Mucha | 1897 | — | Public domain (Wikimedia Commons) | [link](https://commons.wikimedia.org/wiki/File:Alfons_Mucha_-_1897_-_Bi%C3%A8res_de_la_Meuse.jpg) |
| Watercolor on paper | Nature study of catalan fruits | Kristina Kon | 2026 | Private collection | © 2026 Kristina Kon — shared by Ramiro for this play-test, not openly licensed | — |
