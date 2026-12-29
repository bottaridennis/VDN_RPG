# Revisione grafica (versione 1.1)

Trama, dati, regole, collisioni, salvataggi e comandi sono quelli della 1.0. È cambiato il modo in cui il gioco si disegna. La 1.0 resta disponibile per il confronto: immagini in `docs/confronto/prima`, archivio a parte.

## Perché sembrava un prototipo

Primitive fuse a facce piatte, colorate per vertice; nessuna coordinata, texture o rilievo; luce quasi tutta emisferica; nessun riflesso d'ambiente, occlusione o ombra di contatto; muri come scatole; personaggi a pezzi rigidi; acqua piatta; antialias perso nella post-produzione.

## Interventi realizzati

- **Luce.** Sole o luna con ombre morbide; mappa d'ambiente calcolata per ogni luogo (cielo, suolo e fuochi) come luce indiretta; fino a cinque luci di fuoco o magia con tremolio irregolare, che entrano ed escono in dissolvenza; in Alta una di queste proietta ombre. Occlusione scritta nei vertici e nel terreno, più SSAO in Alta; ombra di contatto sotto i personaggi; fasci di luce nella polvere; aloni.
- **Materiali.** Diciotto materiali PBR procedurali con seme fisso (pietra, roccia, legno, metallo, tessuto, cuoio, tegole, muratura, lastricato, erba, terra…): colore, normale, ruvidità, metallo, occlusione, altezza. Proiezione triplanare, variazione a grande scala, muschio sulle facce rivolte in alto, umidità e pozzanghere nei luoghi bagnati. Colore in spazio lineare corretto e una sola conversione finale.
- **Shader ed effetti.** Acqua con onde in più direzioni, profondità, riva, riflessi d'ambiente e cerchi al passaggio; nebbia bassa mossa dal rumore; vento su erba e chiome; mantelli in ritardo sul corpo; particelle morbide; cerchi e dardi magici, dissolvenza, distorsione localizzata; ponte di giada.
- **Personaggi.** Corpi scolpiti e continui su scheletro, composti da moduli (teste, capelli, armature, vesti, mantelli, attrezzi); i quattro protagonisti seguono i ritratti originali. Animazioni procedurali con transizioni smorzate: attesa, passo, corsa, guardia, attacco, parata (sui colpi in mischia mancati), incantesimo, interazione, colpo subìto, caduta, a terra, rialzarsi. Creature con modelli propri.
- **Luoghi.** Terreno suddiviso con pendii, strati fusi in base al rilievo, conci sporgenti e cimase; circa ottanta modelli d'ambiente (rocce, alberi, case, torre, arredi, ponteggi, animali); erba, cespugli, sassi, radici, funghi e ossa distribuiti con regole di luogo, pendenza e distanza dai percorsi; alberi oltre il bordo della mappa.
- **Post-produzione.** Rendering HDR con MSAA, bagliore selettivo, tone mapping ACES, gradazione per ogni tema, vignettatura e grana leggere. L'interfaccia è HTML e resta nitida.
- **Prestazioni.** Istanze per la vegetazione; reti divise in riquadri e scartate fuori campo; due livelli di dettaglio per i personaggi; ombra puntiforme aggiornata ogni tre frame al chiuso e ogni dodici all'aperto; risorse liberate al cambio mappa. Preset: **Bassa** (risoluzione 75%, texture 256, niente ombre dinamiche né post-produzione, tre luci, poca erba), **Media**, **Alta**.

**Dalla 1.3** corpi, volti, abiti, animazioni e vegetazione, **dalla 1.4** anche case e arredi, derivano da pacchetti CC0 di Quaternius: vedi [MODELLI.md](MODELLI.md). Quanto segue descrive la 1.1.

I modelli della 1.1 sono originali, scolpiti da programmi in `tools/arte/` (campi di distanza, rifiniti con Blender); sorgenti GLB in `art/modelli`, texture in `art/texture`. Nella 1.1 nessun modello o texture di terzi, nessun servizio a pagamento.

## Misure

Stesse 16 inquadrature, 1280×720, `node tools/confronto.mjs`. **La macchina di prova non ha scheda grafica:** i millisecondi vengono da un rendering fatto dal processore e servono solo a confrontare il prima e il dopo. Non sono i tempi di un PC con GPU, e **i 60 FPS non sono stati misurati**.

La nuova grafica costa di più. In Alta il lavoro per pixel è molto maggiore della 1.0; se il gioco non è fluido, il preset si cambia in Impostazioni.

Alta, 1.0 → 1.1. Nei frame in cui si aggiorna l'ombra puntiforme draw call e triangoli salgono: la tabella può coglierne uno.

| Inquadratura | Draw call | Triangoli (mila) | ms per frame, solo software | ms JavaScript |
|---|---|---|---|---|
| 01-crinale | 196 → 256 | 153 → 784 | 292 → 2299 | 2.4 → 4.2 |
| 02-ponte | 145 → 276 | 164 → 492 | 403 → 1130 | 2.4 → 2.5 |
| 03-cuore | 172 → 407 | 164 → 1047 | 302 → 1955 | 1.8 → 3.3 |
| 04-laendor | 171 → 285 | 257 → 1333 | 274 → 1982 | 1.7 → 3.4 |
| 05-mythern | 173 → 255 | 312 → 805 | 338 → 2083 | 2.7 → 3.6 |
| 06-biblioteca | 174 → 196 | 262 → 1128 | 452 → 1491 | 1.8 → 1.9 |
| 07-ponte-nomi | 213 → 137 | 173 → 262 | 279 → 1785 | 2.3 → 2.4 |
| 08-mulino | 172 → 117 | 113 → 322 | 317 → 1493 | 1.7 → 1.9 |
| 09-valli | 183 → 268 | 190 → 823 | 340 → 2216 | 1.6 → 2.4 |
| 10-fortezza | 271 → 113 | 226 → 647 | 403 → 1806 | 2.6 → 2.5 |
| 11-gruppo | 183 → 232 | 151 → 1012 | 300 → 2615 | 1.8 → 2.9 |
| 12-fossa-ritorno | 186 → 238 | 165 → 802 | 352 → 1997 | 2 → 2.9 |
| 13-dialogo-dera | 216 → 310 | 191 → 1247 | 392 → 3218 | 2.9 → 3.5 |
| 14-dialogo-ilenne | 171 → 94 | 254 → 733 | 318 → 1788 | 1.5 → 1.9 |
| 15-dialogo-vaeron | 141 → 133 | 164 → 335 | 298 → 1430 | 1.7 → 2 |
| 16-guado | 189 → 301 | 248 → 1198 | 228 → 1823 | 1.9 → 2.9 |

Bassa, 1.0 → 1.1:

| Inquadratura | Draw call | Triangoli (mila) | ms per frame, solo software | ms JavaScript |
|---|---|---|---|---|
| 01-crinale | 83 → 89 | 120 → 190 | 152 → 523 | 1.8 → 2.3 |
| 02-ponte | 32 → 40 | 78 → 60 | 166 → 299 | 1.3 → 1.2 |
| 03-cuore | 82 → 52 | 82 → 149 | 111 → 509 | 1.4 → 1.3 |
| 04-laendor | 80 → 88 | 129 → 262 | 116 → 570 | 1.5 → 1.6 |
| 05-mythern | 82 → 86 | 159 → 244 | 165 → 646 | 1.7 → 2.1 |
| 06-biblioteca | 83 → 42 | 132 → 189 | 155 → 484 | 1.1 → 1.5 |
| 07-ponte-nomi | 82 → 49 | 85 → 97 | 131 → 528 | 1.2 → 1.3 |
| 08-mulino | 80 → 46 | 94 → 161 | 146 → 437 | 1.7 → 1.3 |
| 09-valli | 81 → 101 | 145 → 225 | 198 → 807 | 1.2 → 1.7 |
| 10-fortezza | 102 → 52 | 160 → 299 | 212 → 542 | 1.6 → 1.4 |
| 11-gruppo | 70 → 70 | 118 → 150 | 136 → 481 | 1.1 → 1.6 |
| 12-fossa-ritorno | 83 → 85 | 127 → 173 | 144 → 454 | 1.1 → 1.5 |
| 13-dialogo-dera | 30 → 79 | 140 → 206 | 136 → 572 | 1.2 → 1.5 |
| 14-dialogo-ilenne | 43 → 31 | 122 → 180 | 115 → 454 | 1.1 → 1.2 |
| 15-dialogo-vaeron | 10 → 29 | 76 → 47 | 159 → 370 | 0.9 → 1.1 |
| 16-guado | 81 → 80 | 123 → 212 | 94 → 703 | 1.3 → 1.7 |

