import AsyncStorage from '@react-native-async-storage/async-storage';
import { VinylCard } from '../types/vinyl';

const STORAGE_KEY = '@pengjiao_vinyl_cards_v1';

const DEFAULT_SAMPLE_CARDS: VinylCard[] = [
  {
    id: 'demo0001',
    bindMode: 'IOS_SHORTCUT',
    title: '夜的第七章（示例黑胶）',
    artist: '碰胶示例 · 内置唱机',
    accentColor: '#D99B52',
    sourceType: 'DIRECT_URL',
    mediaUri: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    platform: 'NONE',
    contentType: 'UNKNOWN',
    lyrics: `[00:00.00]碰胶 · NFC 黑胶音乐（跨平台版）
[00:04.50]轻触黑胶唱片或从 iPhone 桌面碰卡直达播放
[00:10.00]支持本地音频、单曲直链与国内主流音乐平台
[00:16.00]在「制卡」页复制 nfcmusic://c/ID
[00:22.00]配合 iOS「快捷指令 → 自动化 → NFC」即可桌面一碰即播`,
    playCount: 0,
    lastPlayedAt: 0,
    createdAt: Date.now() - 1000 * 60 * 5,
  },
  {
    id: 'demo0002',
    bindMode: 'IOS_SHORTCUT',
    title: '晴天（网易云唤起示例）',
    artist: '周杰伦 · 网易云音乐',
    accentColor: '#B84A39',
    sourceType: 'THIRD_PARTY',
    mediaUri: 'https://music.163.com/#/song?id=186016',
    platform: 'NETEASE',
    contentType: 'SONG',
    externalId: '186016',
    playCount: 0,
    lastPlayedAt: 0,
    createdAt: Date.now() - 1000 * 60 * 10,
  },
];

export async function loadVinylCards(): Promise<VinylCard[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SAMPLE_CARDS));
      return DEFAULT_SAMPLE_CARDS;
    }
    const parsed = JSON.parse(raw) as VinylCard[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return DEFAULT_SAMPLE_CARDS;
  }
}

export async function persistVinylCards(cards: VinylCard[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}
