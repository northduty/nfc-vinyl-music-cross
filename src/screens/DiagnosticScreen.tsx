import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useVinylApp } from '../context/VinylAppContext';
import { MUSIC_PLATFORMS, MusicPlatform } from '../types/vinyl';
import {
  isPlatformInstalled,
  launchTarget,
  openSystemShortcutsApp,
} from '../services/thirdPartyLauncher';

const TEST_PLATFORMS: {
  platform: MusicPlatform;
  sampleId: string;
  sampleUrl: string;
}[] = [
  {
    platform: 'NETEASE',
    sampleId: '186016',
    sampleUrl: 'https://music.163.com/#/song?id=186016',
  },
  {
    platform: 'QQ_MUSIC',
    sampleId: '0039MnYb0qxYhV',
    sampleUrl: 'https://y.qq.com/n/ryqq/songDetail/0039MnYb0qxYhV',
  },
  {
    platform: 'QISHUI',
    sampleId: '7123456789',
    sampleUrl: 'https://qishui.douyin.com/',
  },
];

export function DiagnosticScreen() {
  const { cards, simulateNfcTap, showToast, lastReceivedUrl } = useVinylApp();
  const [installedMap, setInstalledMap] = useState<Record<string, boolean>>({});

  const refreshDetection = useCallback(async () => {
    const entries = await Promise.all(
      TEST_PLATFORMS.map(async (item) => [
        item.platform,
        await isPlatformInstalled(item.platform),
      ] as const)
    );
    setInstalledMap(Object.fromEntries(entries));
  }, []);

  useEffect(() => {
    refreshDetection();
  }, [refreshDetection]);

  const handleTestLaunch = async (item: (typeof TEST_PLATFORMS)[number]) => {
    const res = await launchTarget({
      platform: item.platform,
      contentType: 'SONG',
      externalId: item.sampleId,
      fallbackUrl: item.sampleUrl,
    });
    if (res.type === 'LAUNCHED_APP') {
      showToast(`唤起成功：${res.platformName}`);
    } else if (res.type === 'FALLBACK_BROWSER') {
      showToast(res.reason);
    } else {
      showToast(res.message);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>兼容与桌面碰卡诊断</Text>
      <Text style={styles.subtitle}>
        当前运行环境：{Platform.OS.toUpperCase()} · 已注册深度链接协议 nfcmusic://
      </Text>
      {lastReceivedUrl ? (
        <Text style={styles.subtitle} numberOfLines={2}>
          最近一次收到的碰卡链接：{lastReceivedUrl}
        </Text>
      ) : null}

      {/* 桌面碰卡自检 */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="wifi-outline" size={18} color={Colors.brassGold} />
          <Text style={styles.cardTitle}>iPhone 桌面直接碰卡自检</Text>
        </View>
        <Text style={styles.desc}>
          点击下方按钮可模拟从 iPhone 桌面碰卡触发 nfcmusic://c/ID，验证冷/热启动直达落针播放流程。
        </Text>
        <View style={styles.btnRow}>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => {
              if (cards.length === 0) {
                showToast('唱片墙暂无卡片，请先创建一张');
                return;
              }
              simulateNfcTap(cards[0].id);
            }}
          >
            <Ionicons name="play-outline" size={16} color={Colors.obsidianBg} />
            <Text style={styles.primaryBtnText}>模拟桌面碰卡</Text>
          </Pressable>
          {Platform.OS === 'ios' ? (
            <Pressable
              style={styles.secondaryBtn}
              onPress={async () => {
                const ok = await openSystemShortcutsApp();
                if (!ok) showToast('请手动打开 iPhone「快捷指令」App');
              }}
            >
              <Ionicons name="flash-outline" size={16} color={Colors.brassGold} />
              <Text style={styles.secondaryBtnText}>打开快捷指令</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* 国内音乐 App 唤起检测 */}
      <View style={styles.card}>
        <View style={styles.cardHeaderBetween}>
          <View style={styles.cardHeader}>
            <Ionicons name="musical-notes-outline" size={18} color={Colors.brassGold} />
            <Text style={styles.cardTitle}>国内音乐 App 安装与唤起检测</Text>
          </View>
          <Pressable onPress={refreshDetection}>
            <Ionicons name="refresh" size={18} color={Colors.warmMutedText} />
          </Pressable>
        </View>

        {TEST_PLATFORMS.map((item) => {
          const meta = MUSIC_PLATFORMS[item.platform];
          const installed = installedMap[item.platform];
          return (
            <View key={item.platform} style={styles.platformRow}>
              <View style={[styles.dot, { backgroundColor: meta.brandColor }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.platformName}>{meta.displayName}</Text>
                <Text style={styles.platformMeta}>
                  Scheme: {meta.iosScheme} ·{' '}
                  {Platform.OS === 'web'
                    ? 'Web 预览无法检测'
                    : installed
                    ? '已安装'
                    : '未检测到'}
                </Text>
              </View>
              <Pressable style={styles.testBtn} onPress={() => handleTestLaunch(item)}>
                <Text style={styles.testBtnText}>测试唤起</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      {/* iOS vs Android 桌面碰卡说明 */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="information-circle-outline" size={18} color={Colors.brassGold} />
          <Text style={styles.cardTitle}>为什么 iOS 推荐「快捷指令 NFC 自动化」？</Text>
        </View>
        <Text style={styles.desc}>
          1. iOS 原生后台 NFC 扫描仅识别带 HTTPS 域名的 Universal Link，且必须点击顶部弹窗通知才能打开 App。{'\n'}
          2. 通过 iPhone 自带「快捷指令 → 自动化 → NFC → 立即运行 → 打开 URL (nfcmusic://c/ID)」，无需域名、无需付费开发者 NFC 证书、任意门禁卡/二手只读卡都能实现真正的「桌面一碰直接落针播放」。
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.obsidianBg,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 14,
  },
  title: {
    color: Colors.creamText,
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.warmMutedText,
    fontSize: 12,
  },
  card: {
    backgroundColor: Colors.walnutSurface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: Colors.creamText,
    fontSize: 15,
    fontWeight: '700',
  },
  desc: {
    color: Colors.warmMutedText,
    fontSize: 13,
    lineHeight: 20,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.brassGold,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: Colors.obsidianBg,
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.walnutSurfaceHigh,
    borderWidth: 1,
    borderColor: Colors.brassGold,
    paddingVertical: 11,
    borderRadius: 12,
  },
  secondaryBtnText: {
    color: Colors.brassGold,
    fontSize: 13,
    fontWeight: '600',
  },
  platformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.subtleBorder,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  platformName: {
    color: Colors.creamText,
    fontSize: 14,
    fontWeight: '600',
  },
  platformMeta: {
    color: Colors.warmMutedText,
    fontSize: 11,
    marginTop: 2,
  },
  testBtn: {
    backgroundColor: Colors.walnutSurfaceHigh,
    borderWidth: 1,
    borderColor: Colors.brassGoldSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  testBtnText: {
    color: Colors.brassGold,
    fontSize: 12,
    fontWeight: '600',
  },
});
