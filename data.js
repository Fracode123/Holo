/* Datos de demostración. Los títulos vienen de tu captura; el resto son marcadores.
   Para audio real: agregá  src: "audio/tema.mp3"  a cada pista (o cargá archivos desde Ajustes). */
const ALBUM = { artist: "Los Redondos", title: "Ultimo bondi a Finisterre" };

const TRACKS = [
  ["Las increíbles andanzas del Capitán Buscapina", 282],
  ["Pogo", 216],
  ["Estás frito angelito", 237],
  ["El árbol del gran bonete", 242],
  ["Gualicho", 289],
  ["Juego de la herradura", 214],
  ["La pequeña novia del carioca", 276],
  ["Drogocop", 182],
  ["Scaramazia", 245],
  ["Esto es to-to-todo amigos!", 221],
].map(([title, dur]) => ({ title, dur, artist: ALBUM.artist, src: "" }));

// Completa hasta 28 pistas con marcadores
for (let n = TRACKS.length + 1; n <= 28; n++) {
  TRACKS.push({ title: "Pista " + n, dur: 180 + ((n * 37) % 120), artist: ALBUM.artist, src: "" });
}
