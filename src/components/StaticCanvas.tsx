"use client";

import { useEffect, useRef } from "react";

interface StaticCanvasProps {
  /** 0 = hidden, 0.04..0.20 = subtle snow, 1 = full channel-change static */
  opacity: number;
  /** Shows analog horizontal sync jitter bars during tuning */
  tuning?: boolean;
}

/**
 * Procedural analog TV static rendered onto a lightweight offscreen-sized canvas.
 * Stops animating completely when opacity === 0 to keep CPU usage at 0%.
 */
export function StaticCanvas({ opacity, tuning = false }: StaticCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (opacity <= 0.001) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const w = 240;
    const h = 180;
    canvas.width = w;
    canvas.height = h;

    const imgData = ctx.createImageData(w, h);
    const buf32 = new Uint32Array(imgData.data.buffer);
    let rafId = 0;
    let lastFrame = 0;
    const frameInterval = 1000 / 24;

    const draw = (time: number) => {
      rafId = requestAnimationFrame(draw);
      if (time - lastFrame < frameInterval) return;
      lastFrame = time;

      for (let i = 0; i < buf32.length; i++) {
        const v = (Math.random() * 255) | 0;
        buf32[i] = (255 << 24) | (v << 16) | (v << 8) | v;
      }
      ctx.putImageData(imgData, 0, 0);

      if (tuning) {
        // Subtle VHS / RF horizontal sync tear bars
        const barY = Math.floor(Math.random() * h);
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(0, barY, w, 2 + Math.floor(Math.random() * 6));
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(0, (barY + 18) % h, w, 3);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [opacity, tuning]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500"
      style={{
        opacity,
        imageRendering: "pixelated",
      }}
    />
  );
}
