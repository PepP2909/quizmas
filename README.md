# 🎄 Quizmas – das Live-Weihnachtsquiz

Ein Live-Quiz wie bei einer Quizshow: Der **Host** zeigt Fragen auf einem großen Bildschirm
(Fernseher, Beamer, Laptop oder iPad). Alle anderen spielen mit dem **Handy** mit –
per QR-Code oder Game-PIN, ganz ohne App und ohne Anmeldung.

Enthalten ist das Quiz **„Von der Krippe bis zum Stern“** – ein christliches
Weihnachtsquiz mit 16 Fragen (ca. 10–15 Minuten) fürs Pflegeteam.

## Starten

Voraussetzung: [Node.js](https://nodejs.org) ab Version 18 (sonst nichts – keine weiteren Pakete).

| Datei / Befehl | Wofür |
| --- | --- |
| `start-online.bat` oder `node server.js --online` | Mit **öffentlichem Link** – Mitspieler können von überall beitreten (auch über mobile Daten) |
| `start.bat` oder `node server.js` | Nur im **eigenen WLAN** |
| `node bots.js <PIN> 8` | 8 Test-Bots ins Spiel schicken (zum Ausprobieren) |

Nach dem Start steht im Fenster, welche Adresse du öffnen musst:

- **Host:** `…/host` – auf dem Gerät, das alle sehen (Fernseher, Beamer, iPad)
- **Mitspieler:** QR-Code auf dem Host-Bildschirm scannen oder die Adresse öffnen und den Game-PIN eingeben

**Tipp:** Am schnellsten reagiert die Host-Seite direkt auf dem PC, auf dem der Server läuft –
über `http://localhost:3000/host` (Laptop an Beamer oder Fernseher anschließen). Die Lobby zeigt
trotzdem den öffentlichen Link und QR-Code für die Mitspieler.

Das Fenster muss während des Spiels offen bleiben – schließen beendet das Quiz.
Der PC darf währenddessen nicht in den Ruhezustand gehen.

## Ablauf

1. **Spiel erstellen** – optional: Fragen & Antworten auch auf den Handys zeigen, Fragen/Antworten mischen
2. **Lobby** – alle treten bei; Namen antippen/anklicken entfernt Mitspieler, das Schloss sperrt das Spiel
3. **Fragen** – wer schneller richtig antwortet, bekommt mehr Punkte (bis 1.000, Finale doppelt)
4. **Rangliste** nach jeder Frage, am Ende **Siegerehrung** mit Treppchen und Konfetti

Tastatur am Host: `Leertaste`/`Enter`/`→` = weiter, `M` = Ton an/aus, `F` = Vollbild.

## iPad-Tipps

- Als **Host**: iPad quer halten, in Safari „Teilen → Zum Home-Bildschirm“ – dann läuft Quizmas im Vollbild.
- Für Ton einmal auf den Bildschirm tippen (Safari erlaubt Töne erst nach einer Berührung); den Stummschalter am iPad prüfen.
- Es gibt **keine Hintergrundmusik** (keine Songs), nur Soundeffekte: Klick, Countdown, Richtig/Falsch, Tusch.
- Der Bildschirm bleibt während des Spiels an (über den öffentlichen https-Link).

## Fragen ändern

Alle Fragen stehen in **`quiz.js`** – mit Erklärung oben in der Datei. Nach einer Änderung den Server neu starten.

Hörfrage (Song rückwärts raten): Frage mit `type: 'audio'` anlegen, dazu `clip:` (Name der Audiodatei
aus dem Ordner `musik` ohne Endung), optional `start:` (Sekunde) und `duration:` (Länge, höchstens 30).
Der Ausschnitt läuft während der Frage rückwärts in Schleife. Der Ordner `musik` ist derzeit leer
(keine Hintergrundmusik) – für eine Hörfrage die WAV-Datei dort ablegen. Unterstützt werden 16-Bit-WAV-Dateien.

## Gut zu wissen

- Der öffentliche Link wird über den kostenlosen Dienst *localhost.run* erstellt und **ändert sich bei jedem Start**.
  Der Dienst wechselt den Link auch während des Betriebs von Zeit zu Zeit (Host-Bildschirm und QR-Code
  zeigen immer den aktuellen) – starte den Server daher am besten kurz vor dem Quiz.
- Bei viel Betrieb bremst der Gratis-Dienst etwas (rund 1 Sekunde Verzögerung). Fürs Quiz reicht das;
  wer schnell antwortet, liegt trotzdem vorn.
- Spiele werden nur im Arbeitsspeicher gehalten; nach einem Neustart beginnt alles von vorn.
