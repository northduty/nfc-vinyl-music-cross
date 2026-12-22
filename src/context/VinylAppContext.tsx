import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Linking, Platform } from 'react-native';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import {
  isBuiltInPlayback,
  MUSIC_PLATFORMS,
  VinylCard,
} from '../types/vinyl';
import { loadVinylCards, persistVinylCards } from '../services/vinylStorage';
import { extractCardIdFromUrl } from '../services/deepLinkService';
import { launchCardExternally } from '../services/thirdPartyLauncher';

export type AppTab = 'turntable' | 'shelf' | 'bind' | 'diagnostic';

export interface CeremonyState {
  card: VinylCard;
  progress: number; // 0 -> 1
  statusText: string;
}

export interface NfcTapBurst {
  id: number;
  cardTitle: string;
  platformLabel: string;
  accentColor: string;
  isColdStart: boolean;
}

interface VinylAppContextValue {
  cards: VinylCard[];
  activeCard: VinylCard | null;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  isPlaying: boolean;
  isBuffering: boolean;
  positionMs: number;
  durationMs: number;
  ceremonyState: CeremonyState | null;
  nfcTapBurst: NfcTapBurst | null;
  toastMessage: string | null;
  clearToast: () => void;
  showToast: (msg: string) => void;
  playCard: (card: VinylCard, options?: { fromNfcTap?: boolean; isColdStart?: boolean }) => void;
  togglePlayPause: () => void;
  seekToMs: (ms: number) => void;
  switchToAdjacentCard: (step: number) => void;
  saveCard: (card: VinylCard) => Promise<void>;
  deleteCard: (cardId: string) => Promise<void>;
  updateCardLyrics: (cardId: string, lyrics?: string) => Promise<void>;
  cancelCeremony: () => void;
  simulateNfcTap: (cardId: string) => void;
}

const VinylAppContext = createContext<VinylAppContextValue | null>(null);

export function VinylAppProvider({ children }: { children: React.ReactNode }) {
  const [cards, setCards] = useState<VinylCard[]>([]);
  const [cardsLoaded, setCardsLoaded] = useState(false);
  const [activeCard, setActiveCard] = useState<VinylCard | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('turntable');
  const [ceremonyState, setCeremonyState] = useState<CeremonyState | null>(null);
  const [nfcTapBurst, setNfcTapBurst] = useState<NfcTapBurst | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);

  const ceremonyTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const burstTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingUrlRef = useRef<string | null>(null);
  const cardsRef = useRef<VinylCard[]>([]);

  useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const clearToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(null);
  }, []);

  const cancelCeremony = useCallback(() => {
    if (ceremonyTimerRef.current) {
      clearInterval(ceremonyTimerRef.current);
      ceremonyTimerRef.current = null;
    }
    setCeremonyState(null);
  }, []);

  // 配置 iOS/Android 后台音频播放与静音键穿透
  useEffect(() => {
    if (Platform.OS !== 'web') {
      setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMix',
      }).catch(() => {
        // 忽略在模拟器或受限环境下的非致命音频会话错误
      });
    }
  }, []);

  // 初始化加载本地唱片库
  useEffect(() => {
    let mounted = true;
    loadVinylCards().then((loaded) => {
      if (!mounted) return;
      setCards(loaded);
      setCardsLoaded(true);
      if (loaded.length > 0 && !activeCard) {
        setActiveCard(loaded[0]);
      }
    });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recordCardPlay = useCallback((cardId: string) => {
    const now = Date.now();
    setCards((prev) => {
      const next = prev.map((c) =>
        c.id === cardId
          ? { ...c, playCount: c.playCount + 1, lastPlayedAt: now }
          : c
      );
      persistVinylCards(next).catch(() => {});
      return next;
    });
  }, []);

  const triggerBurst = useCallback((card: VinylCard, isColdStart: boolean) => {
    const burstId = Date.now();
    const platformLabel = isBuiltInPlayback(card)
      ? '内置黑胶唱机'
      : MUSIC_PLATFORMS[card.platform].displayName;
    setNfcTapBurst({
      id: burstId,
      cardTitle: card.title,
      platformLabel,
      accentColor: card.accentColor,
      isColdStart,
    });
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    burstTimerRef.current = setTimeout(() => {
      setNfcTapBurst((curr) => (curr?.id === burstId ? null : curr));
    }, 1800);
  }, []);

  const playCard = useCallback(
    (card: VinylCard, options?: { fromNfcTap?: boolean; isColdStart?: boolean }) => {
      cancelCeremony();
      setActiveCard(card);
      setActiveTab('turntable');
      recordCardPlay(card.id);

      if (options?.fromNfcTap) {
        triggerBurst(card, Boolean(options.isColdStart));
      } else if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }

      if (isBuiltInPlayback(card)) {
        try {
          player.replace({ uri: card.mediaUri, name: card.title });
          player.play();
          if (Platform.OS !== 'web') {
            player.setActiveForLockScreen(true, {
              title: card.title,
              artist: card.artist || '碰胶黑胶唱机',
              albumTitle: '碰胶 NFC 唱片墙',
            });
          }
        } catch {
          showToast('音频加载失败，请检查音频链接或本地文件是否有效');
        }
        return;
      }

      // 第三方国内音乐 App：先暂停内置播放，展示 1.5s 黑胶落针仪式感后定向唤起
      try {
        player.pause();
      } catch {
        // ignore
      }

      const platformName = MUSIC_PLATFORMS[card.platform].displayName;
      const totalDurationMs = 1400;
      const startedAt = Date.now();
      setCeremonyState({
        card,
        progress: 0.05,
        statusText: `唱针落下 · 即将直达 ${platformName}`,
      });

      ceremonyTimerRef.current = setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const progress = Math.min(1, elapsed / totalDurationMs);
        if (progress < 1) {
          setCeremonyState({
            card,
            progress,
            statusText: `唱针落下 · 即将直达 ${platformName}`,
          });
        } else {
          if (ceremonyTimerRef.current) {
            clearInterval(ceremonyTimerRef.current);
            ceremonyTimerRef.current = null;
          }
          setCeremonyState(null);
          launchCardExternally(card).then((res) => {
            if (res.type === 'LAUNCHED_APP') {
              showToast(`已直达 ${res.platformName}`);
            } else if (res.type === 'FALLBACK_BROWSER') {
              showToast(res.reason);
            } else {
              showToast(res.message);
            }
          });
        }
      }, 60);
    },
    [cancelCeremony, player, recordCardPlay, showToast, triggerBurst]
  );

  const handleIncomingUrl = useCallback(
    (url: string | null | undefined, isColdStart: boolean) => {
      const cardId = extractCardIdFromUrl(url);
      if (!cardId) return;

      const target = cardsRef.current.find((c) => c.id.toLowerCase() === cardId.toLowerCase());
      if (target) {
        playCard(target, { fromNfcTap: true, isColdStart });
      } else {
        showToast(`未在唱片墙找到卡片 ID：${cardId}`);
      }
    },
    [playCard, showToast]
  );

  // 监听冷启动与热启动的 Deep Link（桌面直接碰卡播放的核心入口）
  useEffect(() => {
    Linking.getInitialURL()
      .then((url) => {
        if (url) {
          pendingUrlRef.current = url;
        }
      })
      .catch(() => {});

    const sub = Linking.addEventListener('url', ({ url }) => {
      handleIncomingUrl(url, false);
    });

    return () => {
      sub.remove();
    };
  }, [handleIncomingUrl]);

  // 等本地唱片库加载完成后消费冷启动链接
  useEffect(() => {
    if (cardsLoaded && pendingUrlRef.current) {
      const url = pendingUrlRef.current;
      pendingUrlRef.current = null;
      handleIncomingUrl(url, true);
    }
  }, [cardsLoaded, handleIncomingUrl]);

  const togglePlayPause = useCallback(() => {
    if (!activeCard) {
      showToast('请先在唱片墙选择或制作一张黑胶卡片');
      return;
    }
    if (!isBuiltInPlayback(activeCard)) {
      playCard(activeCard);
      return;
    }
    if (status.playing) {
      player.pause();
    } else {
      if (!status.isLoaded && activeCard.mediaUri) {
        player.replace({ uri: activeCard.mediaUri, name: activeCard.title });
      }
      player.play();
    }
  }, [activeCard, playCard, player, showToast, status.isLoaded, status.playing]);

  const seekToMs = useCallback(
    (ms: number) => {
      const targetSec = Math.max(0, ms / 1000);
      player.seekTo(targetSec).catch(() => {});
    },
    [player]
  );

  const switchToAdjacentCard = useCallback(
    (step: number) => {
      if (cards.length === 0) return;
      const currentIdx = activeCard ? cards.findIndex((c) => c.id === activeCard.id) : 0;
      const nextIdx = (currentIdx + step + cards.length) % cards.length;
      playCard(cards[nextIdx]);
    },
    [activeCard, cards, playCard]
  );

  const saveCard = useCallback(
    async (card: VinylCard) => {
      setCards((prev) => {
        const exists = prev.some((c) => c.id === card.id);
        const next = exists
          ? prev.map((c) => (c.id === card.id ? card : c))
          : [card, ...prev];
        persistVinylCards(next).catch(() => {});
        return next;
      });
      setActiveCard(card);
      showToast(`已保存唱片：${card.title}`);
    },
    [showToast]
  );

  const deleteCard = useCallback(
    async (cardId: string) => {
      setCards((prev) => {
        const next = prev.filter((c) => c.id !== cardId);
        persistVinylCards(next).catch(() => {});
        return next;
      });
      if (activeCard?.id === cardId) {
        try {
          player.pause();
        } catch {
          // ignore
        }
        setActiveCard(null);
      }
      showToast('已从唱片墙移除');
    },
    [activeCard?.id, player, showToast]
  );

  const updateCardLyrics = useCallback(
    async (cardId: string, lyrics?: string) => {
      const cleaned = lyrics?.trim() ? lyrics.trim() : undefined;
      setCards((prev) => {
        const next = prev.map((c) => (c.id === cardId ? { ...c, lyrics: cleaned } : c));
        persistVinylCards(next).catch(() => {});
        return next;
      });
      setActiveCard((prev) => (prev && prev.id === cardId ? { ...prev, lyrics: cleaned } : prev));
      showToast(cleaned ? '歌词已保存' : '已清空歌词');
    },
    [showToast]
  );

  const simulateNfcTap = useCallback(
    (cardId: string) => {
      handleIncomingUrl(`nfcmusic://c/${cardId}`, false);
    },
    [handleIncomingUrl]
  );

  const value = useMemo<VinylAppContextValue>(
    () => ({
      cards,
      activeCard,
      activeTab,
      setActiveTab,
      isPlaying: Boolean(status.playing),
      isBuffering: Boolean(status.isBuffering),
      positionMs: Math.round((status.currentTime || 0) * 1000),
      durationMs: Math.round((status.duration || 0) * 1000),
      ceremonyState,
      nfcTapBurst,
      toastMessage,
      clearToast,
      showToast,
      playCard,
      togglePlayPause,
      seekToMs,
      switchToAdjacentCard,
      saveCard,
      deleteCard,
      updateCardLyrics,
      cancelCeremony,
      simulateNfcTap,
    }),
    [
      cards,
      activeCard,
      activeTab,
      status.playing,
      status.isBuffering,
      status.currentTime,
      status.duration,
      ceremonyState,
      nfcTapBurst,
      toastMessage,
      clearToast,
      showToast,
      playCard,
      togglePlayPause,
      seekToMs,
      switchToAdjacentCard,
      saveCard,
      deleteCard,
      updateCardLyrics,
      cancelCeremony,
      simulateNfcTap,
    ]
  );

  return <VinylAppContext.Provider value={value}>{children}</VinylAppContext.Provider>;
}

export function useVinylApp(): VinylAppContextValue {
  const ctx = useContext(VinylAppContext);
  if (!ctx) {
    throw new Error('useVinylApp must be used inside VinylAppProvider');
  }
  return ctx;
}
