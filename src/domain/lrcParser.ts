export interface LyricLine {
  timeMs: number | null;
  text: string;
}

export interface ParsedLyrics {
  lines: LyricLine[];
  isSynced: boolean;
}

const TIME_TAG_REGEX = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const OFFSET_REGEX = /\[offset:\s*([+-]?\d+)\s*\]/i;
const META_TAG_REGEX = /^\[(ti|ar|al|by|re|ve|length|offset):.*\]$/i;

/**
 * 标准 LRC 歌词与纯文本歌词解析器：
 * - 支持 [mm:ss.xx]、[mm:ss.xxx]、[mm:ss]
 * - 支持单行多时间轴（如 [00:20.00][01:40.00]副歌）
 * - 支持 [offset:+/-ms] 整体偏移
 * - 若不含时间轴，自动降级为纯文本逐行歌词
 */
export function parseLrc(raw?: string | null): ParsedLyrics {
  const text = raw?.trim() ?? '';
  if (!text) {
    return { lines: [], isSynced: false };
  }

  const offsetMatch = text.match(OFFSET_REGEX);
  const offsetMs = offsetMatch ? Number.parseInt(offsetMatch[1], 10) || 0 : 0;

  const syncedLines: LyricLine[] = [];
  const plainLines: LyricLine[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || META_TAG_REGEX.test(trimmed)) {
      continue;
    }

    const matches = Array.from(trimmed.matchAll(TIME_TAG_REGEX));
    if (matches.length > 0) {
      const lyricText = trimmed.replace(TIME_TAG_REGEX, '').trim();
      if (!lyricText) continue;

      for (const m of matches) {
        const min = Number.parseInt(m[1], 10) || 0;
        const sec = Number.parseInt(m[2], 10) || 0;
        const fracRaw = m[3] ?? '';
        let millis = 0;
        if (fracRaw.length === 1) {
          millis = (Number.parseInt(fracRaw, 10) || 0) * 100;
        } else if (fracRaw.length === 2) {
          millis = (Number.parseInt(fracRaw, 10) || 0) * 10;
        } else if (fracRaw.length >= 3) {
          millis = Number.parseInt(fracRaw.slice(0, 3), 10) || 0;
        }
        const totalMs = Math.max(0, min * 60_000 + sec * 1_000 + millis + offsetMs);
        syncedLines.push({ timeMs: totalMs, text: lyricText });
      }
    } else {
      plainLines.push({ timeMs: null, text: trimmed });
    }
  }

  if (syncedLines.length > 0) {
    syncedLines.sort((a, b) => (a.timeMs ?? 0) - (b.timeMs ?? 0));
    return { lines: syncedLines, isSynced: true };
  }

  return { lines: plainLines, isSynced: false };
}

/**
 * 二分查找当前播放毫秒数对应的歌词行索引
 */
export function findActiveLyricIndex(parsed: ParsedLyrics, positionMs: number): number {
  if (!parsed.isSynced || parsed.lines.length === 0) return -1;
  let low = 0;
  let high = parsed.lines.length - 1;
  let result = -1;
  while (low <= high) {
    const mid = (low + high) >>> 1;
    const t = parsed.lines[mid].timeMs ?? 0;
    if (t <= positionMs) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return result;
}
