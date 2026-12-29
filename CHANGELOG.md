# Changelog

## [0.23.0] - 2026-12-29

### Neu
- **Unterwegs hören, z. B. im Auto:** Das Handy selbst wird zum Lautsprecher. Einschalten im Karten-Editor unter *Dieses Gerät* (`local_player`), wahlweise nur auf Handys oder auf allen Geräten. Im Player-Schalter erscheint dann 📱.
- Funktioniert überall, wo ihr Home Assistant erreicht, auch über Nabu Casa. Tageslimit, Sperren, Fortsetzen, Kapitel und Statistik gelten wie in jedem Raum. Mit `follow_music` nimmt das Handy die laufende Musik aus dem Kinderzimmer mit.
- Funklöcher überbrückt das Gerät bis zu 30 Sekunden. Danach pausiert die Wiedergabe und geht an derselben Stelle weiter, sobald wieder Netz da ist.
- Titel und Tasten auf dem Sperrbildschirm und am Lenkrad

### Behoben
- **Nichts anderes nach dem Ende** wirkte mit aktuellem Music Assistant nicht mehr: Nach dem letzten Kapitel liefen wieder ähnliche Titel.

## [0.22.0] - 2026-12-24

### Neu
- **Kategorien per Schalter sperren:** Für jede Kategorie gibt es die Entität „Sperre Kategorie …“ (an = gesperrt). Alle Kacheln der Kategorie tragen dann auf jeder Karte ein Schloss und lassen sich nicht starten, in allen Räumen. Der Schalter bleibt über Neustarts erhalten und folgt Umbenennungen.
- Laufende Wiedergabe aus der Kategorie wird beim Sperren angehalten. In den Einstellungen der Eltern-Ansicht abschaltbar.

## [0.21.0] - 2026-12-24

### Neu
- **Weiterspielen:** Für Ordner, Einträge und einzelne Kacheln automatischer Ordner lässt sich wählen, was nach dem Ende passiert: nichts mehr (Standard, wie bisher) oder der Rest des Ordners bzw. der Playlist. Gespielt werden erst die folgenden Kacheln, dann die davor. Gesperrte und ausgeblendete werden übersprungen, bei eigenen Ordnern zählt nur dieselbe Kategorie.
- **Zufalls-Knopf für Kinder** im Player und oben im geöffneten Ordner, wenn Lieder nacheinander laufen oder eine ganze Playlist spielt. Das angetippte Lied kommt immer zuerst, die Wahl merkt sich der Player. Alternativ legt ihr „Immer der Reihe nach“ oder „Immer zufällig“ fest. Abschaltbar mit `show_shuffle: false`.
- Kapitel eines Hörbuchs bleiben immer in der richtigen Reihenfolge, auch wenn vorher Lieder gemischt wurden.
- Beim Weiterspielen wandern Markierung, Hörzeit, Tageslimit und „Zuletzt gehört“ zur laufenden Kachel mit.

### Behoben
- In schmalen Kategorien verdrängte der Balken fürs Tageslimit den Namen, und die Minuten liefen über den Rand. Jetzt hat der Name Vorrang.

## [0.20.0] - 2026-12-23

### Neu
- **Verbleibendes Limit oben in der Kategorie:** Kategorien mit Tageslimit zeigen in ihrer Überschrift einen Balken und die verbleibenden Minuten, auch „0 Min.“, wenn die Zeit um ist. In einem geöffneten Ordner steht die Anzeige oben neben dem Pfad.
- Eigene Einstellung im Karten-Editor (*Anzeige*) bzw. `category_time`: `bar` (Balken und Minuten, Standard), `minutes` (nur Minuten) oder `off`. Unabhängig vom Balken im Player (`show_time_left`). Wer dort bisher alles abgeschaltet hatte, sieht auch hier nichts.
- Gibt es auf der Startseite nur eine Kategorie und hat sie ein Limit, bekommt sie jetzt trotzdem eine Überschrift mit der Anzeige.

## [0.19.0] - 2026-12-23

### Neu
- **Restzeit für Kinder:** Läuft etwas mit Tageslimit, zeigt der Player einen Balken mit ⏳, der von Grün nach Rot leer läuft. Kategorien und Kacheln mit Limit zeigen die verbleibenden Minuten. Abschaltbar mit `show_time_left: false`.
- **Folge zu Ende hören:** In den Einstellungen der Eltern-Ansicht wählbar, was beim Erreichen des Tageslimits passiert: sofort stoppen (Standard), laufendes Kapitel oder ganze Folge zu Ende spielen, höchstens eine einstellbare Zeit länger.
- **Kategorien als farbige Flächen:** Jede Kategorie umschließt ihre Kacheln mit einer eigenen Farbe, die Überschrift bleibt beim Scrollen stehen. Die Farbe ist im Tab „Kategorien“ wählbar.
- **Nichts anderes nach dem Ende:** Music Assistant hängt mit „Don't stop the music“ nach dem letzten Kapitel ähnliche Titel an. Für alles, was über die Karte startet, wird das abgeschaltet und wieder eingeschaltet, sobald ihr auf dem Player etwas anderes hört. In den Einstellungen abschaltbar.
- **Aktionen:** `bestmediacard.play` startet eine Kachel, `bestmediacard.extend_limit` gibt heute mehr Zeit
- **Ereignisse:** Event-Entität „Wiedergabe“ sowie `bestmediacard_started`, `bestmediacard_limit_reached` und `bestmediacard_stopped`
- **Mehrfachauswahl** in der Eltern-Ansicht: Kategorie setzen, verschieben, aus- und einblenden, löschen

### Behoben
- **iPhone:** Knöpfe lagen hinter Batterieanzeige und Querbalken. Home Assistant hält seit 2026.8 selbst Abstand, zusammen mit unserem wurde die Eltern-Ansicht zu hoch. Die Karte misst jetzt ihre Höhe und endet über dem Querbalken.
- **Animationen:** Fliegende Cover bleiben innerhalb des Ordnerbereichs, statt über Player und Kopfzeile zu liegen. Ihre Reihenfolge übereinander bleibt gleich, und sie landen genau auf dem Stapel. Beim Zurückgehen in einen Ordner ist dessen Inhalt sofort da.
- Hörzeiten wurden während längerer Wiedergabe erst beim Pausieren gespeichert
- Das optionale regelmäßige Prüfen von Playlists lief mit neueren Home-Assistant-Versionen nicht

## [0.18.0] - 2026-12-23

### Neu
- **Karte für alle Formate:** Das Layout richtet sich jetzt nach Breite und Höhe statt nur nach der Breite.
  - Schmal (Handy hoch, schmale Dashboard-Spalte, kleine quadratische Displays): kleines Cover neben dem Titel, alle Knöpfe in einer Reihe.
  - Flach und breit (Handy quer, kleine Wanddisplays): Player als Spalte rechts, die Kacheln bekommen die volle Höhe.
  - Bei der Standard-Kachelgröße passt sich die Spaltenzahl an, sodass möglichst ganze Kacheln zu sehen sind. Ein eigener Wert für `tile_size` oder `columns` gilt weiterhin genau so.
  - Kleine Kategorien teilen sich auf breiten Bildschirmen eine Zeile.
  - Reicht der Platz im Player-Schalter nicht, behält nur der gewählte Raum seinen Namen.
- **Neue Eltern-Ansicht:**
  - Am Handy sind Liste und Bearbeiten getrennte Ansichten, die Kopfzeile ist flacher.
  - „+ Hinzufügen“ startet mit der Suche: Ein Tipp auf den Treffer übernimmt Name, Cover und Typ. Links lassen sich in dasselbe Feld einfügen. Serien und Playlists werden zu Ordnern, die sich selbst füllen.
  - Bei Playlists, Alben und Serien lässt sich umschalten: eine Kachel oder ein Ordner mit einzelnen Kacheln.
  - Cover in der Liste, Ordner zum Zuklappen
  - Verschieben und sortieren durch Ziehen am Griff oder über „Liegt in“
  - Tageslimit, Zeitsteuerung, Fortsetzen und Erweitertes sind eingeklappt und zeigen ihren aktuellen Wert.
  - Nicht gespeicherte Änderungen bleiben erhalten, wenn man die Seite innerhalb von Home Assistant verlässt.

## [0.17.0] - 2026-12-23

### Neu
- **Kategorien:** Im neuen Tab „Kategorien“ der Eltern-Ansicht legst du Kategorien mit Emoji und Reihenfolge an, z. B. 🎧 Hörspiele und 🎵 Musik. Ordner geben ihre Kategorie an alles darin weiter, Einträge (auch in automatischen Ordnern) können eine eigene haben.
  - Die Karte zeigt die Kacheln nach Kategorien gruppiert. Abschaltbar mit `group_by_category: false`. Ohne Kategorien ändert sich nichts.
  - Die Liste in der Eltern-Ansicht lässt sich nach Ordnern oder nach Kategorien anzeigen.
- **Tageslimit:** Für Einträge, Ordner und Kategorien lässt sich festlegen, wie viele Minuten pro Tag gehört werden darf. Danach stoppt die Wiedergabe und der Inhalt ist bis Mitternacht mit ⏳ gesperrt.
- **Statistik als Sensoren:** Hörzeit heute (gesamt, pro Kategorie, pro Raum), Hörzeit der letzten 7 Tage, Hörzeit insgesamt, Anzahl Starts heute, zuletzt gehört und Lieblingstitel der letzten 30 Tage mit Top 10. Gezählt wird nur, was über die Karte gestartet wurde und wirklich spielt.
- Beim ausgewählten Eintrag steht ein 🗑 direkt in der Liste

### Behoben
- **Löschen in der Eltern-Ansicht:** Wurde direkt vorher ein Feld geändert, ging der Tipp auf „Löschen“ (oder einen anderen Knopf) verloren. Außerdem kommt die Rückfrage jetzt als eigenes Fenster statt über den Browser, der sie stillschweigend unterdrücken kann.
- Löschen wird sofort gespeichert. Bisher war der Eintrag ohne „Speichern“ beim nächsten Öffnen wieder da.
- „Speichern“ ist schon beim Tippen aktiv, nicht erst nach dem Verlassen des Feldes

## [0.16.0] - 2026-12-12

### Neu
- **Sperre per Schalter:** Die Steuerung über die Karte lässt sich vorübergehend für einzelne Räume oder für alle sperren, z. B. wenn Besuch da ist und das Kind nicht die Musik für alle ändern soll.
  - Neue Schalter-Entitäten unter dem Gerät „Kinder-Player“: „Sperre alle Räume“ und „Sperre <Raum>“ für jeden Music-Assistant-Player. An = gesperrt. Neue Player bekommen ihren Schalter automatisch.
  - Gesperrte Räume tragen im Player-Schalter ein Schloss und lassen sich nicht auswählen. Ist der gewählte Raum gesperrt, sind Kacheln und Player-Leiste ausgegraut und ein großes Schloss erscheint, Tippen lässt es nur wackeln.
  - Musik zieht nicht aus einem gesperrten Raum mit und nicht in einen hinein. Laufende Wiedergabe läuft weiter.
  - Die Sperre wird auch auf dem Server durchgesetzt, gilt sofort auf allen Karten und bleibt über Neustarts erhalten.
- Neuer Test für die Sperre in der Pipeline

## [0.15.0] - 2026-12-05

### Performance
- **Cover werden nicht mehr ständig neu geladen:** Bild-Adressen wurden bei jedem Laden neu signiert und änderten sich deshalb jedes Mal. Dadurch lud jedes Gerät bei jedem Öffnen eines Ordners alle Cover erneut über Home Assistant. Die Adressen bleiben jetzt mehrere Tage gleich und werden mit langem Browser-Cache ausgeliefert (7 Tage, `immutable`).
- **Bild-Proxy:** Gleichzeitige Anfragen für dasselbe Cover lösen nur noch einen Abruf bei Music Assistant aus. Der Zwischenspeicher in Home Assistant ist nach Größe begrenzt (24 MB) statt nach Anzahl.
- **Weniger Anfragen an Music Assistant:**
  - Aufgelöste Einträge werden 12 Stunden statt 10 Minuten gemerkt.
  - Speichern in der Eltern-Ansicht verwirft die Zwischenspeicher nicht mehr.
  - Bei leerem Speicher laufen höchstens 4 Anfragen gleichzeitig.
- **Music-Assistant-Ereignisse:** Unpassende Ereignisse (z. B. Tausende bei einer Bibliotheks-Synchronisierung) werden sofort verworfen. Mehrere Meldungen zur selben Playlist lösen nur einen Abruf aus.
- **Weniger Schreibzugriffe:** Fortsetzen-Positionen werden höchstens einmal pro Minute und nur bei echter Änderung (≥ 10 s) gespeichert, bei Pause sofort.
- **Keine Leerlauf-Timer:** Die Positionsverfolgung läuft nur, solange ein Hörbuch mit Fortsetzen spielt.
- **Karte:**
  - Reagiert nur noch auf Statusänderungen der eigenen Player statt auf jede Änderung im Haus (gemessen 6,5 → 1,3 µs pro Änderung).
  - Die Kapitel-Leiste tickt nur noch während der Wiedergabe und solange die Seite sichtbar ist.
  - Die Kapitel-Liste wird nur noch beim Wechsel des Albums bzw. der Playlist geladen statt bei jedem Titel (gemessen: 9 → 1 Anfrage pro Album).
  - Bilder werden asynchron dekodiert.
  - Beim Aufwecken wird nur neu geladen, wenn die Seite länger als 30 s verborgen war.
- Karten- und Panel-Dateien werden mit langem Browser-Cache ausgeliefert (die Adresse enthält die Version).
- Neue Tests für Bild-Proxy und stabile Bild-Adressen in der Pipeline

## [0.14.0] - 2026-12-05

### Geändert
- **Prüfen nur bei Bedarf:** Automatische Ordner werden nur noch beim Öffnen auf Änderungen geprüft. Die Karte zeigt sofort die bekannten Inhalte und ergänzt Neues im Hintergrund. Die Ordner-Stapel auf der Startseite lösen keine Abfragen mehr aus.
- Regelmäßiges Abfragen ist jetzt optional und standardmäßig aus (`playlist_refresh_seconds` und `refresh_minutes` = 0). Bisherige Standardwerte (60 s / 30 min) werden einmalig auf „aus“ gesetzt, selbst gewählte Werte bleiben erhalten.
- Unverändert: Aktualisierungen in Music Assistant und Speichern in der Eltern-Ansicht kommen sofort auf den Karten an.

## [0.13.0] - 2026-12-05

### Geändert
- **Neue Lieder in Playlists erscheinen in unter einer Minute:**
  - Playlists werden jede Minute auf Änderungen geprüft (`playlist_refresh_seconds`, Standard 60, mindestens 30). Künstler und Alben bleiben bei 30 Minuten.
  - Wird eine Playlist in Music Assistant aktualisiert, übernimmt die Integration das sofort über die Ereignisse von Music Assistant.
  - Beim Öffnen eines Ordners wird die bekannte Liste sofort gezeigt und im Hintergrund geprüft, ob es Neues gibt („stale-while-revalidate“). Änderungen erscheinen dann ohne erneutes Tippen.
  - Die Karte lädt neu, wenn das iPad aufwacht oder die App wieder in den Vordergrund kommt.
- Änderungen an Namen und Covern innerhalb einer Quelle werden jetzt ebenfalls erkannt, nicht nur neue oder entfernte Einträge

### Behoben
- Der Zwischenspeicher der Integration lieferte eine Playlist bis zum nächsten 30-Minuten-Abruf unverändert aus, selbst wenn sie in Music Assistant bereits aktualisiert war

## [0.12.0] - 2026-11-29

### Neu
- **Dark Mode:** Die Karte hat eine eigene helle und dunkle Farbpalette und folgt standardmäßig automatisch dem Hell-/Dunkelmodus des Betriebssystems (z. B. iPadOS „Automatisch“). Das gilt auch für Ordner-Fenster, Cover-Großansicht, Kapitel und Animationen.
- `theme`: `auto` (Standard, folgt dem Betriebssystem), `light`, `dark` oder `ha` (Farben des Home-Assistant-Designs wie bisher). Einstellbar im Karten-Editor unter *Anzeige → Farbschema*.

## [0.11.0] - 2026-11-29

### Neu
- **Zeitsteuerung** für Ordner und Einträge (Eltern-Ansicht → Eintrag → „⏰ Zeitsteuerung“): beliebig viele Sperrzeiten mit Wochentagen und Uhrzeit, auch über Mitternacht (z. B. 19:00–07:00). Die Sperre eines Ordners gilt für alles darin.
- **Einzelne Einträge automatischer Ordner anpassen:** In der Vorschau hat jede Folge „Anpassen“. Damit lassen sich eigener Name, eigenes Bild und eine eigene Zeitsteuerung festlegen.
- **Zwei Darstellungen während der Sperrzeit:**
  - *Ganz ausblenden*
  - *Sichtbar, aber gesperrt:* Die Kachel wird ausgegraut und trägt ein großes Symbol, entweder 🌙 Mond („schläft gerade“, nach dem Vorbild von Ok-to-wake-Uhren), 🔒 Schloss oder ⏳ Sanduhr. Beim Antippen wackelt die Kachel, beim Mond steigen „Zzz“ auf, die Sanduhr dreht sich. Es wird nichts abgespielt.
- Optional: **laufende Wiedergabe anhalten**, sobald die Sperre beginnt
- Karten aktualisieren sich genau zu Beginn und Ende jeder Sperrzeit. Ein offener Ordner, der gesperrt wird, schließt sich.
- Die Sperre wird auch auf dem Server durchgesetzt. Gesperrte Inhalte lassen sich nicht abspielen, auch nicht über eine veraltete Karte.
- Eltern-Ansicht zeigt „gerade gesperrt/verfügbar“, Baum und Vorschau markieren zeitgesteuerte Einträge mit ⏰ bzw. 🌙

## [0.10.2] - 2026-11-27

### Behoben
- Spotify-Links wurden als `spotify://…` an Music Assistant gegeben. Music Assistant erwartet aber die **Provider-Instanz** (z. B. `spotify--2crbKRza://playlist/…`). Die Integration ermittelt jetzt die laufende Spotify-Instanz und setzt sie ein. Auch MA-URIs mit Instanz funktionieren direkt.
- Ältere Music-Assistant-Clients ohne `force_refresh` beim Playlist-Abruf werden unterstützt
- Leere Quellen und Fehler werden mit Item-ID und Provider ins Log geschrieben

### Geändert
- Eltern-Ansicht: Wird in einen automatischen Ordner ein Playlist-, Künstler- oder Album-Link eingefügt, wird die passende Quelle automatisch gewählt

## [0.10.1] - 2026-11-27

### Behoben
- Integration ließ sich nicht laden (`NameError: name 'URI' is not defined`)
- Neue Import-Prüfung in der GitHub-Pipeline, damit solche Fehler vor einem Release auffallen

## [0.10.0] - 2026-11-27

### Neu
- **Karten aktualisieren sich live:** Nach dem Speichern in der Eltern-Ansicht laden alle offenen Karten ihre Inhalte sofort neu, ohne Seite neu zu laden.
- **Regelmäßiger Abgleich mit Spotify & Co.:** Playlists, Künstler und Alben in automatischen Ordnern werden alle 30 Minuten neu abgerufen (Playlists ohne Cache). Hat sich etwas geändert, aktualisieren sich die Karten. Das Intervall stellst du in der Eltern-Ansicht unter *Einstellungen* ein (0 = aus), dort gibt es auch „Jetzt neu abrufen“.

### Behoben
- **Spotify-Links mit Zusätzen** (`?si=…&utm_source=…`, `/intl-de/`, `spotify:user:…:playlist:…`) wurden nicht aufgelöst, der Ordner blieb leer. Links werden jetzt beim Speichern in saubere URIs umgewandelt (`spotify://playlist/ID`), beim Auflösen werden notfalls alternative Schreibweisen probiert. Bereits gespeicherte Links werden automatisch bereinigt.
- Abspielen nutzt jetzt das aufgelöste Medium statt des rohen Links

## [0.9.0] - 2026-11-27

### Neu
- **Kapitel-Leiste** in der Player-Leiste: ein Segment pro Kapitel (Breite nach Länge). Gehörte Kapitel sind gefüllt, das aktuelle füllt sich live, ein Tipp springt zum Kapitel. Die Tippfläche ist größer als die sichtbare Leiste. Ab 30 Kapiteln werden die Segmente gleich breit. Bei einzelnen Titeln wird die Leiste zur normalen Fortschrittsanzeige.
- Abzeichen „3/9“ auf dem Cover zeigt das aktuelle Kapitel
- `show_chapter_bar: false` schaltet die Leiste ab. Die Kapitel-Liste (`show_chapters`) bleibt als Option für Eltern erhalten.

## [0.8.0] - 2026-11-27

### Neu
- **Ordner-Animation:** Beim Öffnen fliegen die Cover vom Stapel nacheinander und leicht verdreht an ihre Plätze im Ordner-Fenster, das Fenster blendet dabei ein. Beim Schließen wird das Fenster durchsichtig, und die Cover fliegen zurück auf ihren Stapel auf der Startseite. Bei Unterordnern fliegen sie auf den Stapel des Unterordners. Während der Animation werden Tipps ignoriert.
- `animations: false` schaltet die Animationen ab. Ist auf dem Gerät „Bewegung reduzieren“ aktiv, sind sie automatisch aus.

## [0.7.0] - 2026-11-27

### Geändert
- **Geschlossene Ordner als Cover-Stapel:** Ordner-Kacheln zeigen die Cover der ersten Inhalte als kleinen, leicht verdrehten Stapel. Oben liegt das Ordnerbild, falls gesetzt, sonst das erste Cover. Jeder Ordner hat seine eigene, gleichbleibende Verdrehung, beim Antippen fächert der Stapel leicht auf. Das gilt für manuelle und automatische Ordner.

## [0.6.0] - 2026-11-27

### Neu
- `switch_size`: Größe des Player-Schalters oben (50–150 %)
- `spacing`: Abstände und Ränder der ganzen Karte (25–150 %)
- Das Ordner-Fenster nutzt jetzt den ganzen Platz über der Player-Leiste und deckt dabei auch den Player-Schalter ab
- Ladeanzeige auf der angetippten Kachel, bis die Wiedergabe läuft

### Behoben
- Mehrfaches Antippen einer Kachel startete die Folge mehrfach neu. Die Karte nimmt jetzt keine weiteren Tipps an, bis die Wiedergabe läuft. Der Server ignoriert zusätzlich Wiederholungen derselben Kachel für einige Sekunden und spielt bei schnellem Wechsel nur die zuletzt gewählte.
- Lange Titel und Künstlernamen überlappten benachbarte Kacheln. Sie werden jetzt sauber abgeschnitten.

## [0.5.0] - 2026-11-27

### Neu
- **Ordner als Pop-up:** Ordner öffnen sich als Fenster über der gedimmten Startseite. Ein Tipp daneben schließt sie, Player-Schalter und Player-Leiste bleiben bedienbar.
- **Ordner-Kopfzeile mit Bilder-Pfad:** großer Zurück-Pfeil und eine Kette aus Mini-Covers (Haus › Ordner › Unterordner), jedes Bild antippbar. Fenster und Kopfzeile sind in der Farbe des Ordner-Covers getönt.
- **Kapitel:** Knopf in der Player-Leiste zeigt die Titel des laufenden Albums bzw. Hörbuchs (aktuelles hervorgehoben). Ein Tipp springt dorthin. Abschaltbar mit `show_chapters: false`.

## [0.4.0] - 2026-11-27

### Neu
- **Cover-Großansicht:** Ein Tipp auf das Cover in der Player-Leiste zeigt es bildschirmfüllend (mit Titel und Künstler, falls eingeschaltet). Ein Tipp daneben schließt die Ansicht.
- **Größen einstellbar:** `button_size` (Knöpfe, 50–200 %) und `cover_size` (Cover in der Player-Leiste, 50–250 %)

### Geändert
- Player-Leiste neu aufgeteilt: großes Cover links als Hauptinformation, rechts Titel/Künstler und darunter die Knöpfe
- In Ordnern gibt es jetzt immer einen Zurück-Pfeil, das Haus erscheint zusätzlich ab der zweiten Ebene

### Behoben
- Titel, Künstler und Cover verschwanden beim Pausieren. Sie bleiben jetzt stehen, bis etwas anderes läuft.

## [0.3.0] - 2026-11-27

### Neu
- **Musik wandert mit:** Wird im Player-Schalter ein anderer Raum gewählt, zieht die laufende Wiedergabe auf Wunsch mit (Warteschlange und Position über Music Assistant). Der Ziel-Player wird dabei vorher auf seine Maximallautstärke begrenzt. Einstellbar mit `follow_music: true`.
- **Feste Spaltenzahl** (`columns`) als Alternative zur Kachelgröße. `tile_size` (Mindestbreite in px) bestimmt die Spalten weiterhin automatisch, wenn `columns` 0 ist.

## [0.2.0] - 2026-11-27

### Neu
- **Player-Schalter:** Alle in der Karte konfigurierten Player stehen dem Kind in einem Schiebeschalter (wie der Betriebsmodus-Schalter in Best Thermostat) zur Auswahl, wahlweise mit Emoji, Icon oder Bild und Namen
- **Alle Karten-Einstellungen in der Karte** (YAML oder grafischer Editor): Player mit Maximallautstärke, Vorauswahl, Lautstärke-Schritt, Tipp-Schutz, Rückkehr zur Startseite, Anzeige-Optionen. Jedes Gerät kann eigene Einstellungen haben.
- Titel und Künstler einblendbar, jeweils einzeln einstellbar: unter den Kacheln und im Player (was gerade läuft)
- Eigenes Icon (wird ab Home Assistant 2026.3 direkt aus der Integration angezeigt)
- Automatische Releases: Sobald sich die Version auf `main` ändert, wird ein GitHub-Release erstellt, das HACS als Update anbietet

### Geändert
- Karte komplett responsiv: Größen skalieren mit der Kartenbreite. Auf dem Handy mindestens zwei Kachelspalten, die Player-Leiste bricht in Zeilen um, statt über den Rand zu laufen.
- Ordner-Stapel und Auswahlrahmen überarbeitet, sie überlappen keine anderen Kacheln mehr
- Die Eltern-Ansicht enthält nur noch Inhalte und das Standard-Verhalten beim Fortsetzen. Lautsprecher und Anzeige-Einstellungen sind in die Karte gewandert.

## [0.1.0] - 2026-11-27

### Neu
- Erste Version: Kinder-Karte, Eltern-Ansicht, Music-Assistant-Anbindung, automatische Ordner, Fortsetzen, Lautstärke-Limit pro Lautsprecher, alles per UI konfigurierbar
