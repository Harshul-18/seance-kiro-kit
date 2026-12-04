/**
 * The oracle: a small language model running entirely in the browser
 * (WebLLM on WebGPU) that rewrites a message as a terse telegram.
 *
 * The library is imported dynamically, so nothing is downloaded until the
 * user taps "Awaken the oracle". Every answer is validated, and anything
 * slow, empty, too long or missing a number falls back to the rule-based
 * scribe (R3.3).
 */

import type { MLCEngine } from '@mlc-ai/web-llm';
import { validateOracle } from '../core/oracleCheck';
import { MAX_BODY } from '../core/frame';

const MODEL_F16 = 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC';
const MODEL_F32 = 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC';
const TIMEOUT_MS = 10_000;

let engine: MLCEngine | null = null;

interface GpuAdapter {
  features: { has(name: string): boolean };
}
interface GpuNavigator {
  gpu?: { requestAdapter(): Promise<GpuAdapter | null> };
}

async function adapter(): Promise<GpuAdapter | null> {
  const gpu = (navigator as unknown as GpuNavigator).gpu;
  if (!gpu) return null;
  try {
    return await gpu.requestAdapter();
  } catch {
    return null;
  }
}

/** True when this device has WebGPU, which the oracle needs. */
export async function isAvailable(): Promise<boolean> {
  return (await adapter()) !== null;
}

export function isAwake(): boolean {
  return engine !== null;
}

/** Download (or load from cache) and start the model. */
export async function awaken(onProgress: (fraction: number, text: string) => void): Promise<void> {
  if (engine) return;
  const a = await adapter();
  if (!a) throw new Error('WebGPU is not available');
  // f16 shaders are faster and smaller, but not every GPU supports them.
  const model = a.features.has('shader-f16') ? MODEL_F16 : MODEL_F32;
  const { CreateMLCEngine } = await import('@mlc-ai/web-llm');
  engine = await CreateMLCEngine(model, {
    initProgressCallback: (r) => onProgress(r.progress, r.text),
  });
}

const SYSTEM = `You rewrite messages as terse telegrams for a slow radio link.
Rules: at most ${Math.min(MAX_BODY, 80)} characters. Uppercase. Keep every number, name and place exactly. Add no new facts. Drop filler words. Use short words and abbreviations (T7 for turbine 7). Output the telegram only, on one line.`;

const EXAMPLES: Array<[string, string]> = [
  ["Tell the base we're stuck at turbine 7, need help before dark", 'STUCK AT T7. SEND HELP BEFORE DUSK.'],
  ['Hi, I think the battery on the drone is almost empty, I will land near the north gate in 10 minutes', 'DRONE BATTERY LOW. LANDING NORTH GATE IN 10 MIN.'],
];

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

/**
 * Ask the oracle for a telegram. Returns null when the oracle is asleep,
 * too slow, or its answer fails validation: the caller then keeps the
 * rule-based telegram.
 */
export async function shorten(text: string): Promise<string | null> {
  if (!engine || text.trim() === '') return null;
  const messages = [
    { role: 'system' as const, content: SYSTEM },
    ...EXAMPLES.flatMap(([q, a]) => [
      { role: 'user' as const, content: q },
      { role: 'assistant' as const, content: a },
    ]),
    { role: 'user' as const, content: text },
  ];
  try {
    const reply = await withTimeout(
      engine.chat.completions.create({ messages, temperature: 0.2, max_tokens: 60 }),
      TIMEOUT_MS,
    );
    if (reply === null) {
      // Too slow: stop generating so the next request isn't queued behind it.
      engine.interruptGenerate();
      return null;
    }
    const content = reply.choices[0]?.message.content ?? '';
    return validateOracle(text, content);
  } catch {
    return null;
  }
}
