// Where the website listens, and the addresses phones can use to reach it.
// By default only this computer can open the site (HOST=127.0.0.1). start-for-phones.bat sets HOST=0.0.0.0 so that
// phones and other laptops on the same Wi-Fi can open it too. No internet is involved: the Wi-Fi only links the devices.
import { networkInterfaces } from "node:os";

export const PORT = Number(process.env.PORT) || 4000;
export const HOST = process.env.HOST || "127.0.0.1";

/** True when other devices on the network may connect. (Read each time, so tests can switch it.) */
export const phoneAccess = () => ["0.0.0.0", "::"].includes(process.env.HOST || "127.0.0.1");

/** This computer's addresses on its Wi-Fi / network cards, e.g. http://192.168.1.23:4000. */
export function lanUrls() {
  const urls = [];
  for (const [name, addrs] of Object.entries(networkInterfaces())) {
    for (const a of addrs ?? []) {
      if (a.family !== "IPv4" || a.internal) continue;
      if (a.address.startsWith("169.254.")) continue; // no network: Windows' self-assigned address
      // Virtual adapters (VirtualBox, Hyper-V, WSL, VPNs) aren't reachable from a phone: list them last.
      const virtual = /vEthernet|VirtualBox|VMware|WSL|Hyper-V|Loopback|Tailscale|ZeroTier|vpn/i.test(name);
      urls.push({ url: `http://${a.address}:${Number(process.env.PORT) || PORT}`, name, virtual });
    }
  }
  return urls.sort((x, y) => Number(x.virtual) - Number(y.virtual)).map(({ url, name }) => ({ url, name }));
}
