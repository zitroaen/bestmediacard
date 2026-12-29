<img src="docs/icon.png" alt="" width="96" align="right">

# Best Media Card

[![Release](https://img.shields.io/github/v/release/zitroaen/bestmediacard)](https://github.com/zitroaen/bestmediacard/releases)
[![Validate](https://github.com/zitroaen/bestmediacard/actions/workflows/validate.yml/badge.svg)](https://github.com/zitroaen/bestmediacard/actions/workflows/validate.yml)

Ein kinderfreundlicher Player für Home Assistant: Hörbücher, Hörspiele und Lieder als große Bildkacheln, abgespielt über **Music Assistant** auf Sonos (oder jedem anderen Music-Assistant-Player). Er ist für ein Tablet an der Wand oder im Kinderzimmer gedacht, z. B. ein altes iPad.

- **Kinder-Karte:** nur Bilder, keine Texte, große Tasten, Schutz gegen Mehrfach-Tippen, nach einer gewissen Zeit ohne Bedienung zurück zur Startseite
- **Ordner:** manuell gepflegt oder **automatisch** aus einer Quelle (Spotify-Playlist, Künstler/Hörspielserie, Album, lokale Bibliothek)
- **Fortsetzen:** pro Ordner/Eintrag einstellbar (vererbt sich), z. B. Hörspiele an der letzten Stelle fortsetzen, Lieder immer von vorne
- **Player-Schalter:** Das Kind wählt in einem Schiebeschalter zwischen den Playern, die in der Karte konfiguriert sind. Auf Wunsch zieht die laufende Musik mit in den neuen Raum.
- **Lautstärke-Limit pro Player:** gilt nur für Bedienung über die Karte. Ist ein Player lauter eingestellt, wird er bei der nächsten Aktion auf der Karte (Start, Pause, Weiter, Lauter/Leiser) auf das Limit gesetzt. Was ihr in der Sonos-App oder am Gerät macht, bleibt unberührt.
- **Sperre per Schalter:** Steuerung über die Karte vorübergehend für einzelne Räume oder komplett sperren, z. B. wenn Besuch da ist. Als Schalter-Entitäten in Home Assistant, also auch fürs Dashboard und für Automationen.
- **Zeitsteuerung:** Ordner und einzelne Einträge (auch in automatischen Ordnern) zu festen Zeiten sperren: ausblenden oder ausgegraut mit Mond 🌙, Schloss 🔒 oder Sanduhr ⏳ anzeigen, optional die laufende Wiedergabe anhalten
- **Kategorien:** Kacheln nach eigenen Kategorien gruppieren, z. B. 🎧 Hörspiele und 🎵 Musik
- **Tageslimit:** Minuten pro Tag für Einträge, Ordner oder Kategorien, danach stoppt die Wiedergabe und der Inhalt ist bis Mitternacht gesperrt
- **Statistik:** Hörzeiten, zuletzt gehört und Lieblingstitel als Sensoren
- **Unterwegs hören:** Das Handy wird selbst zum Lautsprecher, z. B. im Auto
- **Ordner als Pop-up** mit Bilder-Pfad (Haus › Ordner › Unterordner) und großem Zurück-Pfeil, Tipp daneben schließt
- **Kapitel:** Leiste mit einem Segment pro Kapitel samt Fortschritt und „3/9“ am Cover, Tipp springt dorthin. Optional zusätzlich eine Liste mit Kapitelnamen.
- **Cover-Großansicht:** Tipp auf das Cover in der Player-Leiste zeigt es bildschirmfüllend
- **Titel und Künstler** unter den Kacheln und im Player, jeweils einzeln einschaltbar
- **Dark Mode:** folgt automatisch dem Hell-/Dunkelmodus des Betriebssystems
- **Responsiv:** sieht auf Handy, iPad und Desktop ordentlich aus
- **Eltern-Ansicht** in der Seitenleiste („Kinder-Player“, nur für Admins) für Ordner und Inhalte, mit Suche über Music Assistant

## Voraussetzungen

- Home Assistant 2025.1 oder neuer
- [Music Assistant](https://music-assistant.io/) mit der Home-Assistant-Integration `music_assistant`. Die Sonos-Lautsprecher und Spotify bzw. die lokale Bibliothek sind dort eingerichtet.

## Installation

1. HACS → ⋮ → *Benutzerdefinierte Repositories* → `https://github.com/zitroaen/bestmediacard`, Typ **Integration**
2. „Best Media Card“ installieren und Home Assistant neu starten
3. *Einstellungen → Geräte & Dienste → Integration hinzufügen → Best Media Card*

Die Karte wird automatisch geladen, du musst keine Dashboard-Ressource anlegen.

## Inhalte pflegen (Eltern-Ansicht)

Seitenleiste → **Kinder-Player**:

- **Hinzufügen:** Nach Serie, Album, Playlist oder Lied suchen und den Treffer antippen, oder einen Link einfügen (`https://open.spotify.com/…`, `spotify:album:…`, `library://album/12`). Name und Cover kommen automatisch, eigene Bilder gehen unter *Erweitert* über `/local/...`.
- **Automatische Ordner:** Serien und Playlists werden zu Ordnern, die sich selbst füllen:
  - *Künstler/Serie:* jede Folge (meist ein Album) wird eine Kachel, neue Folgen erscheinen von selbst
  - *Playlist:* jeder Titel wird eine Kachel. So pflegt ihr Lieder direkt in Spotify. Spotify-Playlists können keine ganzen Alben enthalten, für Hörspiele passt deshalb *Künstler/Serie* besser.
  - *Album:* wird zuerst eine einzelne Kachel. Mit *Auf der Karte → Ordner* wird jeder Titel eine Kachel.

  Einzelne Folgen blendet ihr unter *Inhalt* aus.
- **Sortieren und verschieben:** am Griff ⠿ ziehen, auch in einen anderen Ordner, oder *Liegt in* und die Pfeile verwenden
- **Kategorien:** anlegen, sortieren und dann bei Ordnern und Einträgen zuordnen. Ein Ordner gibt seine Kategorie an alles darin weiter.
- **Einstellungen:** Standard fürs Fortsetzen

Am Ende auf **Speichern** tippen. Nur Löschen wird nach der Rückfrage sofort gespeichert.

## Karte

Dashboard bearbeiten → *Karte hinzufügen* → **Best Media Card**. Alle Einstellungen der Karte gehen im grafischen Editor oder als YAML:

```yaml
type: custom:bestmediacard-card
players:                      # Auswahl im Schiebeschalter
  - entity: media_player.kinderzimmer
    name: Kinderzimmer        # optional, sonst Name aus HA
    emoji: "🦁"               # oder icon: mdi:teddy-bear, oder image: /local/kinder/zimmer.jpg
    max_volume: 30            # Prozent, nur für Bedienung über die Karte
  - entity: media_player.wohnzimmer
    emoji: "🐘"
    max_volume: 25
default_player: media_player.kinderzimmer
follow_music: true            # laufende Musik zieht beim Raumwechsel mit
volume_step: 5                # Prozent pro Tipp
tap_guard_ms: 700             # Schutz gegen Mehrfach-Tippen
idle_timeout: 120             # Sekunden bis zurück zur Startseite (0 = nie)
layout: full                  # full | kiosk (ohne HA-Kopfzeile) | auto
theme: auto                   # auto (folgt dem Betriebssystem) | light | dark | ha
show_player_names: true       # Namen im Player-Schalter
show_names: false             # Titel unter den Kacheln
show_tile_artist: false       # Künstler unter den Kacheln
show_shuffle: true            # Zufalls-Knopf, wenn Lieder nacheinander laufen
show_time_left: true          # Restzeit bei Tageslimit im Player und an Kacheln mit eigenem Limit
category_time: bar            # verbleibendes Limit oben in der Kategorie: bar (Balken + Minuten) | minutes | off
group_by_category: true       # Kacheln nach Kategorien gruppieren (falls welche angelegt sind)
show_now_playing: true        # Titel und Künstler im Player
show_chapter_bar: true        # Kapitel-Leiste mit Fortschritt, Tippen springt zum Kapitel
show_chapters: true           # Kapitel-Knopf (Liste mit Kapitelnamen)
tile_size: 220                # Kachelgröße: Mindestbreite in px (Spalten automatisch)
columns: 0                    # oder feste Anzahl Spalten (0 = automatisch)
button_size: 100              # Größe der Knöpfe in Prozent
switch_size: 100              # Größe des Player-Schalters oben in Prozent
animations: true              # Cover fliegen beim Öffnen/Schließen von Ordnern
spacing: 100                  # Abstände und Ränder in Prozent
cover_size: 100               # Größe des Covers in der Player-Leiste in Prozent
volume_dots: 6
local_player: "off"           # dieses Gerät als Lautsprecher anbieten: "off" | phone (nur Handys) | always
local_name: ""                # Name im Player-Schalter, leer = Dieses Gerät
local_emoji: "📱"
local_max_volume: 100         # Prozent, nur für Bedienung über die Karte
```

Alle Werte außer `players` sind optional. Die Karte merkt sich pro Gerät den zuletzt gewählten Player.

Am besten legst du ein eigenes Dashboard mit einer Ansicht vom Typ **Panel** an, die nur diese Karte enthält.

### Formate
Die Karte wählt ihr Layout selbst nach ihrer tatsächlichen Breite und Höhe, auch beim Drehen des Geräts: Player-Leiste unten (Tablet, Desktop), kompakte Leiste (Handy hoch, schmale Spalten, kleine Displays) oder Player rechts (Handy quer, flache Wanddisplays). Wer `tile_size` oder `columns` selbst setzt, bekommt genau diese Werte.

### Mehr Platz auf großen Bildschirmen
- Ansicht vom Typ **Panel** verwenden. In Masonry- oder Abschnitts-Ansichten bekommt die Karte nur eine schmale Spalte.
- `layout: kiosk` plus [kiosk-mode](https://github.com/NemesisRE/kiosk-mode), um HA-Kopfzeile und Seitenleiste auszublenden
- `switch_size`, `spacing`, `cover_size` und `button_size` verkleinern
- `columns` für eine feste Spaltenzahl, `tile_size` für größere oder kleinere Kacheln

## Unterwegs hören (dieses Gerät als Lautsprecher)

Karten-Editor → *Dieses Gerät (unterwegs hören)* → **Nur auf Handys anbieten**. Im Player-Schalter erscheint 📱. Antippen, Kachel wählen, die Musik kommt aus dem Handy und damit auch über Bluetooth aus dem Autoradio.

- **Voraussetzung:** Music Assistant 2.11 oder neuer. Unterwegs müsst ihr Home Assistant erreichen, z. B. über Nabu Casa. Music Assistant selbst muss nicht von außen erreichbar sein.
- **Internet nötig:** Die Musik wird gestreamt, nicht gespeichert. Bis zu 30 Sekunden sind vorausgeladen. Ist das Funkloch länger, pausiert die Wiedergabe und geht danach an derselben Stelle weiter (bis zu 15 Minuten lang von selbst).
- **Alles gilt wie zu Hause:** Tageslimit, Zeitsteuerung, Sperren, Fortsetzen, Kapitel und Statistik
- Mit `follow_music: true` zieht laufende Musik beim Antippen von 📱 aufs Handy um, und zu Hause wieder zurück.
- Die Musik läuft weiter, wenn ihr in Home Assistant eine andere Seite öffnet. Wird die App beendet, pausiert sie.
- Jedes Gerät erscheint beim ersten Mal als eigener Player in Music Assistant und Home Assistant, z. B. „iPhone (Robert)“, samt Schalter für die Sperre. Nicht mehr benötigte Geräte lassen sich dort löschen.

## Sperre (z. B. wenn Besuch da ist)

Die Integration legt unter dem Gerät **Kinder-Player** Schalter an:

- `switch.kinder_player_sperre_alle_raume`: sperrt die Karte in allen Räumen
- `switch.kinder_player_sperre_<raum>`: je einer pro Music-Assistant-Player, z. B. `switch.kinder_player_sperre_wohnzimmer`. Neue Player bekommen ihren Schalter automatisch.

**An = gesperrt.** In einem gesperrten Raum kann das Kind über die Karte nichts mehr starten, pausieren, überspringen oder lauter/leiser stellen:

- Im Player-Schalter trägt der Raum ein Schloss und lässt sich nicht mehr auswählen (er wackelt nur).
- Ist der gerade gewählte Raum gesperrt, werden Kacheln und Player-Leiste ausgegraut und ein großes Schloss erscheint. Das Kind kann in einen freien Raum wechseln.
- Musik zieht nie aus einem gesperrten Raum mit (`follow_music`) und auch nicht in einen hinein.
- Was gerade läuft, läuft weiter. Die Sonos-App und andere Steuerungen bleiben unberührt.
- Die Sperre wird auch auf dem Server durchgesetzt und bleibt über Neustarts erhalten.

Beispiel „nur Kinderzimmer frei“ als Skript, das ihr aufs Dashboard legen könnt:

```yaml
script:
  kinder_player_besuch:
    alias: Kinder-Player – Besuch da
    sequence:
      - action: switch.turn_on
        target:
          entity_id:
            - switch.kinder_player_sperre_wohnzimmer
            - switch.kinder_player_sperre_kuche
      - action: switch.turn_off
        target:
          entity_id: switch.kinder_player_sperre_kinderzimmer
```

Fürs Dashboard reichen Kacheln mit den Schaltern:

```yaml
type: grid
cards:
  - type: tile
    entity: switch.kinder_player_sperre_alle_raume
  - type: tile
    entity: switch.kinder_player_sperre_wohnzimmer
  - type: tile
    entity: switch.kinder_player_sperre_kinderzimmer
```

Die Entitäts-IDs hängen von den Namen eurer Player ab. Ihr findet sie unter *Einstellungen → Geräte & Dienste → Best Media Card → Kinder-Player*. Schalter für Player, die ihr nicht braucht, könnt ihr dort deaktivieren.

## Statistik

Unter dem Gerät **Kinder-Player** gibt es diese Sensoren:

| Sensor | Inhalt |
| --- | --- |
| Hörzeit heute | Minuten, beginnt um Mitternacht bei 0 |
| Hörzeit heute *Kategorie* | je Kategorie einer |
| Hörzeit heute *Raum* | je Raum einer, sobald dort zum ersten Mal etwas über die Karte lief |
| Hörzeit letzte 7 Tage | Summe, einzelne Tage im Attribut `days` |
| Hörzeit insgesamt | alles seit Einführung der Statistik, je Kategorie im Attribut `categories` |
| Gestartet heute | Anzahl |
| Zuletzt gehört | Titel, dazu Kategorie, Raum und Uhrzeit als Attribute |
| Lieblingstitel | meiste Hörzeit in 30 Tagen, Top 10 im Attribut `top` |

Gezählt wird nur, was über die Karte gestartet wurde, und nur solange es spielt. Startet ihr in der Sonos-App etwas anderes, zählt das nicht. Wochen- und Monatsverläufe baut Home Assistant aus „Hörzeit heute“ selbst (Statistik-Diagramm, Typ *Änderung*). Nach 90 Tagen löscht die Integration ihre Tagesdaten.

## Weiterspielen und Zufall

In der Eltern-Ansicht unter *Weiterspielen*, für Ordner, Einträge und (über *Anpassen*) einzelne Kacheln:

- **Danach nichts mehr spielen** (Standard) oder **Danach den Rest weiterspielen**: Tippt das Kind ein Lied an, laufen danach die übrigen Kacheln des Ordners oder der Playlist. Höchstens 300 Lieder bzw. 15 Alben.
- **Reihenfolge:** Das Kind entscheidet mit dem Zufalls-Knopf 🔀 (Standard bei Liedern), immer der Reihe nach (Standard bei Hörbüchern) oder immer zufällig. Bei Alben werden ganze Folgen gemischt, nie die Kapitel.

## Kategorien sperren

Für jede Kategorie gibt es unter dem Gerät **Kinder-Player** den Schalter „Sperre Kategorie …“, z. B. `switch.kinder_player_sperre_kategorie_horspiele`. An = gesperrt:

- Alle Kacheln der Kategorie tragen ein 🔒 und lassen sich in keinem Raum starten. Andere Kategorien bleiben frei.
- Was gerade daraus spielt, wird angehalten (in der Eltern-Ansicht unter *Einstellungen* abschaltbar).
- Entsperren hebt nur diesen Schalter auf. Ein erreichtes Tageslimit oder eine Zeitsteuerung gilt weiter.
- Ein Ordner bleibt offen, wenn darin auch andere Kategorien liegen.

```yaml
# abends keine Hörspiele mehr starten
triggers:
  - trigger: time
    at: "19:30:00"
actions:
  - action: switch.turn_on
    target:
      entity_id: switch.kinder_player_sperre_kategorie_horspiele
```

## Tageslimit

In der Eltern-Ansicht lässt sich bei Einträgen, Ordnern, einzelnen Titeln automatischer Ordner und Kategorien ein Limit in Minuten pro Tag eintragen. Ist es aufgebraucht:

- pausiert die laufende Wiedergabe sofort,
- sind die Kacheln bis Mitternacht mit ⏳ gesperrt, und die Karte setzt den Inhalt nicht mehr fort.

Gelten mehrere Limits, zählt das zuerst erreichte. Gezählt wird über alle Räume zusammen. Ein Ordner bleibt offen, wenn darin auch Einträge einer anderen Kategorie liegen. In der Sonos-App könnt ihr trotzdem weiterhören. Unter *Einstellungen* lässt sich festlegen, dass das laufende Kapitel oder die ganze Folge noch zu Ende spielen darf. Bei Kategorien mit Limit zeigt der Sensor „Hörzeit heute *Kategorie*“ `limit` und `remaining` als Attribute.

## Aktionen und Ereignisse

```yaml
# Kachel starten (Name, Pfad oder Ordner; ein Ordner startet die erste verfügbare Kachel)
action: bestmediacard.play
data:
  entity_id: media_player.kinderzimmer
  content: Hörspiele/Conni
  shuffle: true          # zufällige Kachel aus dem Ordner
  max_volume: 25         # optional, in Prozent
  ignore_locks: false    # true = auch bei Sperre oder erreichtem Limit
```

```yaml
# heute 15 Minuten mehr, für eine Kategorie, einen Inhalt (content) oder alles
action: bestmediacard.extend_limit
data:
  minutes: 15
  category: Hörspiele
```

Die Event-Entität „Wiedergabe“ unter dem Gerät *Kinder-Player* meldet `started`, `limit_reached` und `stopped`, mit `content`, `category`, `room` und `media_player` als Attributen. Dieselben Meldungen gibt es als Ereignisse `bestmediacard_started`, `bestmediacard_limit_reached` und `bestmediacard_stopped`:

```yaml
triggers:
  - trigger: event
    event_type: bestmediacard_limit_reached
actions:
  - action: notify.notify
    data:
      message: "{{ trigger.event.data.content }}: Zeit für heute ist um"
```

## iPad als Kinder-Gerät einrichten

1. In HA einen eigenen **Nicht-Admin-Benutzer** anlegen (z. B. „Kinder-iPad“). Die Karte funktioniert ohne Admin-Rechte, die Eltern-Ansicht nicht.
2. Die **Home Assistant Companion App** installieren, mit diesem Benutzer anmelden und das Kinder-Dashboard als Standard setzen.
3. iPad: *Bildschirmsperre → Automatische Sperre: Nie*, das Gerät dauerhaft am Strom lassen.
4. *Bedienungshilfen → Geführter Zugriff* aktivieren und in der App dreimal die Seitentaste drücken. Dann kann das Kind die App nicht verlassen.
5. Optional: Kopfzeile und Seitenleiste mit [kiosk-mode](https://github.com/NemesisRE/kiosk-mode) ausblenden.

## Hinweise

- Cover-Bilder werden über Home Assistant ausgeliefert (signierte URLs). Sie laden deshalb auch über HTTPS bzw. Nabu Casa ohne Mixed-Content-Probleme.
- Konfiguration, Fortsetzen-Positionen, Sperren und Statistik liegen in `.storage/bestmediacard.*`.
- Wenn das Kind über euer Spotify-Konto hört, landet das in euren Empfehlungen. Ein eigenes Konto im Family-Abo verhindert das.

## Versionen

Neue Versionen erscheinen als [GitHub-Releases](https://github.com/zitroaen/bestmediacard/releases), HACS zeigt sie als Update an. Was sich geändert hat, steht im [CHANGELOG](CHANGELOG.md).

Die Wiedergabe auf dem Handy nutzt [sendspin-js](https://github.com/Sendspin/sendspin-js) (Apache 2.0), gebündelt mit `scripts/sendspin`.

Für Maintainer: Version in `manifest.json`, `const.py` und `bestmediacard-card.js` hochziehen und einen Abschnitt im CHANGELOG ergänzen. Nach dem Push auf `main` erstellt der Release-Workflow Tag und Release automatisch.
