export type AudioSourceType = 'LOCAL_FILE' | 'DIRECT_URL' | 'THIRD_PARTY';

export type MusicPlatform = 'NONE' | 'NETEASE' | 'QQ_MUSIC' | 'QISHUI';

export type ThirdPartyContentType = 'SONG' | 'PLAYLIST' | 'ALBUM' | 'UNKNOWN';

export type TagBindMode = 'IOS_SHORTCUT' | 'UNIVERSAL_LINK' | 'NDEF_AAR' | 'UID_ONLY';

export interface MusicPlatformMeta {
  id: MusicPlatform;
  displayName: string;
  brandColor: string;
  iosScheme: string;
  androidPackage: string;
}

export const MUSIC_PLATFORMS: Record<MusicPlatform, MusicPlatformMeta> = {
  NONE: {
    id: 'NONE',
    displayName: '内置唱机',
    brandColor: '#D99B52',
    iosScheme: '',
    androidPackage: '',
  },
  NETEASE: {
    id: 'NETEASE',
    displayName: '网易云音乐',
    brandColor: '#C20C0C',
    iosScheme: 'orpheus://',
    androidPackage: 'com.netease.cloudmusic',
  },
  QQ_MUSIC: {
    id: 'QQ_MUSIC',
    displayName: 'QQ音乐',
    brandColor: '#2CAF6F',
    iosScheme: 'qqmusic://',
    androidPackage: 'com.tencent.qqmusic',
  },
  QISHUI: {
    id: 'QISHUI',
    displayName: '汽水音乐',
    brandColor: '#00C2D1',
    iosScheme: 'luna://',
    androidPackage: 'com.luna.music',
  },
};

export const AUDIO_SOURCE_LABELS: Record<AudioSourceType, string> = {
  LOCAL_FILE: '本地音频',
  DIRECT_URL: '单曲直链',
  THIRD_PARTY: '第三方平台',
};

export const CONTENT_TYPE_LABELS: Record<ThirdPartyContentType, string> = {
  SONG: '单曲',
  PLAYLIST: '歌单',
  ALBUM: '专辑',
  UNKNOWN: '链接',
};

export const TAG_BIND_MODE_LABELS: Record<TagBindMode, string> = {
  IOS_SHORTCUT: 'iOS 桌面碰卡',
  UNIVERSAL_LINK: 'Universal Link',
  NDEF_AAR: 'NDEF+AAR',
  UID_ONLY: '仅UID',
};

export interface VinylCard {
  id: string;
  tagUid?: string;
  bindMode: TagBindMode;
  title: string;
  artist: string;
  coverUri?: string;
  accentColor: string;
  sourceType: AudioSourceType;
  mediaUri: string;
  platform: MusicPlatform;
  contentType: ThirdPartyContentType;
  externalId?: string;
  lyrics?: string;
  playCount: number;
  lastPlayedAt: number;
  createdAt: number;
}

export function isBuiltInPlayback(card: VinylCard): boolean {
  return card.sourceType === 'LOCAL_FILE' || card.sourceType === 'DIRECT_URL';
}

export function generateShortCardId(): string {
  const chars = 'abcdef0123456789';
  let result = '';
  for (let i = 0; i < 8; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export const APP_SCHEME = 'nfcmusic';

export function buildCardDeepLink(cardId: string): string {
  return `${APP_SCHEME}://c/${cardId}`;
}

export function buildUniversalLink(cardId: string, domain = 'nfc.pengjiao.app'): string {
  return `https://${domain}/c/${cardId}`;
}
