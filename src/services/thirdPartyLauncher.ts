import { Linking, Platform } from 'react-native';
import {
  MUSIC_PLATFORMS,
  MusicPlatform,
  ThirdPartyContentType,
  VinylCard,
} from '../types/vinyl';

export type LaunchResult =
  | { type: 'LAUNCHED_APP'; platformName: string; usedUri: string }
  | { type: 'FALLBACK_BROWSER'; platformName: string; reason: string }
  | { type: 'FAILED'; message: string };

export async function isPlatformInstalled(platform: MusicPlatform): Promise<boolean> {
  const meta = MUSIC_PLATFORMS[platform];
  if (!meta.iosScheme) return false;
  if (Platform.OS === 'web') return false;
  try {
    return await Linking.canOpenURL(meta.iosScheme);
  } catch {
    return false;
  }
}

export function buildTargetedUris(
  platform: MusicPlatform,
  contentType: ThirdPartyContentType,
  externalId: string | undefined,
  fallbackUrl: string
): string[] {
  const uris: string[] = [];
  const id = externalId?.trim();

  if (platform === 'NETEASE') {
    if (id) {
      if (contentType === 'PLAYLIST') {
        uris.push(`orpheus://playlist/${id}`);
      } else if (contentType === 'ALBUM') {
        uris.push(`orpheus://album/${id}`);
      } else {
        uris.push(`orpheus://song/${id}/?autoplay=1`);
        uris.push(`orpheus://song/${id}`);
      }
    }
    if (fallbackUrl) uris.push(fallbackUrl);
  } else if (platform === 'QQ_MUSIC') {
    if (id) {
      if (contentType === 'SONG') {
        const isNumericId = /^\d+$/.test(id);
        const songObj = isNumericId ? { id: Number(id) } : { mid: id };
        const payload = encodeURIComponent(JSON.stringify({ song: [songObj], action: 'play' }));
        uris.push(`qqmusic://qq.com/media/playSonglist?p=${payload}`);
        uris.push(`https://y.qq.com/n/ryqq/songDetail/${id}`);
      } else if (contentType === 'PLAYLIST') {
        uris.push(`https://y.qq.com/n/ryqq/playlist/${id}`);
      } else if (contentType === 'ALBUM') {
        uris.push(`https://y.qq.com/n/ryqq/albumDetail/${id}`);
      }
    }
    if (fallbackUrl) uris.push(fallbackUrl);
  } else if (platform === 'QISHUI') {
    if (id) {
      if (contentType === 'SONG') {
        uris.push(`luna://play?track_id=${id}`);
      } else if (contentType === 'PLAYLIST') {
        uris.push(`luna://playlist?playlist_id=${id}`);
      }
    }
    if (fallbackUrl) uris.push(fallbackUrl);
  }

  return Array.from(new Set(uris));
}

export async function launchCardExternally(card: VinylCard): Promise<LaunchResult> {
  return launchTarget({
    platform: card.platform,
    contentType: card.contentType,
    externalId: card.externalId,
    fallbackUrl: card.mediaUri,
  });
}

export async function launchTarget(params: {
  platform: MusicPlatform;
  contentType: ThirdPartyContentType;
  externalId?: string;
  fallbackUrl: string;
}): Promise<LaunchResult> {
  const { platform, contentType, externalId, fallbackUrl } = params;
  const platformName = MUSIC_PLATFORMS[platform].displayName;
  const candidates = buildTargetedUris(platform, contentType, externalId, fallbackUrl);
  const installed = await isPlatformInstalled(platform);

  // 优先尝试自定义 URL Scheme 直达音乐 App
  const schemeCandidates = candidates.filter((u) => !/^https?:\/\//i.test(u));
  for (const uri of schemeCandidates) {
    try {
      const canOpen = Platform.OS === 'web' ? false : await Linking.canOpenURL(uri);
      if (canOpen) {
        await Linking.openURL(uri);
        return { type: 'LAUNCHED_APP', platformName, usedUri: uri };
      }
    } catch {
      // continue to next candidate
    }
  }

  // 降级到 HTTPS 网页/Universal Link
  if (/^https?:\/\//i.test(fallbackUrl)) {
    try {
      await Linking.openURL(fallbackUrl);
      const reason = installed
        ? `目标 App 未响应 Scheme，已通过系统链接打开 ${platformName}`
        : `未检测到 ${platformName}，已改用浏览器打开`;
      return { type: 'FALLBACK_BROWSER', platformName, reason };
    } catch {
      // fall through
    }
  }

  return {
    type: 'FAILED',
    message: `无法唤起 ${platformName}，请检查链接或确认手机已安装该应用。`,
  };
}

export async function openSystemShortcutsApp(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  try {
    const canOpen = await Linking.canOpenURL('shortcuts://');
    if (canOpen) {
      await Linking.openURL('shortcuts://');
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}
