# Modelli e animazioni (versioni 1.3 e 1.4)

Trama, regole, salvataggi e comandi sono quelli della 1.2. La 1.3 ha cambiato corpi, volti, abiti, movimenti e vegetazione; la 1.4 edifici, arredi e altri movimenti. Tutto è ricavato da sette pacchetti gratuiti di **Quaternius** (quaternius.com), scelti dall'autore e distribuiti con licenza **CC0 1.0** (pubblico dominio). Testi delle licenze: [`art/LICENZE.md`](../art/LICENZE.md).

## Che cosa viene da dove

| Pacchetto | Usato per |
|---|---|
| Universal Base Characters | teste, occhi, sopracciglia, mani, avambracci, capelli e barbe |
| Modular Character Outfits – Fantasy | abiti da contadino e da esploratore, stivali, guanti, cinture |
| Universal Animation Library | passo, corsa, attesa, parlato, guardia, uno dei colpi di spada e mazza, incantesimo a mani libere, colpo subìto, caduta, in ginocchio, seduto, prendere e usare |
| Stylized Nature MegaKit | alberi, pini, cespugli, erbe, felci, fiori, funghi, rocce, foglie cadute |
| Medieval Village MegaKit (1.4) | case, casa azzurra e casa verde, torri, staccionate, carri, casse, edera |
| Fantasy Props MegaKit (1.4) | scaffali, letti, tavoli, sedie, panche, candelabri, torce, botti, sacchi, banchi di mercato, vasi, incudini, rastrelliere, manichini, gabbie, catene, pile di libri |
| Universal Animation Library 2 (1.4) | due colpi di spada, il colpo calante dello spadone, l'affondo basso del pugnale, parata con la lama, caduta all'indietro, rialzarsi da terra, braccia conserte, chinarsi, aprire una cassa, portamento delle armature vuote |

Restano originali del progetto: armature, mantelli, vesti lunghe, elmi, cappelli, armi, creature, mura, chiesa, ponti, mulino, statue, terreno, acqua, luci, interfaccia.

Un quarto pacchetto proposto per la 1.4, *Bestiary – Dungeon Monsters Kit*, è rimasto fuori: la sua licenza non permette di ridistribuire i modelli e questo repository è pubblico.

## Come sono stati adattati

- **Un solo scheletro.** Le parti dei pacchetti e quelle scolpite per la 1.1 sono riportate sulle stesse 37 ossa, in versione maschile e femminile; armature e mantelli sono ridimensionati sui nuovi corpi.
- **Personaggi distinti.** Il pacchetto ha due sole teste. Ogni personaggio ne deforma i tratti (larghezza, mascella, naso, arcata, zigomi, orecchie, mento) e ha incarnato, capelli, barba e abiti propri. Restano parenti fra loro: da vicino si nota.
- **Colori del gioco.** Le texture sono rese neutre e tinte per personaggio e per luogo; i rossi delle chiome sono stati scuriti.
- **Animazioni.** Le clip sono trasferite sullo scheletro del gioco e corrette: il piede d'appoggio resta a terra, la seconda mano resta sull'impugnatura, lo sguardo segue chi parla. Gesti dei dialoghi, parata, schivata, arco, armi in asta e incantesimo col bastone restano pose chiave del progetto.
- **Vegetazione.** Foglie con trasparenza a soglia, anche nelle ombre; vento; tre varianti per le specie principali. Cipresso e salice non esistono nel pacchetto: la chioma è costruita con le sue foglie.
- **Peso.** Il programma scaricato dal browser passa da 12,4 a 15,8 MB (circa 11 MB compressi).

Immagini: [`confronto/personaggi-1.2-1.3.jpg`](confronto/personaggi-1.2-1.3.jpg), [`confronto/natura-1.2-1.3.jpg`](confronto/natura-1.2-1.3.jpg) (a sinistra la 1.2).

## Edifici, arredi e movimenti (1.4)

- **Montati, non copiati.** Il pacchetto del villaggio è fatto di moduli (muri, finestre, travi, tetti). `tools/arte/edifici.py` li compone in sei case, una casa in rovina e una torre, li porta alla scala del gioco e toglie le facce che la camera non può vedere.
- **Stessa pianta.** Le case occupano le celle di prima: percorsi e scontri non cambiano. Undici materiali (legno, intonaco, pietra, tegole, mattoni, ferro, mobili, stoffa…) stanno in una sola coppia di texture, scurite e desaturate per stare nel tono del romanzo.
- **Dettagli.** Edera mossa dal vento, muschio su pietra e tegole, qualche finestra accesa, fiammelle animate sulle candele.
- **Arredo dei luoghi.** `tools/arredi.mjs` aggiunge oggetti a 17 mappe: contro i muri o fuori dai passaggi. Quelli che ingombrano bloccano la cella; il validatore controlla che ogni punto resti raggiungibile.
- **Colpi.** Spada e mazza alternano registrazioni diverse; il colpo e il ritorno in guardia sono due clip in sequenza. Un critico o un fulmine sbalza all'indietro chi cade; chi si riprende si alza davvero da terra.
- **Portamento.** Le armature senza nessuno dentro camminano curve e più lente alla vista (il movimento per turno è lo stesso); chi ha perso il nome ne porta soltanto un'ombra. Guardie, sergente, portiere e barcaiolo aspettano a braccia conserte.
- **Peso.** Il programma passa da 15,8 a 18,1 MB (da 11,1 a 12,8 MB compressi). Delle 43 registrazioni del secondo pacchetto sono incluse solo quelle usate.

Immagini: [`confronto/villaggio-1.3-1.4.jpg`](confronto/villaggio-1.3-1.4.jpg), [`confronto/animazioni-1.4.jpg`](confronto/animazioni-1.4.jpg).

## Passo e corsa (1.4.1)

**Che cosa non andava.** Le ginocchia restavano piegate in avanti e la camminata andava a scatti, per quattro ragioni diverse:

- la falcata della registrazione veniva compressa a metà nella corsa e allungata di un quarto nel passo, senza adattare bacino e quota dei piedi: gambe rannicchiate da una parte, ginocchio a fine corsa dall'altra;
- la corsa registrata è uno scatto lento e molto rimbalzato: alla cadenza del gioco la gamba dietro restava ferma e poi partiva di colpo;
- quando ci si fermava o si ripartiva con un piede in aria, il punto di partenza del passo era letto nel riferimento sbagliato e il piede finiva lontano dal corpo per qualche fotogramma;
- in svolta la velocità percepita crollava per un istante.

**Che cosa cambia.** La falcata resta quella delle registrazioni e con la velocità varia quanto a lungo il piede sta a terra. Il tempo del volo è ridistribuito secondo quanto la gamba si muove. Il busto è più eretto e la gamba posteriore si distende; se arriva a fine corsa si stacca prima il tallone. Nelle svolte secche il piede d'appoggio fa un passo di correzione. Capofila e compagni si fermano in un paio di decimi di secondo invece che di netto.

| Percorso di prova con svolte, arresti e ripartenze, 60 Hz | 1.4 | 1.4.1 |
|---|---|---|
| Fotogrammi con il ginocchio a fine corsa | 4–13% | 0% |
| Strappo del bacino fra due fotogrammi, massimo (m/s) | 1,5–2,9 | 0,4–0,5 |

| Corsa di Myros a 3,5 m/s | 1.4 | 1.4.1 |
|---|---|---|
| Quanto la coscia arriva dietro la verticale | 7° | 28° |
| Oscillazione verticale del bacino | 15 cm | 4 cm |
| Velocità massima della coscia | 926 °/s | 688 °/s |

Provato anche a 30 e 144 Hz e con fotogrammi irregolari. Immagine: [`confronto/camminata-1.4.1.jpg`](confronto/camminata-1.4.1.jpg).

## Misure

Slittamento del piede d'appoggio in rettilineo: 0,01 m/s nel passo (1,4 m/s), al massimo 0,04 m/s nella corsa, 0,01 m/s nello scatto in combattimento. Con una svolta di 90° quasi ogni secondo: 0,07–0,17 m/s nella corsa (erano 0,17–0,35).

Stesse inquadrature, una build alla volta, 1280×720. **La macchina di prova non ha scheda grafica**: i millisecondi servono solo a confrontare le due versioni; i 60 FPS non sono stati misurati.

| Inquadratura, 1.2 → 1.3 | Triangoli Bassa (mila) | ms Bassa | Triangoli Media (mila) | ms Media |
|---|---|---|---|---|
| 04-laendor | 262 → 222 | 560 → 614 | 874 → 735 | 1695 → 2089 |
| 09-valli | 225 → 199 | 573 → 585 | 596 → 493 | 1826 → 1875 |
| 11-gruppo | 150 → 153 | 476 → 487 | 817 → 732 | 1981 → 2002 |
| 16-guado | 213 → 194 | 562 → 582 | 814 → 685 | 1605 → 1967 |

Dalla 1.3 alla 1.4 il costo resta quello: le case nuove hanno più dettaglio, ma si scartano le facce che la camera non vede. Le differenze fra i millisecondi rientrano nel rumore della macchina.

| Inquadratura, 1.3 → 1.4 | Triangoli Bassa (mila) | Draw call Bassa | Triangoli Media (mila) | Draw call Media | ms Media |
|---|---|---|---|---|---|
| 04-laendor | 222 → 218 | 101 → 101 | 734 → 722 | 288 → 288 | 2540 → 2366 |
| 05-mythern | 229 → 223 | 90 → 91 | 557 → 556 | 229 → 232 | 2543 → 2176 |
| 09-valli | 199 → 199 | 105 → 105 | 492 → 493 | 246 → 246 | 2305 → 2397 |
| 10-fortezza | 290 → 290 | 52 → 52 | 618 → 633 | 111 → 112 | 2101 → 1817 |
| 16-guado | 193 → 193 | 89 → 89 | 685 → 683 | 300 → 299 | 2300 → 2367 |

## Verifiche

- `npm test`: 68 prove su 68. `npm run e2e`: 18 scenari su 18, compresa la partita intera e l'apertura come su GitHub Pages.
- 51 personaggi guardati uno per uno; pose da fermo, passo, corsa, seduto, in ginocchio, a terra e colpi di ogni arma.
- Cambi di mappa: geometrie e texture stabili dal secondo giro in Alta e in Bassa (`tools/mappe-memoria.mjs`).
- 1.4: case, torri, arredi e 17 mappe riguardati nelle inquadrature di gioco; colpi, parata, cadute e rialzate guardati fotogramma per fotogramma e, in uno scontro vero, la sequenza critico, caduta, cura.
- Lo scenario del controller risponde ora anche alla richiesta di reazione: prima, se il nemico agiva per primo, la prova si fermava ad aspettarla.

## Limiti noti

- Lievi compenetrazioni fra stoffe in alcune pose estreme.
- La bocca si muove nei dialoghi ma non segue le sillabe.
- Nelle svolte secche di corsa il piede d'appoggio scivola ancora un poco.
- I bambini usano il corpo adulto ridotto, coperto da uno scialle: il pacchetto non ha corpi infantili.

## Rigenerare

I pacchetti originali (circa 500 MB) non sono nel repository: si scaricano da quaternius.com, versione Standard, e si estraggono in una cartella.

    python3 -I tools/arte/pacchetti.py <cartella> <cartella Animation Library 2>        # personaggi e animazioni
    python3 -I tools/arte/natura.py <cartella natura> <cartella glTF del villaggio>      # vegetazione, rocce, edera
    python3 -I tools/arte/edifici.py <cartella glTF del villaggio> <cartella glTF degli oggetti>   # case, torre, arredi
    node tools/mappe-7-13.mjs                               # mappe, con gli arredi di tools/arredi.mjs
    npm run build && node tools/busti.mjs && npm run build  # ritratti dei dialoghi

| File | Compito |
|---|---|
| `tools/arte/gltf.py` | legge i glTF |
| `tools/arte/pacchetti.py` | corpi, abiti, animazioni; riadatta i moduli di `art/modelli/moduli.bin` (prodotti da `personaggi.py`) |
| `tools/arte/natura.py` | vegetazione, rocce e loro texture |
| `tools/arte/edifici.py` | case, torre, recinti, arredi e loro texture |
| `tools/arredi.mjs` | dove stanno gli arredi aggiunti nelle mappe |
| `src/render/clips.ts` | riproduce e miscela le clip |
