import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Image, ScanLine, Zap } from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import { toast } from "sonner";

// TODO: Fetch contacts from backend
const contacts = [
  { name: "Suzhi Market", suzhiId: "SZ-20000117", initials: "SM" },
  { name: "Priya Nair", suzhiId: "SZ-10004821", initials: "PN" },
];

export const Route = createFileRoute("/scan")({
  head: () => ({
    meta: [
      { title: "Scan & Pay — Suzhi Pay" },
      {
        name: "description",
        content: "Scan any Suzhi QR code to pay a merchant or person instantly in SUZHI.",
      },
    ],
  }),
  component: ScanPage,
});

function ScanPage() {
  const navigate = useNavigate();
  const [torch, setTorch] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isScanning = useRef(false);

  useEffect(() => {
    let html5QrCode: Html5Qrcode;

    const startScanner = async () => {
      try {
        html5QrCode = new Html5Qrcode("reader");
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            // Success Callback
            if (isScanning.current) return; // Prevent multiple navigations

            // Validate: Must be a 66-character hex string starting with 0x (Sui Address)
            // or we can allow flexible formats for future intents.
            const text = decodedText.trim();
            if (text.startsWith("0x") && text.length === 66) {
              isScanning.current = true;
              html5QrCode
                .stop()
                .then(() => {
                  toast.success("Valid wallet detected");
                  navigate({ to: "/send", search: { to: text } });
                })
                .catch(console.error);
            } else {
              // Only toast occasionally to not spam, or just toast once per unique invalid code
              toast.error("Invalid QR code format");
              // Pause scanning briefly could be done, but html5-qrcode handles rate limiting via FPS
            }
          },
          (errorMessage) => {
            // Failure Callback (frame-by-frame)
            // Ignore these, they just mean no QR found yet
          },
        );
        setHasPermission(true);
        setCameraError(null);
      } catch (unknownErr: unknown) {
        const err = unknownErr as Error;
        console.error("Scanner Error:", err);
        setHasPermission(false);
        if (err.name === "NotAllowedError" || err.message?.includes("Permission denied")) {
          setCameraError("Camera permission denied. Please enable it in your browser settings.");
        } else if (
          err.name === "NotFoundError" ||
          err.message?.includes("Requested device not found")
        ) {
          setCameraError("No camera found on this device.");
        } else if (
          err.name === "NotReadableError" ||
          err.message?.includes("Could not start video source")
        ) {
          setCameraError("Camera is already in use by another application.");
        } else {
          setCameraError("Could not initialize camera.");
        }
      }
    };

    startScanner();

    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current
          .stop()
          .then(() => {
            scannerRef.current?.clear();
          })
          .catch(console.error);
      }
    };
  }, [navigate]);

  return (
    <div className="space-y-6 pb-20">
      <header className="px-5 pt-7">
        <h1 className="font-display text-2xl font-semibold">Scan & Pay</h1>
        <p className="mt-1 text-sm text-muted-foreground">Align the Suzhi QR inside the frame.</p>
      </header>

      <div className="px-5">
        <div className="relative aspect-square overflow-hidden rounded-3xl border border-border bg-[oklch(0.15_0.03_173)]">
          {hasPermission === false ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-card">
              <CameraOff className="size-12 text-destructive mb-4" />
              <p className="text-sm font-semibold">{cameraError}</p>
            </div>
          ) : (
            <>
              {/* HTML5 QR Code Container */}
              <div
                id="reader"
                className="absolute inset-0 size-full object-cover [&>video]:object-cover"
              />

              {/* Scanner Overlay UI */}
              <div className="pointer-events-none absolute inset-0 opacity-40 [background:radial-gradient(circle_at_50%_50%,transparent_60%,oklch(0.15_0.03_173)_100%)]" />
              <div className="pointer-events-none absolute inset-8 rounded-2xl border border-primary/40" />
              {[
                "left-6 top-6 border-l-2 border-t-2 rounded-tl-xl",
                "right-6 top-6 border-r-2 border-t-2 rounded-tr-xl",
                "left-6 bottom-6 border-l-2 border-b-2 rounded-bl-xl",
                "right-6 bottom-6 border-r-2 border-b-2 rounded-br-xl",
              ].map((c) => (
                <span
                  key={c}
                  className={`pointer-events-none absolute size-10 border-primary ${c}`}
                />
              ))}
              {!isScanning.current && (
                <span className="pointer-events-none absolute inset-x-10 top-1/2 h-0.5 animate-pulse bg-primary/80" />
              )}
              <ScanLine className="pointer-events-none absolute left-1/2 top-1/2 size-10 -translate-x-1/2 -translate-y-1/2 text-primary/40" />
            </>
          )}
        </div>

        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            onClick={() => {
              if (scannerRef.current) {
                // html5-qrcode torch support can be complex, this is a placeholder toggle state
                // Note: Full torch support requires specific browser capabilities and is often handled natively
                setTorch((t) => !t);
                toast.info("Torch control requires native browser integration");
              }
            }}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
              torch
                ? "border-accent bg-accent/15 text-accent"
                : "border-border bg-card text-muted-foreground"
            }`}
          >
            <Zap className="size-4" /> Flash
          </button>
          <button className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-muted-foreground">
            <Image className="size-4" /> From gallery
          </button>
        </div>
      </div>

      <section className="px-5">
        <h2 className="mb-3 font-display text-base font-semibold">Nearby Suzhi merchants</h2>
        <ul className="space-y-2">
          {contacts.slice(0, 3).map((c) => (
            <li key={c.suzhiId}>
              <button
                onClick={() => navigate({ to: "/send", search: { to: c.suzhiId } })}
                className="flex w-full items-center gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3 text-left transition-colors hover:border-primary/50"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-primary">
                  {c.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.suzhiId}</p>
                </div>
                <span className="text-xs font-semibold text-primary">Pay</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
