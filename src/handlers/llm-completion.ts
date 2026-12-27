/**
 * Lazy runtime facade for OMP's in-process completion.
 *
 * The static `@oh-my-pi/pi-ai` import pulls Bun-only host modules, so extension
 * load stays cheap until a completion is actually made. Import the package root:
 * OMP's legacy-pi shim remaps `@oh-my-pi/pi-ai` but not its `/stream` subpath.
 */
import type { Api, AssistantMessage, Context, Model, SimpleStreamOptions } from "@oh-my-pi/pi-ai";

export type CompleteSimpleFn = <TApi extends Api>(
  model: Model<TApi>,
  context: Context,
  options?: SimpleStreamOptions,
) => Promise<AssistantMessage>;

let loaded: Promise<CompleteSimpleFn> | null = null;

async function loadCompleteSimple(): Promise<CompleteSimpleFn> {
  const mod = await import("@oh-my-pi/pi-ai");
  return mod.completeSimple as CompleteSimpleFn;
}

export const completeSimple: CompleteSimpleFn = async (model, context, options) => {
  loaded ??= loadCompleteSimple();
  const fn = await loaded;
  return fn(model, context, options);
};
