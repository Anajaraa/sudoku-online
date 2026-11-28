"use client";

import { useEffect, useRef } from "react";
import { getDrawing, saveDrawing } from "@/lib/storage";

export type DrawMode = "input" | "pencil" | "eraser";

const CANVAS_SIZE = 640;
const PENCIL_COLOR = "rgba(74, 46, 57, 0.85)";
const PENCIL_WIDTH = 4;
const ERASER_WIDTH = 32;

interface DrawingCanvasProps {
  puzzleId: number;
  resetToken: number;
  mode: DrawMode;
  className?: string;
}

export function DrawingCanvas({ puzzleId, resetToken, mode, className }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  // Loads this puzzle's saved doodle (or blanks the canvas) whenever the
  // puzzle changes or a reset is requested; intentionally not reactive to
  // `mode`, which only affects how future strokes are drawn.
  useEffect(() => {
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
  }, [puzzleId, resetToken]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (mode === "input") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    lastPointRef.current = getPoint(e);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (mode === "input" || !isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const last = lastPointRef.current;
    if (!canvas || !ctx || !last) return;
    const point = getPoint(e);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (mode === "pencil") {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = PENCIL_COLOR;
      ctx.lineWidth = PENCIL_WIDTH;
    } else {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = ERASER_WIDTH;
    }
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
      width={CANVAS_SIZE}
      height={CANVAS_SIZE}
      className={className}
      style={{ pointerEvents: mode === "input" ? "none" : "auto", touchAction: "none" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    />
  );
}
