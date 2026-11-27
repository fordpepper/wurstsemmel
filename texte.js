// Alle wechselnden Texte des Spiels. Bedingungen bekommen den Spielstand (s) und
// ein paar Hilfswerte (h: { std, wtag, ps, besitzt(id) }).
window.TEXTE = {

  // Stadtnachrichten im Ticker
  nachrichten: [
    // immer
    [null, 'Umfrage: 8 von 10 Wienern wollen ihre Semmel resch. Der zehnte war gerade beim Bäcker.'],
    [null, 'Gemeinderat diskutiert über den Semmelpreis. Ergebnis: Man diskutiert weiter.'],
    [null, 'Bäckerinnung warnt vor zu weichen Semmeln. „Das ist kein Brot, das ist ein Polster.“'],
    [null, 'Tourist bestellt ein „Brötchen“. Die Verkäuferin tut so, als hätte sie nichts gehört.'],
    [null, 'Straßenbahn: Fahrgäste werden gebeten, keine Wurstsemmeln zu essen. Niemand hält sich daran.'],
    [null, 'Fiaker berichtet: Die Pferde mögen die Semmel. Ohne Wurst.'],
    [null, 'Am Naschmarkt hat ein Dackel eine ganze Extrawurst gestohlen. Er ist weiterhin flüchtig.'],
    [null, 'Lokalpolitiker isst Wurstsemmel vor laufender Kamera. Umfragewerte steigen um vier Prozent.'],
    [null, 'Kaffeehaus nimmt die Wurstsemmel auf die Karte. Der Ober bringt sie trotzdem erst nach 40 Minuten.'],
    [null, 'Sprachforscherin: „Semmel“ ist eines der schönsten Wörter im Deutschen. Mit Wurst davor sowieso.'],
    [null, 'Ein Leserbrief: „Früher war mehr Wurst auf der Semmel.“'],
    [null, 'Gesundheitsamt empfiehlt fünf Portionen Gemüse am Tag. Viele zählen jetzt Gurkerl.'],
    [null, 'Fundbüro meldet Rekord bei liegen gelassenen Semmelsackerln.'],
    [null, 'Opernsängerin hält das hohe C so lange, bis die Semmel kalt ist.'],
    [null, 'Experte rät: Gurkerl nie längs schneiden. Ein zweiter Experte rät das Gegenteil.'],
    [null, 'Derby endet 1:1. In der Pause gingen 30.000 Wurstsemmeln über die Theke.'],
    [null, 'Neue Ausstellung im Museum: „Die Semmel im Wandel der Zeit“. Eintritt frei, Semmel extra.'],
    [null, 'Polizei meldet: Mann schläft im Park mit einer halben Wurstsemmel ein. Eine Taube nicht.'],
    [null, 'Donauinsel: Picknick mit 400 Wurstsemmeln endet friedlich.'],
    [null, 'Wetter: Morgen leicht bewölkt, am Nachmittag Brösel aus Westen.'],
    [null, 'Hitzewelle: Senf in der ganzen Stadt etwas flüssiger als sonst.'],
    [null, 'Eine Volksschulklasse zeichnet „Was ich später werden will“. Elf Mal: Wurstsemmel.'],
    [null, 'Studie: Wer eine Wurstsemmel isst, ist danach weniger grantig. Kurz.'],

    // ganz am Anfang
    [(s) => s.alle < 1000, 'Neuer Semmelstand in der Stadt. Noch weiß niemand davon.'],
    [(s) => s.alle < 1000, 'Die Nachbarin fragt, warum es im Stiegenhaus nach Extrawurst riecht.'],
    [(s) => s.alle < 1000, 'Ein Kunde war heute schon zweimal da. Das ist ein Anfang.'],
    [(s) => s.alle < 2000, 'Mama ruft an: „Und? Kannst du davon leben?“ Antwort: „Noch nicht.“'],

    // es läuft
    [(s) => s.alle >= 1e4 && s.alle < 1e8, 'Die Bezirkszeitung berichtet über deinen Semmelstand. Das Foto ist leider unscharf.'],
    [(s) => s.alle >= 1e4 && s.alle < 1e8, 'Die ersten Kunden reisen extra aus Niederösterreich an.'],
    [(s) => s.alle >= 1e5 && s.alle < 1e9, 'Die Konkurrenz am Eck senkt die Preise. Hilft ihnen nichts.'],
    [(s) => s.alle >= 1e5 && s.alle < 1e9, 'Wurstsemmel-Gruppe im Internet hat jetzt 20.000 Mitglieder. Die Oma ist Moderatorin.'],
    [(s) => s.alle >= 1e6 && s.alle < 1e10, 'Wiener Neustadt fragt höflich an, ob du nicht auch dort aufsperren willst.'],

    // groß
    [(s) => s.alle >= 1e9, 'Wirtschaftsforscher: Der Semmelindex ist erstmals wichtiger als der Leitzins.'],
    [(s) => s.alle >= 1e9, 'Bäckereien in ganz Europa kommen mit dem Backen nicht mehr nach.'],
    [(s) => s.alle >= 1e9, 'Die Nationalbank prüft die Wurstsemmel als Zahlungsmittel.'],
    [(s) => s.alle >= 1e10, 'Die Donau heißt kurzzeitig „Semmel“. Proteste aus Budapest.'],
    [(s) => s.alle >= 1e10, 'Regierungssprecher: Der Kanzler esse „hin und wieder“ eine deiner Wurstsemmeln. Er wurde mit drei gesehen.'],

    // riesig
    [(s) => s.alle >= 1e13, 'Raumfahrtbehörde bestätigt: Der Semmelberg ist vom Mond aus zu sehen.'],
    [(s) => s.alle >= 1e13, 'Der Großglockner ist ab heute offiziell der zweithöchste Semmelberg Österreichs.'],
    [(s) => s.alle >= 1e13, 'Forscher finden Semmelbrösel in einem Meteoriten. Man ist nicht überrascht.'],
    [(s) => s.alle >= 1e16, 'Statistik Austria: Pro Kopf und Stunde eine Wurstsemmel. Tendenz steigend.'],
    [(s) => s.alle >= 1e18, 'Die Wurstsemmel hat jetzt eine eigene Postleitzahl.'],
    [(s) => s.alle >= 1e18, 'Physikerin: Das Universum dehnt sich aus. Vermutlich wegen der Semmeln.'],
    [(s) => s.alle >= 1e21, 'Zeitreisende aus dem Jahr 3000 bestellen vorsichtshalber schon jetzt.'],

    // Personal und Betriebe
    [(s, h) => h.besitzt('lehrbub'), 'Lehrling gewinnt den Landeswettbewerb im Semmelaufschneiden.'],
    [(s, h) => h.besitzt('lehrbub'), 'Der Lehrling fragt, ob die Wurst auch zum Essen da ist. Die Antwort ist nein.'],
    [(s, h) => h.besitzt('oma'), 'Oma Hermi wird 90 und macht vor dem Mittagessen noch 300 Semmeln.'],
    [(s, h) => h.besitzt('oma'), 'Omas aus ganz Wien gründen einen Semmelverein. Mitgliedsbeitrag: ein Gugelhupf.'],
    [(s, h) => h.besitzt('maschine'), 'Die Aufschnittmaschine läuft seit 72 Stunden. Der Techniker ist beeindruckt.'],
    [(s, h) => h.besitzt('greissler'), 'Greißlersterben gestoppt: Wurstsemmeln retten die Nahversorgung.'],
    [(s, h) => h.besitzt('wuerstelstand'), 'Würstelstand verkauft um vier Uhr früh mehr Wurstsemmeln als Käsekrainer.'],
    [(s, h) => h.besitzt('fleischhauer'), 'Fleischhauerei sucht Lehrlinge. Bewerber müssen eine Extrawurst blind erkennen.'],
    [(s, h) => h.besitzt('fabrik'), 'Anrainer in Simmering beschweren sich über den Duft. Eigentlich wollen sie nur eine Semmel.'],
    [(s, h) => h.besitzt('pipeline'), 'Kleines Leck in der Extrawurst-Pipeline. Die Bevölkerung hilft beim Aufwischen. Mit Semmeln.'],
    [(s, h) => h.besitzt('express'), 'Der Semmel-Express ist pünktlich. Fahrgäste sind misstrauisch.'],
    [(s, h) => h.besitzt('raumstation'), 'Astronautin auf der Leberkas I: „Ohne Schwerkraft fällt das Gurkerl nie runter.“'],
    [(s, h) => h.besitzt('zeitmaschine'), 'Zeitmaschine holt eine Semmel aus dem Jahr 1683. Hart, aber essbar.'],
    [(s, h) => h.besitzt('universum'), 'Nachricht aus dem Paralleluniversum: Dort ist die Wurst aus Semmel und die Semmel aus Wurst.'],

    // Tageszeit und Wochentag
    [(s, h) => h.std >= 5 && h.std < 10, 'Guten Morgen. Die erste Semmel des Tages ist die wichtigste.'],
    [(s, h) => h.std >= 11 && h.std < 14, 'Mittagspause: Die Schlange reicht bis zum Ring.'],
    [(s, h) => h.std >= 18 && h.std < 23, 'Feierabend. Zeit für eine Wurstsemmel und ein Seiterl.'],
    [(s, h) => h.std >= 23 || h.std < 5, 'Um diese Uhrzeit haben nur mehr der Würstelstand und du offen.'],
    [(s, h) => h.wtag === 1, 'Montag. Die Wurstsemmel hilft.'],
    [(s, h) => h.wtag === 5, 'Freitag: Traditionell gibt es Fisch. Die Wurstsemmel ist auch Tradition.'],
    [(s, h) => h.wtag === 0, 'Sonntag. Die Bäckereien haben zu. Du nicht.'],
    [(s, h) => h.wtag === 6, 'Samstag: Am Markt gibt es heute nur ein Gesprächsthema.'],
  ],

  // Was die Leute in der Schlange sagen
  schlange: [
    [null, 'Is die Extrawurst eh frisch?'],
    [null, 'A Wurstsemmel, bitte. Na, doch zwa.'],
    [null, 'Früher hat die Semmel an Schilling kost.'],
    [null, 'Darf’s a bissl mehr sein? Immer.'],
    [null, 'I hab’s eilig, i nimm nur schnell a Wurstsemmel.'],
    [null, 'Ohne Senf. Na gut, mit Senf.'],
    [null, 'Wer hat die letzte Semmel g’nommen?'],
    [null, 'Kann i a Sackerl haben?'],
    [null, 'Leberkässemmel? Na, i bin wegen der Wurstsemmel da.'],
    [null, 'Mit Karte geht’s eh, oder?'],
    [null, 'Die Semmel muss krachen, sonst is ka Semmel.'],
    [null, 'Mei Doktor sagt, weniger Wurst. I nimm halt mehr Semmel.'],
    [null, 'Schmeckt wie immer. Nur irgendwie mehr.'],
    [null, 'Halbe Semmel geht net? Schad.'],
    [null, 'Für mi und für mei Hund. Er kriegt die Wurst.'],
    [null, 'Is des die berühmte Wurstsemmel? Na dann zwa.'],
    [null, 'Kennen S’ mi no? I war gestern schon da.'],
    [null, 'Heast, drängl net!'],
    [null, 'Die Semmel von gestern war a Gedicht.'],
    [null, 'Nur schauen. Na gut, eine.'],
    [null, 'Haben S’ a no welche mit Gurkerl?'],
    [null, 'I zahl für den Herrn hinter mir mit.'],
    [null, 'Gibt’s des a in Vollkorn? Ah so. Dann normal.'],
    [null, 'Mei Schwiegermutter sagt, die beste in ganz Wien.'],
    [(s, h) => h.besitzt('lehrbub'), 'Der Lehrling schneidet scho wieder schief.'],
    [(s, h) => h.besitzt('oma'), 'Die Oma macht die besten. Sag’s aber net weiter.'],
    [(s, h) => h.besitzt('maschine'), 'Hörst, die Maschine surrt bis zu mir heraus.'],
    [(s, h) => h.besitzt('greissler'), 'Beim Greißler ums Eck kriegst die jetzt a scho.'],
    [(s, h) => h.besitzt('wuerstelstand'), 'A Wurstsemmel und a Seiterl, bitte.'],
    [(s, h) => h.besitzt('fleischhauer'), 'Die Extrawurst is hausgemacht, des schmeckt ma.'],
    [(s, h) => h.besitzt('fabrik'), 'In Simmering gibt’s jetzt a eigene Fabrik dafür, hab i g’hört.'],
    [(s, h) => h.besitzt('pipeline'), 'Angeblich kommt die Wurst jetzt durch a Rohr.'],
    [(s, h) => h.besitzt('express'), 'Im Zug nach Salzburg riecht’s nur mehr nach Wurstsemmel.'],
    [(s, h) => h.besitzt('raumstation'), 'Mei Bua will Astronaut werden. Wegen der Semmeln.'],
    [(s, h) => h.besitzt('zeitmaschine'), 'Die von morgen schmecken besser als die von heut.'],
    [(s, h) => h.besitzt('universum'), 'I hab grad mi selber in der Schlange troffen.'],
    [(s, h) => h.ps >= 100, 'Heast, die Schlange geht bis zur U-Bahn.'],
    [(s, h) => h.ps >= 1e5, 'Die ganze Stadt riecht nach Extrawurst. Herrlich.'],
    [(s) => s.ups.includes('gurkerl'), 'Mit Gurkerl? Na sicher mit Gurkerl.'],
    [(s) => s.ups.includes('pfefferoni'), 'Pfefferoni drauf? Du bist a Wilder.'],
    [(s) => s.ups.includes('kren'), 'Der Kren treibt ma die Tränen in die Augen. Herrlich.'],
    [(s) => s.gold > 0, 'I hab grad a goldenes Gurkerl g’sehn. Ehrlich!'],
    [(s) => s.neu > 0, 'I war scho da, wie’s nur an Lehrling g’habt habt’s.'],
  ],

  // Kurze Beschreibungen, mehrere pro Betrieb, damit es nicht fad wird
  beschreibung: {
    lehrbub: ['Schneidet die Semmel meistens auf der richtigen Seite auf.', 'Erstes Lehrjahr. Isst mehr Wurst, als verkauft wird.', 'Fleißig, solange der Chef zuschaut.'],
    oma: ['Streicht Butter drauf, ob du willst oder nicht.', 'Hat schon Semmeln belegt, bevor es Strom gab.', 'Fragt jeden Kunden, ob er eh genug isst.'],
    maschine: ['Surrt den ganzen Tag. Schneidet die Extrawurst hauchdünn.', 'Baujahr 1978. Läuft besser als jede neue.', 'Finger weg vom Messer. Das gilt auch für dich.'],
    greissler: ['Hat seit 1974 offen und kennt jeden beim Namen.', 'Lässt anschreiben. Vergisst nie, wer was schuldet.', 'Klein, eng, voll. Genau richtig.'],
    wuerstelstand: ['Um drei in der Früh die wichtigste Adresse der Stadt.', 'Heißer Leberkäs, kaltes Bier und deine Wurstsemmel.', 'Der Besitzer redet wenig, schneidet aber schnell.'],
    fleischhauer: ['Macht die Extrawurst noch selber, nach Großvaters Rezept.', 'Weiße Fliesen, blitzblanke Theke, keine Kompromisse.', 'Seit vier Generationen in der Familie.'],
    fabrik: ['Drei Schichten, ein Förderband, kein Feierabend.', 'Riecht man bis zur Ostautobahn.', 'Jede Semmel wird hier von Hand kontrolliert. Theoretisch.'],
    pipeline: ['Direkt aus der Steiermark. Durchgehend gekühlt.', 'Läuft über 400 Kilometer. Einmal im Jahr wird sie geputzt.', 'Die Leitung brummt leise. Das ist die Extrawurst.'],
    express: ['Wien–Bregenz, jeder Waggon bis oben hin voll.', 'Hält nur dort, wo jemand Hunger hat.', 'Speisewagen ist der ganze Zug.'],
    raumstation: ['Schwerelos belegt. Die Gurkerl schweben noch.', 'Die Crew isst jeden Tag dasselbe und beschwert sich nie.', 'Funkt alle 90 Minuten eine Bestellung zur Erde.'],
    zeitmaschine: ['Holt Wurstsemmeln von vorgestern. Die sind eh noch gut.', 'Liefert Semmeln, bevor jemand sie bestellt.', 'Bitte nicht der eigenen Großmutter die Semmel wegessen.'],
    universum: ['Dort ist alles eine Wurstsemmel. Auch du.', 'Unendlich viele Universen, unendlich viele Semmeln.', 'Die Lieferung kommt durch ein Loch im Raum. Ganz normal.'],
  },

  // Zusätzliche Namen für Verbesserungen ab Stufe 6
  mehrUps: {
    lehrbub: ['Gesellenprüfung', 'Ein Lehrling für den Lehrling', 'Ehrenlehrling der Stadt'],
    oma: ['Enkel helfen mit', 'Strickmuster für Wurstscheiben', 'Seniorenbund-Großauftrag'],
    maschine: ['Kugellager aus Steyr', 'Zweites Messer', 'Maschine mit Gefühl'],
    greissler: ['Lieferdienst mit Moped', 'Greißler am Land', 'Greißler-Gütesiegel'],
    wuerstelstand: ['Heizstrahler für den Winter', 'Würstelstand am Flughafen', 'Würstelstand-Weltkulturerbe'],
    fleischhauer: ['Neue Fliesen', 'Wurstrezept vom Urgroßvater', 'Fleischhauer-Innung'],
    fabrik: ['Fabrik in Liesing', 'Förderband mit Kurve', 'Fabrik ohne Feierabend'],
    pipeline: ['Pipeline nach Tirol', 'Doppelt isoliert', 'Pipeline unter dem Bodensee'],
    express: ['Semmel-Nightjet', 'Gleis 9', 'Durchfahrt ohne Halt'],
    raumstation: ['Sonnensegel', 'Weltraum-Fleischhauer', 'Station am Mars'],
    zeitmaschine: ['Fahrt ins Jahr 1900', 'Zweite Zeitachse', 'Gestern ist das neue Heute'],
    universum: ['Drittes Portal', 'Universum mit Senf', 'Alles, überall, Semmel'],
  },

  gold: {
    trinkgeld: [
      'Ein Stammgast lässt {n} Wurstsemmeln springen.',
      'Ein Tourist zahlt mit einem großen Schein und will kein Wechselgeld: {n} Wurstsemmeln.',
      'Die Nachbarin bringt {n} Wurstsemmeln zurück, die sie sich „nur ausgeborgt“ hat.',
      'Hinter der Kühlvitrine gefunden: {n} Wurstsemmeln.',
    ],
    rausch: [
      'Gurkerl-Rausch! 77 Sekunden lang siebenfache Produktion.',
      'Das Gurkerl wirkt. 77 Sekunden lang arbeiten alle siebenmal so schnell.',
    ],
    ansturm: [
      'Mittagsansturm! 13 Sekunden lang zählt jeder Klick 777-fach.',
      'Die Schule ist aus. 13 Sekunden lang bringt jeder Klick 777-mal so viel.',
    ],
    regen: [
      'Semmelregen! Schnell, fang so viele wie du kannst.',
      'Ein Lieferwagen ist umgekippt. Sammel die Semmeln ein!',
    ],
    flow: [
      '{name} ist voll im Schwung: 30 Sekunden lang {x}-fache Leistung.',
      '{name} hat einen guten Tag: 30 Sekunden lang {x}-mal so viel.',
    ],
  },

  zurueck: [
    'Du warst {zeit} weg. Deine Leute haben inzwischen {n} gemacht.',
    'Willkommen zurück! Du warst {zeit} weg, in der Zeit sind {n} über die Theke gegangen.',
    'Während du weg warst ({zeit}), hat niemand Pause gemacht: {n}.',
  ],

  // Für zufällige Namen in der Bestenliste
  namen: {
    adj: ['Knuspriger', 'Fescher', 'Grantiger', 'Hungriger', 'Flinker', 'Gemütlicher', 'Rescher', 'Schlauer', 'Wilder', 'Stiller', 'Gscheiter', 'Fleißiger', 'Verschlafener', 'Lässiger', 'Schneller', 'Goldener', 'Würziger', 'Pikanter'],
    nomen: ['Lehrbub', 'Semmelkönig', 'Wurstbaron', 'Würstelmann', 'Gurkerlprinz', 'Senfmeister', 'Krenreiter', 'Semmelflüsterer', 'Brösel', 'Bäckerbursch', 'Greißler', 'Stammgast', 'Extrawurstler', 'Aufschneider', 'Semmeldieb'],
  },
};
