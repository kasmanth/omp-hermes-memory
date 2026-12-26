import * as os from "node:os";
import * as path from "node:path";
import { DEFAULT_PROJECTS_MEMORY_DIR } from "./constants.ts";

export const AGENT_ROOT = resolveAgentRoot();
export const HERMES_MEMORY_DIR_NAME = "omp-hermes-memory";
export const LEGACY_PI_MEMORY_DIR_NAME = "pi-hermes-memory";
export const OMP_CONFIG_PATH = path.join(AGENT_ROOT, HERMES_MEMORY_DIR_NAME, "omp-hermes-memory.json");
export const OMP_SESSIONS_DIR = path.join(AGENT_ROOT, "sessions");

/** Legacy upstream/Pi agent root used only as a one-time data migration source. */
export function resolveLegacyPiAgentRoot(): string {
  return path.join(os.homedir(), ".pi", "agent");
}

export function resolveLegacyPiMemoryDir(): string {
  return path.join(resolveLegacyPiAgentRoot(), LEGACY_PI_MEMORY_DIR_NAME);
}

export function resolveLegacyPiConfigPath(): string {
  return path.join(resolveLegacyPiAgentRoot(), "hermes-memory-config.json");
}

export function resolveAgentRoot(env: Record<string, string | undefined> = process.env): string {
  const agentOverride = env.PI_CODING_AGENT_DIR?.trim();
  if (agentOverride) return path.resolve(expandHome(agentOverride));
  const configDirName = env.PI_CONFIG_DIR?.trim() || ".omp";
  return path.join(os.homedir(), configDirName, "agent");
}

export function expandHome(input: string): string {
  if (input === "~") return os.homedir();
  if (input.startsWith("~/") || input.startsWith("~\\")) {
    return path.join(os.homedir(), input.slice(2));
  }
  return input;
}

export function normalizeConfiguredMemoryDir(input: string): string | undefined {
  const trimmed = input.trim();
  if (!trimmed) return undefined;

  const expanded = expandHome(trimmed);
  if (path.isAbsolute(expanded)) return path.normalize(expanded);
  return path.resolve(AGENT_ROOT, expanded);
}

function isSafeRelativeDirectory(input: string): boolean {
  const segments = input.split(/[\\/]+/).filter(Boolean);
  return segments.length === 1 && segments[0] !== "." && segments[0] !== "..";
}

export function normalizeProjectsMemoryDir(input: string): string | undefined {
  const trimmed = input.trim();
  if (!trimmed) return undefined;

  const expanded = expandHome(trimmed);
  let relative = expanded;

  if (path.isAbsolute(expanded)) {
    const resolved = path.resolve(expanded);
    const relativeToAgentRoot = path.relative(AGENT_ROOT, resolved);
    if (
      relativeToAgentRoot === ""
      || relativeToAgentRoot.startsWith("..")
      || path.isAbsolute(relativeToAgentRoot)
    ) {
      return undefined;
    }
    relative = relativeToAgentRoot;
  }

  const normalized = path.normalize(relative).replace(/^[\\/]+|[\\/]+$/g, "");
  if (!isSafeRelativeDirectory(normalized)) return undefined;
  return normalized;
}

export function resolveProjectsRoot(projectsMemoryDir = DEFAULT_PROJECTS_MEMORY_DIR): string {
  const normalized = normalizeProjectsMemoryDir(projectsMemoryDir) ?? DEFAULT_PROJECTS_MEMORY_DIR;
  return path.join(AGENT_ROOT, normalized);
}

export function resolvePreferredSessionDir(): string {
  return OMP_SESSIONS_DIR;
}

export function resolveAllSessionDirs(): string[] {
  return [OMP_SESSIONS_DIR];
}
