# Changelog

Alle nennenswerten Änderungen an diesem Projekt.
Format nach [Keep a Changelog](https://keepachangelog.com/), Versionierung nach [SemVer](https://semver.org/).

## [Unreleased]

## [2.0.0] - 2026-07-11

### Added
- **26 Tabs** insgesamt (17 neu): Passwort-Generator, UUID, QR-Code, Encoder-Multitool
  (Hex/Binär/ROT13/Morse), SSL-Check, Whois, Hosts-Editor, USB-Geräte, Crontab,
  Disk-Analyzer, SMART, Log-Viewer, Firewall, Wake-on-LAN, JSON-Formatter, Notizen,
  Live-Bandbreiten-Graph.
- Cross-Platform: Windows- und Linux-Builds mit **Build-Zeit-OS-Trennung** — jedes
  Build enthält nur die Features seines Betriebssystems.
- Echter Drag-&-Drop-Installer (`onDragDropEvent`) für Paketdateien.
- Command-Palette (Strg+K) und gruppierte, durchsuchbare Sidebar.
- GitHub Actions: CI (build/test/clippy/fmt) + Release-Matrix (Ubuntu + Windows).

### Changed
- Performance: System-Statistiken werden per `system-stats`-Event gepusht (ein
  Background-Task, geteilte `sysinfo::System`-Instanz) statt Polling mit
  In-Request-Sleeps.

## [1.0.0] - 2026-07-11

### Added
- Erste Version: Home, Store, Paketmanager, Einstellungen, Netzwerk, OSINT, Tools,
  Dateien, Themes. Streaming-Commands via `pkexec`, deb/rpm-Bundles.
