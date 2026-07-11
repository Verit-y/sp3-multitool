# SP3 Multitool — Project Configuration

## Stack
- Tauri 2.0 (Rust backend + React frontend)
- React 18 + TypeScript + Vite 6
- Tailwind CSS 4 (`@tailwindcss/vite` plugin)
- Target: CachyOS (Arch Linux) + GNOME

## Conventions
- Rust: snake_case, `Result<T, String>` for commands, async everywhere.
- TypeScript: camelCase, strict mode, no `any`.
- Components: functional components with hooks, no class style.
- State: Zustand stores in `src/stores/`.
- Styling: Tailwind utilities + CSS custom properties (design tokens) in `src/index.css`.
- Commits: Conventional Commits (feat:, fix:, refactor:, docs:, test:).

## Architecture Rules
- All system commands go through Rust (NO child_process in the frontend).
- Root operations ONLY via `pkexec` (NO embedded sudo). See `utils/privilege.rs`.
- Streaming output via the Tauri `command-output` event for long operations.
- All destructive actions require a confirmation dialog.
- Every command returns `Result<T, String>`.
- Never string-interpolate user input into commands — always `.arg()`. See `utils/command_runner.rs`.

## Testing
- Rust: `#[cfg(test)]` mod tests (parsers covered in `utils/parser.rs`).
- Target coverage: ≥80% for pure logic (parsers, formatters).

## Status (Milestone 1)
Implemented: layout shell, Home dashboard, App Store (pacman/AUR/flatpak).
Stubbed: Packages, Settings, Network, OSINT, Tools, Files, Appearance.
See `../.claude/plans/sp3-multitool-partitioned-phoenix.md` for the roadmap.

## Dev
- `npm install`
- `npm run tauri dev` — run the app
- `cd src-tauri && cargo test` — run Rust unit tests
