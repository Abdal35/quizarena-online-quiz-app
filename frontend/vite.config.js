import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The /api proxy sends every API request to Django, so the browser sees
// the React app and Django as one website and the session cookie works
// without any CORS package (PRD section 5).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { "/api": "http://localhost:8000" },
  },
});
