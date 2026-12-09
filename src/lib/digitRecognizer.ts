// Recognizes a handwritten digit (0-9) drawn by touch/stylus, fully on-device.
//
// The network is the classic CNTK "103D" MNIST CNN (conv-pool-conv-pool-dense),
// taken from the public ONNX Model Zoo (onnx/models, MIT licensed) and
// hand-implemented here as plain array math instead of pulling in a multi-MB
// WASM runtime (onnxruntime-web) just to run six tiny tensors. Weights live in
// public/mnist-weights.json, extracted once from the original .onnx file.
//
// Architecture (verified against the model's graph + weight shapes):
//   conv 5x5, 1->8,  pad=SAME, stride=1 -> relu -> maxpool 2x2 stride 2
//   conv 5x5, 8->16, pad=SAME, stride=1 -> relu -> maxpool 3x3 stride 3
//   flatten (16x4x4=256) -> dense -> 10 logits
//
// Preprocessing matches the original MNIST convention the model was trained
// on: grayscale, white digit on black background, pixel values in [0, 1],
// digit scaled into a 20x20 box and centered by mass in a 28x28 frame.

interface Weights {
  conv1W: Float32Array; // [8,1,5,5]
  conv1B: Float32Array; // [8]
  conv2W: Float32Array; // [16,8,5,5]
  conv2B: Float32Array; // [16]
  denseW: Float32Array; // [256,10] flat, row-major
  denseB: Float32Array; // [10]
}

let weightsPromise: Promise<Weights> | null = null;

async function loadWeights(): Promise<Weights> {
  const res = await fetch("/mnist-weights.json");
  const raw = (await res.json()) as Record<string, { dims: number[]; data: number[] }>;
  return {
    conv1W: Float32Array.from(raw.Parameter5.data),
    conv1B: Float32Array.from(raw.Parameter6.data),
    conv2W: Float32Array.from(raw.Parameter87.data),
    conv2B: Float32Array.from(raw.Parameter88.data),
    denseW: Float32Array.from(raw.Parameter193.data),
    denseB: Float32Array.from(raw.Parameter194.data),
  };
}

function getWeights(): Promise<Weights> {
  if (!weightsPromise) weightsPromise = loadWeights();
  return weightsPromise;
}

interface Tensor {
  data: Float32Array;
  c: number;
  h: number;
  w: number;
}

// SAME padding, stride 1, odd kernel -> output spatial size equals input's.
function conv2dSame(input: Tensor, weight: Float32Array, bias: Float32Array, outC: number, k: number): Tensor {
  const { data: inData, c: inC, h: H, w: W } = input;
  const pad = (k - 1) / 2;
  const out = new Float32Array(outC * H * W);
  for (let oc = 0; oc < outC; oc++) {
    const b = bias[oc];
    for (let oy = 0; oy < H; oy++) {
      for (let ox = 0; ox < W; ox++) {
        let sum = b;
        for (let ic = 0; ic < inC; ic++) {
          const inBase = ic * H * W;
          const wBase = ((oc * inC + ic) * k) * k;
          for (let ky = 0; ky < k; ky++) {
            const iy = oy - pad + ky;
            if (iy < 0 || iy >= H) continue;
            const inRow = inBase + iy * W;
            const wRow = wBase + ky * k;
            for (let kx = 0; kx < k; kx++) {
              const ix = ox - pad + kx;
              if (ix < 0 || ix >= W) continue;
              sum += inData[inRow + ix] * weight[wRow + kx];
            }
          }
        }
        out[(oc * H + oy) * W + ox] = sum;
      }
    }
  }
  return { data: out, c: outC, h: H, w: W };
}

function reluInPlace(t: Tensor): Tensor {
  for (let i = 0; i < t.data.length; i++) {
    if (t.data[i] < 0) t.data[i] = 0;
  }
  return t;
}

function maxPool(input: Tensor, k: number, stride: number): Tensor {
  const { data: inData, c: C, h: H, w: W } = input;
  const outH = Math.floor((H - k) / stride) + 1;
  const outW = Math.floor((W - k) / stride) + 1;
  const out = new Float32Array(C * outH * outW);
  for (let ch = 0; ch < C; ch++) {
    const inBase = ch * H * W;
    for (let oy = 0; oy < outH; oy++) {
      for (let ox = 0; ox < outW; ox++) {
        let max = -Infinity;
        const startY = oy * stride;
        const startX = ox * stride;
        for (let ky = 0; ky < k; ky++) {
          const row = inBase + (startY + ky) * W;
          for (let kx = 0; kx < k; kx++) {
            const v = inData[row + startX + kx];
            if (v > max) max = v;
          }
        }
        out[(ch * outH + oy) * outW + ox] = max;
      }
    }
  }
  return { data: out, c: C, h: outH, w: outW };
}

function dense(flat: Float32Array, weight: Float32Array, bias: Float32Array, outDim: number): Float32Array {
  const inDim = flat.length;
  const out = new Float32Array(outDim);
  for (let o = 0; o < outDim; o++) {
    let sum = bias[o];
    for (let i = 0; i < inDim; i++) {
      sum += flat[i] * weight[i * outDim + o];
    }
    out[o] = sum;
  }
  return out;
}

function softmax(logits: Float32Array): Float32Array {
  const max = Math.max(...logits);
  const exps = Array.from(logits, (v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return Float32Array.from(exps, (v) => v / sum);
}

async function forward(input28x28: Float32Array): Promise<Float32Array> {
  const w = await getWeights();
  const input: Tensor = { data: input28x28, c: 1, h: 28, w: 28 };
  let t = conv2dSame(input, w.conv1W, w.conv1B, 8, 5);
  t = reluInPlace(t);
  t = maxPool(t, 2, 2); // -> 8x14x14
  t = conv2dSame(t, w.conv2W, w.conv2B, 16, 5);
  t = reluInPlace(t);
  t = maxPool(t, 3, 3); // -> 16x4x4 (256)
  const logits = dense(t.data, w.denseW, w.denseB, 10);
  return softmax(logits);
}

export interface DigitPrediction {
  digit: number;
  confidence: number;
}

/**
 * Takes a 28x28 grayscale image (values 0..1, white ink on black background,
 * already cropped/centered MNIST-style) and returns the predicted digit 0-9
 * with its softmax confidence.
 */
export async function recognizeDigitImage(input28x28: Float32Array): Promise<DigitPrediction> {
  const probs = await forward(input28x28);
  let best = 0;
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[best]) best = i;
  }
  return { digit: best, confidence: probs[best] };
}

/**
 * Converts a raw ink-coverage grid (any size, values 0..1, higher = more ink)
 * into the 28x28 MNIST-style input the network expects: cropped to the ink's
 * bounding box, scaled to fit a 20x20 box preserving aspect ratio, and
 * centered by its center of mass in the 28x28 frame.
 */
export function prepareMnistInput(
  source: Float32Array,
  srcW: number,
  srcH: number
): Float32Array | null {
  let minX = srcW, minY = srcH, maxX = -1, maxY = -1;
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      if (source[y * srcW + x] > 0.1) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null; // nothing drawn

  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  const scale = 20 / Math.max(boxW, boxH);
  const destW = Math.max(1, Math.round(boxW * scale));
  const destH = Math.max(1, Math.round(boxH * scale));

  // Nearest-neighbor resize of the cropped ink into a destW x destH buffer.
  const resized = new Float32Array(destW * destH);
  for (let y = 0; y < destH; y++) {
    const srcY = minY + Math.min(boxH - 1, Math.floor(y / scale));
    for (let x = 0; x < destW; x++) {
      const srcX = minX + Math.min(boxW - 1, Math.floor(x / scale));
      resized[y * destW + x] = source[srcY * srcW + srcX];
    }
  }

  // Center of mass, to place the digit the way MNIST's own preprocessing does.
  let sum = 0, sumX = 0, sumY = 0;
  for (let y = 0; y < destH; y++) {
    for (let x = 0; x < destW; x++) {
      const v = resized[y * destW + x];
      sum += v;
      sumX += v * x;
      sumY += v * y;
    }
  }
  const comX = sum > 0 ? sumX / sum : destW / 2;
  const comY = sum > 0 ? sumY / sum : destH / 2;

  const offsetX = Math.round(14 - comX);
  const offsetY = Math.round(14 - comY);

  const out = new Float32Array(28 * 28);
  for (let y = 0; y < destH; y++) {
    const ty = y + offsetY;
    if (ty < 0 || ty >= 28) continue;
    for (let x = 0; x < destW; x++) {
      const tx = x + offsetX;
      if (tx < 0 || tx >= 28) continue;
      out[ty * 28 + tx] = resized[y * destW + x];
    }
  }
  return out;
}
