# Holo Player (PWA ultra-liviana)

Sin npm, sin build, sin dependencias.

## Probar
    cd holo-player
    python -m http.server 5500     # o: npx serve
    # abrí http://localhost:5500  (en Chrome: F12 → modo dispositivo → Pixel/alargado)

En VS Code también sirve la extensión "Live Server" (clic en "Go Live").

## Probar en tu celular
Con el celular en la misma WiFi: http://IP-DE-TU-PC:5500  → menú del navegador → "Instalar app".
(Para instalar como PWA fuera de localhost se necesita HTTPS: GitHub Pages o Netlify, gratis.)

## Usar tu música
- Tocá la pestaña "Ajustes" en la lista → elegís archivos de audio de tu equipo.
- O poné los MP3 en /audio y agregá `src: "audio/tema.mp3"` a cada pista en js/data.js.

## Carátula propia
En css/styles.css, dentro de :root agregá:  --cover: url(../img/cover.jpg);
