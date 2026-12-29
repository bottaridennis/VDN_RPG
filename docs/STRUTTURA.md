# Struttura del gioco

Contiene anticipazioni su tutta la storia, finali compresi.

## Canone e adattamento

| Fisso (dal romanzo) | Adattabile (dal giocatore) |
|---|---|
| I quattro: Aldren, Myros, Vala, Jhoren, con volto, classe, ferite e legami di partenza | Chi parla, chi guida, chi si fida di chi, chi torna |
| L'Anello, la sala cava, il Ponte delle Memorie, la stanza delle campane | Ordine dell'esplorazione, che cosa si scopre, quanto tempo passa |
| Il Cuore batte tre volte a lungo e una breve, e chiede qualcosa | Toccarlo, ingabbiarlo, lasciarlo; chi lo porta; chi se ne impossessa |
| Il ponte divide il gruppo e ciascuno affronta la propria eco | L'esito di ogni eco: vedere, rifiutare, restare, combattere, perdonare |
| Un custode e un'altra presenza sono legati da una sola catena | Pagare (e con quale ricordo), dividere, spezzare, aggirare |
| Laen'dor è stata svuotata con un elenco; la fortezza conserva le carte; Vaeron vuole il Cuore | Che cosa si trova, chi testimonia, chi resta indietro, a chi va il Cuore |
| La Corona manda qualcuno a contare le pietre | Se lo incontrate, come finisce, che cosa porta via |

La traiettoria del libro (il Cuore lasciato, la risata ceduta) è un percorso possibile, senza segnalazioni né premi. Il sacrificio di Jhoren non è previsto né imposto.

## Rami dei capitoli I–III

```mermaid
flowchart TD
  A[Crinale: pastore, edicola, campo vuoto, cartello] --> B[Discesa a spirale]
  B --> C{Il Cuore}
  C -->|lasciarlo| C1[Resta nella sala: la Corona può arrivarci]
  C -->|prenderlo| C2[Lo porta Aldren: risonanza]
  C -->|gabbia di Jhoren| C3[Lo porta Jhoren]
  C1 & C2 & C3 --> D[Ponte delle Memorie: il gruppo si divide]
  D --> E1[Laen'dor · Aldren]
  D --> E2[La Fossa · Myros: scontro o mani aperte]
  D --> E3[I Precettori · Vala]
  D --> E4[Il foglio · Jhoren]
  E1 -->|restare| X[Aldren può non tornare]
  E1 --> F[Stanza delle campane: la mano dal pozzo]
  E2 & E3 & E4 --> G[Il Portatore: ascoltarlo o colpirlo]
  F & G --> H{Il patto}
  H -->|un ricordo| P1[Vincolo rinnovato]
  H -->|il nome| P2[Vincolo debole]
  H -->|in quattro| P3[Vincolo condiviso]
  H -->|un'altra via| P4[Nessun patto, ore perdute]
  H -->|spezzare la catena| P5[Custode perduto, fuga]
  X --> P6[Avanti senza Aldren]
```

## Rami dei capitoli IV–VI

```mermaid
flowchart TD
  G[Guado: aiutare il viandante, le bestie, il carico, nessuno] --> B{Il villaggio sul fiume}
  B -->|entrare: nomi, campana, sorella del pastore| L[Verso Laen'dor]
  B -->|passare oltre| L
  L --> D[Laen'dor: porta verde, Neria, Berrin]
  D --> T{La torre}
  T -->|spegnere i sigilli in silenzio| R[Ricevuta dei trasferiti]
  T -->|servo di bronzo: scontro o sigilli| R
  T -->|spezzare la campana: costa un ricordo| R
  T -->|rinunciare| S[Restano due parole]
  R & S --> P{La strada della Fossa: pattuglia}
  P -->|parlare, fuggire, combattere, essere presi| F{La fortezza}
  F -->|passare per i campi| E1[Per i campi]
  F -->|entrare: nome, carro, panni, credenziali, fila| A[Archivio, Odran, insegne]
  A --> V{Vaeron}
  V -->|patto scritto| E2[Custodia condivisa]
  V -->|cedere o perdere il Cuore| E3[Cuore ceduto]
  V -->|leggere gli ordini nel cortile| E4[Cancello aperto]
  V -->|rifiutare, mentire, dire dov'è| C[La stanza chiusa]
  A --> U[Montacarichi e grata: qualcuno può restare]
  C -->|evadere| U
  C -->|firmare| X1[Registrati]
  U -->|con le carte| E5[Carte salve]
  U -->|senza| E6[Mani vuote]
  U -->|catturati tutti| X1
```

## Rami dei capitoli VII–XII

Gli esiti del capitolo VI non chiudono più la storia: diventano fatti (`esito_*`) con cui si arriva a Mythern. Solo «registrati» e «nessun nome» la fermano.

```mermaid
flowchart TD
  M[Mythern: il porto, il copista, l'osservatorio] --> S{La sala dei sette cerchi: Serev}
  S -->|accordo, censura, fuga, scontro, evitarlo| V[Le vasche di Ilenne: copie, voci, addestramento]
  V --> P[La pianura: vecchio, Senti, la notte]
  P --> B{Il ponte basso: Ruel}
  B -->|parlare, permesso, madre di trenta, scontro| D[Dera e i bambini passano]
  B -->|campi, da soli| N[Civili abbandonati]
  D & N --> Y[Le valli rovesciate: la donna, l'onda]
  Y --> K[Il crinale rosso: i senza nome] --> R[Discesa, sala delle voci]
  R --> Z{Il Ponte dei Nomi: Vaeron}
  Z -->|dargli il Cuore| F2[Due corone]
  Z -->|convincerlo, fermarlo, scontro| Q{La porta}
  Q -->|resta una persona| F1[Il testimone]
  Q -->|voci, copie e formula| F3[Molti nomi]
  Q -->|nessuno| F4[Cielo aperto]
  F1 & F2 & F3 & F4 --> U[La Fossa: udienza alle pietre, il muro, il ritorno] --> E[Epilogo: la stanza e il diario]
```

Se il Cuore è già di Vaeron, al Ponte lo ha con sé e la scena cambia. La sua presenza, quella di Ruel, di Serev e di ognuno dei quattro dipende da ciò che è accaduto prima.

Il grafo completo, generato dai dati, è in [GRAFO.md](GRAFO.md).

## Macchina a stati

```mermaid
stateDiagram-v2
  [*] --> Titolo
  Titolo --> Esplorazione: nuova, continua, carica
  Esplorazione --> Dialogo: interazione o innesco
  Dialogo --> Prova: scelta con CD già fissata
  Prova --> Dialogo: esito registrato
  Dialogo --> Esplorazione
  Dialogo --> Scontro
  Scontro --> Dialogo: vittoria, resa, soluzione, ritirata, sconfitta
  Dialogo --> Finale
  Esplorazione --> Diario
  Diario --> Esplorazione
```

## Moduli

- `data/`: racconto, mappe, nemici, eroi, scontri. Solo JSON.
- `src/core/`: regole, dadi, condizioni, effetti, combattimento, salvataggi. Non conosce schermo né browser.
- `src/game/`: sessione, regia, audio. `src/render/`: scena 3D. `src/ui/`: interfaccia.
- `tools/validate.ts`: blocca la build se un ramo punta al nulla, un nodo è irraggiungibile o una mappa ha un'uscita murata.

Condizioni ed effetti sono stringhe brevi: `flag:contatto`, `!clue:patto_prestito`, `mem:aldren_risata=sacrificato`, `goto:ponte@centro`. Una scelta si applica per intero o per niente; un innesco `once` scatta una sola volta per partita.

## GitHub Pages

Pages serve i file così come sono, senza compilarli. `index.html` nella radice è la pagina dei sorgenti: se nessuno l'ha compilata rimanda a `gioco/`, che contiene pagina e programma pronti. Immagini e musica si leggono da `public/assets`, senza una seconda copia. `gioco/` la scrive `npm run build` (`tools/pagine.mjs`); uno scenario di `npm run e2e` controlla che corrisponda alla build e che si apra in una sottocartella usando soltanto i file registrati in git. `.nojekyll` evita che Pages rielabori i documenti.

## Grafica

| File | Compito |
|---|---|
| `src/render/surface.ts` | materiali PBR, texture del terreno, muschio, acqua, vento, nebbia; variante leggera per la Bassa |
| `src/render/arte.ts` | carica texture e modelli inclusi nella build |
| `src/render/characters.ts` | personaggi, scheletro, due livelli di dettaglio |
| `src/render/clips.ts` | clip di animazione: lettura, miscela, appoggio dei piedi |
| `src/render/motion.ts` | pose chiave, gesti, passo con piedi piantati |
| `src/render/terrain.ts`, `props.ts`, `kit.ts`, `dress.ts` | terreno, oggetti, unione delle reti, vegetazione e arredo |
| `src/render/stage.ts`, `themes.ts`, `post.ts` | scena, luci e ombre; atmosfera di ogni luogo; post-produzione |
| `art/` | texture e modelli generati, usati dalla build |
| `tools/arte/`, `tools/busti.mjs` | sorgenti che li rigenerano; ritratti dai modelli del gioco |
| `tools/arredi.mjs` | arredi aggiunti alle mappe da `tools/mapmaker.mjs` |

Interfaccia e animazioni in dettaglio: [INTERFACCIA.md](INTERFACCIA.md). Origine e adattamento dei modelli: [MODELLI.md](MODELLI.md).

La scena legge lo stato e non lo modifica: collisioni e regole stanno in `src/core`.

## Salvataggio

Automatico più sei slot, in `localStorage`. Ogni file contiene `app`, `version`, `checksum`, `meta` e lo stato: luogo, gruppo, PF e risorse, legami, indizi, testimonianze, ricordi (vivo, alterato, sacrificato), posizione del Cuore, fazioni, tempo, storia delle scelte, registro e **stato del generatore dei dadi**. Si scrive prima una copia temporanea, la si rilegge e solo allora si sostituisce il file; il precedente resta come copia di sicurezza. Le versioni future passano da `migrate`. Negli scontri e nei dialoghi non si salva: si riprende da poco prima.

## Regole

Quinta edizione 2014, livello 5; il 6 si raggiunge soltanto addestrandosi nel capitolo VIII. CD, modificatore e vantaggi sono fissati e mostrati prima del tiro; 1 e 20 naturali contano solo negli attacchi e nei tiri contro la morte. Testi e interfaccia sono originali: nessun brano dei manuali. Chi muore o si perde non torna.
