# Modelli di personaggi, animazioni e vegetazione (versione 1.3)

Trama, regole, collisioni, salvataggi e comandi sono quelli della 1.2. Cambiano corpi, volti, abiti, movimenti e vegetazione, ricavati da quattro pacchetti gratuiti di **Quaternius** (quaternius.com), scelti dall'autore e distribuiti con licenza **CC0 1.0** (pubblico dominio). Testi delle licenze: [`art/LICENZE.md`](../art/LICENZE.md).

## Che cosa viene da dove

| Pacchetto | Usato per |
|---|---|
| Universal Base Characters | teste, occhi, sopracciglia, mani, avambracci, capelli e barbe |
| Modular Character Outfits – Fantasy | abiti da contadino e da esploratore, stivali, guanti, cinture |
| Universal Animation Library | passo, corsa, attesa, parlato, guardia, uno dei colpi di spada e mazza, incantesimo a mani libere, colpo subìto, caduta, in ginocchio, seduto, prendere e usare |
| Stylized Nature MegaKit | alberi, pini, cespugli, erbe, felci, fiori, funghi, rocce, foglie cadute |

Restano originali del progetto: armature, mantelli, vesti lunghe, elmi, cappelli, armi, creature, edifici, arredi, terreno, acqua, luci, interfaccia.

## Come sono stati adattati

- **Un solo scheletro.** Le parti dei pacchetti e quelle scolpite per la 1.1 sono riportate sulle stesse 37 ossa, in versione maschile e femminile; armature e mantelli sono ridimensionati sui nuovi corpi.
- **Personaggi distinti.** Il pacchetto ha due sole teste. Ogni personaggio ne deforma i tratti (larghezza, mascella, naso, arcata, zigomi, orecchie, mento) e ha incarnato, capelli, barba e abiti propri. Restano parenti fra loro: da vicino si nota.
- **Colori del gioco.** Le texture sono rese neutre e tinte per personaggio e per luogo; i rossi delle chiome sono stati scuriti.
- **Animazioni.** Le clip sono trasferite sullo scheletro del gioco e corrette: il piede d'appoggio resta a terra, la seconda mano resta sull'impugnatura, lo sguardo segue chi parla. Gesti dei dialoghi, parata, schivata, arco, armi in asta e incantesimo col bastone restano pose chiave del progetto.
- **Vegetazione.** Foglie con trasparenza a soglia, anche nelle ombre; vento; tre varianti per le specie principali. Cipresso e salice non esistono nel pacchetto: la chioma è costruita con le sue foglie.
- **Peso.** Il programma scaricato dal browser passa da 12,4 a 15,8 MB (circa 11 MB compressi).

Immagini: [`confronto/personaggi-1.2-1.3.jpg`](confronto/personaggi-1.2-1.3.jpg), [`confronto/natura-1.2-1.3.jpg`](confronto/natura-1.2-1.3.jpg) (a sinistra la 1.2).

## Misure

Slittamento del piede d'appoggio, a velocità costante: 0,05 m/s nel passo (1,4 m/s), 0,085–0,096 m/s nella corsa.

Stesse inquadrature, una build alla volta, 1280×720. **La macchina di prova non ha scheda grafica**: i millisecondi servono solo a confrontare le due versioni; i 60 FPS non sono stati misurati.

| Inquadratura, 1.2 → 1.3 | Triangoli Bassa (mila) | ms Bassa | Triangoli Media (mila) | ms Media |
|---|---|---|---|---|
| 04-laendor | 262 → 222 | 560 → 614 | 874 → 735 | 1695 → 2089 |
| 09-valli | 225 → 199 | 573 → 585 | 596 → 493 | 1826 → 1875 |
| 11-gruppo | 150 → 153 | 476 → 487 | 817 → 732 | 1981 → 2002 |
| 16-guado | 213 → 194 | 562 → 582 | 814 → 685 | 1605 → 1967 |

## Verifiche

- `npm test`: 66 prove su 66. `npm run e2e`: 18 scenari su 18, compresa la partita intera e l'apertura come su GitHub Pages.
- 51 personaggi guardati uno per uno; pose da fermo, passo, corsa, seduto, in ginocchio, a terra e colpi di ogni arma.
- Cambi di mappa: geometrie e texture stabili dal secondo giro in Alta e in Bassa (`tools/mappe-memoria.mjs`).
- Lo scenario del controller risponde ora anche alla richiesta di reazione: prima, se il nemico agiva per primo, la prova si fermava ad aspettarla.

## Limiti noti

- Lievi compenetrazioni fra stoffe in alcune pose estreme.
- La bocca si muove nei dialoghi ma non segue le sillabe.
- Nello scatto in combattimento i piedi scivolano ancora un poco.
- I bambini usano il corpo adulto ridotto, coperto da uno scialle: il pacchetto non ha corpi infantili.

## Rigenerare

I pacchetti originali (circa 500 MB) non sono nel repository: si scaricano da quaternius.com, versione Standard, e si estraggono in una cartella.

    python3 tools/arte/pacchetti.py <cartella>            # personaggi e animazioni
    python3 tools/arte/natura.py <cartella natura>        # vegetazione e rocce
    npm run build && node tools/busti.mjs && npm run build  # ritratti dei dialoghi

| File | Compito |
|---|---|
| `tools/arte/gltf.py` | legge i glTF |
| `tools/arte/pacchetti.py` | corpi, abiti, animazioni; riadatta i moduli di `art/modelli/moduli.bin` (prodotti da `personaggi.py`) |
| `tools/arte/natura.py` | vegetazione, rocce e loro texture |
| `src/render/clips.ts` | riproduce e miscela le clip |
