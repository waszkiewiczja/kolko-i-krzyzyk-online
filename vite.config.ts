import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/kolko-i-krzyzyk-online/",
  plugins: [react()],
});
