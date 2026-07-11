import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Build-time target OS: Tauri sets TAURI_ENV_PLATFORM during a bundle build
// (e.g. "linux"/"windows"); fall back to the host platform in plain dev.
const platform = process.env.TAURI_ENV_PLATFORM ?? process.platform;
const targetOs = platform.startsWith("win") ? "windows" : "linux";

// Tauri expects a fixed port and does not tolerate the dev server clearing the screen.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  define: {
    __TARGET_OS__: JSON.stringify(targetOs),
  },
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      // Don't watch the Rust backend from Vite; Tauri handles that.
      ignored: ["**/src-tauri/**"],
    },
  },
});
