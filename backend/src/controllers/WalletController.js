import { AI_MODE } from "../config/constants.js";
import { GeminiClient } from "../services/GeminiClient.js";
import { LocalVisionService } from "../services/LocalVisionService.js";
import { LLM_URL, llmFiles } from "../config/llm.js";

/** GET /api/state (signed in), GET /api/health */
export class WalletController {
  constructor({ walletService }) {
    this.walletService = walletService;
  }

  getState = (req, res) => {
    res.json(this.walletService.getState(req.user.id));
  };

  health = (_req, res) => {
    res.json({
      ok: true,
      aiMode: AI_MODE,
      scannerModel: AI_MODE === "offline" ? LocalVisionService.modelKind() : "gemini",
      visionCheck: AI_MODE === "offline" && !!LLM_URL && llmFiles().vision, // Qwen3-VL double-checks unsure scans
      geminiKeyConfigured: GeminiClient.isConfigured(),
    });
  };
}
