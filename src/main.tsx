// main.tsx
// The starting point: loads the styles, applies the saved theme and shows the app.

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { loadSettings } from "./storage/storage.ts";
import "./styles/themes.css";
import "./styles/base.css";
import "./styles/controls.css";
import "./styles/play.css";
import "./styles/tv.css";
import "./styles/motion.css";

// Apply the saved theme before the first paint so the page never flashes the wrong colours.
document.documentElement.dataset.theme = loadSettings().theme;

const rootElement = document.getElementById("root");
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
