// Observer: app state shared by every page. Pages subscribe and re-render when it changes.
// Holds the signed-in user and their wallet. Points are only ever changed by the server.
import { useEffect, useSyncExternalStore } from "react";
import { api, ApiError, type AppState, type ScanResponse, type User } from "./api";
import type { ItemKey } from "./catalog";

export type { ScanRecord, AppState, User } from "./api";

type Snapshot = AppState & { user: User | null; loaded: boolean; error: string | null; unread: number };

const EMPTY: AppState = { points: 0, history: [], redeemed: [] };
let snapshot: Snapshot = { ...EMPTY, user: null, loaded: false, error: null, unread: 0 };
const listeners = new Set<() => void>();
let inflight: Promise<void> | null = null;

function emit(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l());
}

/** Loads who is signed in and, if someone is, their wallet. */
export function refreshState() {
  inflight ??= (async () => {
    try {
      const { user } = await api.me();
      const wallet = user ? await api.state() : EMPTY;
      emit({ ...wallet, user, loaded: true, error: null });
      void refreshUnread();
    } catch (e) {
      emit({ loaded: true, error: (e as Error).message });
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useAppState() {
  const s = useSyncExternalStore(subscribe, () => snapshot);
  useEffect(() => {
    if (!snapshot.loaded) void refreshState();
  }, []);
  return s;
}

/** How many support replies the signed-in user hasn't read (shown as a badge in the header). */
export async function refreshUnread() {
  if (!snapshot.user || snapshot.user.role === "staff") return emit({ unread: 0 });
  try {
    emit({ unread: (await api.unreadReplies()).unread });
  } catch {
    /* not important enough to show an error */
  }
}

/** A 401 means the session ended (signed out elsewhere, or expired). */
function handleAuthError(e: unknown): never {
  if (e instanceof ApiError && e.status === 401) emit({ ...EMPTY, user: null });
  throw e;
}

export const actions = {
  async login(email: string, password: string) {
    const { user } = await api.login(email, password);
    emit({ user, loaded: true, error: null });
    emit({ ...(await api.state()) });
    void refreshUnread();
    return user;
  },
  async register(form: { name: string; email: string; password: string; city?: string }) {
    const { user } = await api.register(form);
    emit({ user, ...(await api.state()), loaded: true, error: null });
    void refreshUnread(); // tickets sent earlier as a guest with this email show up now
    return user;
  },
  async logout() {
    await api.logout().catch(() => {});
    emit({ ...EMPTY, user: null, loaded: true, error: null, unread: 0 });
  },
  async scan(imageDataUrl: string): Promise<ScanResponse> {
    const r = await api.scan(imageDataUrl).catch(handleAuthError);
    emit({ ...r.state, error: null });
    return r;
  },
  async confirmScan(scanId: string, itemKey: ItemKey): Promise<ScanResponse> {
    const r = await api.confirmScan(scanId, itemKey).catch(handleAuthError);
    emit({ ...r.state, error: null });
    return r;
  },
  async redeem(rewardId: string) {
    const r = await api.redeem(rewardId).catch(handleAuthError);
    emit({ ...r.state, error: null });
    return r.receipt;
  },
};
