// Online helper (AI_MODE=gemini): a Gemini model that decides which tools to call, then answers.
// Shape copied from Frappe Flow: model + instructions + tools + knowledge, with a step limit.
// Needs internet and GEMINI_API_KEY. The offline helper is LocalAgentService.
import { GeminiClient } from "./GeminiClient.js";

const INSTRUCTIONS = `You are WasteWise Helper, the assistant on the WasteWise recycling website.
Answer short questions about recyclable items, their points, rewards, scanning and the leaderboard.
Always use the tools to look facts up. Never guess points, costs or rules: answer only from tool results.
If the tools return nothing useful, say you don't know and suggest the Contact page.
You cannot scan, redeem, or change points. If asked to, say that is done on the Scan or Rewards page.
If a question is not about WasteWise, say you can only help with WasteWise.
Keep answers to 1-3 short sentences.`;

const MAX_STEPS = 4; // like Frappe's "Max iterations"

export class GeminiAgentService {
  constructor({ agentTools }) {
    const t = agentTools;
    // The model reads each description to decide when to call it.
    this.tools = {
      search_items: {
        description: "Find recyclable items in the catalog by name or material (plastic, metal, paper, glass). Returns points per item.",
        parameters: { type: "OBJECT", properties: { query: { type: "STRING", description: "Words to search for, e.g. 'can', 'glass bottle', '2L'" } }, required: ["query"] },
        run: ({ query }) => t.searchItems(query, 5),
      },
      list_all_items: { description: "List every recyclable item with its points, highest first.", run: () => t.listAllItems() },
      list_rewards: { description: "List the rewards in the Rewards store with their partner and point cost.", run: () => t.listRewards() },
      get_my_points: {
        description: "Get the signed-in user's points balance and how many items they have recycled.",
        run: (_args, user) => t.myPoints(user) ?? { error: "The visitor is not signed in." },
      },
      search_help: {
        description: "Search WasteWise help articles about scanning, rejected items, redeeming, ranks and rules.",
        parameters: { type: "OBJECT", properties: { query: { type: "STRING", description: "The topic, e.g. 'same photo twice'" } }, required: ["query"] },
        run: ({ query }) => t.searchHelp(query, 2),
      },
    };
    this.declarations = Object.entries(this.tools).map(([name, tool]) => ({ name, description: tool.description, parameters: tool.parameters }));
  }

  /** messages: [{ role: "user" | "assistant", text }], user: signed-in user or null → reply text */
  async ask(messages, user = null) {
    const client = GeminiClient.fromEnv("The helper");
    const contents = messages.slice(-10).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: String(m.text ?? "").slice(0, 1000) }],
    }));

    for (let step = 0; step < MAX_STEPS; step++) {
      const response = await client.generate({
        systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
        contents,
        tools: [{ functionDeclarations: this.declarations }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 400 },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const calls = parts.filter((p) => p.functionCall);
      if (!calls.length) {
        return parts.map((p) => p.text ?? "").join("").trim() || "Sorry, I couldn't answer that. Try asking another way.";
      }

      // Run each tool the model asked for and send the results back.
      contents.push({ role: "model", parts });
      contents.push({ role: "user", parts: calls.map(({ functionCall: call }) => this.#runTool(call, user)) });
    }
    return "That question needed too many steps. Try asking something simpler.";
  }

  #runTool(call, user) {
    let result;
    try {
      const tool = this.tools[call.name];
      result = tool ? tool.run(call.args ?? {}, user) : { error: "Unknown tool" };
    } catch (err) {
      result = { error: err.message };
    }
    return { functionResponse: { name: call.name, response: { result } } };
  }
}
