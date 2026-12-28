# Disable provider reasoning when thinking is off

## Why

An explicit `llmThinkingOverride: "off"` (the default whenever `llmModelOverride` is set) still let a reasoning-capable model spend its entire output budget on hidden thinking. Consolidation proposals stopped with a `length` stop and surfaced as "the model returned an invalid proposal".

Tier: mini. Capabilities: `background-review` (direct completion request options), `consolidation` (proposal prompt entry-copy wording). Not breaking.

## What Changes

- Direct completions pass `disableReasoning: true` when the model supports reasoning and the effective thinking level is `off`. The reasoning setting stays omitted in that case, as before.
- The automatic consolidation proposal prompt tells the model to copy each entry without the `memory-context` wrapper, its preamble, the END MEMORY line, or the Usage Signals section.

## Capabilities

### Modified Capabilities

None. Both behaviors are added as `ADDED Requirements` deltas.

## Impact

- **Code**: `src/handlers/review-memory-ops.ts`, `src/handlers/consolidation-proposal.ts`.
- **Tests**: `tests/handlers/review-memory-ops.test.ts`, `tests/handlers/consolidation-proposal.test.ts`.
- **User-visible**: `llmThinkingOverride: "off"` now actually disables reasoning where the provider supports an off switch, so background review, flush, correction and consolidation stop truncating on reasoning tokens.

## Out of scope

- Non-`off` thinking levels.
- Subprocess (`pi -p`) thinking behavior.
- Model/provider fallback chains or OpenAI-compatible compat detection.
- Changing any existing requirement text.
