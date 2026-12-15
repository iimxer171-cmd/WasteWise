import { phoneAccess, lanUrls, PORT } from "../config/network.js";

/** GET /api/network: can phones connect, and at which address? (Used by the "Open on a phone" page.) */
export class NetworkController {
  info = (_req, res) => {
    const on = phoneAccess();
    res.json({ phoneAccess: on, port: PORT, urls: on ? lanUrls() : [] });
  };
}
