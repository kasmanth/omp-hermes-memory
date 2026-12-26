/**
 * Storage abstraction for durable memory.
 *
 * `MemoryStore` syncs Markdown memory files through this interface, so the
 * Markdown parsing, locking, publication and snapshot logic stays identical
 * whether backing onto local disk or S3.
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";
import { MEMORY_FILE, USER_FILE } from "../constants.ts";

export type MemoryObjectKey = string;

export interface MemoryObjectReadResult {
  /** Object content, or `null` when the object does not exist. */
  content: string | null;
  /** Backend-specific version token (e.g. S3 ETag) used for optimistic concurrency. */
  version?: string;
}

export class StorageConflictError extends Error {
  constructor(message?: string) {
    super(message);
    this.name = "StorageConflictError";
  }
}

export interface MemoryObjectStore {
  readText(key: MemoryObjectKey): Promise<MemoryObjectReadResult>;
  writeText(key: MemoryObjectKey, content: string, expectedVersion?: string): Promise<string | undefined>;
  ensureReady?(): Promise<void>;
}

const SAFE_MEMORY_OBJECT_KEY = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/;

export function isSafeMemoryObjectKey(key: string): boolean {
  if (typeof key !== "string" || key.length === 0) return false;
  if (key !== MEMORY_FILE && key !== USER_FILE && key !== "failures.md") {
    if (!SAFE_MEMORY_OBJECT_KEY.test(key)) return false;
  }
  if (key.includes("/") || key.includes("\\") || key.includes("..")) return false;
  if (key.startsWith(".")) return false;
  return true;
}

function assertSafeKey(key: MemoryObjectKey): void {
  if (!isSafeMemoryObjectKey(key)) {
    throw new Error(`Unsafe memory object key: ${JSON.stringify(key)}`);
  }
}

export class LocalMemoryObjectStore implements MemoryObjectStore {
  constructor(private rootDir: string) {}

  async ensureReady(): Promise<void> {
    await fs.mkdir(this.rootDir, { recursive: true });
  }

  async readText(key: MemoryObjectKey): Promise<MemoryObjectReadResult> {
    assertSafeKey(key);
    try {
      const content = await fs.readFile(path.join(this.rootDir, key), "utf-8");
      return { content };
    } catch {
      return { content: null };
    }
  }

  async writeText(key: MemoryObjectKey, content: string, _expectedVersion?: string): Promise<string | undefined> {
    assertSafeKey(key);
    await fs.mkdir(this.rootDir, { recursive: true });

    const filePath = path.join(this.rootDir, key);
    const tmpDir = await fs.mkdtemp(path.join(this.rootDir, ".tmp-"));
    const tmpPath = path.join(tmpDir, "write.tmp");

    try {
      await fs.writeFile(tmpPath, content, "utf-8");
      await fs.rename(tmpPath, filePath);
    } catch (err) {
      try { await fs.unlink(tmpPath); } catch { /* ignore */ }
      throw err;
    } finally {
      try { await fs.rm(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
    }
    return undefined;
  }
}
