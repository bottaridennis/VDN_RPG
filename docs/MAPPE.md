# Disposizione dei luoghi e segnali (versione 1.5)

Storia, scelte, prove e finali sono quelli della 1.4.1. Cambiano dove stanno le cose, come si riconosce un'uscita e come il gioco indica ciò che si può usare.

## Che cosa non andava

Le mappe della 1.4.1, misurate con il controllo descritto più sotto, danno **157 segnalazioni in 33 mappe su 37**:

| Difetto | Quanti |
|---|---:|
| Oggetti che si attraversano camminando | 49 |
| Oggetti compenetrati | 33 |
| Segnali che indicano un punto vuoto | 31 |
| Uscite senza porta, scala o confine | 21 |
| Oggetti per più di un terzo dentro un muro | 13 |
| Oggetti da parete appesi nel vuoto | 6 |
| Persone o arrivi nello stesso posto di un oggetto | 4 |

Nella 1.5 sono zero. Zero vuol dire che queste sette regole sono rispettate, non che ogni luogo sia bello: per quello le mappe sono state guardate una per una.

## Segnali

- Tre sagome diverse, riconoscibili anche senza colore: **tondo** per chi parla, **rombo** per le cose, **arco** per i passaggi. Le stesse forme compaiono sulla minimappa e sulla mappa del diario.
- Il segnale poggia sulla cosa, non sulla cella da cui la si usa. Il cerchio a terra compare solo accanto a ciò che si ha davanti.
- Da lontano è piccolo; da vicino cresce; il nome appare solo quando si può agire.
- Una conversazione, un segnale: cinque soldati seduti in cerchio non hanno più cinque simboli.
- Ciò che è stato letto fino in fondo si attenua. Se resta una scelta da fare, il segnale resta acceso. I passaggi non si spengono mai.
- Il segnale non copre chi guida il gruppo e il nome resta dentro lo schermo.

## Porte, scale e confini

Ogni uscita ha un passaggio che si vede: porte nel muro, scale ad arco, un vano scala sul campanile, varchi nella roccia, la chiusa della biblioteca, un arco sul molo, cancelli di pali; all'aperto due pietre di confine ai lati della strada. Nelle stanze stanno sui muri nord e ovest, quelli che la visuale di partenza mostra per intero.

## Case, strade e oggetti

- Le case guardano la strada o la piazza, e un vialetto arriva alla porta.
- Gli oggetti sono raggruppati per uso: banco con sgabello, botti accanto alla cucina, armi vicino al campo d'addestramento, letti con la testa al muro, tende attorno al fuoco.
- Nella stanza dell'epilogo i ricordi stanno tutti sulla stessa parete, ciascuno al suo posto; la tavoletta e l'orlo con l'ago prima non avevano un oggetto.
- Un corpo allungato ferma il passo per quanto occupa davvero, ruotato com'è, e non più dentro un cerchio.
- Chi riprende un salvataggio dove ora c'è un oggetto riparte dalla cella libera più vicina.

## Controllo automatico

`tools/ingombri.mjs` misura gli ingombri sulle geometrie vere del gioco e li scrive in `tools/ingombri.json`. `tools/controllo-mappe.mjs` li usa per cercare i difetti della tabella. Fa parte di `npm test` (`tests/mappe.test.ts`), insieme ad altre quattro prove: nessuna casella degli scontri occupata, ogni interazione raggiungibile a piedi, un solo segnale per conversazione, ripresa possibile da ogni punto ora occupato.

Quattro interazioni sul ponte di giada non hanno un oggetto perché la cosa da guardare è il ponte stesso: sono elencate in `LUOGHI`. Le due discese a spirale nascono da una formula e il controllo non le misura: sono state guardate a mano.

    node tools/controllo-mappe.mjs            # tutte le mappe; oppure un elenco: borgo,laendor
    node tools/ingombri.mjs 'http://localhost:5173/?collaudo'   # con `npm run dev` attivo, dopo aver cambiato un modello

La disposizione si scrive in `tools/riordino.mjs`, che `node tools/mappe-7-13.mjs` applica prima di salvare le mappe.

## Verifiche

- `node tools/controllo-mappe.mjs`: 0 segnalazioni su 37 mappe. Le stesse regole ne danno 157, su 33 mappe, alla 1.4.1.
- `npm test`: 75 su 75, sette nuove sulla disposizione e sui segnali.
- `npm run e2e`: 19 su 19, fra cui l'intera storia fino all'epilogo per più vie, la sottocartella di GitHub Pages e uno scenario nuovo sui segnali (15 inquadrature, 5 misure di schermo).
- `node tools/mappe-memoria.mjs alta`: tre giri di tutte le mappe, nessuna crescita di reti, texture o programmi.
- Guardate una per una le 37 mappe dall'alto e, da vicino, tutte le uscite, le cose e le persone: nessun errore in console.

Provato solo con rendering software: la fluidità su schede reali non è misurata.

Immagini prima e dopo: [`confronto/mappe-1.4-1.5.jpg`](confronto/mappe-1.4-1.5.jpg), [`confronto/segnali-1.4-1.5.jpg`](confronto/segnali-1.4-1.5.jpg).
