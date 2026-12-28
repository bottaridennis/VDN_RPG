# Grafo completo dei nodi (generato da `npm run grafo`)

Contiene anticipazioni. Linea continua: scelta o prosecuzione. ✓ e ✗: prova riuscita o fallita.

## Capitolo 1 · 58 nodi

```mermaid
flowchart TD
  C01_ALBA -->|"Che volevamo capire. Poi si torna."| C01_ALBA2
  C01_ALBA -->|"Che se c’è qualcosa da fermare, lo fermeremo."| C01_ALBA2
  C01_ALBA -->|"Niente. Lascia bianco anche quello, finché non"| C01_ALBA2
  C01_PASTORE --> C01_PASTORE_HUB
  C01_PASTORE -->|"flag:pastore_congedo"| C01_PASTORE_FINE
  C01_PASTORE_HUB -->|"✓ Guardarlo negli occhi: mente, è malato, o è "| C01_PASTORE_VERO
  C01_PASTORE_HUB -->|"✗ Guardarlo negli occhi: mente, è malato, o è "| C01_PASTORE_FORSE
  C01_PASTORE_HUB -->|"È passato qualcun altro, da qui?"| C01_PASTORE_TRE
  C01_PASTORE_HUB -->|"Jhoren chiede il permesso di scrivere ciò che "| C01_PASTORE_SCRITTO
  C01_PASTORE_HUB -->|"✓ Jhoren annota tutto di nascosto, senza dirgl"| C01_PASTORE_FURTO_OK
  C01_PASTORE_HUB -->|"✗ Jhoren annota tutto di nascosto, senza dirgl"| C01_PASTORE_FURTO_KO
  C01_PASTORE_HUB -->|"Quando scenderemo a valle, chiederemo del tuo "| C01_PASTORE_PROMESSA
  C01_PASTORE_VERO --> C01_PASTORE_HUB
  C01_PASTORE_FORSE --> C01_PASTORE_HUB
  C01_PASTORE_TRE --> C01_PASTORE_HUB
  C01_PASTORE_SCRITTO --> C01_PASTORE_HUB
  C01_PASTORE_FURTO_OK --> C01_PASTORE_HUB
  C01_EDICOLA -->|"Myros si inginocchia comunque."| C01_EDICOLA_PREGA
  C01_EDICOLA -->|"✓ Jhoren esamina i segni sul bordo."| C01_EDICOLA_SEGNI
  C01_EDICOLA -->|"✗ Jhoren esamina i segni sul bordo."| C01_EDICOLA_NIENTE
  C01_EDICOLA_PREGA --> C01_EDICOLA
  C01_EDICOLA_SEGNI --> C01_EDICOLA
  C01_EDICOLA_NIENTE --> C01_EDICOLA
  C01_CAMPO -->|"✓ Frugare con metodo tra le cose abbandonate."| C01_CAMPO_REGISTRO
  C01_CAMPO -->|"✗ Frugare con metodo tra le cose abbandonate."| C01_CAMPO_NULLA
  C01_CAMPO -->|"✓ Aldren legge il terreno."| C01_CAMPO_TRACCE
  C01_CAMPO -->|"✗ Aldren legge il terreno."| C01_CAMPO_VENTO
  C01_CAMPO_REGISTRO --> C01_CAMPO
  C01_CAMPO_NULLA --> C01_CAMPO
  C01_CAMPO_TRACCE --> C01_CAMPO
  C01_CAMPO_VENTO --> C01_CAMPO
  C01_ORLO --> C01_ORLO_HUB
  C01_ORLO_HUB -->|"✓ Vala tende il bastone oltre l’orlo e ascolta"| C01_ORLO_VALA
  C01_ORLO_HUB -->|"✗ Vala tende il bastone oltre l’orlo e ascolta"| C01_ORLO_MUTO
  C01_ORLO_HUB -->|"Accamparsi un’ora sull’orlo, prima di scendere"| C01_ORLO_ATTESA
  C01_ORLO_VALA --> C01_ORLO_HUB
  C01_ORLO_MUTO --> C01_ORLO_HUB
  C01_ORLO_ATTESA --> C01_ORLO_HUB
  C01_NICCHIA -->|"✓ Jhoren confronta il segno con i ritagli nel "| C01_NICCHIA_SI
  C01_NICCHIA -->|"✗ Jhoren confronta il segno con i ritagli nel "| C01_NICCHIA_NO
  C01_NICCHIA_SI --> C01_NICCHIA
  C01_NICCHIA_NO --> C01_NICCHIA
  C01_FRANA -->|"flag:frana_superata"| C01_FRANA_DOPO
  C01_FRANA -->|"✓ Aldren fa leva sul lastrone per farne una pa"| C01_FRANA_PASSERELLA
  C01_FRANA -->|"✗ Aldren fa leva sul lastrone per farne una pa"| C01_FRANA_CADUTA
  C01_FRANA -->|"✓ Myros si offre di reggere il peso mentre gli"| C01_FRANA_MYROS
  C01_FRANA -->|"✗ Myros si offre di reggere il peso mentre gli"| C01_FRANA_CADUTA
  C01_FRANA -->|"Tendere la corda e passare uno alla volta. Res"| C01_FRANA_CORDA
  C01_ECO -->|"✓ Jhoren conta i passi."| C01_ECO_CINQUE
  C01_ECO -->|"✗ Jhoren conta i passi."| C01_ECO_NIENTE
  C01_ECO -->|"Non fermiamoci qui."| C01_ECO_AVANTI
  C01_CUORE -->|"!heart:sala_cuore"| C01_CUORE_VUOTO
  C01_CUORE -->|"flag:ritorno_sala"| C03_CUORE_RITORNO
  C01_CUORE -->|"✓ Aldren chiude gli occhi e ascolta il ritmo."| C01_CUORE_RITMO
  C01_CUORE -->|"✗ Aldren chiude gli occhi e ascolta il ritmo."| C01_CUORE_MIMESI
  C01_CUORE -->|"Vala lancia Individuazione del Magico."| C01_CUORE_FILO
  C01_CUORE -->|"✓ Jhoren cerca nella memoria i testi senza aut"| C01_CUORE_TESTI
  C01_CUORE -->|"✗ Jhoren cerca nella memoria i testi senza aut"| C01_CUORE_TESTI_NO
  C01_CUORE -->|"Myros usa la Percezione del Divino."| C01_CUORE_DIVINO
  C01_CUORE -->|"Aldren tende le mani e lo prende."| C01_PRESA
  C01_CUORE -->|"✓ Chiuderlo nella gabbia di Jhoren, nell’istan"| C01_GABBIA_SI
  C01_CUORE -->|"✗ Chiuderlo nella gabbia di Jhoren, nell’istan"| C01_GABBIA_KO
  C01_CUORE -->|"Lasciarlo dov’è."| C01_LASCIA
  C01_CUORE_RITMO --> C01_CUORE
  C01_CUORE_MIMESI --> C01_CUORE
  C01_CUORE_FILO --> C01_CUORE
  C01_CUORE_TESTI --> C01_CUORE
  C01_CUORE_TESTI_NO --> C01_CUORE
  C01_CUORE_DIVINO --> C01_CUORE
  C01_RIPOSO -->|"Riposare un’ora."| C01_RIPOSO_FATTO
  C01_SOGLIA -->|"flag:cuore_deciso"| C01_SOGLIA_VIA
```

## Capitolo 2 · 65 nodi

```mermaid
flowchart TD
  C02_PRIMO -->|"flag:ponte_fase2"| C02_PRIMO_DOPO
  C02_PRIMO -->|"Legare Aldren con la corda, prima."| C02_LEGA
  C02_PRIMO -->|"Insieme, o niente. Prendersi per mano."| C02_VARCO
  C02_PRIMO -->|"Lasciare che Aldren faccia il primo passo."| C02_VARCO
  C02_LEGA --> C02_VARCO
  C02_TORRE -->|"✓ Guardare il villaggio, e non la casa."| C02_TORRE_SI
  C02_TORRE -->|"✗ Guardare il villaggio, e non la casa."| C02_TORRE_NO
  C02_TORRE_SI --> C02_TORRE_PORTA
  C02_TORRE_PORTA -->|"Scendere di qui. Senza voltarsi verso la casa."| C02_RIFIUTO
  C02_RIFIUTO --> C02_STACCO_MYROS
  C02_DONNA -->|"done:C02_DONNA/avanza"| C02_DONNA_HUB
  C02_DONNA -->|"✓ Avvicinarsi."| C02_DONNA_LUCIDO
  C02_DONNA -->|"✗ Avvicinarsi."| C02_DONNA_INCANTO
  C02_DONNA_LUCIDO --> C02_DONNA_HUB
  C02_DONNA_INCANTO --> C02_DONNA_HUB
  C02_DONNA_HUB -->|"✓ Di’ qualcosa che io non so."| C02_DONNA_VERITA
  C02_DONNA_HUB -->|"✗ Di’ qualcosa che io non so."| C02_DONNA_ELUDE
  C02_DONNA_HUB -->|"Sfiorarle il viso, e varcare la soglia."| C02_ADDIO
  C02_DONNA_HUB -->|"Restare."| C02_RESTA
  C02_DONNA_HUB -->|"Voltarle le spalle."| C02_DONNA_VOLTATI
  C02_DONNA_VERITA --> C02_DONNA_HUB
  C02_DONNA_ELUDE --> C02_DONNA_HUB
  C02_ADDIO --> C02_STACCO_MYROS
  C02_RESTA --> C02_STACCO_MYROS
  C02_DOPPIO -->|"Sapevo che dentro c’erano i civili. Ho chiuso "| C02_DOPPIO_CONFESSA
  C02_DOPPIO -->|"✓ Se sono colpevole, sono qui per portarne il "| C02_DOPPIO_REGGE
  C02_DOPPIO -->|"✗ Se sono colpevole, sono qui per portarne il "| C02_DOPPIO_LAME
  C02_DOPPIO -->|"✓ La mia fede non è l’Ordine. Pregare, sotto l"| C02_DOPPIO_FEDE
  C02_DOPPIO -->|"✗ La mia fede non è l’Ordine. Pregare, sotto l"| C02_DOPPIO_LAME
  C02_DOPPIO -->|"Afferrare una spada dal fango e colpirlo."| C02_DOPPIO_LAME
  C02_DOPPIO_CONFESSA --> C02_STACCO_VALA
  C02_DOPPIO_REGGE --> C02_STACCO_VALA
  C02_DOPPIO_FEDE --> C02_STACCO_VALA
  C02_FOSSA_VINTO --> C02_STACCO_VALA
  C02_FOSSA_PERSO --> C02_STACCO_VALA
  C02_FOSSA_TREGUA --> C02_STACCO_VALA
  C02_PRECETTORE -->|"Fare la domanda per cui fu punita."| C02_PRECETTORE_D
  C02_LIBRO -->|"✓ Leggere fino in fondo, qualunque sia il prez"| C02_LIBRO_TUTTO
  C02_LIBRO -->|"✗ Leggere fino in fondo, qualunque sia il prez"| C02_LIBRO_TROPPO
  C02_LIBRO -->|"Leggere una sola riga, e alzare gli occhi."| C02_LIBRO_RIGA
  C02_LIBRO -->|"Strappare la pagina."| C02_LIBRO_STRAPPA
  C02_LIBRO -->|"Chiudere il libro."| C02_LIBRO_CHIUSO
  C02_LIBRO_TUTTO --> C02_STACCO_JHOREN
  C02_LIBRO_TROPPO --> C02_STACCO_JHOREN
  C02_LIBRO_RIGA --> C02_STACCO_JHOREN
  C02_LIBRO_STRAPPA --> C02_STACCO_JHOREN
  C02_LIBRO_CHIUSO --> C02_STACCO_JHOREN
  C02_FOGLIO -->|"flag:foglio_scelto"| C02_PIENO
  C02_FOGLIO -->|"Scrivere il proprio nome."| C02_FOGLIO_MIO
  C02_FOGLIO -->|"Scrivere i nomi degli altri."| C02_FOGLIO_ALTRI
  C02_FOGLIO -->|"Scrivere del pastore, e delle sue dodici case."| C02_FOGLIO_PASTORE
  C02_FOGLIO -->|"Posare la penna. Lasciare bianco."| C02_FOGLIO_BIANCO
  C02_FOGLIO_MIO --> C02_FOGLIO
  C02_FOGLIO_ALTRI --> C02_PIENO
  C02_FOGLIO_PASTORE --> C02_PIENO
  C02_FOGLIO_BIANCO --> C02_PIENO
  C02_PIENO -->|"Io osservo. Io scrivo. Non resto."| C02_RITORNO
  C02_PIENO -->|"Finire la frase: …e gli altri tornarono a pren"| C02_RITORNO_COMPLETA
  C02_PIENO -->|"Se serve qualcuno, meglio chi sa farlo."| C02_RITORNO
  C02_RITORNO_COMPLETA --> C02_RITORNO
  C02_MANO -->|"✓ Guardare l’ombra, non la mano."| C02_MANO_OMBRA
  C02_MANO -->|"✗ Guardare l’ombra, non la mano."| C02_MANO_LOTTA
  C02_MANO -->|"Sguainare la spada."| C02_MANO_LOTTA
  C02_MANO -->|"Darle il cuore."| C02_MANO_DATO
  C02_MANO -->|"✓ È dall’altra parte del ponte. Vai a prenderl"| C02_MANO_INGANNO
  C02_MANO -->|"✗ È dall’altra parte del ponte. Vai a prenderl"| C02_MANO_LOTTA
  C02_MANO -->|"Dirle la verità."| C02_MANO_DETTO
  C02_MANO_OMBRA --> C02_DOPO_MANO
  C02_MANO_VINTA --> C02_DOPO_MANO
  C02_MANO_PERSA --> C02_DOPO_MANO
  C02_MANO_DATO --> C02_DOPO_MANO
  C02_MANO_INGANNO --> C02_DOPO_MANO
  C02_MANO_DETTO --> C02_DOPO_MANO
```

## Capitolo 3 · 116 nodi

```mermaid
flowchart TD
  C03_PORTATORE -->|"flag:custode_libero"| C03_CUSTODE
  C03_PORTATORE -->|"flag:portatore_ostile"| C03_PORTATORE_MUTO
  C03_PORTATORE -->|"Chi ti ha messo qui?"| C03_PORTATORE_CHI
  C03_PORTATORE -->|"Se potessimo scioglierti, lo vorresti?"| C03_PORTATORE_VUOLE
  C03_PORTATORE -->|"Myros punta la lama. Ridaccelo."| C03_PORTATORE_ATTACCO
  C03_PORTATORE_CHI --> C03_PORTATORE
  C03_PORTATORE_VUOLE --> C03_PORTATORE
  C03_PORTATORE_ATTACCO -->|"Abbassare la spada."| C03_PORTATORE
  C03_PORTATORE_VINTO --> C03_CADUTO_ROUTE
  C03_CADUTO_ROUTE -->|"flag:aldren_resta e !flag:richiamato"| C03_CADUTO_PERSO
  C03_CADUTO_ROUTE -->|"altrimenti"| C03_CADUTO_ALDREN
  C03_INCISIONE -->|"condizione"| C03_INCISIONE_FATTO
  C03_INCISIONE -->|"✓ Calare Jhoren con la corda. Myros tiene."| C03_INCISIONE_LEGGI
  C03_INCISIONE -->|"✗ Calare Jhoren con la corda. Myros tiene."| C03_INCISIONE_LEGGI
  C03_INCISIONE -->|"Sporgersi a mani nude."| C03_INCISIONE_LEGGI
  C03_INCISIONE_LEGGI -->|"✓ Leggere."| C03_INCISIONE_SI
  C03_INCISIONE_LEGGI -->|"✗ Leggere."| C03_INCISIONE_NO
  C03_OMBRA -->|"done:C03_OMBRA/studia"| C03_OMBRA_FATTO
  C03_OMBRA -->|"✓ Vala studia l’ombra da più angoli."| C03_OMBRA_SI
  C03_OMBRA -->|"✗ Vala studia l’ombra da più angoli."| C03_OMBRA_NO
  C03_ELMO_SPECCHIO -->|"flag:specchio_pronto"| C03_SPECCHIO_PRONTO
  C03_ELMO_SPECCHIO -->|"Vala proietta sull’elmo l’immagine di una camp"| C03_SPECCHIO_SI
  C03_ELMO_SPECCHIO -->|"Jhoren scrive il nome di Aldren sulla polvere "| C03_SPECCHIO_NOME
  C03_SPECCHIO_SI --> C03_SPECCHIO_PRONTO
  C03_SPECCHIO_NOME --> C03_SPECCHIO_PRONTO
  C03_ATTESA -->|"flag:aldren_resta e !flag:richiamato"| C03_RICHIAMO
  C03_RICHIAMO -->|"Jhoren scrive il suo nome sulla giada."| C03_RICHIAMO_NOME
  C03_RICHIAMO -->|"✓ Myros lo chiama. Non gli ordina di tornare: "| C03_RICHIAMO_MYROS
  C03_RICHIAMO -->|"✗ Myros lo chiama. Non gli ordina di tornare: "| C03_RICHIAMO_NO
  C03_RICHIAMO -->|"✓ Vala cerca il punto in cui l’immagine è cuci"| C03_RICHIAMO_VALA
  C03_RICHIAMO -->|"✗ Vala cerca il punto in cui l’immagine è cuci"| C03_RICHIAMO_NO
  C03_RICHIAMO -->|"Lasciarlo dove ha scelto di essere."| C03_SENZA
  C03_RICHIAMO_NOME --> C03_RICHIAMO_FINE
  C03_RICHIAMO_MYROS --> C03_RICHIAMO_FINE
  C03_RICHIAMO_VALA --> C03_RICHIAMO_FINE
  C03_RICHIAMO_NO --> C03_RICHIAMO
  C03_SENZA -->|"Myros offre la sera del suo voto."| C03_SENZA_PAGA
  C03_SENZA -->|"Vala offre l’unica cosa buona di Mythern."| C03_SENZA_PAGA
  C03_SENZA -->|"Jhoren offre ciò che c’era nella gabbia."| C03_SENZA_PAGA
  C03_FRAMMENTO -->|"!flag:campane_libere"| C03_CAMPANE_PRIMA
  C03_FRAMMENTO -->|"flag:frammento"| C03_CONTATTO_ROUTE
  C03_FRAMMENTO -->|"flag:specchio_pronto e done:C03_FRAMMENTO/cerc"| C03_FRAMMENTO_VOCE
  C03_FRAMMENTO -->|"✓ Cercare tra i riflessi."| C03_FRAMMENTO_SI
  C03_FRAMMENTO -->|"✗ Cercare tra i riflessi."| C03_FRAMMENTO_NO
  C03_FRAMMENTO -->|"Non aspettare. Avvicinarsi al pozzo da solo."| C03_SOLO
  C03_FRAMMENTO_SI --> C03_CONTATTO_ROUTE
  C03_FRAMMENTO_VOCE --> C03_CONTATTO_ROUTE
  C03_CONTATTO_ROUTE -->|"flag:specchio_pronto"| C03_CONTATTO
  C03_CONTATTO_ROUTE -->|"altrimenti"| C03_MUTO
  C03_MUTO -->|"Non aspettare. Avvicinarsi al pozzo da solo."| C03_SOLO
  C03_CONTATTO --> C03_OFFERTA
  C03_SOLO --> C03_OFFERTA
  C03_OFFERTA -->|"Offrire la risata di lei, sotto il lenzuolo."| C03_PAGA_RISATA
  C03_OFFERTA -->|"✓ Offrire la mano di suo padre sulla pietra da"| C03_PAGA_PIETRA
  C03_OFFERTA -->|"✗ Offrire la mano di suo padre sulla pietra da"| C03_PAGA_PIETRA_NO
  C03_OFFERTA -->|"Offrire il nome di lei."| C03_PAGA_NOME
  C03_OFFERTA -->|"Non da solo. Dividere il debito fra quattro."| C03_COLLETTIVO
  C03_OFFERTA -->|"✓ Non pagare. Cercare un’altra via, a costo di"| C03_VIA_LUNGA
  C03_OFFERTA -->|"✗ Non pagare. Cercare un’altra via, a costo di"| C03_VIA_PERSA
  C03_OFFERTA -->|"Avvicinarsi alla catena, con la spada."| C03_CATENA
  C03_CATENA -->|"!flag:campane_libere"| C03_CAMPANE_PRIMA
  C03_CATENA -->|"✓ Seguire la catena con lo sguardo. A che serv"| C03_CATENA_SI
  C03_CATENA -->|"✗ Seguire la catena con lo sguardo. A che serv"| C03_CATENA_NO
  C03_CATENA -->|"✓ Posare una mano sul ferro."| C03_CATENA_PORTE
  C03_CATENA -->|"✗ Posare una mano sul ferro."| C03_CATENA_PORTE
  C03_CATENA -->|"✓ Spezzarla."| C03_ROTTA
  C03_CATENA -->|"✗ Spezzarla."| C03_CONTRACCOLPO
  C03_CATENA_SI --> C03_CATENA
  C03_CATENA_NO --> C03_CATENA
  C03_CATENA_PORTE --> C03_CATENA
  C03_CONTRACCOLPO --> C03_CATENA
  C03_PAGA_RISATA --> C03_LIBERA
  C03_PAGA_PIETRA --> C03_LIBERA
  C03_PAGA_PIETRA_NO --> C03_OFFERTA
  C03_PAGA_NOME --> C03_LIBERA
  C03_VIA_PERSA --> C03_OFFERTA
  C03_COLLETTIVO -->|"✓ Jhoren tiene insieme la formula, mentre ognu"| C03_COLLETTIVO_SI
  C03_COLLETTIVO -->|"✗ Jhoren tiene insieme la formula, mentre ognu"| C03_COLLETTIVO_NO
  C03_COLLETTIVO -->|"No. È troppo per tutti."| C03_COLLETTIVO_RINUNCIA
  C03_COLLETTIVO_NO --> C03_COLLETTIVO_RINUNCIA
  C03_CUSTODE -->|"Che cosa c’è nel pozzo?"| C03_CUSTODE_STORIA
  C03_CUSTODE -->|"Come ti chiamavi?"| C03_CUSTODE_NOME
  C03_CUSTODE -->|"Posso scrivere quello che ricordi?"| C03_CUSTODE_SCRIVI
  C03_CUSTODE -->|"Myros gli porge una torcia."| C03_CUSTODE_TORCIA
  C03_CUSTODE -->|"E il cuore? Di chi è?"| C03_CUSTODE_CUORE
  C03_CUSTODE -->|"Mostraci l’uscita."| C03_CUSTODE_VIA
  C03_CUSTODE_STORIA --> C03_CUSTODE
  C03_CUSTODE_NOME --> C03_CUSTODE
  C03_CUSTODE_SCRIVI --> C03_CUSTODE
  C03_CUSTODE_TORCIA --> C03_CUSTODE
  C03_CUSTODE_CUORE --> C03_CUSTODE
  C03_USCITA_PONTE -->|"condizione"| C03_USCITA_OK
  C03_LASTRE -->|"Jhoren e Vala leggono insieme, a voce alta."| C03_LASTRE_DUE
  C03_VOCI -->|"!heart:sala_cuore"| C03_VOCI_VUOTO
  C03_VOCI -->|"flag:agenti_risolti"| C03_VOCI_VUOTO
  C03_VOCI -->|"time: =420"| C03_VOCI_TARDI
  C03_VOCI -->|"Non è più affar nostro. Uscire."| C03_VOCI_IGNORA
  C03_AGENTI -->|"flag:agenti_risolti"| C03_AGENTI_DOPO
  C03_AGENTI -->|"Per conto di chi?"| C03_AGENTI_CHI
  C03_AGENTI -->|"Mostrarle il registro trovato al campo."| C03_AGENTI_REGISTRO
  C03_AGENTI -->|"✓ Se lo spostate, ciò che sta sotto si sveglia"| C03_AGENTI_CONVINTI
  C03_AGENTI -->|"✗ Se lo spostate, ciò che sta sotto si sveglia"| C03_AGENTI_TESI
  C03_AGENTI -->|"✓ Ufficio dei nomi, seconda squadra. Siete in "| C03_AGENTI_INGANNO
  C03_AGENTI -->|"✗ Ufficio dei nomi, seconda squadra. Siete in "| C03_AGENTI_TESI
  C03_AGENTI -->|"Lasciarglielo."| C03_AGENTI_CEDI
  C03_AGENTI_CHI --> C03_AGENTI
  C03_AGENTI_REGISTRO --> C03_AGENTI
  C03_AGENTI_TESI -->|"Alzare le mani. Che lo prendano."| C03_AGENTI_CEDI
  C03_AGENTI_VINTI --> C03_CUORE_RITORNO
  C03_AGENTI_RESA --> C03_CUORE_RITORNO
  C03_CUORE_RITORNO -->|"Aldren lo prende con sé."| C03_CUORE_PRESO
  C03_CUORE_RITORNO -->|"Chiuderlo nella gabbia di Jhoren."| C03_CUORE_PRESO
  C03_FENDITURA -->|"✓ Jhoren tende l’orecchio alla roccia, prima."| C03_FENDITURA_PIANO
  C03_FENDITURA -->|"✗ Jhoren tende l’orecchio alla roccia, prima."| C03_FENDITURA_CROLLO
  C03_FENDITURA -->|"Passare subito."| C03_FENDITURA_VIA
  C03_PANE -->|"Dividere il pane, e il silenzio."| C03_PANE_SI
  C03_VOCE -->|"Soffiare nel fischietto d’osso."| C03_VOCE_FISCHIO
  C03_VOCE -->|"Rispondere."| C03_VOCE_RISPOSTA
  C03_VOCE -->|"Non voltarsi."| C03_VOCE_TACE
  C03_SENTIERO -->|"Scendere a valle."| C03_FINE
  C03_FINE -->|"status:aldren=perduto"| C03_FINE_SENZA
  C03_FINE -->|"flag:catena_rotta"| C03_FINE_ROTTA
  C03_FINE -->|"flag:patto_collettivo"| C03_FINE_VOCI
  C03_FINE -->|"flag:via_lunga"| C03_FINE_LUNGA
  C03_FINE -->|"flag:patto_fragile"| C03_FINE_DEBOLE
  C03_FINE -->|"altrimenti"| C03_FINE_REGGE
  C03_POZZO_ROUTE -->|"flag:contatto"| C03_OFFERTA
  C03_POZZO_ROUTE -->|"altrimenti"| C03_SOLO
```

## Capitolo 4 · 79 nodi

```mermaid
flowchart TD
  C04_VALLE --> C04_MAPPA
  C04_MAPPA -->|"✓ Cercare lo stesso nome nel diario."| C04_MAPPA_DUE
  C04_MAPPA -->|"✗ Cercare lo stesso nome nel diario."| C04_MAPPA_NO
  C04_MAPPA -->|"✓ Vala guarda la striscia vuota contro la luce"| C04_MAPPA_LUCE
  C04_MAPPA -->|"✗ Vala guarda la striscia vuota contro la luce"| C04_MAPPA_NO
  C04_MAPPA_DUE --> C04_MAPPA
  C04_MAPPA_LUCE --> C04_MAPPA
  C04_MAPPA_NO --> C04_MAPPA
  C04_CIPPO -->|"✓ Togliere il muschio dalla parte liscia."| C04_CIPPO_SI
  C04_CIPPO -->|"✗ Togliere il muschio dalla parte liscia."| C04_CIPPO_NO
  C04_CIPPO_SI --> C04_CIPPO
  C04_CIPPO_NO --> C04_CIPPO
  C04_SOLCHI -->|"✓ Leggere i solchi."| C04_SOLCHI_SI
  C04_SOLCHI -->|"✗ Leggere i solchi."| C04_SOLCHI_NO
  C04_SOLCHI -->|"Raccogliere la cera."| C04_SOLCHI_CERA
  C04_SOLCHI_SI --> C04_SOLCHI
  C04_SOLCHI_NO --> C04_SOLCHI
  C04_SOLCHI_CERA --> C04_SOLCHI
  C04_VIANDANTE -->|"flag:viandante_risolto"| C04_RIVA
  C04_VIANDANTE -->|"✓ Myros si lega la corda in vita ed entra in a"| C04_VIANDANTE_FUORI
  C04_VIANDANTE -->|"✗ Myros si lega la corda in vita ed entra in a"| C04_VIANDANTE_CARO
  C04_VIANDANTE -->|"✓ Myros entra in acqua senza corda."| C04_VIANDANTE_FUORI
  C04_VIANDANTE -->|"✗ Myros entra in acqua senza corda."| C04_VIANDANTE_CARO
  C04_VIANDANTE -->|"✓ Aldren mette la spalla sotto il carro. Uomo "| C04_VIANDANTE_CARRO
  C04_VIANDANTE -->|"✗ Aldren mette la spalla sotto il carro. Uomo "| C04_VIANDANTE_CARO
  C04_VIANDANTE -->|"✓ Vala scioglie i finimenti a distanza, con un"| C04_VIANDANTE_MULI
  C04_VIANDANTE -->|"✗ Vala scioglie i finimenti a distanza, con un"| C04_VIANDANTE_CARO
  C04_VIANDANTE -->|"✓ Fare una catena di braccia dalla riva."| C04_VIANDANTE_FUORI
  C04_VIANDANTE -->|"✗ Fare una catena di braccia dalla riva."| C04_VIANDANTE_CARO
  C04_VIANDANTE -->|"Attraversare più a valle. Ha ancora un braccio"| C04_VIANDANTE_LASCIATO
  C04_VIANDANTE_FUORI --> C04_CURA
  C04_VIANDANTE_MULI --> C04_CURA
  C04_VIANDANTE_CARRO --> C04_CURA
  C04_VIANDANTE_CARO --> C04_CURA
  C04_CURA -->|"Myros impone le mani."| C04_CURA_SI
  C04_CURA -->|"Jhoren canta sottovoce."| C04_CURA_SI
  C04_CURA -->|"✓ Pulire e fasciare."| C04_CURA_SI
  C04_CURA -->|"✗ Pulire e fasciare."| C04_CURA_NO
  C04_CURA -->|"Fasciarlo alla meglio e mettersi in cammino."| C04_VIANDANTE_STORIA
  C04_CURA_SI --> C04_VIANDANTE_STORIA
  C04_CURA_NO --> C04_VIANDANTE_STORIA
  C04_VIANDANTE_STORIA -->|"Possiamo scriverlo? Con le tue parole."| C04_VIANDANTE_SCRITTO
  C04_VIANDANTE_STORIA -->|"Ti accompagniamo."| C04_VIANDANTE_AMICO
  C04_VIANDANTE_STORIA -->|"Va’ avanti. Ti seguiamo."| C04_RIVA
  C04_VIANDANTE_SCRITTO --> C04_VIANDANTE_STORIA
  C04_GUADO -->|"Passare sotto la riva, senza farsi vedere."| C04_AGGIRO
  C04_AGGIRO -->|"✓ Passare uno alla volta, nel rumore dell’acqu"| C04_AGGIRO_SI
  C04_AGGIRO -->|"✗ Passare uno alla volta, nel rumore dell’acqu"| C04_AGGIRO_NO
  C04_AGGIRO -->|"Tornare indietro e bussare."| C04_EDRAN
  C04_AGGIRO_SI --> C04_AGGIRO_NOTTE
  C04_AGGIRO_NO --> C04_AGGIRO_NOTTE
  C04_EDRAN -->|"Entrare con Tarso."| C04_BORGO
  C04_EDRAN -->|"Dodici case e un forno. Una sorella nella terz"| C04_EDRAN_PASTORE
  C04_EDRAN -->|"Legare le armi al fodero, bene in vista."| C04_BORGO
  C04_EDRAN -->|"✓ Nel nome dell’Ordine del Ferro. Aprite."| C04_EDRAN_ORDINE
  C04_EDRAN -->|"✗ Nel nome dell’Ordine del Ferro. Aprite."| C04_EDRAN_ORDINE_NO
  C04_EDRAN -->|"Tornare sulla riva."| C04_AGGIRO
  C04_EDRAN_PASTORE --> C04_BORGO
  C04_EDRAN_ORDINE --> C04_BORGO
  C04_EDRAN_ORDINE_NO --> C04_BORGO
  C04_EDRAN_PARLA -->|"Che cos’ha la campana?"| C04_EDRAN_CAMPANA
  C04_EDRAN_PARLA -->|"Chi ha affisso i bandi sulla chiesa?"| C04_EDRAN_SIGILLO
  C04_EDRAN_PARLA -->|"Perché non gliene date uno nuovo, di nome?"| C04_EDRAN_NOME
  C04_EDRAN_PARLA -->|"Posso scrivere quello che ci hai detto?"| C04_EDRAN_SCRITTO
  C04_EDRAN_PARLA -->|"Mostrargli il cuore, da vicino, senza dire nie"| C04_EDRAN_CUORE
  C04_EDRAN_PARLA -->|"Ci apriresti la chiesa?"| C04_EDRAN_CHIAVE
  C04_EDRAN_CAMPANA --> C04_EDRAN_PARLA
  C04_EDRAN_SIGILLO --> C04_EDRAN_PARLA
  C04_EDRAN_NOME --> C04_EDRAN_PARLA
  C04_EDRAN_SCRITTO --> C04_EDRAN_PARLA
  C04_EDRAN_CUORE --> C04_EDRAN_PARLA
  C04_EDRAN_CHIAVE --> C04_EDRAN_PARLA
  C04_POZZO -->|"Vostro fratello sta bene. Conta le pecore. Vi "| C04_POZZO_FRATELLO
  C04_POZZO -->|"✓ Il nome del paese non lo so. Ma posso scrive"| C04_POZZO_NOMI
  C04_POZZO -->|"✗ Il nome del paese non lo so. Ma posso scrive"| C04_POZZO_LISTA
  C04_POZZO -->|"✓ Jhoren scrive senza dirlo."| C04_POZZO_NASCOSTO
  C04_POZZO -->|"✗ Jhoren scrive senza dirlo."| C04_POZZO_SCOPERTO
  C04_POZZO -->|"✓ Vala chiede di toccare la tavoletta."| C04_POZZO_TAVOLA
  C04_POZZO -->|"✗ Vala chiede di toccare la tavoletta."| C04_POZZO_TAVOLA_NO
  C04_POZZO -->|"Sedersi e ascoltare."| C04_POZZO_ASCOLTA
  C04_POZZO_FRATELLO --> C04_POZZO
  C04_POZZO_NOMI --> C04_POZZO
  C04_POZZO_LISTA --> C04_POZZO
  C04_POZZO_NASCOSTO --> C04_POZZO
  C04_POZZO_SCOPERTO --> C04_POZZO
  C04_POZZO_TAVOLA --> C04_POZZO
  C04_POZZO_TAVOLA_NO --> C04_POZZO
  C04_POZZO_ASCOLTA --> C04_POZZO
  C04_CHIESA -->|"✓ Confrontare i quattro fogli."| C04_CHIESA_FOGLI
  C04_CHIESA -->|"✗ Confrontare i quattro fogli."| C04_CHIESA_NO
  C04_CHIESA -->|"Portarsi via un foglio."| C04_CHIESA_FOGLIO
  C04_CHIESA -->|"✓ Aldren dà una spallata alla porta."| C04_CHIESA_DENTRO
  C04_CHIESA -->|"✗ Aldren dà una spallata alla porta."| C04_CHIESA_BLOCCO
  C04_CHIESA -->|"Entrare con la chiave."| C04_CHIESA_DENTRO
  C04_CHIESA_FOGLI --> C04_CHIESA
  C04_CHIESA_NO --> C04_CHIESA
  C04_CHIESA_FOGLIO --> C04_CHIESA
  C04_CHIESA_BLOCCO --> C04_CHIESA
  C04_CAMPANA -->|"✓ Appoggiare l’orecchio al bronzo."| C04_CAMPANA_SI
  C04_CAMPANA -->|"✗ Appoggiare l’orecchio al bronzo."| C04_CAMPANA_NO
  C04_CAMPANA -->|"Vala guarda la magia attorno al bronzo."| C04_CAMPANA_MAGIA
  C04_CAMPANA -->|"Togliere gli stracci e suonarla."| C04_CAMPANA_SUONA
  C04_CAMPANA_SI --> C04_CAMPANA
  C04_CAMPANA_NO --> C04_CAMPANA
  C04_CAMPANA_MAGIA --> C04_CAMPANA
  C04_LOCANDA -->|"Prendere una stanza e dormire."| C04_RINTOCCHI
  C04_LOCANDA -->|"✓ Ascoltare i discorsi degli altri tavoli."| C04_LOCANDA_VOCI
  C04_LOCANDA -->|"✗ Ascoltare i discorsi degli altri tavoli."| C04_LOCANDA_NIENTE
  C04_LOCANDA_VOCI --> C04_LOCANDA
  C04_LOCANDA_NIENTE --> C04_LOCANDA
  C04_RINTOCCHI -->|"Andare a vedere."| C04_NOTTE
  C04_RINTOCCHI -->|"Restare a letto. Domani si cammina."| C04_MATTINA
  C04_RINTOCCHI -->|"✓ Coprire il cuore, perché smetta di risponder"| C04_RINTOCCHI_ZITTO
  C04_RINTOCCHI -->|"✗ Coprire il cuore, perché smetta di risponder"| C04_RINTOCCHI_PARLA
  C04_RINTOCCHI_ZITTO --> C04_RINTOCCHI
  C04_RINTOCCHI_PARLA --> C04_RINTOCCHI
  C04_NOTTE -->|"✓ Jhoren gli chiede di raccontare una cosa qua"| C04_NOTTE_SI
  C04_NOTTE -->|"✗ Jhoren gli chiede di raccontare una cosa qua"| C04_NOTTE_META
  C04_NOTTE -->|"✓ Aldren si siede accanto all’uomo. Che lavoro"| C04_NOTTE_MANI
  C04_NOTTE -->|"✗ Aldren si siede accanto all’uomo. Che lavoro"| C04_NOTTE_META
  C04_NOTTE -->|"Vala traccia un cerchio attorno al letto."| C04_NOTTE_CERCHIO
  C04_NOTTE -->|"✓ Myros prega con loro, ad alta voce."| C04_NOTTE_PREGA
  C04_NOTTE -->|"✗ Myros prega con loro, ad alta voce."| C04_NOTTE_META
  C04_NOTTE -->|"Restare con loro fino all’alba, senza saper fa"| C04_NOTTE_META
  C04_NOTTE_SI --> C04_NOTTE_FINE
  C04_NOTTE_MANI --> C04_NOTTE_FINE
  C04_NOTTE_CERCHIO --> C04_NOTTE_FINE
  C04_NOTTE_PREGA --> C04_NOTTE_FINE
  C04_NOTTE_META --> C04_NOTTE_FINE
  C04_NOTTE_FINE --> C04_MATTINA
  C04_STRADA -->|"Chiedere a Tarso un mulo."| C04_STRADA_MULO
  C04_STRADA -->|"Lasciare a Edran una copia dei nomi."| C04_STRADA_COPIA
  C04_STRADA_MULO --> C04_STRADA
  C04_STRADA_COPIA --> C04_STRADA
```

## Capitolo 5 · 95 nodi

```mermaid
flowchart TD
  C05_SOGNO --> C05_SOGNO_DUE
  C05_ANNEGATI -->|"Aggiungere un sasso bianco."| C05_ANNEGATI_SASSO
  C05_ANNEGATI -->|"✓ Cercare a chi appartiene la pietra."| C05_ANNEGATI_SI
  C05_ANNEGATI -->|"✗ Cercare a chi appartiene la pietra."| C05_ANNEGATI_NO
  C05_ANNEGATI_SASSO --> C05_ANNEGATI
  C05_ANNEGATI_SI --> C05_ANNEGATI
  C05_ANNEGATI_NO --> C05_ANNEGATI
  C05_PASSERELLA -->|"flag:passerella_ok"| C05_PASSERELLA_DOPO
  C05_PASSERELLA -->|"✓ Aldren va avanti e saggia le assi con il fod"| C05_PASSERELLA_SI
  C05_PASSERELLA -->|"✗ Aldren va avanti e saggia le assi con il fod"| C05_PASSERELLA_CADE
  C05_PASSERELLA -->|"Tendere la corda da un palo all’altro."| C05_PASSERELLA_CORDA
  C05_PASSERELLA -->|"Lasciar scegliere alla mula."| C05_PASSERELLA_MULA
  C05_PASSERELLA -->|"✓ Provare, un piede alla volta."| C05_PASSERELLA_SI
  C05_PASSERELLA -->|"✗ Provare, un piede alla volta."| C05_PASSERELLA_CADE
  C05_PASSERELLA -->|"Fare il giro delle colline."| C05_PASSERELLA_GIRO
  C05_PORTA -->|"done:C05_PORTA/bussa"| C05_CORTILE
  C05_PORTA -->|"done:C05_PORTA/entra"| C05_CORTILE
  C05_PORTA -->|"Sollevare la vernice con l’unghia."| C05_PORTA_GRATTA
  C05_PORTA -->|"Bussare."| C05_CORTILE
  C05_PORTA -->|"È aperta. Entrare."| C05_CORTILE
  C05_PORTA_GRATTA --> C05_PORTA
  C05_MADRE -->|"Chi abitava qui, prima?"| C05_MADRE_CHI
  C05_MADRE -->|"Avete trovato qualcosa, quando siete arrivati?"| C05_MADRE_BAULE
  C05_MADRE -->|"Lasciare che lo dica."| C05_NOME_SI
  C05_MADRE -->|"Aldren alza una mano. Non lo dica."| C05_NOME_NO
  C05_MADRE -->|"Vi hanno contato?"| C05_MADRE_LISTA
  C05_MADRE -->|"Possiamo scrivere che qualcuno abitava qui?"| C05_MADRE_SCRITTO
  C05_MADRE_CHI --> C05_MADRE
  C05_NOME_SI --> C05_MADRE
  C05_NOME_NO --> C05_MADRE
  C05_MADRE_BAULE --> C05_MADRE
  C05_MADRE_LISTA --> C05_MADRE
  C05_MADRE_SCRITTO --> C05_MADRE
  C05_BAMBINA -->|"flag:rondine_ok"| C05_BAMBINA_DOPO
  C05_BAMBINA -->|"✓ Aldren le mostra dove togliere il legno."| C05_RONDINE_SI
  C05_BAMBINA -->|"✗ Aldren le mostra dove togliere il legno."| C05_RONDINE_NO
  C05_BAMBINA -->|"✓ Jhoren sposta il filo di un’unghia più indie"| C05_RONDINE_SI
  C05_BAMBINA -->|"✗ Jhoren sposta il filo di un’unghia più indie"| C05_RONDINE_NO
  C05_BAMBINA -->|"Com’era, la signora?"| C05_BAMBINA_SIGNORA
  C05_BAMBINA_SIGNORA --> C05_BAMBINA
  C05_NERIA -->|"flag:neria_chiusa"| C05_NERIA_CHIUSA
  C05_NERIA -->|"Myros: Siamo qui per proteggervi."| C05_NERIA_PROTEGGI
  C05_NERIA -->|"Myros si slaccia lo stemma e resta fuori dalla"| C05_NERIA_FUORI
  C05_NERIA -->|"Aldren le chiede di Liria."| C05_NERIA_LIRIA
  C05_NERIA -->|"✓ Che cosa vi è successo alla mano?"| C05_NERIA_MANO
  C05_NERIA -->|"✗ Che cosa vi è successo alla mano?"| C05_NERIA_MANO_NO
  C05_NERIA -->|"✓ Chi ha portato via la gente di qui? E dove?"| C05_NERIA_PARLA
  C05_NERIA -->|"✗ Chi ha portato via la gente di qui? E dove?"| C05_NERIA_NO
  C05_NERIA -->|"✓ Chiederglielo senza trovare parole migliori."| C05_NERIA_PARLA
  C05_NERIA -->|"✗ Chiederglielo senza trovare parole migliori."| C05_NERIA_NO
  C05_NERIA -->|"Quello che ci ha detto, possiamo scriverlo?"| C05_NERIA_SCRITTO
  C05_NERIA_FUORI --> C05_NERIA
  C05_NERIA_LIRIA --> C05_NERIA
  C05_NERIA_MANO --> C05_NERIA
  C05_NERIA_MANO_NO --> C05_NERIA
  C05_NERIA_PARLA --> C05_NERIA
  C05_NERIA_SCRITTO --> C05_NERIA
  C05_BERRIN -->|"flag:berrin_perso"| C05_BERRIN_PERSO
  C05_BERRIN -->|"flag:berrin_derubato_noto"| C05_BERRIN_DERUBATO
  C05_BERRIN -->|"✓ Cerchiamo chi è stato portato via dopo la ba"| C05_BERRIN_SI
  C05_BERRIN -->|"✗ Cerchiamo chi è stato portato via dopo la ba"| C05_BERRIN_CAUTO
  C05_BERRIN -->|"Perché lo fate?"| C05_BERRIN_SENN
  C05_BERRIN -->|"Possiamo scrivere di Senn?"| C05_BERRIN_SCRITTO
  C05_BERRIN -->|"Lasciare che il cuore legga la cenere."| C05_BERRIN_CUORE
  C05_BERRIN -->|"Mettere una copia di ciò che sapete nelle sue "| C05_BERRIN_COPIA
  C05_BERRIN_SI --> C05_BERRIN
  C05_BERRIN_CAUTO --> C05_BERRIN
  C05_BERRIN_SENN --> C05_BERRIN
  C05_BERRIN_SCRITTO --> C05_BERRIN
  C05_BERRIN_COPIA --> C05_BERRIN
  C05_CENERE -->|"✓ Leggere una scaglia controluce."| C05_CENERE_SI
  C05_CENERE -->|"✗ Leggere una scaglia controluce."| C05_CENERE_NO
  C05_CENERE_SI --> C05_CENERE
  C05_CENERE_NO --> C05_CENERE
  C05_REGISTRI -->|"flag:registri_letti"| C05_REGISTRI_DOPO
  C05_REGISTRI -->|"flag:berrin_derubato_noto"| C05_BERRIN_DERUBATO
  C05_REGISTRI -->|"✓ Jhoren mette fianco a fianco il registro civ"| C05_REGISTRI_SI
  C05_REGISTRI -->|"✗ Jhoren mette fianco a fianco il registro civ"| C05_REGISTRI_META
  C05_REGISTRI -->|"✓ Vala cerca la riga che non torna."| C05_REGISTRI_SI
  C05_REGISTRI -->|"✗ Vala cerca la riga che non torna."| C05_REGISTRI_META
  C05_REGISTRI -->|"Leggere tutto, riga per riga, finché serve."| C05_REGISTRI_META
  C05_REGISTRI -->|"✓ Farne scivolare uno nello zaino."| C05_REGISTRI_RUBATO
  C05_REGISTRI -->|"✗ Farne scivolare uno nello zaino."| C05_REGISTRI_COLTI
  C05_REGISTRI_SI --> C05_REGISTRI_DOPO
  C05_REGISTRI_META --> C05_REGISTRI_DOPO
  C05_REGISTRI_RUBATO --> C05_REGISTRI_DOPO
  C05_TORRE -->|"flag:tablet_fatto"| C05_TORRE_DOPO
  C05_TORRE -->|"✓ Salire in fila, contro il muro."| C05_CAMPANILE
  C05_TORRE -->|"✗ Salire in fila, contro il muro."| C05_TORRE_SCIVOLA
  C05_TORRE -->|"Tenere Jhoren al centro, legato davanti e diet"| C05_CAMPANILE
  C05_TORRE -->|"Fermarsi un’ora ai piedi della torre."| C05_TORRE
  C05_TORRE_SCIVOLA --> C05_CAMPANILE
  C05_SERVO -->|"flag:servo_vinto"| C05_SERVO_VINTO
  C05_SERVO -->|"flag:servo_quieto"| C05_SERVO_QUIETO
  C05_SERVO -->|"✓ Leggere le lettere sulle lamelle."| C05_SERVO_LAMELLE
  C05_SERVO -->|"✗ Leggere le lettere sulle lamelle."| C05_SERVO_NIENTE
  C05_SERVO -->|"✓ Myros cerca chi l’ha consacrato."| C05_SERVO_ORDINE
  C05_SERVO -->|"✗ Myros cerca chi l’ha consacrato."| C05_SERVO_NIENTE
  C05_SERVO_LAMELLE --> C05_SERVO
  C05_SERVO_ORDINE --> C05_SERVO
  C05_SERVO_NIENTE --> C05_SERVO
  C05_SUPPORTI -->|"flag:tablet_fatto"| C05_LASTRA_DOPO
  C05_SUPPORTI -->|"✓ Vala segue le rune di sinistra."| C05_SUPPORTI_S
  C05_SUPPORTI -->|"✗ Vala segue le rune di sinistra."| C05_SUPPORTI_NO
  C05_SUPPORTI -->|"✓ Jhoren legge quelle di destra senza muovere "| C05_SUPPORTI_D
  C05_SUPPORTI -->|"✗ Jhoren legge quelle di destra senza muovere "| C05_SUPPORTI_NO
  C05_SUPPORTI_S --> C05_SUPPORTI
  C05_SUPPORTI_D --> C05_SUPPORTI
  C05_SUPPORTI_NO --> C05_SUPPORTI
  C05_LASTRA -->|"flag:tablet_fatto"| C05_LASTRA_DOPO
  C05_LASTRA -->|"Allentare i due sigilli insieme, in silenzio."| C05_DISARMO
  C05_LASTRA -->|"✓ Vala allenta quello che ha capito e indovina"| C05_DISARMO
  C05_LASTRA -->|"✗ Vala allenta quello che ha capito e indovina"| C05_SVEGLIA
  C05_LASTRA -->|"Sollevare la lastra e basta."| C05_SVEGLIA
  C05_LASTRA -->|"Avvicinare il cuore alla campana."| C05_LASTRA_CUORE
  C05_LASTRA -->|"Spezzare la campana."| C05_ROMPI
  C05_DISARMO --> C05_RICEVUTA
  C05_LASTRA_CUORE --> C05_RICEVUTA
  C05_ROMPI -->|"Lo fa Aldren."| C05_ROTTA
  C05_ROMPI -->|"Lo fa Myros."| C05_ROTTA
  C05_ROMPI -->|"Lo fa Vala."| C05_ROTTA
  C05_ROMPI -->|"Lo fa Jhoren."| C05_ROTTA
  C05_ROMPI -->|"No. Non così."| C05_LASTRA
  C05_ROTTA --> C05_RICEVUTA
  C05_BRONZO_VINTO --> C05_RICEVUTA
  C05_BRONZO_QUIETO --> C05_RICEVUTA
  C05_BRONZO_PERSO --> C05_RISVEGLIO
  C05_RISVEGLIO --> C05_BRONZO_PERSO_DUE
  C05_BRONZO_FUGA --> C05_BRONZO_PERSO_DUE
  C05_RICEVUTA -->|"Prendere la ricevuta."| C05_DISCESA
  C05_RICEVUTA -->|"Copiarla e lasciarla dov’era."| C05_RICEVUTA_COPIA
  C05_RICEVUTA_COPIA --> C05_DISCESA
  C05_PARTENZA -->|"Lasciare al fornaio una copia della ricevuta, "| C05_PARTENZA_FORNO
  C05_PARTENZA -->|"Lasciare la rondine sul davanzale, sopra il no"| C05_PARTENZA_RONDINE
  C05_PARTENZA_FORNO --> C05_PARTENZA
  C05_PARTENZA_RONDINE --> C05_PARTENZA
```

## Capitolo 6 · 119 nodi

```mermaid
flowchart TD
  C06_PATTUGLIA -->|"✓ Vala guarda la corona cucita sul panno."| C06_PATTUGLIA_INSEGNA
  C06_PATTUGLIA -->|"✗ Vala guarda la corona cucita sul panno."| C06_PATTUGLIA_GUARDA
  C06_PATTUGLIA -->|"✓ Myros chiede chi comanda la settima."| C06_PATTUGLIA_PASSA
  C06_PATTUGLIA -->|"✗ Myros chiede chi comanda la settima."| C06_PATTUGLIA_STRETTA
  C06_PATTUGLIA -->|"✓ Jhoren racconta di una famiglia, un’eredità "| C06_PATTUGLIA_MUCCA
  C06_PATTUGLIA -->|"✗ Jhoren racconta di una famiglia, un’eredità "| C06_PATTUGLIA_STRETTA
  C06_PATTUGLIA -->|"Dare i propri nomi, quelli veri."| C06_PATTUGLIA_LISTA
  C06_PATTUGLIA_INSEGNA --> C06_PATTUGLIA
  C06_PATTUGLIA_GUARDA --> C06_PATTUGLIA
  C06_PATTUGLIA_STRETTA -->|"Fare la fila laggiù, dove si vede la fortezza."| C06_PATTUGLIA_LISTA
  C06_PATTUGLIA_STRETTA -->|"✓ Fuori dalla strada, fra i cespugli."| C06_PATTUGLIA_FUGA
  C06_PATTUGLIA_STRETTA -->|"✗ Fuori dalla strada, fra i cespugli."| C06_PATTUGLIA_FUGA
  C06_CROCE -->|"Aspettare che parli."| C06_CROCE_DICE
  C06_CROCE -->|"Sciogliere il nodo dei fiocchi, uno per uno."| C06_CROCE_FIOCCHI
  C06_CROCE_DICE -->|"Non potevi sapere."| C06_CROCE_AGGIUSTA
  C06_CROCE_DICE -->|"Lo scrivo senza aggiustarlo?"| C06_CROCE_INTERO
  C06_CROCE_DICE -->|"Mettersi accanto a lui, e basta."| C06_CROCE_SILENZIO
  C06_CROCE_FIOCCHI --> C06_CROCE
  C06_CODA -->|"✓ Sbirciare sotto un telone."| C06_CODA_REGISTRI
  C06_CODA -->|"✗ Sbirciare sotto un telone."| C06_CODA_VISTO
  C06_CODA -->|"✓ Ci sarebbe posto, sotto i fagioli?"| C06_CODA_FAGIOLI
  C06_CODA -->|"✗ Ci sarebbe posto, sotto i fagioli?"| C06_CODA_FAGIOLI_NO
  C06_CODA_REGISTRI --> C06_CODA
  C06_CODA_VISTO --> C06_CODA
  C06_CODA_FAGIOLI --> C06_CODA
  C06_CODA_FAGIOLI_NO --> C06_CODA
  C06_PROFUGHI -->|"flag:profughi_risolti"| C06_PROFUGHI_DOPO
  C06_PROFUGHI -->|"Dividere quello che avete."| C06_PROFUGHI_PANE
  C06_PROFUGHI -->|"Jhoren scrive il paese sott’acqua, casa per ca"| C06_PROFUGHI_SCRITTI
  C06_PROFUGHI -->|"Mandarli dalle dodici case sul fiume. Dite a E"| C06_PROFUGHI_BORGO
  C06_PORTA -->|"✓ Jhoren prepara delle credenziali."| C06_CORTILE
  C06_PORTA -->|"✗ Jhoren prepara delle credenziali."| C06_CORTILE
  C06_PORTA -->|"Non entrare. Mythern si raggiunge anche per i "| C06_ALTROVE
  C06_ALTROVE -->|"No. Tornare a guardare la porta."| C06_PORTA
  C06_INSEGNE -->|"✓ Guardare quale corona c’è su quale porta."| C06_INSEGNE_SI
  C06_INSEGNE -->|"✗ Guardare quale corona c’è su quale porta."| C06_INSEGNE_NO
  C06_INSEGNE_SI --> C06_INSEGNE
  C06_INSEGNE_NO --> C06_INSEGNE
  C06_BACHECA -->|"✓ Trovare quale dei due è autentico."| C06_BACHECA_SI
  C06_BACHECA -->|"✗ Trovare quale dei due è autentico."| C06_BACHECA_NO
  C06_BACHECA -->|"✓ Myros legge le formule, non le firme."| C06_BACHECA_SI
  C06_BACHECA -->|"✗ Myros legge le formule, non le firme."| C06_BACHECA_NO
  C06_BACHECA_SI --> C06_BACHECA
  C06_BACHECA_NO --> C06_BACHECA
  C06_SOLDATO -->|"Chi comanda, qui?"| C06_SOLDATO_ODRAN
  C06_SOLDATO_ODRAN --> C06_SOLDATO
  C06_FORESTERIA -->|"Riposare un’ora, con le scarpe ai piedi."| C06_FORESTERIA_RIPOSO
  C06_FORESTERIA -->|"✓ Scambiare i cartellini."| C06_FORESTERIA_SI
  C06_FORESTERIA -->|"✗ Scambiare i cartellini."| C06_FORESTERIA_NO
  C06_FORESTERIA_RIPOSO --> C06_FORESTERIA
  C06_FORESTERIA_SI --> C06_FORESTERIA
  C06_FORESTERIA_NO --> C06_FORESTERIA
  C06_ODRAN -->|"flag:odran_andato"| C06_ODRAN_DOPO
  C06_ODRAN -->|"✓ Myros: Tu eri l’ultimo della corda. Non l’ha"| C06_ODRAN_SI
  C06_ODRAN -->|"✗ Myros: Tu eri l’ultimo della corda. Non l’ha"| C06_ODRAN_NO
  C06_ODRAN -->|"✓ Mettergli davanti la ricevuta di Laen’dor."| C06_ODRAN_SI
  C06_ODRAN -->|"✗ Mettergli davanti la ricevuta di Laen’dor."| C06_ODRAN_NO
  C06_ODRAN -->|"Chi ha firmato l’ordine di chiudere i varchi?"| C06_ODRAN_FIRMA
  C06_ODRAN -->|"Lo diresti davanti a qualcuno?"| C06_ODRAN_TESTIMONE
  C06_ODRAN -->|"Se dovessimo andarcene in fretta?"| C06_ODRAN_VIA
  C06_ODRAN_SI --> C06_ODRAN
  C06_ODRAN_NO --> C06_ODRAN
  C06_ODRAN_FIRMA --> C06_ODRAN
  C06_ODRAN_TESTIMONE --> C06_ODRAN
  C06_ODRAN_VIA --> C06_ODRAN
  C06_ARCHIVIO_PORTA -->|"done:C06_ARCHIVIO"| C06_ARCHIVIO_RIENTRA
  C06_ARCHIVIO_PORTA -->|"✓ Quest’ordine non è vidimato. Chi ve l’ha dat"| C06_ARCHIVIO
  C06_ARCHIVIO_PORTA -->|"✗ Quest’ordine non è vidimato. Chi ve l’ha dat"| C06_ARCHIVIO
  C06_ARCHIVIO_PORTA -->|"✓ Rovesciare la brocca dell’olio in fondo al c"| C06_ARCHIVIO
  C06_ARCHIVIO_PORTA -->|"✗ Rovesciare la brocca dell’olio in fondo al c"| C06_ARCHIVIO
  C06_GABBIA -->|"done:C06_GABBIA/prendi"| C06_GABBIA_DOPO
  C06_GABBIA -->|"Riprendersi il cuore."| C06_GABBIA_PRESO
  C06_GABBIA -->|"✓ Vala guarda come è fatta."| C06_GABBIA_SI
  C06_GABBIA -->|"✗ Vala guarda come è fatta."| C06_GABBIA_NO
  C06_GABBIA_PRESO --> C06_GABBIA
  C06_GABBIA_SI --> C06_GABBIA
  C06_GABBIA_NO --> C06_GABBIA
  C06_CARICO -->|"✓ Capire che cosa indicano le sigle."| C06_CARICO_SI
  C06_CARICO -->|"✗ Capire che cosa indicano le sigle."| C06_CARICO_NO
  C06_CARICO -->|"Confrontarle con il censimento di Laen’dor."| C06_CARICO_SI
  C06_CARICO_SI --> C06_CARICO
  C06_CARICO_NO --> C06_CARICO
  C06_CASSA -->|"flag:cassa_aperta"| C06_CASSA_DOPO
  C06_CASSA -->|"Leggere il titolo ad alta voce, per gli altri."| C06_CASSA_VOCE
  C06_CASSA -->|"Leggere soltanto con gli occhi."| C06_CASSA_OCCHI
  C06_CASSA -->|"✓ Vala studia il marchio prima di toccare."| C06_CASSA_MARCHIO
  C06_CASSA -->|"✗ Vala studia il marchio prima di toccare."| C06_CASSA_MARCHIO_NO
  C06_CASSA -->|"✓ Jhoren ascolta che cosa ascolta il marchio."| C06_CASSA_MARCHIO
  C06_CASSA -->|"✗ Jhoren ascolta che cosa ascolta il marchio."| C06_CASSA_MARCHIO_NO
  C06_CASSA_MARCHIO --> C06_CASSA
  C06_CASSA_MARCHIO_NO --> C06_CASSA
  C06_CASSA_OCCHI -->|"Prendere tutti e due."| C06_CASSA_PRESI
  C06_CASSA_OCCHI -->|"✓ Copiarli tutti e due, e rimetterli a posto."| C06_CASSA_COPIATI
  C06_CASSA_OCCHI -->|"✗ Copiarli tutti e due, e rimetterli a posto."| C06_CASSA_COPIATI
  C06_CASSA_OCCHI -->|"Copiarli, e prendere anche gli originali."| C06_CASSA_PRESI
  C06_VESPRI -->|"Seguirle."| C06_VAERON
  C06_VESPRI -->|"✓ Sbagliare corridoio, verso le cucine."| C06_GRATA_ARRIVO
  C06_VESPRI -->|"✗ Sbagliare corridoio, verso le cucine."| C06_VAERON
  C06_VAERON -->|"flag:vaeron_finito"| C06_VAERON_DOPO
  C06_VAERON -->|"Che cosa volete farne, di tutti questi nomi?"| C06_VAERON_PERCHE
  C06_VAERON -->|"Custodia da che cosa?"| C06_VAERON_CUSTODIA
  C06_VAERON -->|"✓ Offrirgli il cuore, a condizioni scritte."| C06_VAERON_PATTO
  C06_VAERON -->|"✗ Offrirgli il cuore, a condizioni scritte."| C06_VAERON_PRESO
  C06_VAERON -->|"Posare il cuore sul tavolo."| C06_VAERON_DONO
  C06_VAERON -->|"Il cuore non è qui. È rimasto nella montagna."| C06_VAERON_DOVE
  C06_VAERON -->|"✓ Dirgli che il cuore non esiste più."| C06_VAERON_MENTI
  C06_VAERON -->|"✗ Dirgli che il cuore non esiste più."| C06_VAERON_BUGIA
  C06_VAERON -->|"✓ Leggere i due ordini ad alta voce, nel corti"| C06_DENUNCIA_SI
  C06_VAERON -->|"✗ Leggere i due ordini ad alta voce, nel corti"| C06_DENUNCIA_NO
  C06_VAERON -->|"No."| C06_VAERON_NO
  C06_VAERON_PERCHE --> C06_VAERON
  C06_VAERON_CUSTODIA --> C06_VAERON
  C06_VAERON_PATTO --> C06_CANCELLO
  C06_VAERON_PRESO --> C06_CUSTODIA
  C06_VAERON_DONO --> C06_CANCELLO
  C06_VAERON_DOVE --> C06_CUSTODIA
  C06_VAERON_MENTI --> C06_CUSTODIA
  C06_VAERON_BUGIA --> C06_CUSTODIA
  C06_VAERON_NO --> C06_CUSTODIA
  C06_DENUNCIA_SI --> C06_CANCELLO
  C06_DENUNCIA_NO --> C06_CUSTODIA
  C06_CUSTODIA --> C06_STANZA
  C06_STANZA -->|"✓ Aprire la porta senza chiave."| C06_GRATA_ARRIVO
  C06_STANZA -->|"✗ Aprire la porta senza chiave."| C06_GRATA_ARRIVO
  C06_STANZA -->|"✓ Dalla finestra, con le lenzuola."| C06_GRATA_ARRIVO
  C06_STANZA -->|"✗ Dalla finestra, con le lenzuola."| C06_GRATA_ARRIVO
  C06_STANZA -->|"Aspettare il mattino, e vedere che cosa vuole "| C06_ATTESA
  C06_ATTESA -->|"Firmare."| C06_REGISTRATI
  C06_GRATA -->|"flag:grata_passata"| C06_GRATA_DOPO
  C06_GRATA -->|"✓ Myros ci mette la schiena."| C06_GRATA_SU
  C06_GRATA -->|"✗ Myros ci mette la schiena."| C06_GRATA_META
  C06_GRATA -->|"✓ Aldren ci mette la schiena."| C06_GRATA_SU
  C06_GRATA -->|"✗ Aldren ci mette la schiena."| C06_GRATA_META
  C06_GRATA -->|"✓ Usare una panca come leva."| C06_GRATA_SU
  C06_GRATA -->|"✗ Usare una panca come leva."| C06_GRATA_META
  C06_GRATA -->|"Myros la tiene per gli altri. E non passa."| C06_GRATA_MYROS
  C06_GRATA -->|"Aldren la tiene per gli altri. E non passa."| C06_GRATA_ALDREN
  C06_GRATA -->|"Puntellarla con la panca, e voltarsi verso chi"| C06_GRATA_META
  C06_GRATA_SU --> C06_GRATA_BIVIO
  C06_GRATA_BIVIO -->|"flag:allarme =3"| C06_INSEGUITI
  C06_GRATA_BIVIO -->|"altrimenti"| C06_POSTERLA
  C06_GRATA_META --> C06_INSEGUITI
  C06_GRATA_MYROS --> C06_POSTERLA
  C06_GRATA_ALDREN --> C06_POSTERLA
  C06_FUGA_OK --> C06_POSTERLA
  C06_FUGA_KO --> C06_DEPOSITO
  C06_DEPOSITO --> C06_DEPOSITO_VIA
  C06_DEPOSITO_VIA --> C07_ARRIVO
  C06_REGISTRATI --> C06_FINE_REGISTRATI
  C06_POSTERLA -->|"✓ Correre finché c’è buio."| C06_TENDE
  C06_POSTERLA -->|"✗ Correre finché c’è buio."| C06_TENDE
  C06_POSTERLA -->|"✓ Restare bassi e aspettare che passino."| C06_TENDE
  C06_POSTERLA -->|"✗ Restare bassi e aspettare che passino."| C06_TENDE
  C06_FUOCO -->|"Mettere in mezzo tutto quello che avete, e con"| C06_FUOCO_CONTA
  C06_FUOCO -->|"Rileggere ad alta voce chi avete scritto."| C06_FUOCO_LEGGI
  C06_FUOCO -->|"Decidere come tornare a prendere chi è rimasto"| C06_FUOCO_PIANO
  C06_FUOCO_CONTA --> C06_FUOCO
  C06_FUOCO_LEGGI --> C06_FUOCO
  C06_FUOCO_PIANO --> C06_FUOCO
  C06_DOMANI -->|"Aspettare l’alba e scendere."| C06_FINE
  C06_FINE -->|"flag:mai_entrati"| C06_FINE_CAMPI
  C06_FINE -->|"flag:cancello_aperto"| C06_FINE_CANCELLO
  C06_FINE -->|"flag:patto_vaeron"| C06_FINE_PATTO
  C06_FINE -->|"flag:cuore_ceduto"| C06_FINE_CEDUTO
  C06_FINE -->|"condizione"| C06_FINE_CARTE
  C06_FINE -->|"altrimenti"| C06_FINE_VUOTE
  C06_FINE_CAMPI --> C07_ARRIVO
  C06_FINE_CANCELLO --> C07_ARRIVO
  C06_FINE_PATTO --> C07_ARRIVO
  C06_FINE_CEDUTO --> C07_ARRIVO
  C06_FINE_CARTE --> C07_ARRIVO
  C06_FINE_VUOTE --> C07_ARRIVO
```

## Capitolo 7 · 78 nodi

```mermaid
flowchart TD
  C07_COPISTA -->|"flag:copista_chiusa"| C07_COPISTA_CHIUSO
  C07_COPISTA -->|"Vala le mostra il segno ricamato sulla veste. "| C07_COPISTA_SEGNO
  C07_COPISTA -->|"Chiederle ad alta voce della chiusa minore."| C07_COPISTA_PAURA
  C07_COPISTA -->|"✓ Chiudere prima la porta, poi chiedere."| C07_COPISTA_SI
  C07_COPISTA -->|"✗ Chiudere prima la porta, poi chiedere."| C07_COPISTA_PAURA
  C07_COPISTA -->|"Comprare soltanto della carta, e lasciare a le"| C07_COPISTA_CARTA
  C07_COPISTA_SEGNO --> C07_COPISTA
  C07_COPISTA_SI --> C07_COPISTA
  C07_COPISTA_CARTA --> C07_COPISTA
  C07_STUDENTE -->|"flag:studente_risolto"| C07_STUDENTE_DOPO
  C07_STUDENTE -->|"✓ Jhoren chiede di vedere la ricevuta."| C07_STUDENTE_SI
  C07_STUDENTE -->|"✗ Jhoren chiede di vedere la ricevuta."| C07_STUDENTE_NO
  C07_STUDENTE -->|"Vala racconta quanto costava il pane, l’anno i"| C07_STUDENTE_VALA
  C07_STUDENTE -->|"Usare la coda come riparo per passare inosserv"| C07_STUDENTE_FRETTA
  C07_OSSERVATORIO -->|"Copiare la tavola, con le correzioni."| C07_OSSERVATORIO_SI
  C07_OSSERVATORIO_SI --> C07_OSSERVATORIO
  C07_PORTONE -->|"Vala chiede di essere ricevuta dal maestro Ser"| C07_PORTONE_SEREV
  C07_PORTONE -->|"✓ Leggere le norme fino in fondo."| C07_PORTONE_NORME
  C07_PORTONE -->|"✗ Leggere le norme fino in fondo."| C07_PORTONE_NOIA
  C07_PORTONE_SEREV --> C07_PORTONE
  C07_PORTONE_NORME --> C07_PORTONE
  C07_PORTONE_NOIA --> C07_PORTONE
  C07_CHIUSA -->|"✓ Cercare il gancio giusto."| C07_BIBLIOTECA
  C07_CHIUSA -->|"✗ Cercare il gancio giusto."| C07_BIBLIOTECA_RUMORE
  C07_CHIUSA -->|"Vala mette la mano dove la metteva a sedici an"| C07_BIBLIOTECA
  C07_BIBLIOTECA_RUMORE --> C07_BIBLIOTECA
  C07_VETRATA -->|"done:C07_VETRATA/tocca"| C07_VETRATA_DOPO
  C07_VETRATA -->|"Copiare i segni della cornice."| C07_VETRATA_COPIA
  C07_VETRATA -->|"Appoggiare la mano al vetro."| C07_VETRATA_TOCCA
  C07_VETRATA_COPIA --> C07_VETRATA
  C07_PAGINE -->|"✓ Cercare quello che non dovrebbe esserci."| C07_PAGINE_SI
  C07_PAGINE -->|"✗ Cercare quello che non dovrebbe esserci."| C07_PAGINE_NO
  C07_PAGINE_SI --> C07_PAGINE
  C07_PAGINE_NO --> C07_PAGINE
  C07_VOLUME -->|"Rimettere il frammento al suo posto."| C07_VOLUME_RENDI
  C07_VOLUME -->|"Leggere, e tenersi il frammento."| C07_VOLUME_TIENI
  C07_VOLUME -->|"✓ Confrontare i due ordini di Tel-Eran."| C07_VOLUME_ORDINI
  C07_VOLUME -->|"✗ Confrontare i due ordini di Tel-Eran."| C07_VOLUME_ORDINI_META
  C07_VOLUME -->|"Cercare la ricevuta della cassa di Laen’dor."| C07_VOLUME_REGISTRO
  C07_VOLUME_RENDI --> C07_VOLUME
  C07_VOLUME_TIENI --> C07_VOLUME
  C07_VOLUME_ORDINI --> C07_VOLUME
  C07_VOLUME_ORDINI_META --> C07_VOLUME
  C07_VOLUME_REGISTRO --> C07_VOLUME
  C07_REGISTRI -->|"flag:registri7"| C07_REGISTRI_DOPO
  C07_REGISTRI -->|"Prenderlo."| C07_REGISTRI_PRESO
  C07_REGISTRI -->|"Metterlo nella vasca di scolo, dove l’acqua fa"| C07_REGISTRI_ACQUA
  C07_REGISTRI -->|"✓ Copiarne le ultime pagine, e lasciarlo dov’è"| C07_REGISTRI_COPIA
  C07_REGISTRI -->|"✗ Copiarne le ultime pagine, e lasciarlo dov’è"| C07_REGISTRI_COPIA
  C07_BIBLIOTECA_ESCI -->|"Uscire, e lasciare la sala inferiore a chi l’h"| C07_RIVA
  C07_LASTRA -->|"✓ Vala segue i rami con un dito, senza toccare"| C07_LASTRA_CERCHI
  C07_LASTRA -->|"✗ Vala segue i rami con un dito, senza toccare"| C07_LASTRA_NO
  C07_LASTRA -->|"✓ Jhoren cerca dove il testo si ferma per pass"| C07_LASTRA_QUATTRO
  C07_LASTRA -->|"✗ Jhoren cerca dove il testo si ferma per pass"| C07_LASTRA_NO
  C07_LASTRA -->|"✓ Myros guarda la mano incisa accanto al terzo"| C07_LASTRA_MANI
  C07_LASTRA -->|"✗ Myros guarda la mano incisa accanto al terzo"| C07_LASTRA_NO
  C07_LASTRA -->|"Contare i segni, semplicemente, e disegnarli."| C07_LASTRA_QUATTRO
  C07_LASTRA -->|"Guardare il quarto segno."| C07_LASTRA_PORTA
  C07_LASTRA_CERCHI --> C07_LASTRA
  C07_LASTRA_QUATTRO --> C07_LASTRA
  C07_LASTRA_MANI --> C07_LASTRA
  C07_LASTRA_PORTA --> C07_LASTRA
  C07_LASTRA_NO --> C07_LASTRA
  C07_MAPPA -->|"item:mappa_membranacea"| C07_MAPPA_DOPO
  C07_MAPPA -->|"Vala attraversa le sbarre con un passo."| C07_MAPPA_PASSO
  C07_MAPPA -->|"✓ Raggiungere il gancio con la corda."| C07_MAPPA_GANCIO
  C07_MAPPA -->|"✗ Raggiungere il gancio con la corda."| C07_MAPPA_NO
  C07_SEREV_ARRIVA --> C07_SEREV
  C07_SEREV_ARRIVA -->|"flag:serev_finito"| C07_SEREV_DOPO
  C07_SEREV -->|"flag:serev_finito"| C07_SEREV_DOPO
  C07_SEREV -->|"Chi decide quali persone saranno sacrificate?"| C07_SEREV_CRITERI
  C07_SEREV -->|"Perché il cuore ci ha chiamato?"| C07_SEREV_SOLO
  C07_SEREV -->|"✓ Rivolgersi alla guardia, non a lui: leggerle"| C07_ASTER_SI
  C07_SEREV -->|"✗ Rivolgersi alla guardia, non a lui: leggerle"| C07_ASTER_NO
  C07_SEREV -->|"✓ Jhoren solleva un problema di regolamento."| C07_ASTER_VIA
  C07_SEREV -->|"✗ Jhoren solleva un problema di regolamento."| C07_ASTER_NO
  C07_SEREV -->|"Accettare le sue condizioni: uscire con quello"| C07_SEREV_CENSURA
  C07_SEREV -->|"✓ Lo leggeremo a chiunque voglia ascoltare."| C07_SEREV_CEDE
  C07_SEREV -->|"✗ Lo leggeremo a chiunque voglia ascoltare."| C07_SEREV_NEGA
  C07_SEREV -->|"Dargli il cuore."| C07_SEREV_CUORE
  C07_SEREV -->|"✓ Correre verso la scala della chiusa."| C07_FUGA_SCALA
  C07_SEREV -->|"✗ Correre verso la scala della chiusa."| C07_FUGA_SCALA
  C07_SEREV_CRITERI --> C07_SEREV
  C07_SEREV_SOLO --> C07_SEREV
  C07_ASTER_SI --> C07_SEREV
  C07_ASTER_VIA --> C07_SEREV
  C07_ASTER_NO --> C07_SEREV
  C07_SEREV_CENSURA --> C07_USCITA_PERMESSO
  C07_SEREV_CEDE --> C07_FUGA_SCALA
  C07_SEREV_NEGA --> C07_SEREV
  C07_SEREV_CUORE --> C07_FUGA_SCALA
  C07_SEREV_VINTO --> C07_FUGA_SCALA
  C07_SEREV_GRATA --> C07_FUGA_SCALA
  C07_SEREV_PERSO --> C07_RIVA
  C07_FUGA_SCALA --> C07_PORTIERE
  C07_USCITA_PERMESSO --> C07_RIVA
  C07_PORTIERE -->|"✓ Jhoren mostra il dorso rinforzato del diario"| C07_PORTIERE_SI
  C07_PORTIERE -->|"✗ Jhoren mostra il dorso rinforzato del diario"| C07_PORTIERE_NO
  C07_PORTIERE -->|"✓ Camminare come chi è in ritardo a un esame."| C07_PORTIERE_SI
  C07_PORTIERE -->|"✗ Camminare come chi è in ritardo a un esame."| C07_PORTIERE_NO
  C07_PORTIERE -->|"Nel canale, sotto il ponte."| C07_PORTIERE_ACQUA
  C07_PORTIERE_SI --> C07_RIVA
  C07_PORTIERE_NO --> C07_RIVA
  C07_PORTIERE_ACQUA --> C07_RIVA
```

## Capitolo 8 · 44 nodi

```mermaid
flowchart TD
  C08_ILENNE -->|"Mostrarle la mappa della sala inferiore."| C08_MAPPA
  C08_ILENNE -->|"Come si salva un libro che qualcuno vuole bruc"| C08_CONSIGLIO
  C08_ILENNE -->|"Basta un elenco di nomi?"| C08_NOMI
  C08_ILENNE -->|"Quanto possiamo restare?"| C08_TEMPO
  C08_MAPPA --> C08_ILENNE
  C08_CONSIGLIO --> C08_ILENNE
  C08_NOMI --> C08_ILENNE
  C08_TEMPO --> C08_ILENNE
  C08_GABBIA -->|"done:C08_GABBIA/chiedi"| C08_GABBIA_DOPO
  C08_GABBIA -->|"Chiedere a Jhoren che cosa c’era dentro."| C08_GABBIA_SI
  C08_FORMULA -->|"clue:formula"| C08_FORMULA_DOPO
  C08_FORMULA -->|"✓ Vala ricopia la formula alla rovescia."| C08_FORMULA_SI
  C08_FORMULA -->|"✗ Vala ricopia la formula alla rovescia."| C08_FORMULA_PIEGA
  C08_FORMULA -->|"Mettere insieme quello che ciascuno ha notato,"| C08_FORMULA_INSIEME
  C08_FORMULA -->|"Mandare a chiamare lo studente delle maree."| C08_FORMULA_STUDENTE
  C08_FORNAIA -->|"wit:fornaia"| C08_FORNAIA_DOPO
  C08_FORNAIA -->|"Allora parlateci delle scarpe."| C08_FORNAIA_SI
  C08_FORNAIA -->|"✓ Proporre un nome, a caso, per aiutarla."| C08_FORNAIA_SI
  C08_FORNAIA -->|"✗ Proporre un nome, a caso, per aiutarla."| C08_FORNAIA_NO
  C08_BARCAIOLI -->|"wit:barcaioli"| C08_BARCAIOLI_DOPO
  C08_BARCAIOLI -->|"Scriverle tutte e due, una accanto all’altra."| C08_BARCAIOLI_SI
  C08_BARCAIOLI -->|"Decidere quale sia vera, e scrivere quella."| C08_BARCAIOLI_NO
  C08_CAPPELLANO -->|"done:C08_CAPPELLANO/chiedi"| C08_CAPPELLANO_DOPO
  C08_CAPPELLANO -->|"Chiedergli di custodire una copia."| C08_CAPPELLANO_NO
  C08_CORTILE -->|"Aldren porta i sacchi sulla corda, finché smet"| C08_CORTILE_SACCHI
  C08_CORTILE -->|"Myros riscrive la propria preghiera."| C08_CORTILE_PREGHIERA
  C08_CORTILE -->|"Vala studia i presagi invece di subirli."| C08_CORTILE_PRESAGI
  C08_CORTILE -->|"Vala insegna a Jhoren dove si spezza un incant"| C08_CORTILE_CARTONCINI
  C08_CORTILE -->|"Myros insegna a Jhoren a benedire senza comand"| C08_CORTILE_BENEDIZIONE
  C08_CORTILE -->|"Jhoren si esercita da solo, a memoria."| C08_CORTILE_SOLO
  C08_CORTILE_SACCHI --> C08_CORTILE
  C08_CORTILE_PREGHIERA --> C08_CORTILE
  C08_CORTILE_PRESAGI --> C08_CORTILE
  C08_CORTILE_CARTONCINI --> C08_CORTILE
  C08_CORTILE_BENEDIZIONE --> C08_CORTILE
  C08_CORTILE_SOLO --> C08_CORTILE
  C08_COPIE -->|"condizione"| C08_COPIE_DOPO
  C08_COPIE -->|"Chiedere il permesso a chi ha parlato, e affid"| C08_COPIE_MOLTE
  C08_COPIE -->|"Cucire ogni cosa in un volume solo, e tenerlo "| C08_COPIE_UNA
  C08_USCITA -->|"Partire."| C08_MESSAGGERO
  C08_MESSAGGERO -->|"flag:messaggero_risolto"| C08_PARTENZA
  C08_MESSAGGERO -->|"Dichiararle, come chiede."| C08_MESSAGGERO_SI
  C08_MESSAGGERO -->|"✓ Dargliene una da portare via, e fargliela le"| C08_MESSAGGERO_LEGGE
  C08_MESSAGGERO -->|"✗ Dargliene una da portare via, e fargliela le"| C08_MESSAGGERO_FOGLIO
  C08_MESSAGGERO -->|"✓ Qui si riparano ricettari."| C08_MESSAGGERO_RICETTE
  C08_MESSAGGERO -->|"✗ Qui si riparano ricettari."| C08_MESSAGGERO_FOGLIO
  C08_MESSAGGERO -->|"Chiudergli la porta in faccia."| C08_MESSAGGERO_FOGLIO
  C08_MESSAGGERO_SI --> C08_PARTENZA
  C08_MESSAGGERO_LEGGE --> C08_PARTENZA
  C08_MESSAGGERO_RICETTE --> C08_PARTENZA
  C08_MESSAGGERO_FOGLIO --> C08_PARTENZA
  C08_PARTENZA --> C09_ARRIVO
```

## Capitolo 9 · 47 nodi

```mermaid
flowchart TD
  C09_RICEVUTA -->|"Staccarla e portarla con voi."| C09_RICEVUTA_SI
  C09_SEGNO -->|"✓ Chiedersi per chi sia."| C09_SEGNO_SI
  C09_SEGNO -->|"✗ Chiedersi per chi sia."| C09_SEGNO_NO
  C09_VECCHIO -->|"done:C09_VECCHIO/acqua"| C09_VECCHIO_DOPO
  C09_VECCHIO -->|"Dargli da bere."| C09_VECCHIO_SI
  C09_DERA -->|"flag:bivio_scelto"| C09_DERA_DOPO
  C09_DERA -->|"Da che cosa scappate?"| C09_DERA_PAURA
  C09_DERA -->|"✓ Riparare la ruota."| C09_DERA_RUOTA
  C09_DERA -->|"✗ Riparare la ruota."| C09_DERA_RUOTA_LENTA
  C09_DERA -->|"Parlare con la bambina."| C09_SENTI
  C09_DERA_PAURA --> C09_DERA
  C09_DERA_RUOTA --> C09_DERA
  C09_DERA_RUOTA_LENTA --> C09_DERA
  C09_SENTI -->|"done:C09_SENTI/scrivi"| C09_SENTI_DOPO
  C09_SENTI -->|"Come ti chiami?"| C09_SENTI_NOME
  C09_SENTI -->|"Scrivere quello che sa fare, invece del nome c"| C09_SENTI_SI
  C09_SENTI_NOME --> C09_SENTI
  C09_BIVIO -->|"flag:bivio_scelto"| C09_BIVIO_DOPO
  C09_BIVIO -->|"Andare al ponte con la gente."| C09_PONTE
  C09_BIVIO -->|"Portare il carretto e chi vuole per la strada "| C09_MULINO_LUNGO
  C09_BIVIO -->|"Tagliare per i campi da soli. Con la folla arr"| C09_SOLI
  C09_BIVIO -->|"Accettare una fascia, una qualunque, e passare"| C09_PONTE_FASCIA
  C09_SOLI --> C09_MULINO
  C09_PONTE_FASCIA --> C09_FASCIA_OLTRE
  C09_FASCIA_OLTRE --> C09_MULINO
  C09_PONTE -->|"flag:ponte9_risolto"| C09_PONTE_DOPO
  C09_PONTE -->|"✓ Mostrargli che gli ordini si contraddicono."| C09_PONTE_SI
  C09_PONTE -->|"✗ Mostrargli che gli ordini si contraddicono."| C09_PONTE_NO
  C09_PONTE -->|"✓ Parlare al ragazzo con la penna."| C09_TEREN_SI
  C09_PONTE -->|"✗ Parlare al ragazzo con la penna."| C09_TEREN_NO
  C09_PONTE -->|"✓ Dichiarare Dera madre di trenta bambini."| C09_PONTE_MADRE
  C09_PONTE -->|"✗ Dichiarare Dera madre di trenta bambini."| C09_PONTE_NO
  C09_PONTE -->|"Mostrare il permesso di Serev."| C09_PONTE_PERMESSO
  C09_PONTE -->|"Tornare indietro e tagliare per i campi, da so"| C09_SOLI
  C09_TEREN_SI --> C09_PONTE
  C09_TEREN_NO --> C09_PONTE
  C09_PONTE_NO --> C09_PONTE
  C09_PONTE_SI --> C09_PASSAGGIO
  C09_PONTE_MADRE --> C09_PASSAGGIO
  C09_PONTE_PERMESSO --> C09_PASSAGGIO
  C09_PASSAGGIO --> C09_MULINO
  C09_PONTE_VINTO --> C09_PASSAGGIO
  C09_PONTE_EVACUATO --> C09_PASSAGGIO
  C09_PONTE_PERSO --> C09_TELA
  C09_TELA --> C09_MULINO
  C09_MULINO_LUNGO --> C09_MULINO
  C09_RUOTA -->|"Guardare nel riflesso, dove dovrebbero esserci"| C09_RUOTA_SI
  C09_NOTTE -->|"wit:dera"| C09_NOTTE_DOPO
  C09_NOTTE -->|"!flag:profughi_salvi"| C09_NOTTE_VUOTA
  C09_NOTTE -->|"Chiederle che cosa vuole che resti scritto."| C09_NOTTE_SI
  C09_FINE -->|"Entrare nella nebbia."| C10_ARRIVO
```

## Capitolo 10 · 42 nodi

```mermaid
flowchart TD
  C10_DONNA -->|"done:C10_DONNA/scrivi"| C10_DONNA_DOPO
  C10_DONNA -->|"Farsi descrivere la casa, stanza per stanza."| C10_DONNA_SI
  C10_DONNA -->|"✓ Provare la chiave nell’aria, dove dovrebbe e"| C10_DONNA_CHIAVE
  C10_DONNA -->|"✗ Provare la chiave nell’aria, dove dovrebbe e"| C10_DONNA_CHIAVE_NO
  C10_DONNA_SI --> C10_DONNA
  C10_DONNA_CHIAVE --> C10_DONNA
  C10_DONNA_CHIAVE_NO --> C10_DONNA
  C10_CIPPO -->|"Graffiarci sopra un segno vostro."| C10_CIPPO_SI
  C10_TENDE -->|"Leggere il quaderno del cuoco."| C10_TENDE_SI
  C10_TENDE -->|"✓ Esaminare il sigillo di cera."| C10_TENDE_CERA
  C10_TENDE -->|"✗ Esaminare il sigillo di cera."| C10_TENDE_NO
  C10_TENDE -->|"Dormire nelle tende."| C10_TENDE_RIPOSO
  C10_TENDE_SI --> C10_TENDE
  C10_TENDE_CERA --> C10_TENDE
  C10_TENDE_NO --> C10_TENDE
  C10_TENDE_RIPOSO --> C10_TENDE
  C10_GIRO -->|"flag:orientati"| C10_ONDA
  C10_GIRO -->|"✓ Mettere in fila quello che hanno detto gli a"| C10_GIRO_VOCI
  C10_GIRO -->|"✗ Mettere in fila quello che hanno detto gli a"| C10_GIRO_VOCI_LENTO
  C10_GIRO -->|"Seguire il cuore. Lui sa dove vuole andare."| C10_GIRO_CUORE
  C10_GIRO -->|"Fidarsi di chi ricorda meglio la strada. Uno s"| C10_GIRO_MEMORIA
  C10_GIRO -->|"Usare il lato della mappa che non è pergamena."| C10_GIRO_MAPPA
  C10_GIRO_VOCI --> C10_ONDA
  C10_GIRO_VOCI_LENTO --> C10_ONDA
  C10_GIRO_CUORE --> C10_ONDA
  C10_GIRO_MEMORIA --> C10_ONDA
  C10_GIRO_MAPPA --> C10_ONDA
  C10_ONDA -->|"flag:onda_passata"| C10_ONDA_DOPO
  C10_ONDA -->|"Leggere ad alta voce una pagina che non parla "| C10_ONDA_PAGINE
  C10_ONDA -->|"✓ Tenersi per mano, e tenere."| C10_ONDA_TIENI
  C10_ONDA -->|"✗ Tenersi per mano, e tenere."| C10_ONDA_PERDE
  C10_ONDA -->|"Lasciarsi mostrare quello che vuole mostrarvi."| C10_ONDA_GUARDA
  C10_ONDA -->|"✓ Coprire il volume con il proprio corpo."| C10_ONDA_COPRI
  C10_ONDA -->|"✗ Coprire il volume con il proprio corpo."| C10_ONDA_VOLUME
  C10_ONDA_PAGINE --> C10_ONDA_FINE
  C10_ONDA_TIENI --> C10_ONDA_FINE
  C10_ONDA_PERDE --> C10_ONDA_FINE
  C10_ONDA_GUARDA --> C10_ONDA_FINE
  C10_ONDA_COPRI --> C10_ONDA_FINE
  C10_ONDA_VOLUME --> C10_ONDA_FINE
  C10_SENZANOME -->|"flag:senzanome_risolto"| C10_SENZANOME_DOPO
  C10_SENZANOME -->|"✓ Leggere loro qualcosa, finché uno riconosca "| C10_SENZANOME_SI
  C10_SENZANOME -->|"✗ Leggere loro qualcosa, finché uno riconosca "| C10_SENZANOME_SI
  C10_SENZANOME -->|"✓ Posare le armi, sedersi nel cerchio, passare"| C10_SENZANOME_CERCHIO
  C10_SENZANOME -->|"✗ Posare le armi, sedersi nel cerchio, passare"| C10_SENZANOME_SI
  C10_SENZANOME -->|"Girare al largo, e lasciarli dove sono."| C10_SENZANOME_LASCIA
  C10_SENZANOME_SI --> C10_SENZANOME_DOPO
  C10_SENZANOME_CERCHIO --> C10_SENZANOME_DOPO
  C10_SENZANOME_VINTO --> C10_SENZANOME_DOPO
  C10_SENTINELLA -->|"flag:sentinella_risolta"| C10_SENTINELLA_DOPO
  C10_SENTINELLA -->|"Sì."| C10_SENTINELLA_SI
  C10_SENTINELLA -->|"Non lo sappiamo. Ma puoi andare lo stesso."| C10_SENTINELLA_VERITA
  C10_SENTINELLA -->|"Chiedergli di restare, e di far passare soltan"| C10_SENTINELLA_RESTA
  C10_FESSURA -->|"Infilarsi nella fessura che vi hanno indicato."| C11_DISCESA
  C10_FESSURA -->|"Vala guarda quello che la parete non mostra."| C11_DISCESA
  C10_FESSURA -->|"Cercarla con le mani, un palmo alla volta."| C11_DISCESA
```

## Capitolo 11 · 58 nodi

```mermaid
flowchart TD
  C11_IMPRONTE -->|"Guardare dove finiscono le altre."| C11_IMPRONTE_SI
  C11_NICCHIA -->|"Fermarsi un’ora."| C11_NICCHIA_SI
  C11_FONDO -->|"Entrare."| C11_SALA
  C11_LEGATO -->|"Sciogliere i nodi."| C11_LEGATO_SI
  C11_CUORE -->|"Aldren lo prende, come la prima volta."| C11_CUORE_SI
  C11_CUORE -->|"Vala lo avvolge nella propria sciarpa."| C11_CUORE_SI
  C11_CUORE -->|"Myros lo raccoglie con tutt’e due le mani."| C11_CUORE_SI
  C11_CUORE -->|"Jhoren apre la gabbia."| C11_CUORE_SI
  C11_PERGAMENE -->|"done:C11_PERGAMENE/ascolta"| C11_PERGAMENE_DOPO
  C11_PERGAMENE -->|"Ascoltarne una fino in fondo."| C11_PERGAMENE_SI
  C11_PERGAMENE -->|"Afferrarne quante più possibile."| C11_PERGAMENE_NO
  C11_POZZO -->|"✓ Calarsi a riprendere il cuore."| C11_POZZO_SI
  C11_POZZO -->|"✗ Calarsi a riprendere il cuore."| C11_POZZO_KO
  C11_POZZO -->|"Chiederlo indietro."| C11_POZZO_PATTO
  C11_SOGLIA -->|"Raggiungere il Ponte."| C11_PONTE
  C11_VAERON -->|"flag:vaeron11_risolto"| C11_VAERON_DOPO
  C11_VAERON -->|"Leggere una delle sue tavolette, ad alta voce."| C11_VAERON_TAVOLETTE
  C11_VAERON -->|"Di chi è il primo nome che avete scritto?"| C11_VAERON_ERAINE
  C11_VAERON -->|"Myros racconta la Fossa, senza aggiungere la p"| C11_VAERON_MYROS
  C11_VAERON -->|"✓ Chiedergli di aprire la cassa, e di testimon"| C11_VAERON_SI
  C11_VAERON -->|"✗ Chiedergli di aprire la cassa, e di testimon"| C11_VAERON_ESITA
  C11_VAERON -->|"Dargli quello che chiede: governerà lui ciò ch"| C11_VAERON_CORONA
  C11_VAERON_TAVOLETTE --> C11_VAERON
  C11_VAERON_ERAINE --> C11_VAERON
  C11_VAERON_MYROS --> C11_VAERON
  C11_VAERON_ESITA --> C11_VAERON
  C11_VAERON_PERSO --> C11_CIELO
  C11_PORTATORE -->|"Eravate solo?"| C11_PORTATORE_NOI
  C11_PORTATORE -->|"Se la catena passasse a noi?"| C11_PORTATORE_LIBERA
  C11_PORTATORE -->|"Guardare dentro l’elmo."| C11_PORTATORE_VUOTA
  C11_PORTATORE_NOI --> C11_PORTATORE
  C11_PORTATORE_LIBERA --> C11_PORTATORE
  C11_PORTATORE_VUOTA --> C11_PORTATORE
  C11_CAVITA -->|"!flag:vaeron11_risolto"| C11_CAVITA_PRIMA
  C11_CAVITA -->|"flag:potere_ceduto"| C11_CORONE
  C11_CAVITA -->|"flag:rito_porta"| C11_PORTA
  C11_CAVITA -->|"✓ Leggere il primo segno e inciderne la metà c"| C11_RITO_LETTO
  C11_CAVITA -->|"✗ Leggere il primo segno e inciderne la metà c"| C11_RITO_LETTO_NO
  C11_CAVITA -->|"Leggere quello che c’è, come viene."| C11_RITO_LETTO_NO
  C11_CAVITA -->|"✓ Prendere la catena."| C11_RITO_TENUTO
  C11_CAVITA -->|"✗ Prendere la catena."| C11_RITO_TENUTO_NO
  C11_CAVITA -->|"Raccontare. Non il nome: le persone."| C11_RITO_DETTO
  C11_CAVITA -->|"Raccontare di voi stessi, perché non è rimasto"| C11_RITO_SOLO
  C11_CAVITA -->|"Deporre il cuore."| C11_DEPOSTO
  C11_CAVITA -->|"Spezzare il cuore, qui, adesso."| C11_SPEZZA
  C11_CAVITA_PRIMA --> C11_VAERON
  C11_RITO_LETTO --> C11_CAVITA
  C11_RITO_LETTO_NO --> C11_CAVITA
  C11_RITO_TENUTO --> C11_CAVITA
  C11_RITO_TENUTO_NO --> C11_CAVITA
  C11_RITO_DETTO --> C11_CAVITA
  C11_RITO_SOLO --> C11_CAVITA
  C11_DEPOSTO --> C11_PORTA
  C11_PORTA -->|"Jhoren resta."| C11_RESTA_JHOREN
  C11_PORTA -->|"Vala resta."| C11_RESTA_VALA
  C11_PORTA -->|"Aldren resta."| C11_RESTA_ALDREN
  C11_PORTA -->|"Myros resta."| C11_RESTA_MYROS
  C11_PORTA -->|"Lasciare che resti Vaeron."| C11_RESTA_VAERON
  C11_PORTA -->|"✓ Non uno. Tutti, un poco ciascuno: anche quel"| C11_MOLTI
  C11_PORTA -->|"✗ Non uno. Tutti, un poco ciascuno: anche quel"| C11_MOLTI_NO
  C11_PORTA -->|"Entrare, e non uscire. Fuori restano le copie,"| C11_RESTA_SOLO
  C11_PORTA -->|"Nessuno resta. Correre."| C11_NESSUNO
  C11_RESTA_JHOREN --> C11_USCITA
  C11_RESTA_VALA --> C11_USCITA
  C11_RESTA_ALDREN --> C11_USCITA
  C11_RESTA_MYROS --> C11_USCITA
  C11_RESTA_VAERON --> C11_USCITA
  C11_MOLTI --> C11_USCITA
  C11_MOLTI_NO --> C11_PORTA
  C11_NESSUNO --> C11_CIELO
  C11_SPEZZA --> C11_CIELO
  C11_CORONE --> C11_USCITA
  C11_CIELO --> C11_USCITA
  C11_USCITA --> C12_ALBA
```

## Capitolo 12 · 53 nodi

```mermaid
flowchart TD
  C12_CUGINA -->|"done:C12_CUGINA/acqua"| C12_CUGINA_DOPO
  C12_CUGINA -->|"Darle da bere, piano, e aspettare con lei."| C12_CUGINA_SI
  C12_CUGINA -->|"✓ Leggerle dei nomi, finché uno sia il suo."| C12_CUGINA_SI
  C12_CUGINA -->|"✗ Leggerle dei nomi, finché uno sia il suo."| C12_CUGINA_NO
  C12_MURO -->|"Appoggiarci la mano."| C12_MURO_MANO
  C12_MURO -->|"Leggere una pagina, ad alta voce, verso il bas"| C12_MURO_PAGINA
  C12_RICAMO -->|"wit:ricamatrice"| C12_RICAMO_DOPO
  C12_RICAMO -->|"Ascoltarli tutti."| C12_RICAMO_SI
  C12_TEREN -->|"Mi dispiace."| C12_TEREN_SI
  C12_TEREN -->|"Chiedergli di portarvi dai due comandi."| C12_TEREN_GUIDA
  C12_TEREN_SI --> C12_TEREN
  C12_TEREN_GUIDA --> C12_TEREN
  C12_PIETRE -->|"flag:udienza_fatta"| C12_PIETRE_DOPO
  C12_PIETRE -->|"Entrare nel cerchio."| C12_UDIENZA
  C12_UDIENZA -->|"Myros racconta che cosa fece alla porta."| C12_UDIENZA_MYROS
  C12_UDIENZA -->|"Leggere le voci raccolte, una dopo l’altra, e "| C12_UDIENZA_VOCI
  C12_UDIENZA -->|"Lasciare che parli Vaeron."| C12_UDIENZA_VAERON
  C12_UDIENZA -->|"Dare a una delle due la versione che desidera."| C12_UDIENZA_CORONA
  C12_UDIENZA -->|"Dire soltanto ciò che avete visto, e dove non "| C12_UDIENZA_POCO
  C12_UDIENZA_MYROS --> C12_REGISTRI
  C12_UDIENZA_VOCI --> C12_REGISTRI
  C12_UDIENZA_VAERON --> C12_REGISTRI
  C12_UDIENZA_CORONA --> C12_REGISTRI
  C12_UDIENZA_POCO --> C12_REGISTRI
  C12_REGISTRI -->|"Di chi c’è scritto. Una copia per ogni paese, "| C12_REGISTRI_APERTI
  C12_REGISTRI -->|"A Mythern. Con le porte aperte, questa volta."| C12_REGISTRI_ACCADEMIA
  C12_REGISTRI -->|"A voi due, insieme. Così dovrete parlarvi."| C12_REGISTRI_CORONE
  C12_REGISTRI -->|"Bruciateli."| C12_REGISTRI_FUOCO
  C12_REGISTRI_APERTI --> C12_VAERON
  C12_REGISTRI_ACCADEMIA --> C12_VAERON
  C12_REGISTRI_CORONE --> C12_VAERON
  C12_REGISTRI_FUOCO --> C12_VAERON
  C12_VAERON -->|"condizione"| C12_VAERON_ASSENTE
  C12_VAERON -->|"Che lo giudichino quelli che ha contato."| C12_VAERON_GIUDIZIO
  C12_VAERON -->|"Che restituisca i nomi, a piedi, uno alla volt"| C12_VAERON_LAVORO
  C12_VAERON -->|"Consegnarlo ai delegati."| C12_VAERON_CORONE
  C12_VAERON -->|"Dargli da bere, e poi decidere."| C12_VAERON_ACQUA
  C12_VAERON_ASSENTE --> C12_SALVACONDOTTO
  C12_VAERON_GIUDIZIO --> C12_SALVACONDOTTO
  C12_VAERON_LAVORO --> C12_SALVACONDOTTO
  C12_VAERON_CORONE --> C12_SALVACONDOTTO
  C12_VAERON_ACQUA --> C12_VAERON
  C12_SALVACONDOTTO -->|"✓ Chiedere le firme."| C12_ARMISTIZIO
  C12_SALVACONDOTTO -->|"✗ Chiedere le firme."| C12_TREGUA
  C12_SALVACONDOTTO -->|"Dare la penna a Teren."| C12_ARMISTIZIO_TEREN
  C12_SALVACONDOTTO -->|"Lasciarlo sul tavolo, sotto una pietra. Chi vu"| C12_TREGUA
  C12_ARMISTIZIO --> C12_MYROS_GIUDIZIO
  C12_ARMISTIZIO_TEREN --> C12_MYROS_GIUDIZIO
  C12_TREGUA --> C12_MYROS_GIUDIZIO
  C12_MYROS_GIUDIZIO -->|"!present:myros"| C12_PARTENZA
  C12_MYROS_GIUDIZIO -->|"Restare finché qualcuno gli risponde."| C12_MYROS_SI
  C12_MYROS_GIUDIZIO -->|"Andiamo, Myros."| C12_MYROS_NO
  C12_MYROS_SI --> C12_PARTENZA
  C12_MYROS_NO --> C12_PARTENZA
  C12_PARTENZA --> C12_RITORNO
  C12_NERIA -->|"Chiedere il resto della storia."| C12_NERIA_SI
  C12_BAMBINA -->|"Aiutarla con il filo."| C12_BAMBINA_SI
  C12_BAMBINA -->|"✓ Rimettere in piedi il palo del bucato."| C12_BAMBINA_PALO
  C12_BAMBINA -->|"✗ Rimettere in piedi il palo del bucato."| C12_BAMBINA_PALO
  C12_BAMBINA_SI --> C12_BAMBINA
  C12_BAMBINA_PALO --> C12_BAMBINA
  C12_BERRIN -->|"Aiutarlo a trascriverlo."| C12_BERRIN_SI
  C12_LETTERA -->|"done:C12_LETTERA"| C12_LETTERA_DOPO
  C12_CASA -->|"Entrare. È sera."| C13_STANZA
```

## Epilogo · 14 nodi

```mermaid
flowchart TD
  C13_GABBIA -->|"Lasciarne anche voi."| C13_GABBIA_SI
  C13_DIARIO -->|"Scrivere un nome."| C13_RIGA
  C13_DIARIO -->|"Scrivere una cosa piccola, vera."| C13_RIGA
  C13_DIARIO -->|"Lasciarla bianca. Qualcuno verrà."| C13_RIGA
  C13_DIARIO -->|"Scrivere una domanda."| C13_RIGA
  C13_RIGA --> C13_ULTIMA
```
