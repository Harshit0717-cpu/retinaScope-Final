"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export default function ScanImage({
  src,
  alt,
  opacity = 1,
  onFailure,
}: {
  src: string;
  alt: string;
  opacity?: number;
  onFailure?: () => void;
}) {
  const frame = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    // Next bypasses native lazy loading for data: and blob: URLs. Defer the
    // element itself so off-screen Grad-CAMs don't contend for decode time.
    if (!window.IntersectionObserver) {
      const id = requestAnimationFrame(() => setState("loading"));
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setState("loading");
        }
      },
      { rootMargin: "280px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <span ref={frame} className="image-frame">
      {state === "failed" ? (
        <span role="status">Image unavailable. Try a different file or repeat the screening.</span>
      ) : (
        <>
          {state !== "ready" && <span aria-hidden="true" className="sk" />}
          {state !== "idle" && (
            <Image
              src={src}
              fill
              unoptimized
              sizes="(max-width: 750px) 90vw, 38vw"
              alt={alt}
              decoding="async"
              loading="lazy"
              style={{ opacity: state === "ready" ? opacity : 0 }}
              onLoad={() => setState("ready")}
              onError={() => {
                setState("failed");
                onFailure?.();
              }}
            />
          )}
        </>
      )}
    </span>
  );
}
