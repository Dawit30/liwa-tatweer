"use client";

import { useEffect, useRef, useState } from "react";

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
  }
}

/**
 * Rear-camera QR reader. Uses the built-in BarcodeDetector where the browser has
 * one (Chrome on Android) and falls back to jsQR (Safari, Firefox).
 * Calls onCode once per distinct code; onError when no camera can be opened.
 */
export function QrScanner({ onCode, onError }: { onCode: (text: string) => void; onError: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const cb = useRef({ onCode, onError });
  cb.current = { onCode, onError };

  useEffect(() => {
    let stream: MediaStream | undefined;
    let frame = 0;
    let stopped = false;
    let last = "";

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      } catch {
        cb.current.onError();
        return;
      }
      if (stopped || !video.current) return stream.getTracks().forEach((t) => t.stop());
      const v = video.current;
      v.srcObject = stream;
      await v.play().catch(() => undefined);
      setOn(true);

      const native = window.BarcodeDetector ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
      const jsQR = native ? null : (await import("jsqr")).default;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      const tick = async () => {
        if (stopped) return;
        if (v.readyState >= 2) {
          let text: string | undefined;
          if (native) text = (await native.detect(v).catch(() => []))[0]?.rawValue;
          else if (jsQR && ctx) {
            // Downscale: plenty for a QR on a phone screen, and much cheaper.
            const scale = Math.min(1, 640 / v.videoWidth);
            canvas.width = v.videoWidth * scale;
            canvas.height = v.videoHeight * scale;
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
            text = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data;
          }
          if (text && text !== last) {
            last = text;
            cb.current.onCode(text);
          }
        }
        frame = requestAnimationFrame(tick);
      };
      tick();
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="scanner" data-on={on || undefined}>
      <video ref={video} muted playsInline aria-label="Camera" />
      <i aria-hidden="true" />
    </div>
  );
}
