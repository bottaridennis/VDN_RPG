# Stato reale del progetto

## Realizzato (capitoli I–XII ed epilogo)

La storia si gioca dal primo passo ai titoli. Il romanzo ha dodici capitoli: dopo il XII c'è un breve epilogo giocabile, chiamato «Epilogo» e non «capitolo XIII», perché nel libro quel capitolo non esiste. Tredici sono i brani: il tema e uno per capitolo.

- 37 mappe 3D esplorabili con collisioni, dislivelli e percorsi; camera ruotabile; gruppo che segue; cambio di guida.
- 868 nodi di dialogo, 681 scelte, 150 prove, 107 indizi.
- 12 scontri tattici a turni. I quattro nuovi si possono evitare o chiudere senza uccidere nessuno: ciascuno ha un obiettivo diverso dall'abbattere tutti.
- 6 finali: quattro concludono la storia, due la fermano prima. Ogni finale è completato da un epilogo composto con ciò che è successo davvero: una riga per personaggio, luogo o debito rimasto aperto.
- Livello 6 soltanto nel capitolo VIII, soltanto per chi si addestra, e costa tempo.
- Chiunque può mancare: morto, perduto, prigioniero, rimasto oltre la porta. Chi non c'è non parla e non può tentare prove. Si arriva in fondo anche con una persona sola.
- Perdere uno scontro o una prova apre un altro ramo; non si ritenta all'infinito.
- Diario con missioni, indizi, testimonianze, ricordi, inventario, gruppo e mappa.
- Salvataggio automatico e sei slot, con copia di sicurezza, esportazione e importazione. Le partite delle versioni I–III e I–VI proseguono.
- Tastiera, mouse, controller. Testo fino al 150%, contrasto elevato, movimento ridotto, lampi disattivabili.
- Grafica rifatta nella 1.1: materiali PBR procedurali, luce indiretta, ombre, acqua, nebbia, personaggi scolpiti e animati, vegetazione, post-produzione, tre livelli di qualità. Dettagli in `GRAFICA.md`.
- Interfaccia e animazioni rifatte nella 1.2: passo con piedi piantati, colpi diversi per arma, gesti, sguardo e labbra; barra d'azione con icone, ritratti, diario come libro, carta a inchiostro. Dettagli in `INTERFACCIA.md`.
- Personaggi, animazioni e vegetazione rifatti nella 1.3 a partire da quattro pacchetti CC0 di Quaternius, adattati allo scheletro, ai colori e alle armature del gioco. Dettagli e licenze in `MODELLI.md`.
- Case, torri, arredi e una parte dei movimenti rifatti nella 1.4 con altri tre pacchetti CC0; oggetti aggiunti a 17 mappe, stessi percorsi. Passo e corsa corretti nella 1.4.1.
- Luoghi riordinati nella 1.5: ogni uscita è una porta, una scala, un varco o un confine; case girate verso le strade; oggetti raggruppati per uso; segnali con tre sagome diverse, attaccati alla cosa a cui si riferiscono. Dettagli in `MAPPE.md`.
- Interfaccia rivestita nella 1.6 con cornici, pulsanti, barre, caselle e puntatori adattati da un pacchetto CC0; icona per ogni oggetto; vita dell'avversario principale sempre in vista; puntatore che anticipa l'effetto del clic. Dettagli in `INTERFACCIA.md`.
- Tutti i tredici brani originali; effetti e ambienti sintetizzati.

## Verificato

- `npm test`: 76 prove. Fra queste, un percorso per ciascuno dei quattro finali e per ciascuna persona che può restare; il Cuore già in mano a Vaeron; la catena spezzata senza testimoni; l'accordo con Ruel e Vaeron senza scontri; ogni personaggio assente in tutti i nodi dal VII in poi; stesso seme e stesse scelte, stessi tiri.
- `tools/campione.ts`: 246 partite casuali dal capitolo I a un finale, nessun blocco. Il caso raggiunge cinque finali su sei; il sesto chiede preparazione ed è coperto da un percorso dedicato.
- Disposizione: un controllo automatico su tutte le mappe cerca oggetti compenetrati, attraversabili o appesi nel vuoto, uscite senza passaggio e segnali senza cosa. Sulla 1.4.1 ne trova 157, sulla 1.5 nessuno. Le due discese a spirale non le misura: sono state guardate a mano.
- `npm run e2e`: 20 scenari nella build, fra cui una partita unica dal primo passo ai titoli e l'apertura come su GitHub Pages.
- Le app per computer sono ferme alla 1.2: le versioni dalla 1.3 alla 1.6 sono preparate solo per il web (GitHub Pages). Della 1.2, l'app Linux è stata avviata e provata; quella Windows costruita ma **mai eseguita su Windows**.
- Controller provato con un dispositivo simulato, non con uno fisico.
- Grafica: 16 inquadrature uguali prima e dopo, 37 mappe aperte tre volte in Alta e in Bassa senza errori né crescita della memoria, sette scontri guardati. Provata **solo con rendering software**: la fluidità su schede reali, compresi i 60 FPS, è da misurare.

## Da fare

- Costruire le app per computer della 1.6.
- Misurare la 1.6 su PC con scheda grafica e regolare i preset di conseguenza. La Alta è molto più pesante della 1.0.
- La bocca si muove nei dialoghi ma non segue le sillabe; nelle svolte secche di corsa il piede d'appoggio scivola ancora un poco.
- Provarlo con persone vere: durata, difficoltà e ritmo sono stati controllati da partite automatiche, non da giocatori.
- Voci registrate: il volume c'è, le registrazioni no.
- Icona e firma dell'eseguibile Windows. Traduzioni.
- I ritratti dei personaggi secondari sono ripresi dai modelli 3D del gioco: nei materiali originali non ce ne sono di dipinti.
- Revisione dell'autore sui dialoghi nuovi: sono scritti per il gioco, non tratti parola per parola dal libro.
