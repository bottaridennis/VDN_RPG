# Interfaccia e animazioni (versione 1.2, cornici e comandi della 1.6)

Trama, regole, collisioni, salvataggi e comandi sono quelli della 1.1. Sono cambiati il modo in cui i personaggi si muovono e il modo in cui il gioco si presenta e si lascia leggere.

## Cornici, comandi e puntatore (1.6)

Cornici, pulsanti, caselle, barre, comandi e puntatori vengono dal «Classic Dark Fantasy RPG UI Kit» di Amompharetus (grafica CC0, vedi `../art/LICENZE.md`). `tools/arte/kit.py` prende i 36 file che servono, scalda il ferro bluastro, schiarisce l'ottone e svuota le cornici, così dentro restano il cuoio e la pergamena del gioco. In tutto 108 KB, dentro il file del gioco.

- **Cornici.** Ferro e ottone per dialoghi, ritratti, dado, reazioni, tavole e barra d'azione; la cornice da pergamena per diario, salvataggi, impostazioni e conferme.
- **Pulsanti.** Quattro stati veri: normale, sotto il puntatore, premuto, spento. Rosso soltanto per ciò che non si può annullare (elimina, sovrascrivi, sostituisci, torna al titolo a metà scontro) e per l'azione speciale di uno scontro; in quelle conferme il fuoco parte da «Annulla».
- **Minimappa.** La punta della ghiera segna il nord e gira con la camera.
- **Scontro.** Azioni in caselle; condizioni in verde se aiutano e in rosso se ostacolano, sempre con il nome scritto. Sette scontri su dodici hanno un avversario principale: la sua vita sta sotto l'obiettivo e scende al momento del colpo.
- **Inventario.** Ogni oggetto ha la sua casella con un'icona disegnata per il gioco; la quantità è nell'angolo.
- **Puntatore.** Mano su ciò che si può usare, spada su un nemico a portata, mira su un bersaglio o una cella validi, divieto dove il clic non avrebbe effetto. Si spegne dalle Impostazioni; con il contrasto elevato resta quello del sistema.
- **Contrasto elevato.** Nessuna immagine del pacchetto dietro o attorno ai testi: fondo scuro e bordi netti. Restano illustrati soltanto la ghiera della mappa, le spunte e i cursori dei volumi.

Corretti nello stesso giro, già presenti nella 1.5: azioni tagliate a destra sul telefono in verticale, registro dei dadi schiacciato in orizzontale, suggerimento sopra l'obiettivo dello scontro (resta sugli schermi piccoli e con il testo grande, finché non lo si chiude), targhette dei nemici sopra la minimappa, legenda della mappa con i colori di una volta.

**Non usati.** Sfere di mana, bordi di rarità, albero delle abilità e sagome dell'equipaggiamento: nel gioco quei sistemi non ci sono. I segnalini per la mappa, che si confonderebbero con le sagome della 1.5. I caratteri Cinzel e Crimson: restano Cormorant Garamond e Alegreya, che reggono meglio i testi lunghi. Il tema per Godot.

## Animazioni dei personaggi

Dalla 1.3 passo, corsa, attese, guardia, un colpo di spada e reazioni usano clip adattate dalla Universal Animation Library; la 1.4 ne aggiunge altre; la 1.4.1 corregge passo e corsa: vedi [MODELLI.md](MODELLI.md). Qui sotto la situazione della 1.2.

**Che cosa non andava.** Le pose nascevano da onde sinusoidali: i piedi scivolavano, i colpi non avevano preparazione né peso, ogni arma si muoveva allo stesso modo, nei dialoghi i volti erano fermi.

- **Passo.** Il piede d'appoggio resta fermo nel mondo e la gamba si adatta (cinematica inversa a due ossa); lunghezza del passo, appoggio e oscillazione del bacino dipendono dalla velocità. I piedi seguono il terreno. Partenza e arresto hanno un breve transitorio.
- **Colpi.** Pose chiave con caricamento, impatto e recupero, diverse per spada, spadone, pugnale, asta, picca, arco. La seconda mano resta sull'impugnatura; una scia accompagna la lama soltanto mentre il colpo vola; all'impatto c'è un fermo brevissimo (65 millesimi, 130 sul critico), assente con «movimento ridotto».
- **Reazioni.** Colpo subìto, schivata, parata, caduta e rialzata sono distinte. L'arma si estrae all'inizio dello scontro e si ripone alla fine.
- **Dialoghi.** Undici gesti (indicare, mano al petto, spalle, annuire, negare, sistemarsi gli occhiali…), sguardo verso chi parla o verso ciò che si può esaminare, palpebre e mandibola che si muovono. La bocca segue un ritmo di parlato: **non è sincronizzata con le sillabe**, perché non ci sono voci registrate.
- **Passi.** Suono e polvere partono quando il piede del capofila tocca terra.

Slittamento medio del piede d'appoggio, in metri al secondo, misurato a velocità costante:

| Andatura | Velocità | Slittamento |
|---|---|---|
| passo lento | 0,9 | 0,010 |
| passo | 1,4 | 0,049 |
| corsa in esplorazione | 3,5 | 0,122 |
| scatto in combattimento | 5,2 | 0,522 |

Nella 1.2 lo slittamento dello scatto si poteva notare da vicino. I valori attuali sono in [MODELLI.md](MODELLI.md).

## Interfaccia

**Che cosa non andava.** Riquadri scuri tutti uguali, azioni come elenco di testo, nessun ritratto oltre ai quattro protagonisti, mappa a quadretti.

- **Due materie.** Cuoio e bronzo per ciò che accompagna il gioco (stato del gruppo, dialoghi, scontro); pergamena e inchiostro per ciò che si legge (diario, salvataggi, impostazioni, conferme).
- **Ritratti.** I quattro protagonisti usano i ritratti originali. Per 51 fra personaggi secondari e avversari il ritratto è ripreso dal loro modello 3D (`tools/busti.mjs`), quindi mostra la stessa figura che si vede in scena.
- **Scontro.** Ordine dei turni con ritratti e punti ferita; azioni come tessere con icona, tasto e colore del costo (azione, bonus, reazione, gratuita); manovre comuni raccolte a parte; descrizione dell'azione sopra la barra; obiettivo speciale in evidenza con il suo avanzamento.
- **Prove.** Abilità, CD, chi tenta e probabilità in etichette separate; il dado è un d20 sfaccettato.
- **Diario.** Libro aperto con segnalibri. La mappa è una carta a inchiostro ricavata dalla griglia del luogo; la minimappa usa lo stesso disegno. Dalla 1.5 persone, cose e passaggi hanno sagome diverse, sulla mappa e in scena: vedi [MAPPE.md](MAPPE.md).
- **Salvataggi.** Ogni slot mostra la tavola del capitolo.
- **Punti ferita.** La parte appena persa resta visibile un istante.

Restano il testo fino al 150%, il contrasto elevato, il movimento ridotto e l'uso completo da tastiera e controller.

Icone e texture sono originali: disegnate a mano in SVG o generate da `tools/arte/ui.py`. La cornice originale della 1.2 è stata sostituita nella 1.6.

## Verifiche della 1.6

- `npm test`: 76 prove su 76; quella nuova controlla che ogni oggetto abbia la sua icona. `npm run e2e`: 20 scenari su 20; quello nuovo controlla puntatore, inventario, vita dell'avversario, comandi dentro lo schermo a cinque misure e bordi visibili in contrasto elevato.
- Schermate guardate a 1280×720, al 150% con e senza contrasto elevato, e su telefono in verticale (390×844) e in orizzontale (844×390).
- Provata solo in Chromium. Con testo al 150% a 1280×720, durante uno scontro la barra delle azioni occupa più di metà schermo, come nella 1.5.
- Confronti: `confronto/interfaccia-1.5-1.6.jpg`, `confronto/fogli-1.5-1.6.jpg`.

## Verifiche della 1.2

- `npm test`: 66 prove su 66. `npm run e2e`: 17 scenari su 17; i quattro sull'interfaccia (tastiera e mouse, controller simulato, salvataggi, testo grande e contrasto) ripetuti sulla build finale.
- 37 mappe aperte tre volte in Alta e in Bassa: nessun errore, memoria stabile. Attori creati, fatti combattere e tolti sei volte: geometrie e texture tornano al punto di partenza.
- Costo rispetto alla 1.1, quattro inquadrature in Bassa: stesse draw call e stessi triangoli; JavaScript per fotogramma 1,6–3,0 → 2,4–2,7 ms. La macchina di prova non ha scheda grafica: **i 60 FPS non sono stati misurati**.
- Schermate guardate a 1280×720, al 150% con contrasto elevato e in formato telefono (414×820); lo scontro anche a 820×1000. Immagini: `confronto/interfaccia-1.1-1.2.jpg`, `confronto/animazioni-1.2.jpg`.

## File

| File | Compito |
|---|---|
| `src/render/motion.ts` | pose chiave, gesti, passo, cinematica inversa |
| `src/render/characters.ts` | applica il movimento allo scheletro; scia, sguardo, impugnatura |
| `src/ui/icons.ts`, `src/ui/mappa.ts` | icone; carta e minimappa |
| `src/ui/style.css`, `src/ui/img/` | aspetto dell'interfaccia; `img/kit/` è generata da `tools/arte/kit.py` |
| `tools/busti.mjs`, `tools/arte/busti.py`, `tools/arte/ui.py` | rigenerano ritratti e texture |
