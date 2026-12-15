import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { Smartphone, Wifi, ScanLine, ShieldCheck, PlusSquare, Camera } from "lucide-react";

export const Route = createFileRoute("/phone")({
  head: () => ({ meta: [{ title: "Open on a phone — WasteWise" }] }),
  component: PhonePage,
});

type NetworkInfo = { phoneAccess: boolean; port: number; urls: { url: string; name: string }[] };

/** A QR code drawn as SVG squares (made in the browser: no internet needed). */
function QrCode({ text }: { text: string }) {
  const { size, path } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    return { size: n + 8, path: d };
  }, [text]);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-64 h-64 rounded-2xl" role="img" aria-label={`QR code for ${text}`} shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#062a1c" />
    </svg>
  );
}

function PhonePage() {
  const [info, setInfo] = useState<NetworkInfo | null>(null);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState(0);

  useEffect(() => {
    fetch("/api/network")
      .then((r) => r.json())
      .then(setInfo)
      .catch(() => setError("Can't reach the WasteWise server."));
  }, []);

  const onThisComputer = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const url = info?.urls[chosen]?.url;

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="text-xs font-mono uppercase tracking-widest text-primary mb-2">Mobile</div>
      <h1 className="text-4xl md:text-5xl font-bold mb-3">Open WasteWise on a phone</h1>
      <p className="text-muted-foreground max-w-2xl mb-10">
        Phones connect to this computer over Wi-Fi. No internet is needed: the Wi-Fi only links the devices, and
        everything (the site, the scanner and the AI) still runs on this computer.
      </p>

      {error && <p className="text-destructive">{error}</p>}
      {!info && !error && <p className="text-muted-foreground">Checking the network…</p>}

      {info && !info.phoneAccess && (
        <div className="glass-strong rounded-3xl p-8 max-w-2xl">
          <h2 className="text-2xl font-bold mb-2">Phone access is off</h2>
          <p className="text-muted-foreground mb-4">
            Right now only this computer can open the site, which is the safe default. To let phones in:
          </p>
          <ol className="space-y-2 list-decimal pl-5">
            <li>Close the black WasteWise window.</li>
            <li>
              Double-click <code className="font-mono text-primary">start-for-phones.bat</code> in the WasteWise folder.
            </li>
            <li>If Windows asks whether to allow Node.js on networks, choose <b>Allow</b> (private networks).</li>
            <li>Come back to this page: it will show a QR code to scan.</li>
          </ol>
        </div>
      )}

      {info?.phoneAccess && info.urls.length === 0 && (
        <div className="glass-strong rounded-3xl p-8 max-w-2xl">
          <h2 className="text-2xl font-bold mb-2">This computer isn't on a network</h2>
          <p className="text-muted-foreground">Connect it to a Wi-Fi network (one without internet is fine, e.g. a phone's hotspot), then reload this page.</p>
        </div>
      )}

      {info?.phoneAccess && url && (
        <div className="grid md:grid-cols-2 gap-8 items-start">
          <div className="glass-strong rounded-3xl p-8 flex flex-col items-center text-center">
            <QrCode text={url} />
            <div className="mt-5 text-sm text-muted-foreground">or type this in the phone's browser:</div>
            <div className="mt-1 font-mono text-xl font-bold text-primary break-all select-all">{url}</div>
            {info.urls.length > 1 && (
              <div className="mt-5 w-full text-left">
                <div className="text-xs text-muted-foreground mb-2">This computer has several networks. If the phone can't open it, try another:</div>
                <div className="flex flex-wrap gap-2">
                  {info.urls.map((u, i) => (
                    <button
                      key={u.url}
                      onClick={() => setChosen(i)}
                      className={`rounded-full px-3 py-1 text-xs font-mono border ${i === chosen ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}
                      title={u.name}
                    >
                      {u.url.replace("http://", "")}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {!onThisComputer && (
              <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4 text-sm">You're already using WasteWise from another device. Share the code with others.</div>
            )}
            <Step icon={Wifi} title="1. Same Wi-Fi">
              Connect the phone to the same Wi-Fi as this computer. It doesn't need internet: a phone's hotspot or any router works. If the phone warns
              "no internet", choose to stay connected.
            </Step>
            <Step icon={ScanLine} title="2. Scan the code">Open the phone's camera, point it at the QR code and tap the link.</Step>
            <Step icon={ShieldCheck} title="3. If it doesn't load">
              Windows' firewall may be blocking it: when Windows asks about Node.js, choose Allow on private networks. Also check that the Wi-Fi is set as a
              Private network on this computer.
            </Step>
            <Step icon={Camera} title="Scanning on a phone">
              "Use camera" opens the phone's camera app; take the photo and it is scanned right away. "Upload photo" picks one from the gallery.
            </Step>
            <Step icon={PlusSquare} title="Like an app">
              In the phone's browser menu choose "Add to Home Screen": WasteWise gets its own icon and opens full screen.
            </Step>
          </div>
        </div>
      )}

      <div className="mt-10 flex items-center gap-2 text-xs text-muted-foreground">
        <Smartphone className="w-4 h-4" /> Every phone uses the same accounts, points and AI as this computer.
      </div>
    </div>
  );
}

function Step({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5 flex gap-4">
      <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div>
        <div className="font-bold">{title}</div>
        <p className="text-sm text-muted-foreground mt-1">{children}</p>
      </div>
    </div>
  );
}
