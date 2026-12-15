import { AppError } from "../errors/AppError.js";

/** AI Helper module: POST /api/chat (guests can ask too; "my points" needs signing in) */
export class ChatController {
  constructor({ agentService }) {
    this.agentService = agentService;
  }

  ask = async (req, res) => {
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const last = messages.at(-1);
    if (!last || last.role !== "user" || typeof last.text !== "string" || !last.text.trim()) {
      throw new AppError("Send messages: [{ role: 'user', text: '...' }].", 400);
    }
    // Helpers that can name their sources (the offline ones) return { reply, sources }; Gemini returns text only.
    if (this.agentService.answer) {
      const { reply, sources } = await this.agentService.answer(messages, req.user);
      return res.json({ reply, sources: sources ?? [] });
    }
    res.json({ reply: await this.agentService.ask(messages, req.user), sources: [] });
  };
}
