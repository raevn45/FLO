import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [react(), VitePWA({ registerType: "autoUpdate", manifest: { name: "FLO Health Tracker", short_name: "FLO", description: "Personal reproductive health tracker", theme_color: "#f8f5f2", background_color: "#f8f5f2", display: "standalone", start_url: "/", icons: [] } })],
});