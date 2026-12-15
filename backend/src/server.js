// Starts WasteWise: the website and its API on one address.
import { createApp } from "./app.js";
import { AI_MODE } from "./config/constants.js";
import { GeminiClient } from "./services/GeminiClient.js";
import { LocalVisionService } from "./services/LocalVisionService.js";
import { websiteAvailable } from "./middleware/website.js";
import { startLlm } from "./config/llm.js";
import { HOST, PORT, phoneAccess, lanUrls } from "./config/network.js";

// Only this computer can open the site, unless HOST=0.0.0.0 (start-for-phones.bat): see config/network.js.
const port = PORT;
const host = HOST;

const server = createApp().listen(port, host, () => {
  const url = `http://localhost:${port}`;
  console.log(websiteAvailable() ? `WasteWise is running: open ${url}` : `WasteWise API on ${url} (website not built: run "npm run build" in frontend)`);
  if (phoneAccess()) {
    const urls = lanUrls();
    console.log(urls.length ? `Phones on the same Wi-Fi: open ${urls[0].url}  (or open ${url}/phone here for a QR code)` : "Phone access is on, but this computer isn't connected to a network.");
    for (const u of urls.slice(1)) console.log(`  also ${u.url}  (${u.name})`);
  }
  if (AI_MODE === "offline") {
    console.log("AI mode: offline (scanner and AI helper run on this computer). No internet needed.");
    // Load the image model now so the first scan is quick.
    LocalVisionService.loadModel()
      .then((m) =>
        console.log(
          m.kind === "trained"
            ? `Scanner: your trained model (${m.classes.length} classes, trained ${m.info.trainedAt}, test accuracy ${Math.round((m.info.testAccuracy ?? 0) * 100)}%).`
            : "Scanner: generic MobileNet v2 (train your own with ml/train.py).",
        ),
      )
      .catch((err) => console.error("Could not load the scanner model:", err.message));
    startLlm().then((msg) => console.log(msg));
  } else {
    console.log("AI mode: gemini (needs internet).");
    if (!GeminiClient.isConfigured()) console.warn("GEMINI_API_KEY is not set: add it to backend/.env or set AI_MODE=offline.");
  }
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`\nPort ${port} is already in use. WasteWise may already be running (check your other windows),`);
    console.error(`or another program uses it. Close it, or set PORT=4001 in backend/.env and try again.\n`);
  } else {
    console.error(err);
  }
  process.exit(1);
});

// Close the database cleanly on Ctrl+C or when the window is closed.
for (const sig of ["SIGINT", "SIGTERM", "SIGBREAK", "SIGHUP"]) {
  process.on(sig, () => {
    server.close();
    process.exit(0);
  });
}
