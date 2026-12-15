// Facade: one object for every call to the WasteWise backend (proxied at /api by Vite).
// The session cookie is sent automatically because the site and the API share one address.
import type { ItemKey, Material, Size } from "./catalog";

export type User = { id: number; name: string; email: string; city: string; role: "user" | "staff" };

export type TicketStatus = "open" | "answered" | "closed";
export type TicketSummary = {
  ticketId: string;
  name: string;
  email: string;
  subject: string;
  status: TicketStatus;
  createdAt: number;
  updatedAt: number;
  replies: number;
  unread?: number;
};
export type TicketReply = { id: number; authorType: "staff" | "user" | "bot"; authorName: string; body: string; createdAt: number };
export type Ticket = TicketSummary & { message: string; canReply: boolean; viewerIsStaff: boolean; replies: TicketReply[] };

export type ScanRecord = {
  id: string;
  itemKey: ItemKey;
  itemName: string;
  material: Material;
  size: Size;
  points: number;
  confidence: number;
  method?: "ai" | "confirmed" | "manual";
  lengthCm?: number;
  volumeMl?: number;
  timestamp: number;
};

export type AppState = { points: number; history: ScanRecord[]; redeemed: string[] };

export type Reward = { id: string; name: string; partner: string; cost: number; icon: string };
export type LeaderRow = { rank: number; name: string; city: string; points: number; isMe: boolean };
export type Choice = { itemKey: ItemKey; label: string; material: Material; points: number };

export type ScanResponse =
  | { status: "awarded" | "already"; detection: ScanRecord; state: AppState }
  | { status: "choose"; scanId: string; guess: string; confidence: number; checkedBy?: "scanner" | "vision"; choices: Choice[]; state: AppState }
  | { status: "unrecognised"; scanId: string; choices: Choice[]; state: AppState };

export type RedeemResponse = {
  receipt: { ticketId: string; code: string; subject: string; sentAt: string; preview: string };
  state: AppState;
};
export type Redemption = { id: number; rewardId: string; name: string; partner: string; icon: string; code: string; ticketId: string; cost: number; redeemedAt: number };
export type HelpCategory = { key: string; title: string; description: string };
export type HelpArticleSummary = { slug: string; category: string; title: string; summary: string };
export type HelpArticle = HelpArticleSummary & { body: string; categoryTitle: string; related: HelpArticleSummary[] };
export type ChatMessage = { role: "user" | "assistant"; text: string };
export type ChatSource = { slug: string; title: string };
export type ChatReply = { reply: string; sources: ChatSource[] };

export type ContactReceipt = { to: string; ticketId: string; subject: string; sentAt: string; ticket: Ticket };

/** An error from the API, with its HTTP status (401 = not signed in). */
export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

const OFFLINE = "Can't reach the WasteWise backend. Is it running? (cd backend → npm start)";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError(OFFLINE, 0);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    // No JSON body on a 5xx means the dev-server proxy couldn't reach the backend.
    if (res.status >= 500 && !body) throw new ApiError(OFFLINE, res.status);
    throw new ApiError(body?.error || `Request failed (${res.status})`, res.status);
  }
  return body as T;
}

const post = <T>(path: string, data: unknown = {}) => request<T>(path, { method: "POST", body: JSON.stringify(data) });

export const api = {
  me: () => request<{ user: User | null }>("/auth/me"),
  login: (email: string, password: string) => post<{ user: User }>("/auth/login", { email, password }),
  register: (form: { name: string; email: string; password: string; city?: string }) => post<{ user: User }>("/auth/register", form),
  logout: () => post<{ ok: true }>("/auth/logout"),

  state: () => request<AppState>("/state"),
  rewards: () => request<Reward[]>("/rewards"),
  leaderboard: () => request<LeaderRow[]>("/leaderboard"),
  scan: (imageDataUrl: string) => post<ScanResponse>("/scan", { imageDataUrl }),
  confirmScan: (scanId: string, itemKey: ItemKey) => post<ScanResponse>("/scan/confirm", { scanId, itemKey }),
  redeem: (rewardId: string) => post<RedeemResponse>("/redeem", { rewardId }),
  contact: (form: { name: string; email: string; subject?: string; message: string }) => post<ContactReceipt>("/contact", form),

  myRewards: () => request<Redemption[]>("/redemptions"),
  help: () => request<{ categories: HelpCategory[]; articles: HelpArticleSummary[] }>("/help"),
  helpArticle: (slug: string) => request<HelpArticle>(`/help/${encodeURIComponent(slug)}`),
  chat: (messages: ChatMessage[]) => post<ChatReply>("/chat", { messages }),

  myTickets: () => request<TicketSummary[]>("/tickets"),
  unreadReplies: () => request<{ unread: number }>("/tickets/unread"),
  ticket: (ticketId: string) => request<Ticket>(`/tickets/${encodeURIComponent(ticketId)}`),
  replyToTicket: (ticketId: string, body: string) => post<Ticket>(`/tickets/${encodeURIComponent(ticketId)}/replies`, { body }),
  closeTicket: (ticketId: string) => post<Ticket>(`/tickets/${encodeURIComponent(ticketId)}/close`),
  supportInbox: (status?: TicketStatus) =>
    request<{ tickets: TicketSummary[]; counts: Partial<Record<TicketStatus, number>> }>(`/support/tickets${status ? `?status=${status}` : ""}`),
};
