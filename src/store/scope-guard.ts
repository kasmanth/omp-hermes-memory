/**
 * Scope guard — heuristics that detect project-specific content and prevent it
 * from being written into global USER.md / MEMORY.md.
 *
 * The LLM is instructed via prompts to route repo-specific facts to the
 * "project" target, but prompts are not reliable. This module provides a
 * high-confidence backstop: when content matches strong project signals, the
 * add path rejects it with a redirect to target="project".
 *
 * Design principle: only reject on HIGH-confidence signals. The cost of a
 * false positive (blocking a legitimate global memory) is a confusing error;
 * the cost of a false negative (letting project content into global memory) is
 * remediable later. We err on the side of blocking only obvious cases.
 */

export interface ScopeViolation {
  violated: true;
  detectedSignals: string[];
  suggestedTarget: "project";
}

export interface ScopeOk {
  violated: false;
}

export type ScopeCheckResult = ScopeViolation | ScopeOk;

const STRONG_PROJECT_SIGNALS: ReadonlyArray<{ name: string; pattern: RegExp }> = [
  { name: "file path", pattern: /(?:^|\s)(?:\/[\w.-]+){2,}|~\/[\w.-]+(?:\/[\w.-]+)+|[A-Za-z]:\\[^\s]+/ },
  { name: "source path", pattern: /\b(?:src|tests|test|docs|lib|scripts|cmd|pkg|internal)\b\/[\w./-]+\.(?:ts|js|py|go|rs|java|md|json|yml|yaml|toml)\b/ },
  { name: "code identifier", pattern: /\b(?:function|class|def|const|let|var|import|export|interface|type|enum)\s+\w+/ },
  { name: "module specifier", pattern: /(?:\.\.?\/[\w./-]+)|(?:@[a-z][\w-]*\/[a-z][\w-]*)/ },
  { name: "project self-reference", pattern: /(?:\b(?:this repo|this project|the repo|the project|our repo)\b)|(?:这个|本|当前|该)(?:仓库|项目)|(?:仓库|项目)(?:里的|中的)/ },
  { name: "repo reference", pattern: /\b(?:[a-z][\w-]*[-_\d][\w-]*\/[a-z][\w-]*|[a-z][\w-]*\/[a-z][\w-]*[-_\d][\w-]*)\b/i },
  { name: "version number", pattern: /\bv?\d+\.\d+\.\d+(?:-[\w.]+)?\b/ },
  { name: "project self-reference", pattern: /\b(?:this repo|this project|the repo|the project|our repo)\b/i },
  { name: "config artifact", pattern: /\b(?:package\.json|tsconfig\.json|wrangler\.(?:toml|jsonc?)|Cargo\.toml|go\.mod|pom\.xml|build\.gradle|docker-compose|Dockerfile|\.env|Makefile|pyproject\.toml)\b/ },
  { name: "git ref", pattern: /\b(?:branch|commit|PR|MR|merge request) [\w./#-]+\b/i },
  { name: "build command", pattern: /\b(?:npm|pnpm|yarn|cargo|go|pip|poetry|make|docker|kubectl|terraform)\s+(?:install|run|build|test|deploy|exec|sync)\b/ },
];

export function checkScopeViolation(content: string): ScopeCheckResult {
  const detectedSignals: string[] = [];
  for (const { name, pattern } of STRONG_PROJECT_SIGNALS) {
    if (pattern.test(content)) detectedSignals.push(name);
  }
  return detectedSignals.length === 0
    ? { violated: false }
    : { violated: true, detectedSignals, suggestedTarget: "project" };
}

export function scopeViolationMessage(
  rawTarget: "memory" | "user",
  signals: string[],
): string {
  const targetLabel = rawTarget === "user" ? "USER.md" : "global MEMORY.md";
  return (
    `This entry looks project-specific (signals: ${signals.join(", ")}) and does not belong in ${targetLabel}. ` +
    `Use target="project" instead so it is scoped to the active repository. ` +
    "USER.md is for person-level facts only (identity, role, preferences across projects); " +
    "global MEMORY.md is for cross-project environment/tool facts only."
  );
}
