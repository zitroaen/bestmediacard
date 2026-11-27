# Changelog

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
