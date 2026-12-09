"use client";

import { useEffect, useRef } from "react";
import { getDrawing, saveDrawing } from "@/lib/storage";
import { prepareMnistInput, recognizeDigitImage } from "@/lib/digitRecognizer";

export type DrawMode = "input" | "pencil" | "eraser" | "write";

const PENCIL_COLOR = "rgba(70, 70, 75, 0.8)";
const PENCIL_WIDTH = 2.5;
const ERASER_WIDTH = 26;
const WRITE_COLOR = "#6C63D9";
const WRITE_WIDTH = 6;
// Below this softmax confidence, a written digit is too ambiguous to trust —
// the scratch is cleared but the cell is left untouched so the player can
// just try writing it again.
const WRITE_CONFIDENCE_THRESHOLD = 0.55;
// How long to wait after the last stroke before recognizing, so multi-stroke
// digits (a "4" lifted mid-draw, a crossed "7") get combined into one attempt.
const WRITE_DEBOUNCE_MS = 550;

interface Point {
  x: number;
  y: number;
}

interface DrawingCanvasProps {
  puzzleId: number;
  resetToken: number;
  mode: DrawMode;
  boardRef: React.RefObject<HTMLDivElement | null>;
  selectedCell: number | null;
  onRecognizedDigit: (digit: number) => void;
  className?: string;
}

export function DrawingCanvas({
  puzzleId,
  resetToken,
  mode,
  boardRef,
  selectedCell,
  onRecognizedDigit,
  className = "",
}: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<Point | null>(null);
  const writeStrokesRef = useRef<Point[][]>([]);
  const writeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Leaving "write" mode mid-gesture abandons whatever was being written —
  // don't let a stale debounced recognition fire later into a cell the
  // player has since moved on from.
  useEffect(() => {
    if (mode !== "write") {
      if (writeTimerRef.current) {
        clearTimeout(writeTimerRef.current);
        writeTimerRef.current = null;
      }
      writeStrokesRef.current = [];
    }
  }, [mode]);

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
    } else if (mode === "write") {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = WRITE_COLOR;
      ctx.fillStyle = WRITE_COLOR;
      ctx.lineWidth = WRITE_WIDTH;
    } else {
      // Fully opaque regardless of the pencil's last color/alpha, so a
      // single pass over a mark erases it completely instead of fading it.
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
      ctx.fillStyle = "rgba(0,0,0,1)";
      ctx.lineWidth = ERASER_WIDTH;
    }
  }

  // The selected cell's on-screen rect, converted into this canvas's pixel
  // space and padded generously so a stroke that overflows the cell a bit is
  // still captured whole.
  function getSelectedCellRectPx() {
    const canvas = canvasRef.current;
    const boardEl = boardRef.current;
    if (!canvas || !boardEl || selectedCell === null) return null;
    const canvasRect = canvas.getBoundingClientRect();
    const boardRect = boardEl.getBoundingClientRect();
    if (canvasRect.width === 0 || canvasRect.height === 0) return null;

    const row = Math.floor(selectedCell / 9);
    const col = selectedCell % 9;
    const cellW = boardRect.width / 9;
    const cellH = boardRect.height / 9;
    const padX = cellW * 0.5;
    const padY = cellH * 0.5;
    const left = boardRect.left + col * cellW - padX;
    const top = boardRect.top + row * cellH - padY;
    const scaleX = canvas.width / canvasRect.width;
    const scaleY = canvas.height / canvasRect.height;

    return {
      x: (left - canvasRect.left) * scaleX,
      y: (top - canvasRect.top) * scaleY,
      width: (cellW + padX * 2) * scaleX,
      height: (cellH + padY * 2) * scaleY,
    };
  }

  async function processWrittenStrokes() {
    const strokes = writeStrokesRef.current;
    writeStrokesRef.current = [];
    const canvas = canvasRef.current;
    const rect = getSelectedCellRectPx();
    if (!canvas || !rect || strokes.length === 0) return;

    const off = document.createElement("canvas");
    off.width = Math.max(1, Math.round(rect.width));
    off.height = Math.max(1, Math.round(rect.height));
    const octx = off.getContext("2d");
    if (!octx) return;
    octx.lineCap = "round";
    octx.lineJoin = "round";
    octx.strokeStyle = "black";
    octx.fillStyle = "black";
    octx.lineWidth = WRITE_WIDTH;
    for (const stroke of strokes) {
      if (stroke.length === 0) continue;
      if (stroke.length === 1) {
        octx.beginPath();
        octx.arc(stroke[0].x - rect.x, stroke[0].y - rect.y, octx.lineWidth / 2, 0, Math.PI * 2);
        octx.fill();
        continue;
      }
      octx.beginPath();
      octx.moveTo(stroke[0].x - rect.x, stroke[0].y - rect.y);
      for (let i = 1; i < stroke.length; i++) {
        octx.lineTo(stroke[i].x - rect.x, stroke[i].y - rect.y);
      }
      octx.stroke();
    }

    const imgData = octx.getImageData(0, 0, off.width, off.height);
    const coverage = new Float32Array(off.width * off.height);
    for (let i = 0; i < coverage.length; i++) coverage[i] = imgData.data[i * 4 + 3] / 255;
    const mnistInput = prepareMnistInput(coverage, off.width, off.height);

    // Each attempt is independent: clear the scratch either way so the
    // player always starts their next try from a clean cell.
    const vctx = canvas.getContext("2d");
    vctx?.clearRect(rect.x, rect.y, rect.width, rect.height);
    saveDrawing(puzzleId, canvas.toDataURL("image/png"));

    if (!mnistInput) return;
    const { digit, confidence } = await recognizeDigitImage(mnistInput);
    if (confidence >= WRITE_CONFIDENCE_THRESHOLD) {
      onRecognizedDigit(digit);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (mode === "input") return;
    if (mode === "write" && selectedCell === null) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const point = getPoint(e);
    lastPointRef.current = point;

    if (mode === "write") {
      if (writeTimerRef.current) {
        clearTimeout(writeTimerRef.current);
        writeTimerRef.current = null;
      }
      writeStrokesRef.current.push([point]);
    }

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

    if (mode === "write") {
      const current = writeStrokesRef.current[writeStrokesRef.current.length - 1];
      current?.push(point);
    }

    lastPointRef.current = point;
  }

  function handlePointerUp() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) saveDrawing(puzzleId, canvas.toDataURL("image/png"));

    if (mode === "write") {
      if (writeTimerRef.current) clearTimeout(writeTimerRef.current);
      writeTimerRef.current = setTimeout(() => {
        writeTimerRef.current = null;
        void processWrittenStrokes();
      }, WRITE_DEBOUNCE_MS);
    }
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
