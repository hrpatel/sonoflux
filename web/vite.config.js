import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// For GitHub Pages project sites, set base to "/<repo-name>/".
// Leave as "/" for local dev, Vercel, Netlify, or user sites.
export default defineConfig({
  plugins: [react()],
  base: "/",
});
