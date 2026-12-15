// Builds every model, service and controller once and wires them together (dependency injection).
// AI_MODE picks which scanner and helper to use (strategy pattern): offline by default, Gemini if asked.
// To swap a part (for example a fake scanner in tests), pass a replacement in overrides.
import { Database } from "./config/database.js";
import { AI_MODE } from "./config/constants.js";
import { UserModel } from "./models/UserModel.js";
import { SessionModel } from "./models/SessionModel.js";
import { CatalogModel } from "./models/CatalogModel.js";
import { ScanModel } from "./models/ScanModel.js";
import { RewardModel } from "./models/RewardModel.js";
import { TicketModel } from "./models/TicketModel.js";
import { HelpArticleModel } from "./models/HelpArticleModel.js";
import { AuthService } from "./services/AuthService.js";
import { LocalVisionService } from "./services/LocalVisionService.js";
import { HybridVisionService } from "./services/HybridVisionService.js";
import { GeminiVisionService } from "./services/GeminiVisionService.js";
import { AgentTools } from "./services/AgentTools.js";
import { LocalAgentService } from "./services/LocalAgentService.js";
import { GeminiAgentService } from "./services/GeminiAgentService.js";
import { LlmAgentService } from "./services/LlmAgentService.js";
import { LLM_URL } from "./config/llm.js";
import { WalletService } from "./services/WalletService.js";
import { ScanService } from "./services/ScanService.js";
import { RewardService } from "./services/RewardService.js";
import { TrainingDataService } from "./services/TrainingDataService.js";
import { AuthController } from "./controllers/AuthController.js";
import { WalletController } from "./controllers/WalletController.js";
import { ScanController } from "./controllers/ScanController.js";
import { RewardController } from "./controllers/RewardController.js";
import { LeaderboardController } from "./controllers/LeaderboardController.js";
import { SupportController } from "./controllers/SupportController.js";
import { HelpController } from "./controllers/HelpController.js";
import { NetworkController } from "./controllers/NetworkController.js";
import { SupportService } from "./services/SupportService.js";
import { ChatController } from "./controllers/ChatController.js";

export function createContainer(overrides = {}) {
  const db = overrides.db ?? Database.getInstance();
  const aiMode = overrides.aiMode ?? AI_MODE;

  const models = {
    userModel: new UserModel(db),
    sessionModel: new SessionModel(db),
    catalogModel: new CatalogModel(db),
    scanModel: new ScanModel(db),
    rewardModel: new RewardModel(db),
    ticketModel: new TicketModel(db),
    helpArticleModel: new HelpArticleModel(db),
  };

  const agentTools = new AgentTools(models);
  // Offline: the language model on this computer if one is running (see config/llm.js), with the rule-based helper as fallback.
  const llmUrl = "llmUrl" in overrides ? overrides.llmUrl : LLM_URL;
  // Offline scans: the trained model, with the vision-language model (same llama-server as the chat) as a second opinion.
  const visionService =
    overrides.visionService ??
    (aiMode === "gemini" ? new GeminiVisionService() : new HybridVisionService({ local: new LocalVisionService(), url: llmUrl }));
  const ruleHelper = new LocalAgentService({ agentTools });
  const agentService =
    overrides.agentService ??
    (aiMode === "gemini"
      ? new GeminiAgentService({ agentTools })
      : llmUrl
        ? new LlmAgentService({ agentTools, url: llmUrl, fallback: ruleHelper, warmUp: true })
        : ruleHelper);

  const authService = new AuthService(models);
  const walletService = new WalletService(models);
  const trainingDataService = overrides.trainingDataService ?? new TrainingDataService();
  const scanService = new ScanService({ db, ...models, visionService, trainingDataService });
  const rewardService = new RewardService({ db, ...models });
  // Tickets get an instant help-article answer from the offline helper, whatever AI_MODE is.
  const supportService = new SupportService({ ...models, agentService: ruleHelper });

  return {
    authService,
    authController: new AuthController({ authService }),
    walletController: new WalletController({ walletService }),
    scanController: new ScanController({ scanService, walletService, ...models }),
    rewardController: new RewardController({ rewardService, walletService, ...models }),
    leaderboardController: new LeaderboardController(models),
    supportController: new SupportController({ supportService }),
    chatController: new ChatController({ agentService }),
    helpController: new HelpController(models),
    networkController: new NetworkController(),
  };
}
