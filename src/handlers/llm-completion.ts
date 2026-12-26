/**
 * Lazy runtime facade for OMP's in-process completion.
 *
 * The static `@oh-my-pi/pi-ai/stream` import pulls Bun-only host modules, so
 * tests and extension load stay Node-safe until a completion is actually made.
 */
import type { Api, AssistantMessage, Context, Model, SimpleStreamOptions } from "@oh-my-pi/pi-ai";

export type CompleteSimpleFn = <TApi extends Api>(
  model: Model<TApi>,
  context: Context,
  options?: SimpleStreamOptions,
) => Promise<AssistantMessage>;

interface CompletionRuntime {
  completeSimple: CompleteSimpleFn;
  legacySystemPrompt: boolean;
}

let loaded: Promise<CompletionRuntime> | null = null;

async function loadCompleteSimple(): Promise<CompletionRuntime> {
  try {
    const mod = await import("@oh-my-pi/pi-ai/stream");
    return { completeSimple: mod.completeSimple as CompleteSimpleFn, legacySystemPrompt: false };
  } catch (primaryError) {
    try {
      // Node/tsx test runs cannot load OMP's Bun-only stream module.
      const mod = await import("@earendil-works/pi-ai/compat");
      return { completeSimple: mod.completeSimple as CompleteSimpleFn, legacySystemPrompt: true };
    } catch {
      throw primaryError;
    }
  }
}

export const completeSimple: CompleteSimpleFn = async (model, context, options) => {
  loaded ??= loadCompleteSimple();
  const runtime = await loaded;
  const projected = runtime.legacySystemPrompt && Array.isArray(context.systemPrompt)
    ? { ...context, systemPrompt: context.systemPrompt.join("\n\n") }
    : context;
  return runtime.completeSimple(model, projected as Context, options);
};
