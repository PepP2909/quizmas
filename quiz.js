/*
 * 🎄 Das christliche Weihnachtsquiz fürs Pflegeteam
 * ------------------------------------------------------------
 * So bearbeitest du die Fragen:
 *
 *   text          die Frage
 *   image         ein Emoji, das als Bild in der Weihnachtskugel erscheint
 *   type          'quiz' (2–4 Antworten, Standard), 'truefalse' (Wahr/Falsch)
 *                 oder 'audio' (Hörfrage: ein Ausschnitt läuft rückwärts)
 *   answers       die Antwortmöglichkeiten (nur bei 'quiz' und 'audio')
 *   correct       Nummer der richtigen Antwort – gezählt ab 0 (0 = erste Antwort).
 *                 Mehrere richtige Antworten: [0, 2]
 *                 Bei 'truefalse': true oder false
 *   time          Zeit in Sekunden (Standard: 20)
 *   doublePoints  true = doppelte Punkte
 *   info          „Wusstest du?“-Text, der nach der Auflösung erscheint (optional)
 *
 * Nur bei type 'audio' (Hörfrage):
 *   clip          Name der Audiodatei aus dem Ordner "musik" (ohne Endung)
 *   start         ab welcher Sekunde der Ausschnitt beginnt (Standard: 0)
 *   duration      Länge des Ausschnitts in Sekunden (Standard: 15, höchstens 30)
 *
 * Bibelzitate nach der Lutherbibel. Nach einer Änderung den Server neu starten.
 */

module.exports = {
  title: 'Von der Krippe bis zum Stern',
  subtitle: 'Das christliche Weihnachtsquiz für unser Pflegeteam – rund um die Weihnachtsgeschichte, den Advent und kirchliche Bräuche.',

  questions: [
    {
      text: 'Was feiern Christen an Weihnachten?',
      image: '🎄',
      answers: ['Die Auferstehung Jesu', 'Die Geburt Jesu Christi', 'Die Taufe Jesu', 'Die Hochzeit Jesu'],
      correct: 1,
      time: 15,
      info: 'Weihnachten feiert die Geburt Jesu Christi. Die Auferstehung wird an Ostern gefeiert, die Taufe Jesu am Fest „Taufe des Herrn“ im Januar.',
    },
    {
      text: 'Wo wurde Jesus geboren?',
      image: '🏙️',
      answers: ['Jerusalem', 'Nazareth', 'Bethlehem', 'Rom'],
      correct: 2,
      time: 15,
      info: 'Lukas und Matthäus nennen Bethlehem, die „Stadt Davids“. Aufgewachsen ist Jesus aber in Nazareth – deshalb heißt er auch „Jesus von Nazareth“.',
    },
    {
      text: 'Wie hieß die Mutter von Jesus?',
      image: '👩',
      answers: ['Maria', 'Elisabeth', 'Martha', 'Sara'],
      correct: 0,
      time: 15,
      info: 'Maria war mit Josef verlobt. Elisabeth war ihre Verwandte und die Mutter Johannes des Täufers.',
    },
    {
      text: 'Wie hieß der Mann von Maria?',
      image: '👨',
      answers: ['Johannes', 'Josef', 'Petrus', 'Markus'],
      correct: 1,
      time: 15,
      info: 'Josef war Zimmermann aus Nazareth. Matthäus 1,24: „Josef … nahm seine Frau zu sich.“',
    },
    {
      text: 'Wo wurde Jesus laut Weihnachtsgeschichte geboren?',
      image: '🛖',
      answers: ['In einem Palast', 'In einem Haus', 'In einem Stall', 'In einer Kirche'],
      correct: 2,
      time: 15,
      info: 'Lukas 2,7: „… und legte ihn in eine Krippe; denn sie hatten sonst keinen Raum in der Herberge.“ Die Krippe stand der Tradition nach in einem Stall.',
    },
    {
      text: 'Wer verkündete den Hirten die Geburt Jesu?',
      image: '👼',
      answers: ['Ein König', 'Ein Engel', 'Ein Soldat', 'Ein Priester'],
      correct: 1,
      time: 20,
      info: 'Lukas 2,10: „Fürchtet euch nicht! Siehe, ich verkündige euch große Freude, die allem Volk widerfahren wird.“',
    },
    {
      text: 'Welche Tiere werden traditionell in der Weihnachtskrippe dargestellt?',
      image: '🐂',
      answers: ['Löwen und Tiger', 'Pferde und Hunde', 'Esel und Ochsen', 'Schafe und Katzen'],
      correct: 2,
      time: 20,
      info: 'Ochse und Esel stehen in Jesaja 1,3 und gehören seit der ersten Krippe des Franz von Assisi (1223) dazu – in den Weihnachtsevangelien selbst kommen sie nicht vor.',
    },
    {
      text: 'Wie viele Heilige Drei Könige gibt es traditionell?',
      image: '👑',
      answers: ['Zwei', 'Drei', 'Vier', 'Fünf'],
      correct: 1,
      time: 15,
      info: 'Die Bibel nennt keine Zahl. Wegen der drei Geschenke wurden es traditionell drei – mit den Namen Caspar, Melchior und Balthasar.',
    },
    {
      text: 'Was brachten die Heiligen Drei Könige als Geschenke mit?',
      image: '🎁',
      answers: ['Gold, Weihrauch und Myrrhe', 'Silber, Brot und Wein', 'Geld, Kleidung und Schmuck', 'Blumen, Wasser und Salz'],
      correct: 0,
      time: 20,
      info: 'Matthäus 2,11: „… und schenkten ihm Gold, Weihrauch und Myrrhe.“ Myrrhe kennt ihr vielleicht aus der Apotheke: Myrrhentinktur hilft bis heute bei Entzündungen im Mund.',
    },
    {
      text: 'Welchem Stern folgten die Heiligen Drei Könige?',
      image: '🌠',
      answers: ['Dem Polarstern', 'Dem Morgenstern', 'Dem Weihnachtsstern', 'Dem Mond'],
      correct: 2,
      time: 20,
      info: 'Matthäus 2,2: „Wir haben seinen Stern gesehen im Morgenland.“ Einen Namen hat der Stern nicht – „Weihnachtsstern“ ist die volkstümliche Bezeichnung.',
    },
    {
      text: 'Wann feiern Christen in Deutschland Heiligabend?',
      image: '📅',
      answers: ['6. Dezember', '24. Dezember', '25. Dezember', '31. Dezember'],
      correct: 1,
      time: 15,
      info: 'Heiligabend ist der 24. Dezember – der Abend vor dem eigentlichen Festtag, dem 25. Dezember. Der 6. Dezember ist Nikolaus.',
    },
    {
      text: 'Was bedeutet das Wort Weihnachten ursprünglich?',
      image: '🌙',
      answers: ['Heilige Nacht', 'Frohes Fest', 'Geburtstagsfeier', 'Winterfest'],
      correct: 0,
      time: 20,
      info: '„Weihnachten“ geht auf das althochdeutsche „wīhi naht“ zurück – „heilige Nacht“.',
    },
    {
      text: 'In welchem Teil der Bibel steht die Weihnachtsgeschichte?',
      image: '📖',
      answers: ['Im Alten Testament', 'Im Neuen Testament', 'In den Psalmen', 'In den Zehn Geboten'],
      correct: 1,
      time: 20,
      info: 'Die Weihnachtsgeschichte steht im Neuen Testament: bei Lukas (Kapitel 1–2) und bei Matthäus (Kapitel 1–2). Die Psalmen gehören zum Alten Testament.',
    },
    {
      text: 'Was symbolisiert das Licht an Weihnachten?',
      image: '🕯️',
      answers: ['Reichtum', 'Hoffnung und Jesus als Licht der Welt', 'Den Winter', 'Den Jahreswechsel'],
      correct: 1,
      time: 20,
      info: 'Jesus sagt im Johannes-Evangelium: „Ich bin das Licht der Welt“ (Johannes 8,12). Die Kerzen am Adventskranz und am Christbaum erinnern daran.',
    },
    {
      text: 'Finale: Warum ist Weihnachten für Christen ein wichtiges Fest?',
      image: '✨',
      answers: ['Weil das neue Jahr beginnt', 'Weil Geschenke verteilt werden', 'Weil Jesus als Sohn Gottes geboren wurde', 'Weil der Winter beginnt'],
      correct: 2,
      time: 30,
      doublePoints: true,
      info: 'Weihnachten feiert die Geburt Jesu Christi, des Sohnes Gottes. Der 25. Dezember wird seit dem 4. Jahrhundert als Geburtstag Christi gefeiert – der älteste Beleg ist ein römischer Festkalender aus dem Jahr 336. Frohe Weihnachten!',
    },
  ],
};
