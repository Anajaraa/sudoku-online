"use client";

import { useEffect, useRef } from "react";
import { getDrawing, saveDrawing } from "@/lib/storage";

export type DrawMode = "input" | "pencil" | "eraser";

const PENCIL_COLOR = "rgba(70, 70, 75, 0.8)";
const PENCIL_WIDTH = 2.5;
const ERASER_WIDTH = 26;

interface DrawingCanvasProps {
  puzzleId: number;
  resetToken: number;
  mode: DrawMode;
  className?: string;
}

export function DrawingCanvas({ puzzleId, resetToken, mode, className = "" }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  // Keeps the canvas's backing resolution matched 1:1 to its rendered box
  // (which spans the full content width, not just the square board — it
  // isn't necessarily square), redrawing the saved doodle any time the box
  // resizes so strokes never stretch/distort.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    function redraw() {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const saved = getDrawing(puzzleId);
      if (saved) {
        const img = new window.Image();
        img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        img.src = saved;
      }
    }

    function resize() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        redraw();
      }
    }

    resize();
    redraw();

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [puzzleId, resetToken]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function applyToolStyle(ctx: CanvasRenderingContext2D) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (mode === "pencil") {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = PENCIL_COLOR;
      ctx.fillStyle = PENCIL_COLOR;
      ctx.lineWidth = PENCIL_WIDTH;
    } else {
      // Fully opaque regardless of the pencil's last color/alpha, so a
      // single pass over a mark erases it completely instead of fading it.
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
      ctx.fillStyle = "rgba(0,0,0,1)";
      ctx.lineWidth = ERASER_WIDTH;
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (mode === "input") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const point = getPoint(e);
    lastPointRef.current = point;

    // Draw a dot immediately so a simple tap (no drag) still marks/erases.
    applyToolStyle(ctx);
    ctx.beginPath();
    ctx.arc(point.x, point.y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (mode === "input" || !isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const last = lastPointRef.current;
    if (!canvas || !ctx || !last) return;
    const point = getPoint(e);

    applyToolStyle(ctx);
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();

    lastPointRef.current = point;
  }

  function handlePointerUp() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) saveDrawing(puzzleId, canvas.toDataURL("image/png"));
  }

  return (
    <canvas
      ref={canvasRef}
      className={`h-full w-full ${mode !== "input" ? "outline-dashed outline-2 outline-[var(--kawaii-pink-deep)]/40" : ""} ${className}`}
      style={{ pointerEvents: mode === "input" ? "none" : "auto", touchAction: "none" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    />
  );
}
