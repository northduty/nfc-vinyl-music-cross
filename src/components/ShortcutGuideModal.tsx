import React from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { buildCardDeepLink, buildUniversalLink, VinylCard } from '../types/vinyl';
import { openSystemShortcutsApp } from '../services/thirdPartyLauncher';

interface ShortcutGuideModalProps {
  card: VinylCard | null;
  onClose: () => void;
  onCopied: (msg: string) => void;
  onSimulateTap: (cardId: string) => void;
}

export function ShortcutGuideModal({
  card,
  onClose,
  onCopied,
  onSimulateTap,
}: ShortcutGuideModalProps) {
  if (!card) return null;

  const deepLink = buildCardDeepLink(card.id);
  const universalLink = buildUniversalLink(card.id);

  const handleCopyDeepLink = async () => {
    await Clipboard.setStringAsync(deepLink);
    onCopied(`已复制碰卡直达链接：${deepLink}`);
  };

  const handleOpenShortcuts = async () => {
    await Clipboard.setStringAsync(deepLink);
    const opened = await openSystemShortcutsApp();
    if (opened) {
      onCopied('已复制链接并打开「快捷指令」');
    } else {
      onCopied(`已复制链接 ${deepLink}，请手动打开 iPhone「快捷指令」App`);
    }
  };

  return (
    <Modal visible={Boolean(card)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Ionicons name="wifi-outline" size={20} color={Colors.brassGold} />
              <Text style={styles.title}>iPhone 桌面直接碰卡配置</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={Colors.warmMutedText} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            <View style={styles.cardSummary}>
              <View style={[styles.colorDot, { backgroundColor: card.accentColor }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {card.title}
                </Text>
                <Text style={styles.cardMeta}>卡片 ID：{card.id}</Text>
              </View>
            </View>

            <View style={styles.linkBox}>
              <Text style={styles.linkLabel}>专属桌面碰卡直达链接（免域名 · 推荐）</Text>
              <Text selectable style={styles.linkCode}>
                {deepLink}
              </Text>
              <View style={styles.btnRow}>
                <Pressable style={styles.primaryBtn} onPress={handleCopyDeepLink}>
                  <Ionicons name="copy-outline" size={16} color={Colors.obsidianBg} />
                  <Text style={styles.primaryBtnText}>复制链接</Text>
                </Pressable>
                {Platform.OS === 'ios' ? (
                  <Pressable style={styles.secondaryBtn} onPress={handleOpenShortcuts}>
                    <Ionicons name="flash-outline" size={16} color={Colors.brassGold} />
                    <Text style={styles.secondaryBtnText}>打开快捷指令</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            <View style={styles.stepsBox}>
              <Text style={styles.sectionTitle}>30 秒完成桌面直接碰卡（一次配置永久生效）</Text>
              <StepItem
                num="1"
                text="打开 iPhone 自带「快捷指令」App，切换到底部「自动化」标签，点击右上角「+」。"
              />
              <StepItem
                num="2"
                text="选择「NFC」→ 点「扫描」，把你的 NFC 贴纸/黑胶卡片/门禁卡贴近手机顶部，并勾选「立即运行」（关闭运行前询问）。"
              />
              <StepItem
                num="3"
                text="新建空白自动化 → 搜索并添加操作「打开 URL」→ 粘贴上方复制的 nfcmusic:// 链接 → 完成！"
              />
              <StepItem
                num="4"
                text="之后在 iPhone 桌面或亮屏任意界面，手机顶部一碰卡片即可直接弹出黑胶唱机并播放！"
              />
            </View>

            <View style={styles.advancedBox}>
              <Text style={styles.advancedTitle}>进阶：Universal Link（写芯片免快捷指令）</Text>
              <Text style={styles.advancedDesc}>
                若你有自有 HTTPS 域名并部署了 apple-app-site-association，也可将以下链接写入 NTAG213 贴纸实现原生后台扫描：
              </Text>
              <Text selectable style={styles.advancedUrl}>
                {universalLink}
              </Text>
            </View>

            <Pressable
              style={styles.simulateBtn}
              onPress={() => {
                onClose();
                onSimulateTap(card.id);
              }}
            >
              <Ionicons name="play-circle-outline" size={18} color={Colors.brassGold} />
              <Text style={styles.simulateBtnText}>立即模拟桌面碰卡直达效果</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function StepItem({ num, text }: { num: string; text: string }) {
  return (
    <View style={styles.stepRow}>
      <View style={styles.stepNum}>
        <Text style={styles.stepNumText}>{num}</Text>
      </View>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.walnutSurface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: Colors.subtleBorder,
    maxHeight: '88%',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: Colors.creamText,
    fontSize: 17,
    fontWeight: '700',
  },
  body: {
    gap: 14,
    paddingBottom: 12,
  },
  cardSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.obsidianBg,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  cardTitle: {
    color: Colors.creamText,
    fontSize: 15,
    fontWeight: '600',
  },
  cardMeta: {
    color: Colors.warmMutedText,
    fontSize: 12,
    marginTop: 2,
  },
  linkBox: {
    backgroundColor: Colors.obsidianBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.brassGoldSoft,
    gap: 10,
  },
  linkLabel: {
    color: Colors.brassGold,
    fontSize: 12,
    fontWeight: '600',
  },
  linkCode: {
    color: Colors.creamText,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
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
    fontSize: 14,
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
    fontSize: 14,
    fontWeight: '600',
  },
  stepsBox: {
    backgroundColor: Colors.obsidianBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    gap: 10,
  },
  sectionTitle: {
    color: Colors.creamText,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.brassGoldSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
    color: Colors.brassGold,
    fontSize: 12,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
    color: Colors.warmMutedText,
    fontSize: 13,
    lineHeight: 19,
  },
  advancedBox: {
    backgroundColor: Colors.walnutSurfaceHigh,
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  advancedTitle: {
    color: Colors.creamText,
    fontSize: 13,
    fontWeight: '600',
  },
  advancedDesc: {
    color: Colors.warmMutedText,
    fontSize: 12,
    lineHeight: 17,
  },
  advancedUrl: {
    color: Colors.brassGold,
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  simulateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    backgroundColor: Colors.obsidianBg,
  },
  simulateBtnText: {
    color: Colors.brassGold,
    fontSize: 14,
    fontWeight: '600',
  },
});
