# Le Valli di Nebbia · gioco di ruolo

GDR a diramazioni dal romanzo di Dennis Bottari. La storia si gioca per intero: **dodici capitoli e un epilogo**, con più finali. Che cosa è stato verificato e che cosa no è scritto in `docs/STATO.md`.

La versione 1.1 rifà la grafica (`docs/GRAFICA.md`); la 1.2 rifà interfaccia e animazioni dei personaggi (`docs/INTERFACCIA.md`); la 1.3 porta nuovi personaggi, movimenti e vegetazione, adattati da pacchetti CC0 di Quaternius; la 1.4 fa lo stesso con case, arredi e altri movimenti (`docs/MODELLI.md`); la 1.5 riordina i luoghi e rifà i segnali (`docs/MAPPE.md`); la 1.6 riveste l'interfaccia con cornici, comandi e puntatori adattati da un pacchetto CC0 di Amompharetus (`docs/INTERFACCIA.md`). Le partite delle versioni precedenti proseguono.

## Giocare

- **Windows (ferma alla 1.2):** estrai lo ZIP e apri `Le Valli di Nebbia.exe`. L'eseguibile non è firmato: al primo avvio Windows può chiedere conferma (Ulteriori informazioni → Esegui comunque).
- **Browser:** estrai lo ZIP web e apri `index.html` (Chrome, Edge o Firefox recenti, con WebGL 2). Non serve internet.
- **GitHub Pages:** con «Deploy from a branch», ramo `main`, cartella `/ (root)`, la pagina del sito apre direttamente il gioco. Il primo caricamento scarica circa 13 MB, poi musica e immagini quando servono.
- Se il gioco non è fluido: Impostazioni → Qualità → Media o Bassa.
- F11 schermo intero (versione PC). I comandi completi sono in Impostazioni.

Le partite delle versioni precedenti (fino al capitolo III o VI) proseguono con scelte, assenze e ricordi.

Le partite restano nel profilo del browser o dell'app. Per spostarle: Carica → Esporta.

## Sviluppare

Node 22 o successivo.

    npm install
    npm run dev        # gioco in locale
    npm test           # regole, salvataggi, partite automatiche
    npm run build      # tipi + validatore dei contenuti + build in dist/ e in gioco/ (la copia per GitHub Pages: va registrata nel commit)
    npm run e2e        # collaudo nel browser (richiede Playwright con Chromium)
    npm run grafo      # rigenera docs/GRAFO.md
    node tools/scrivi.mjs      # compila tools/racconto/*.txt in data/dialogues/
    node tools/mappe-7-13.mjs  # rigenera data/maps/ (tutte); la disposizione finale è in tools/riordino.mjs
    node tools/controllo-mappe.mjs   # oggetti compenetrati, uscite senza porta, segnali senza cosa (lo fa anche npm test)
    npx vite-node tools/campione.ts 100   # statistica su partite casuali
    node tools/confronto.mjs dist cartella alta   # immagini e misure sulle stesse 16 inquadrature
    node tools/mappe-memoria.mjs alta             # cambi mappa: errori shader e memoria
    python3 tools/arte/texture.py                 # rigenera le texture (numpy, scipy, Pillow)
    python3 tools/arte/personaggi.py              # rigenera armature, vesti e armi (anche scikit-image e bpy)
    python3 -I tools/arte/pacchetti.py, natura.py, edifici.py   # personaggi, vegetazione, edifici e arredi dai pacchetti di Quaternius (cartelle da indicare: docs/MODELLI.md)
    python3 tools/arte/ambiente.py                # rigenera i modelli d'ambiente
    python3 tools/arte/ui.py                      # rigenera pergamena e cuoio dell'interfaccia
    python3 -I tools/arte/kit.py cartella         # cornici, pulsanti e puntatori dal «Classic Dark Fantasy RPG UI Kit» estratto
    node tools/busti.mjs                          # rigenera i 51 ritratti dai modelli 3D (dopo la build)
    npm run pc         # app Windows in release/ (scarica Electron da GitHub)

Struttura, canone e macchina a stati: `docs/STRUTTURA.md`. Grafica: `docs/GRAFICA.md`. Interfaccia e animazioni: `docs/INTERFACCIA.md`. Luoghi e segnali: `docs/MAPPE.md`. Modelli e licenze: `docs/MODELLI.md`, `art/LICENZE.md`. Stato e lavori rimanenti: `docs/STATO.md`. Gli originali del romanzo sono in `sources/`, intatti.
