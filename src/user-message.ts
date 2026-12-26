import type { UserMessage } from "@oh-my-pi/pi-ai";

interface CustomMessageEntryLike {
  type?: string;
  customType?: string;
  timestamp?: string;
  content?: unknown;
  display?: boolean;
}

interface ProjectedMessage {
  role?: string;
  customType?: string;
  content?: unknown;
  timestamp?: number | string;
}

/** Only host-designated input types carry user intent at the memory boundary. */
export function projectUserMessage(message: unknown, types: readonly string[] = []): UserMessage | undefined {
  const msg = message as ProjectedMessage | null;
  if (!msg) return undefined;
  if (msg.role === "user") return message as UserMessage;
  if (msg.role !== "custom" || typeof msg.customType !== "string" || !types.includes(msg.customType)) return undefined;
  if (typeof msg.content !== "string" && !Array.isArray(msg.content)) return undefined;
  return {
    role: "user",
    content: typeof msg.content === "string"
      ? [{ type: "text", text: msg.content }]
      : msg.content as UserMessage["content"],
    timestamp: typeof msg.timestamp === "number" ? msg.timestamp : Date.now(),
  } as UserMessage;
}

export function userMessageFromEntry(value: unknown, types?: readonly string[]): UserMessage | undefined {
  const entry = value as CustomMessageEntryLike | null;
  if (
    entry?.type !== "custom_message" || typeof entry.customType !== "string" ||
    typeof entry.timestamp !== "string" || (typeof entry.content !== "string" && !Array.isArray(entry.content))
  ) return undefined;

  return projectUserMessage({
    role: "custom",
    customType: entry.customType,
    content: entry.content,
    display: entry.display === true,
    timestamp: Date.parse(entry.timestamp),
  }, types);
}
