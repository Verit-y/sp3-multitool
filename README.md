# SP3 Multitool

A cross-platform native system multitool built with **Tauri 2 + React + Rust**.
Package management, an app store, network diagnostics, OSINT utilities, file
handling and power-user tools in one fast, glassmorphism UI.

[![CI](https://github.com/Verit-y/sp3-multitool/actions/workflows/ci.yml/badge.svg)](https://github.com/Verit-y/sp3-multitool/actions/workflows/ci.yml)
[![Release](https://github.com/Verit-y/sp3-multitool/actions/workflows/release.yml/badge.svg)](https://github.com/Verit-y/sp3-multitool/actions/workflows/release.yml)
![Platforms](https://img.shields.io/badge/platforms-Linux_%7C_Windows-3b82f6)
![License](https://img.shields.io/badge/license-MIT-3b82f6)

## Features

30+ tabs, grouped in the sidebar and reachable via a **Ctrl+K command palette**:

- **Pakete** – App Store (pacman/AUR/Flatpak · winget), package manager, drag-and-drop installer
- **System** – settings (fuzzy search), processes, hosts editor, USB, crontab, disk analyzer, SMART, log viewer
- **Netzwerk** – interfaces, ping, traceroute, DNS, port scan, WiFi, subnet calc, live bandwidth, firewall, Wake-on-LAN
- **Security** – hashes, JWT, Base64/URL, IP/whois/SSL lookups, password & UUID & QR generators, encoder multitool
- **Produktivität** – JSON formatter, notes, file hasher & permission editor
- **Aussehen** – GTK/icon/cursor themes (Linux)

### Cross-platform by build

Each build ships **only its OS's features**: the Windows `.exe` contains solely
Windows tabs/code, the Linux build solely Linux tabs/code. This is enforced at
compile time via Rust `#[cfg(target_os)]` and a Vite-injected `__TARGET_OS__`
constant that filters the tab registry (`src/lib/tabs.ts`), with per-page code
splitting so excluded-OS code is tree-shaken out.

### Performance

System stats (CPU/RAM/net/uptime) are **pushed** from a single Rust background
task every 2s via the `system-stats` event — no per-component polling, no
in-request sleeps. A shared long-lived `sysinfo::System` avoids per-call rebuilds.

## Development

```bash
npm install
npm run tauri dev        # WEBKIT_DISABLE_DMABUF_RENDERER=1 is set in the binary
cd src-tauri && cargo test
```

## Build

```bash
npm run tauri build                 # native bundles for the current OS
# Linux offline (skip AppImage's network download):
npm run tauri build -- --bundles deb rpm
```

Windows `.msi`/`.exe` and Linux `.deb`/`.rpm`/AppImage are produced automatically
by GitHub Actions (`.github/workflows/release.yml`) on a `v*` tag.

## Security

- All system commands run in Rust (no `child_process` in the frontend).
- Elevation via `pkexec` (Linux) / UAC (Windows) — never embedded sudo.
- No shell string interpolation — arguments are always passed via `.arg()`.

## License

MIT — see [LICENSE](LICENSE).
