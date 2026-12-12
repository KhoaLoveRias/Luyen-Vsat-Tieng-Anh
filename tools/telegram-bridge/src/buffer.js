/**
 * Buffer consecutive text chunks sent within `delayMs` (to work around Telegram's
 * 4,096-character auto-split) and flush them in exact order as one prompt.
 */
export class PromptBuffer {
  constructor(delayMs = 2500, logger = console) {
    this.delayMs = delayMs;
    this.logger = logger;
    this.entries = new Map();
  }

  push(userId, text, onFlush) {
    const key = String(userId);
    const existing = this.entries.get(key);

    if (existing) {
      clearTimeout(existing.timer);
      existing.chunks.push(text);
    } else {
      this.entries.set(key, {
        chunks: [text],
        timer: null
      });
    }

    const entry = this.entries.get(key);
    entry.timer = setTimeout(async () => {
      this.entries.delete(key);
      const combined = entry.chunks.join('\n');
      try {
        await onFlush({
          text: combined,
          chunkCount: entry.chunks.length,
          charCount: combined.length
        });
      } catch (err) {
        this.logger.error('[PromptBuffer] Flush error:', err);
      }
    }, this.delayMs);
  }

  clear(userId) {
    const key = String(userId);
    const entry = this.entries.get(key);
    if (entry) {
      clearTimeout(entry.timer);
      this.entries.delete(key);
    }
  }

  clearAll() {
    for (const entry of this.entries.values()) {
      clearTimeout(entry.timer);
    }
    this.entries.clear();
  }
}

/**
 * Return a short preview of a prompt up to `maxChars` characters.
 */
export function formatPromptPreview(text, maxChars = 200) {
  const str = String(text ?? '');
  if (str.length <= maxChars) {
    return str;
  }
  return `${str.slice(0, maxChars)}...`;
}
