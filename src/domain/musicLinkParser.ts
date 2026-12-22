import { MusicPlatform, ThirdPartyContentType } from '../types/vinyl';

export interface ParsedMusicLink {
  platform: MusicPlatform;
  contentType: ThirdPartyContentType;
  externalId?: string;
  cleanUrl: string;
  suggestedTitle?: string;
}

const URL_REGEX = /https?:\/\/[^\s\u4e00-\u9fa5"'<>]+/;
const BOOK_TITLE_REGEX = /《([^》]{1,60})》/;

function getQueryParam(urlStr: string, key: string): string | undefined {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = urlStr.match(new RegExp(`[?&#]${escapedKey}=([^&#]+)`, 'i'));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

function extractHostAndPath(urlStr: string): { host: string; path: string } {
  const match = urlStr.match(/^https?:\/\/([^/?#]+)([^?#]*)/i);
  return {
    host: (match?.[1] ?? '').toLowerCase(),
    path: match?.[2] ?? '',
  };
}

export function isValidHttpUrl(input: string): boolean {
  const trimmed = input.trim();
  return /^https?:\/\//i.test(trimmed);
}

/**
 * 解析国内主流音乐 App 复制出来的分享文案或纯链接：
 * - 网易云音乐 (music.163.com / 163cn.tv)
 * - QQ音乐 (y.qq.com / c.y.qq.com / c6.y.qq.com)
 * - 汽水音乐 (qishui.douyin.com / music.douyin.com)
 */
export function parseShareText(rawInput: string): ParsedMusicLink | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(URL_REGEX);
  if (!urlMatch) return null;

  const url = urlMatch[0];
  const { host } = extractHostAndPath(url);
  const fullLower = url.toLowerCase();
  const titleHint = trimmed.match(BOOK_TITLE_REGEX)?.[1];

  if (host.includes('163.com') || host.includes('163cn.tv')) {
    return parseNetEase(url, titleHint);
  }
  if (host.includes('qq.com')) {
    return parseQqMusic(url, titleHint);
  }
  if (host.includes('douyin.com') || fullLower.includes('qishui') || host.includes('luna')) {
    return parseQishui(url, titleHint);
  }
  return null;
}

function parseNetEase(url: string, titleHint?: string): ParsedMusicLink {
  const normalized = url.replace('/#/', '/');
  const { path } = extractHostAndPath(normalized);
  const lowerPath = path.toLowerCase();
  const idParam = getQueryParam(normalized, 'id') ?? normalized.match(/[?&]id=(\d+)/)?.[1];

  let contentType: ThirdPartyContentType = 'UNKNOWN';
  if (lowerPath.includes('playlist')) {
    contentType = 'PLAYLIST';
  } else if (lowerPath.includes('album')) {
    contentType = 'ALBUM';
  } else if (lowerPath.includes('song')) {
    contentType = 'SONG';
  }

  return {
    platform: 'NETEASE',
    contentType,
    externalId: idParam,
    cleanUrl: url,
    suggestedTitle: titleHint,
  };
}

function parseQqMusic(url: string, titleHint?: string): ParsedMusicLink {
  const { path } = extractHostAndPath(url);
  const lowerPath = path.toLowerCase();

  const songMidFromPath = path.match(/songDetail\/([A-Za-z0-9]+)/i)?.[1];
  const playlistFromPath = path.match(/playlist\/(\d+)/i)?.[1];
  const albumFromPath = path.match(/albumDetail\/([A-Za-z0-9]+)/i)?.[1];

  const songMid = songMidFromPath ?? getQueryParam(url, 'songmid') ?? getQueryParam(url, 'songid');
  const playlistId = playlistFromPath ?? getQueryParam(url, 'id') ?? getQueryParam(url, 'disstid');
  const albumMid = albumFromPath ?? getQueryParam(url, 'albummid');

  if (lowerPath.includes('playlist') || getQueryParam(url, 'disstid')) {
    return {
      platform: 'QQ_MUSIC',
      contentType: 'PLAYLIST',
      externalId: playlistId,
      cleanUrl: url,
      suggestedTitle: titleHint,
    };
  }
  if (lowerPath.includes('album')) {
    return {
      platform: 'QQ_MUSIC',
      contentType: 'ALBUM',
      externalId: albumMid,
      cleanUrl: url,
      suggestedTitle: titleHint,
    };
  }
  if (songMid || lowerPath.includes('song')) {
    return {
      platform: 'QQ_MUSIC',
      contentType: 'SONG',
      externalId: songMid,
      cleanUrl: url,
      suggestedTitle: titleHint,
    };
  }
  return {
    platform: 'QQ_MUSIC',
    contentType: 'UNKNOWN',
    externalId: undefined,
    cleanUrl: url,
    suggestedTitle: titleHint,
  };
}

function parseQishui(url: string, titleHint?: string): ParsedMusicLink {
  const { path } = extractHostAndPath(url);
  const lowerPath = path.toLowerCase();
  const trackId =
    getQueryParam(url, 'track_id') ??
    getQueryParam(url, 'id') ??
    url.match(/track_id=(\d+)/)?.[1];
  const playlistId = getQueryParam(url, 'playlist_id');

  let contentType: ThirdPartyContentType = 'UNKNOWN';
  if (playlistId || lowerPath.includes('playlist')) {
    contentType = 'PLAYLIST';
  } else if (trackId || lowerPath.includes('track')) {
    contentType = 'SONG';
  }

  return {
    platform: 'QISHUI',
    contentType,
    externalId: playlistId ?? trackId,
    cleanUrl: url,
    suggestedTitle: titleHint,
  };
}

/**
 * 若分享文案里是短链（如 163cn.tv / c6.y.qq.com / qishui.douyin.com/s/），
 * 自动跟踪 HTTP 重定向还原真实长链并提取精确的歌曲/歌单 ID。
 */
export async function resolveShareTextAsync(rawInput: string): Promise<ParsedMusicLink | null> {
  const initial = parseShareText(rawInput);
  if (!initial) return null;
  if (initial.externalId) return initial;

  try {
    const resp = await fetch(initial.cleanUrl, {
      method: 'GET',
      redirect: 'follow',
    });
    const finalUrl = resp.url;
    if (finalUrl && finalUrl !== initial.cleanUrl) {
      const resolved = parseShareText(finalUrl);
      if (resolved) {
        return {
          ...resolved,
          suggestedTitle: initial.suggestedTitle ?? resolved.suggestedTitle,
        };
      }
    }
  } catch {
    // 离线或跨域失败时降级保留原始解析结果
  }
  return initial;
}
