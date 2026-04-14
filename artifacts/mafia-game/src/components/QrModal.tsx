import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

interface QrModalProps {
  code: string;
  url: string;
  onClose: () => void;
}

export function QrModal({ code, url, onClose }: QrModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  function handleShare() {
    if (navigator.share) {
      navigator.share({ url }).catch((err: unknown) => {
        const isAbort = err instanceof Error && err.name === "AbortError";
        if (!isAbort) {
          navigator.clipboard.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }).catch(() => {});
        }
      });
    } else {
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch(() => {});
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: "hsl(20 10% 5% / 0.92)" }}
      onClick={onClose}
    >
      <div
        className="relative max-w-xs w-full rounded-sm p-6 space-y-5 text-center"
        style={{
          background: "hsl(20 15% 8%)",
          border: "1px solid hsl(43 74% 49% / 0.5)",
          boxShadow: "0 0 40px hsl(43 74% 49% / 0.12)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute top-3 right-3 text-[hsl(35_15%_45%)] hover:text-[hsl(43_74%_49%)] transition-colors text-lg leading-none"
          onClick={onClose}
          aria-label="Close"
        >
          ✕
        </button>

        <div className="space-y-1">
          <div className="noir-type text-xs tracking-widest text-[hsl(43_74%_49%/0.6)] uppercase">
            Scan to Join
          </div>
          <h2 className="noir-headline text-xl gold-text">Room {code}</h2>
        </div>

        <div
          className="inline-block p-3 rounded-sm"
          style={{ background: "hsl(0 0% 100%)" }}
        >
          <QRCodeSVG
            value={url}
            size={200}
            bgColor="#ffffff"
            fgColor="#1a1108"
            level="M"
          />
        </div>

        <p className="text-[hsl(35_15%_40%)] text-xs">
          Point a camera at the code to open the game directly
        </p>

        <button className="btn-gold w-full text-sm" onClick={handleShare}>
          {copied ? "Link Copied!" : "Share Link"}
        </button>

        <button className="btn-ghost w-full text-sm" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
