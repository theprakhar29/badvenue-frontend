import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

/**
 * Renders a live camera feed and continuously scans it for a QR code using
 * jsQR (pure JS, decodes from raw pixel data — no native dependency, works
 * anywhere getUserMedia does). Calls onDecode(text) at most once per
 * `cooldownMs` window so holding a scanned ticket in frame doesn't fire
 * the same result dozens of times per second.
 */
export default function CameraScanner({ onDecode, cooldownMs = 2000 }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const lastScanRef = useRef(0);
  const rafRef = useRef(null);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stream;

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" }, // prefer the back camera on phones
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setReady(true);
          tick();
        }
      } catch (err) {
        setError(
          err.name === "NotAllowedError"
            ? "Camera access was denied. Allow camera permission, or use manual entry below."
            : "Couldn't access the camera. Use manual entry below."
        );
      }
    }

    function tick() {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "dontInvert",
      });

      const now = Date.now();
      if (code && code.data && now - lastScanRef.current > cooldownMs) {
        lastScanRef.current = now;
        onDecode(code.data);
      }

      rafRef.current = requestAnimationFrame(tick);
    }

    start();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) {
    return <p className="max-w-sm text-center text-sm text-stub-500">{error}</p>;
  }

  return (
    <div className="relative w-full max-w-sm overflow-hidden rounded-lg border border-paper/20">
      <video ref={videoRef} className="w-full" playsInline muted />
      <canvas ref={canvasRef} className="hidden" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-navy-950/80 text-sm text-paper/60">
          Starting camera…
        </div>
      )}
      {ready && (
        <div className="pointer-events-none absolute inset-6 rounded-lg border-2 border-amber-500/70" />
      )}
    </div>
  );
}
