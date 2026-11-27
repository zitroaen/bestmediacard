<img src="docs/icon.png" alt="" width="96" align="right">

# Best Media Card

[![Release](https://img.shields.io/github/v/release/zitroaen/bestmediacard)](https://github.com/zitroaen/bestmediacard/releases)
[![Validate](https://github.com/zitroaen/bestmediacard/actions/workflows/validate.yml/badge.svg)](https://github.com/zitroaen/bestmediacard/actions/workflows/validate.yml)

Ein kinderfreundlicher Player für Home Assistant: Hörbücher, Hörspiele und Lieder als große Bildkacheln, abgespielt über **Music Assistant** auf Sonos (oder jedem anderen Music-Assistant-Player). Er ist für ein Tablet an der Wand oder im Kinderzimmer gedacht, z. B. ein altes iPad.

- **Kinder-Karte:** nur Bilder, keine Texte, große Tasten, Schutz gegen Mehrfach-Tippen, nach einer gewissen Zeit ohne Bedienung zurück zur Startseite
- **Ordner:** manuell gepflegt oder **automatisch** aus einer Quelle (Spotify-Playlist, Künstler/Hörspielserie, Album, lokale Bibliothek)
- **Fortsetzen:** pro Ordner/Eintrag einstellbar (vererbt sich), z. B. Hörspiele an der letzten Stelle fortsetzen, Lieder immer von vorne
- **Lautsprecher-Freigabe:** nur ausgewählte Player sind für das Kind sichtbar
- **Lautstärke-Limit pro Lautsprecher:** gilt nur für Bedienung über die Karte. Ist ein Lautsprecher lauter eingestellt, wird er bei der nächsten Aktion auf der Karte (Start, Pause, Weiter, Lauter/Leiser) auf das Limit gesetzt. Was ihr in der Sonos-App oder am Gerät macht, bleibt unberührt.
- **Titel und Künstler** unter den Kacheln und im Player, jeweils einzeln einschaltbar
- **Responsiv:** sieht auf Handy, iPad und Desktop ordentlich aus
- **Eltern-Ansicht** in der Seitenleiste („Kinder-Player“, nur für Admins), mit Suche über Music Assistant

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

- **Inhalte:** Ordner und Einträge anlegen. Die URI kannst du über die Suche übernehmen oder direkt eintragen (`spotify:album:…`, `https://open.spotify.com/…`, `library://album/12`). Das Cover kommt automatisch, eigene Bilder gehen über `/local/...`.
- **Automatischer Ordner:** Bei „Inhalt“ eine Quelle wählen:
  - *Künstler/Serie:* jede Folge (meist ein Album) wird eine Kachel, neue Folgen erscheinen von selbst
  - *Playlist:* jeder Titel wird eine Kachel. So pflegt ihr Lieder direkt in Spotify. Spotify-Playlists können keine ganzen Alben enthalten, für Hörspiele passt deshalb die Quelle *Künstler/Serie* besser.
  - *Album:* jeder Titel wird eine Kachel

  Über *Vorschau laden* blendet ihr einzelne Folgen aus.
- **Lautsprecher:** Music-Assistant-Player freigeben, Emoji oder Bild vergeben, Maximallautstärke setzen
- **Einstellungen:** Bedienung (Lautstärke-Schritt, Tipp-Schutz, Rückkehr zur Startseite, Standard-Lautsprecher), Anzeige (Kachelgröße, Namen, Lautstärke-Balken) und Standard fürs Fortsetzen

Am Ende auf **Speichern** tippen.

## Karte

Alles lässt sich über die Oberfläche einrichten, YAML ist nicht nötig:

1. Dashboard bearbeiten → *Karte hinzufügen* → **Best Media Card**
2. Im Karten-Editor optional einen Lautsprecher für dieses Gerät vorauswählen und die Höhe wählen (mit oder ohne HA-Kopfzeile)

Kachelgröße, Titel/Künstler unter den Kacheln und im Player, Lautstärke-Balken, Schutz gegen Mehrfach-Tippen und die Zeit bis zur Rückkehr auf die Startseite stellst du zentral in der Eltern-Ansicht unter *Einstellungen* ein. Sie gelten für alle Geräte.

Am besten legst du ein eigenes Dashboard mit einer Ansicht vom Typ **Panel** an, die nur diese Karte enthält.

## iPad als Kinder-Gerät einrichten

1. In HA einen eigenen **Nicht-Admin-Benutzer** anlegen (z. B. „Kinder-iPad“). Die Karte funktioniert ohne Admin-Rechte, die Eltern-Ansicht nicht.
2. Die **Home Assistant Companion App** installieren, mit diesem Benutzer anmelden und das Kinder-Dashboard als Standard setzen.
3. iPad: *Bildschirmsperre → Automatische Sperre: Nie*, das Gerät dauerhaft am Strom lassen.
4. *Bedienungshilfen → Geführter Zugriff* aktivieren und in der App dreimal die Seitentaste drücken. Dann kann das Kind die App nicht verlassen.
5. Optional: Kopfzeile und Seitenleiste mit [kiosk-mode](https://github.com/NemesisRE/kiosk-mode) ausblenden.

## Hinweise

- Cover-Bilder werden über Home Assistant ausgeliefert (signierte URLs). Sie laden deshalb auch über HTTPS bzw. Nabu Casa ohne Mixed-Content-Probleme.
- Konfiguration und Fortsetzen-Positionen liegen in `.storage/bestmediacard.*`.
- Wenn das Kind über euer Spotify-Konto hört, landet das in euren Empfehlungen. Ein eigenes Konto im Family-Abo verhindert das.

## Versionen

Neue Versionen erscheinen als [GitHub-Releases](https://github.com/zitroaen/bestmediacard/releases), HACS zeigt sie als Update an. Was sich geändert hat, steht im [CHANGELOG](CHANGELOG.md).

Für Maintainer: Version in `manifest.json` und `const.py` hochziehen, CHANGELOG ergänzen, dann einen Tag `vX.Y.Z` pushen. Der Release-Workflow erstellt das Release automatisch.
