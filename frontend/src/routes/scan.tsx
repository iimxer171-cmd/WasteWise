import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Camera, Sparkles, Zap, RefreshCw, CheckCircle2, Ruler, Beaker, Layers, AlertCircle, Upload, Aperture, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppState, actions } from "@/lib/store";
import type { ScanRecord, ScanResponse } from "@/lib/api";
import { toast } from "sonner";
import { CATALOG, type ItemKey } from "@/lib/catalog";
import { RequireAuth } from "@/components/RequireAuth";

export const Route = createFileRoute("/scan")({
  head: () => ({
    meta: [
      { title: "Scan Waste — WasteWise" },
      { name: "description", content: "Use AI to scan recyclable items and earn reward points instantly." },
    ],
  }),
  component: () => (
    <RequireAuth what="scan items">
      <ScanPage />
    </RequireAuth>
  ),
});

const MAX_SIDE = 1280; // downscale big phone photos before upload

/** Draws an image source onto a canvas, scaled so the long side is at most MAX_SIDE, and returns a JPEG data URL. */
function toJpegDataUrl(source: CanvasImageSource, width: number, height: number) {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        resolve(toJpegDataUrl(img, img.naturalWidth, img.naturalHeight));
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file isn't an image we can read."));
    };
    img.src = url;
  });
}

function playChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = 880;
    o.connect(g);
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.start();
    o.stop(ctx.currentTime + 0.5);
    o.onended = () => void ctx.close();
  } catch {
    /* sound is optional */
  }
}

function ScanPage() {
  const state = useAppState();
  // The photo is kept as a data URL so "Re-scan" can send it again (the old code sent a blob: URL the server can't read).
  const [image, setImage] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanRecord | null>(null);
  const [alreadyScanned, setAlreadyScanned] = useState(false);
  const [showPop, setShowPop] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [pick, setPick] = useState<Extract<ScanResponse, { scanId: string }> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const popTimer = useRef<number | undefined>(undefined);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  }

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      window.clearTimeout(popTimer.current);
    },
    [],
  );

  async function startCamera() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      // Browsers only allow the live camera on https or on this computer (localhost). A phone opening the site
      // over Wi-Fi gets neither, so open the phone's own camera app instead: the photo comes back here.
      if (photoRef.current) photoRef.current.click();
      else setError("This browser can't open the camera. Use “Upload photo” instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setImage(null);
      setResult(null);
      setCameraOn(true);
      // Attach after the <video> renders.
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch (e) {
      const name = (e as DOMException)?.name;
      setError(
        name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access in the browser, or upload a photo."
          : name === "NotFoundError"
            ? "No camera was found on this device. Upload a photo instead."
            : "Couldn't start the camera. Upload a photo instead.",
      );
    }
  }

  function capture() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const dataUrl = toJpegDataUrl(v, v.videoWidth, v.videoHeight);
    stopCamera();
    setImage(dataUrl);
    void runDetection(dataUrl);
  }

  async function handleFile(file: File) {
    setResult(null);
    setError(null);
    try {
      const dataUrl = await fileToDataUrl(file);
      setImage(dataUrl);
      void runDetection(dataUrl);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  /** Shows what the server decided: points awarded, already scanned, or a list to pick from. */
  function showResponse(r: ScanResponse) {
    if (r.status === "choose" || r.status === "unrecognised") {
      setPick(r);
      return;
    }
    setPick(null);
    setResult(r.detection);
    if (r.status === "already") {
      setAlreadyScanned(true);
      toast.info("Already scanned", { description: "This photo was scanned before, so no new points were added." });
      return;
    }
    setShowPop(true);
    toast.success(`+${r.detection.points} points earned!`, { description: r.detection.itemName });
    playChime();
    window.clearTimeout(popTimer.current);
    popTimer.current = window.setTimeout(() => setShowPop(false), 1800);
  }

  async function runDetection(dataUrl: string) {
    if (scanning) return;
    setScanning(true);
    setResult(null);
    setPick(null);
    setAlreadyScanned(false);
    setError(null);
    try {
      showResponse(await actions.scan(dataUrl));
    } catch (err) {
      const msg = (err as Error).message || "Could not identify the item. Please try again.";
      setError(msg);
      toast.error("Scan failed", { description: msg });
    } finally {
      setScanning(false);
    }
  }

  async function choose(itemKey: ItemKey) {
    if (!pick || scanning) return;
    setScanning(true);
    setError(null);
    try {
      showResponse(await actions.confirmScan(pick.scanId, itemKey));
    } catch (err) {
      setError((err as Error).message);
      setPick(null);
    } finally {
      setScanning(false);
    }
  }

  function reset() {
    stopCamera();
    setImage(null);
    setResult(null);
    setPick(null);
    setError(null);
    setAlreadyScanned(false);
  }

  const confidenceText = (r: ScanRecord) =>
    r.method === "manual" ? "picked by you" : `${(r.confidence * 100).toFixed(0)}%${r.method === "confirmed" ? " · confirmed" : ""}`;

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-start justify-between gap-4 mb-8 flex-wrap">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-primary mb-2">AI Scanner</div>
          <h1 className="text-4xl md:text-5xl font-bold">Scan your waste</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            Use your camera or upload a photo. The AI runs on this computer, so no internet is needed. When it isn't
            sure, you tap the exact item. Metal items earn more than plastic.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-6">
        {/* SCANNER */}
        <div className="glass-strong rounded-3xl p-4 relative overflow-hidden">
          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-black/40 border border-primary/20">
            {cameraOn ? (
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            ) : image ? (
              <img src={image} alt="Photo being scanned" className="w-full h-full object-cover" />
            ) : (
              <div className="absolute inset-0 grid-bg flex flex-col items-center justify-center text-center p-8">
                <div className="w-20 h-20 rounded-2xl bg-gradient-eco flex items-center justify-center shadow-glow mb-4 animate-pulse-glow">
                  <Camera className="w-10 h-10 text-primary-foreground" />
                </div>
                <h3 className="text-xl font-bold mb-2">Open the camera or upload a photo</h3>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Any recyclable works: water bottle, aluminum can, plastic bag, tin, paper or glass.
                </p>
              </div>
            )}

            {cameraOn && (
              <div className="absolute inset-[12%] border-2 border-dashed border-primary/70 rounded-lg pointer-events-none">
                <div className="absolute -top-7 left-0 text-xs font-mono text-primary">Center the item in the frame</div>
              </div>
            )}

            {scanning && (
              <>
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  <div className="scanline" />
                </div>
                {["top-4 left-4", "top-4 right-4 rotate-90", "bottom-4 left-4 -rotate-90", "bottom-4 right-4 rotate-180"].map((p) => (
                  <div key={p} className={`absolute ${p} w-10 h-10 border-l-2 border-t-2 border-primary shadow-neon`} />
                ))}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 glass-strong rounded-full px-3 py-1 text-xs font-mono flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  ANALYZING · CLASSIFYING…
                </div>
              </>
            )}

            {result && !scanning && (
              <div className="absolute inset-[12%] border-2 border-primary rounded-lg shadow-neon">
                <div className="absolute -top-7 left-0 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded font-mono">
                  {result.itemName} · {confidenceText(result)}
                </div>
                <div className="absolute -bottom-7 right-0 bg-accent text-accent-foreground text-xs font-bold px-2 py-1 rounded font-mono">
                  {result.material}
                </div>
              </div>
            )}

            {showPop && result && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-7xl font-bold text-gradient animate-points-pop drop-shadow-[0_0_30px_oklch(0.88_0.25_142_/_0.8)]">
                  +{result.points}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3 mt-4">
            {/* Upload photo: the gallery or files. Take photo (phones without the live camera): the camera app. */}
            {[fileRef, photoRef].map((ref, i) => (
              <input
                key={i}
                ref={ref}
                type="file"
                accept="image/*"
                capture={ref === photoRef ? "environment" : undefined}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = ""; // so picking the same file again still triggers a change
                  if (f) void handleFile(f);
                }}
              />
            ))}
            {cameraOn ? (
              <>
                <Button onClick={capture} className="bg-gradient-eco text-primary-foreground shadow-neon flex-1">
                  <Aperture className="w-4 h-4 mr-2" />
                  Capture &amp; scan
                </Button>
                <Button onClick={stopCamera} variant="ghost" aria-label="Close camera">
                  <X className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={startCamera}
                  disabled={scanning}
                  className="bg-gradient-eco text-primary-foreground shadow-neon flex-1"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  {image ? "New photo" : "Use camera"}
                </Button>
                <Button
                  onClick={() => fileRef.current?.click()}
                  disabled={scanning}
                  variant="outline"
                  className="glass border-primary/30"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload photo
                </Button>
              </>
            )}
            {image && !cameraOn && (
              <Button onClick={() => void runDetection(image)} disabled={scanning} variant="outline" className="glass border-primary/30">
                <Zap className="w-4 h-4 mr-2" />
                Re-scan
              </Button>
            )}
            {(image || cameraOn) && (
              <Button onClick={reset} variant="ghost" aria-label="Clear">
                <RefreshCw className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        {/* RESULT PANEL */}
        <div className="space-y-4">
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Detection</h3>
              {result && <CheckCircle2 className="w-5 h-5 text-primary" />}
              {error && <AlertCircle className="w-5 h-5 text-destructive" />}
            </div>
            {!result && !pick && !scanning && !error && (
              <p className="text-sm text-muted-foreground">Waiting for a photo…</p>
            )}
            {pick && !scanning && (
              <div className="space-y-3">
                <p className="text-sm">
                  {pick.status === "choose" ? (
                    <>
                      {pick.checkedBy === "vision" ? "The vision AI read this as" : "The scanner thinks this is"} <b>{pick.guess}</b> ({Math.round(pick.confidence * 100)}% sure). Which item is it?
                    </>
                  ) : (
                    <>The scanner didn't recognise this. If it's a recyclable, pick it from the list.</>
                  )}
                </p>
                <div className={`grid gap-2 ${pick.status === "unrecognised" ? "max-h-72 overflow-y-auto pr-1" : ""}`}>
                  {pick.choices.map((c) => (
                    <button
                      key={c.itemKey}
                      onClick={() => void choose(c.itemKey)}
                      className="flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-secondary/40 px-4 py-3 text-left text-sm hover:border-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <span className="font-medium">{c.label}</span>
                      <span className="font-mono text-primary shrink-0">+{c.points}</span>
                    </button>
                  ))}
                </div>
                <button onClick={reset} className="text-xs text-muted-foreground hover:text-foreground underline">
                  None of these, cancel
                </button>
              </div>
            )}
            {scanning && (
              <div className="space-y-2">
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-eco animate-pulse" style={{ width: "70%" }} />
                </div>
                <p className="text-xs text-muted-foreground font-mono">Recognising the material…</p>
              </div>
            )}
            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm flex gap-3">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-bold">Scan error</p>
                  <p className="opacity-90">{error}</p>
                </div>
              </div>
            )}
            {result && !scanning && (
              <div className="space-y-3">
                <Row icon={Layers} label="Object" value={result.itemName} />
                <Row icon={Sparkles} label="Material" value={result.material.toUpperCase()} highlight={result.material === "metal"} />
                <Row icon={Ruler} label="Typical length" value={`${result.lengthCm} cm`} />
                {!!result.volumeMl && <Row icon={Beaker} label="Typical volume" value={`${result.volumeMl} ml`} />}
                <Row label="Confidence" value={confidenceText(result)} />
                <p className="text-[11px] text-muted-foreground">Sizes are the catalog's typical values for this item; the scanner recognises the item, it doesn't measure it.</p>
                <div className="border-t border-border pt-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{alreadyScanned ? "Already counted" : "Earned"}</span>
                  <span className="text-3xl font-bold text-gradient flex items-center gap-1">
                    <Sparkles className="w-5 h-5" />+{result.points}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="glass rounded-2xl p-6">
            <h3 className="font-bold text-lg mb-3">Wallet</h3>
            <div className="text-4xl font-bold text-gradient">{state.loaded ? state.points : "—"}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-widest mb-4">Total points</div>
            <Button asChild variant="outline" className="w-full glass border-primary/30">
              <Link to="/rewards">Redeem rewards →</Link>
            </Button>
          </div>

          <div className="glass rounded-2xl p-6">
            <h3 className="font-bold text-sm mb-3 text-muted-foreground uppercase tracking-widest">Reward table</h3>
            <ul className="text-sm space-y-2 max-h-64 overflow-y-auto pr-1">
              {(Object.entries(CATALOG) as [ItemKey, (typeof CATALOG)[ItemKey]][])
                .sort((a, b) => b[1].points - a[1].points)
                .map(([k, v]) => (
                  <li key={k} className="flex justify-between gap-2">
                    <span className="truncate">
                      <span className={v.material === "metal" ? "text-accent font-semibold" : ""}>
                        {v.material === "metal" ? "⚙ " : ""}
                      </span>
                      {v.label}
                    </span>
                    <span className="font-mono text-primary shrink-0">+{v.points}</span>
                  </li>
                ))}
            </ul>
            <p className="text-[10px] text-muted-foreground mt-3 italic">
              Metal items earn about 2× the points of plastic. They're more valuable to recycle.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
  highlight,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-sm text-muted-foreground flex items-center gap-2">
        {Icon && <Icon className="w-3.5 h-3.5" />}
        {label}
      </span>
      <span className={`font-semibold font-mono ${highlight ? "text-accent" : ""}`}>{value}</span>
    </div>
  );
}
