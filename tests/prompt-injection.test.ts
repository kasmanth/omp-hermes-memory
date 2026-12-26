/**
 * `before_agent_start` prompt injection on Oh My Pi.
 *
 * OMP hands handlers `systemPrompt: string[]` and applies a returned
 * `systemPrompt` array as the next request's prompt. The extension appends
 * its `<memory-policy>` (or legacy memory block) after the existing prompt
 * entries without mutating the input array.
 */
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { after, beforeEach, describe, it } from "node:test";

// Bind the entry point to a disposable agent root, never the user's memory.
const root = await fs.mkdtemp(path.join(os.tmpdir(), "pi-prompt-injection-"));
const previousRoot = process.env.PI_CODING_AGENT_DIR;
process.env.PI_CODING_AGENT_DIR = root;
const { default: registerExtension } = await import("../src/index.js");
const globalDir = path.join(root, "omp-hermes-memory");
const cwd = path.join(root, "workspace");

let handlers: Record<string, Array<(event: any, ctx: any) => any>>;
let ctx: any;

async function configure(overrides: Record<string, unknown> = {}) {
  await fs.writeFile(path.join(root, "hermes-memory-config.json"), JSON.stringify({
    memoryMode: "policy-only",
    memoryPolicyStyle: "full",
    lazyInitialization: true,
    reviewEnabled: false,
    correctionDetection: false,
    flushOnCompact: false,
    flushOnShutdown: false,
    ...overrides,
  }));
}

function register(
  exec?: (...args: never[]) => Promise<{ code: number; stdout: string; stderr: string }>,
) {
  registerExtension({
    on(event: string, handler: any) { (handlers[event] ??= []).push(handler); },
    registerTool() {},
    registerCommand() {},
    ...(exec ? { exec } : {}),
  } as any);
}

async function emit(event: string, data: any = {}) {
  let result: any;
  for (const handler of handlers[event] ?? []) result = (await handler(data, ctx)) ?? result;
  return result;
}

async function registerWith(overrides: Record<string, unknown> = {}) {
  handlers = {};
  await configure(overrides);
  register();
  await emit("session_start");
}

beforeEach(async () => {
  await fs.mkdir(globalDir, { recursive: true });
  await fs.mkdir(cwd, { recursive: true });
  ctx = {
    cwd,
    hasUI: false,
    sessionManager: { getBranch: () => [], getSessionFile: () => undefined },
    ui: { notify: () => {} },
  };
});

after(async () => {
  if (previousRoot === undefined) delete process.env.PI_CODING_AGENT_DIR;
  else process.env.PI_CODING_AGENT_DIR = previousRoot;
  try {
    await fs.rm(root, { recursive: true, force: true });
  } catch {
    // Windows may keep the directory busy briefly; the temp dir is disposable.
  }
});

describe("before_agent_start prompt injection", () => {
  it("appends the memory policy to OMP's systemPrompt array", async () => {
    await registerWith();
    const event: { systemPrompt: string[] } = { systemPrompt: ["base prompt"] };

    const result = await emit("before_agent_start", event);

    assert.deepStrictEqual(result.systemPrompt.slice(0, 1), ["base prompt"]);
    assert.match(result.systemPrompt.join("\n"), /memory-policy/);
    assert.deepStrictEqual(event.systemPrompt, ["base prompt"], "input array must stay untouched");
  });

  it("appends the policy after earlier system prompt entries", async () => {
    await registerWith();
    const result = await emit("before_agent_start", {
      systemPrompt: ["base prompt", "earlier handler text"],
    });

    const text = result.systemPrompt.join("\n");
    assert.match(text, /earlier handler text/);
    assert.match(text, /memory-policy/);
    assert.ok(text.indexOf("earlier handler text") < text.indexOf("memory-policy"));
  });

  it("returns undefined when there is no context to inject", async () => {
    await registerWith({ memoryPolicyStyle: "none" });
    const event = { systemPrompt: ["base prompt"] };

    const result = await emit("before_agent_start", event);

    assert.equal(result, undefined);
    assert.deepStrictEqual(event.systemPrompt, ["base prompt"]);
  });

  it("keeps the legacy system prompt frozen when a review reads a failure written by another store", async () => {
    await fs.writeFile(path.join(globalDir, "MEMORY.md"), "frozen memory fact");
    const reviewChildStarted = Promise.withResolvers<void>();
    let execCalls = 0;
    handlers = {};
    await configure({
      memoryMode: "legacy-inject",
      lazyInitialization: false,
      reviewEnabled: true,
      nudgeInterval: 1,
      correctionDetection: false,
      flushOnCompact: false,
      flushOnShutdown: false,
      autoConsolidate: false,
      failureInjectionEnabled: true,
    });
    register(async () => {
      execCalls++;
      reviewChildStarted.resolve();
      return { code: 0, stdout: "", stderr: "" };
    });
    await emit("session_start");
    const beforePrompt = await emit("before_agent_start", { systemPrompt: ["base prompt"] });
    const beforeText = beforePrompt.systemPrompt.join("\n");
    assert.match(beforeText, /frozen memory fact/);
    assert.doesNotMatch(beforeText, /lesson written after load/);

    const { MemoryStore } = await import("../src/store/memory-store.js");
    const { loadConfig } = await import("../src/config.js");
    const writerConfig = { ...loadConfig(path.join(root, "hermes-memory-config.json")), memoryDir: globalDir };
    const writer = new MemoryStore(writerConfig);
    await writer.loadFromDisk();
    await writer.addFailure("lesson written after load", { category: "failure" });

    ctx.sessionManager = {
      getBranch: () => Array.from({ length: 4 }, (_, i) => ({
        type: "message",
        message: { role: i % 2 ? "assistant" : "user", content: "review me" },
      })),
      getSessionFile: () => undefined,
    };
    await emit("message_end", { message: { role: "user", content: "hi" } });
    await emit("message_end", { message: { role: "user", content: "hi" } });
    await emit("message_end", { message: { role: "user", content: "hi" } });
    await emit("turn_end", { message: { role: "assistant", content: [] } });
    await reviewChildStarted.promise;
    assert.ok(execCalls > 0, "review should reach the subprocess fallback");

    const afterPrompt = await emit("before_agent_start", { systemPrompt: ["base prompt"] });

    assert.deepStrictEqual(afterPrompt.systemPrompt, beforePrompt.systemPrompt);
    await emit("session_shutdown");
    await fs.rm(path.join(globalDir, "MEMORY.md"), { force: true });
    await fs.rm(path.join(globalDir, "failures.md"), { force: true });
  });
});
