// Compare short recordings locally. A null pitch means silence or an unvoiced frame.
import { norm, shadowScore } from "./shadow.js";

export function yin(x, rate) {
  const high = Math.min(Math.floor(rate / 70), x.length >> 1);
  const low = Math.floor(rate / 450);
  const d = new Float32Array(high + 1);
  let total = 0;
  for (let lag = 1; lag <= high; lag++) {
    let sum = 0;
    for (let i = 0; i < x.length - high; i++) sum += (x[i] - x[i + lag]) ** 2;
    total += sum;
    d[lag] = total ? sum * lag / total : 1;
    if (lag > low + 1 && d[lag-1] < 0.15 && d[lag] >= d[lag-1]) {
      const a = d[lag-2], b = d[lag-1], c = d[lag];
      return rate / (lag - 1 + (a - c) / (2 * (a - 2*b + c) || 1));
    }
  }
  return null;
}

export function normalise(hz) {
  const voiced = hz.filter(v => v > 0).sort((a,b) => a-b);
  const mid = voiced.length >> 1;
  const median = voiced.length % 2 ? voiced[mid] : (voiced[mid-1] + voiced[mid]) / 2;
  return hz.map(v => v > 0 ? 12 * Math.log2(v / median) : null);
}

export function dtw(a, b) {
  if (!a.length || !b.length) return [];
  const cost = Array.from({ length: a.length+1 }, () => new Float32Array(b.length+1).fill(Infinity));
  cost[0][0] = 0;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    cost[i][j] = Math.abs(a[i-1] - b[j-1]) + Math.min(cost[i-1][j-1], cost[i-1][j]+0.04, cost[i][j-1]+0.04);
  }
  const path = [];
  let i = a.length, j = b.length;
  while (i && j) {
    path.push([i-1, j-1]);
    const diag = cost[i-1][j-1], up = cost[i-1][j]+0.04, left = cost[i][j-1]+0.04;
    if (diag <= up && diag <= left) { i--; j--; }
    else if (up < left) i--;
    else j--;
  }
  return path.reverse();
}

function frames(buffer) {
  // Average to 8 kHz, then estimate F0 on overlapping 40 ms windows.
  const src = buffer.getChannelData(0), step = buffer.sampleRate / 8000;
  const x = new Float32Array(Math.min(120000, Math.floor(src.length / step)));
  for (let i = 0; i < x.length; i++) {
    const start = Math.floor(i * step), end = Math.floor((i+1)*step);
    for (let k = start; k < end; k++) x[i] += src[k] / (end-start);
  }
  const rms = [];
  for (let i = 0; i+320 <= x.length; i += 80) {
    let power = 0;
    for (let k = i; k < i+80; k++) power += x[k] ** 2;
    rms.push(Math.sqrt(power / 80));
  }
  const peak = Math.max(0,...rms);
  const start = rms.findIndex(v => v > peak * 0.06);
  const end = rms.findLastIndex(v => v > peak * 0.06);
  if (peak < 0.001 || end-start < 12) throw new Error("Too little sound. Move closer and try again.");
  const energy = rms.slice(start,end+1).map(v => Math.sqrt(v / peak));
  const hz = energy.map((v,i) => v < 0.16 ? null : yin(x.subarray((start+i)*80,(start+i)*80+320),8000));
  return { energy, pitch: normalise(hz) };
}

const score = loss => Math.round(100 * Math.max(0, 1-loss));
export function compare(model, recording, line, heard) {
  const a = frames(model), b = frames(recording), path = dtw(a.energy,b.energy);
  let timing = 0, pitch = 0, voiced = 0;
  const ref = [], mine = [], losses = [];
  for (const [i,j] of path) {
    const delta = Math.abs(a.energy[i]-b.energy[j]) + Math.abs(i/a.energy.length - j/b.energy.length);
    const x = a.pitch[i], y = b.pitch[j];
    const gap = x == null || y == null ? null : Math.min(1, Math.abs(x-y)/8);
    timing += delta;
    if (gap !== null) { pitch += gap; voiced++; }
    ref.push(x); mine.push(y); losses.push([i, delta + (gap ?? 0)]);
  }
  if (voiced < 5) throw new Error("Try a clear, steady voice so we can measure pitch.");
  const scores = {};
  if (heard) scores.Words = shadowScore(heard,line.ja,line.kana);
  scores.Rhythm = score(timing/path.length + Math.abs(a.energy.length-b.energy.length)/Math.max(a.energy.length,b.energy.length)*0.5);
  scores.Pitch = score(pitch/voiced);
  // Estimate a word region from its fraction of the reference reading.
  const words = line.kana.split(/\s+/).filter(Boolean);
  const parts = words.length > 1 || !Intl.Segmenter ? words :
    Array.from(new Intl.Segmenter("ja",{ granularity:"word" }).segment(line.kana)).filter(t => t.isWordLike).map(t => t.segment);
  const length = parts.join("").length;
  let pos = 0, weak = 0, worst = -1;
  parts.forEach((part,k) => {
    const start = pos; pos += part.length;
    const window = losses.filter(([i]) => i*length >= start*a.energy.length && i*length < pos*a.energy.length);
    const miss = heard && norm(heard) !== norm(line.ja) && !norm(heard).includes(norm(part)) ? 0.35 : 0;
    const loss = miss + window.reduce((s,x) => s+x[1],0)/Math.max(1,window.length);
    if (loss > worst) { weak = k; worst = loss; }
  });
  const values = Object.values(scores);
  return { scores, overall: Math.round(values.reduce((a,b) => a+b,0)/values.length), ref, mine, weak, parts };
}
