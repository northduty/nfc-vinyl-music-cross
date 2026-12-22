import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useVinylApp } from '../context/VinylAppContext';
import { VinylTurntable } from '../components/VinylTurntable';
import {
  AUDIO_SOURCE_LABELS,
  isBuiltInPlayback,
  MUSIC_PLATFORMS,
  VinylCard,
} from '../types/vinyl';
import { findActiveLyricIndex, parseLrc } from '../domain/lrcParser';

interface TurntableScreenProps {
  onOpenShortcutGuide: (card: VinylCard) => void;
}

function formatMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TurntableScreen({ onOpenShortcutGuide }: TurntableScreenProps) {
  const {
    cards,
    activeCard,
    isPlaying,
    isBuffering,
    positionMs,
    durationMs,
    ceremonyState,
    togglePlayPause,
    seekToMs,
    switchToAdjacentCard,
    updateCardLyrics,
    setActiveTab,
  } = useVinylApp();

  const [showLyrics, setShowLyrics] = useState(false);
  const [editingLyrics, setEditingLyrics] = useState(false);
  const [lyricsDraft, setLyricsDraft] = useState('');
  const [progressBarWidth, setProgressBarWidth] = useState(1);

  const parsedLyrics = useMemo(() => parseLrc(activeCard?.lyrics), [activeCard?.lyrics]);
  const activeLyricIndex = useMemo(
    () => findActiveLyricIndex(parsedLyrics, positionMs),
    [parsedLyrics, positionMs]
  );

  const isSpinning = isPlaying || Boolean(ceremonyState);
  const builtIn = activeCard ? isBuiltInPlayback(activeCard) : false;
  const progressRatio = durationMs > 0 ? Math.min(1, Math.max(0, positionMs / durationMs)) : 0;

  const openLyricsEditor = () => {
    setLyricsDraft(activeCard?.lyrics ?? '');
    setEditingLyrics(true);
  };

  const handleSaveLyrics = async () => {
    if (!activeCard) return;
    await updateCardLyrics(activeCard.id, lyricsDraft);
    setEditingLyrics(false);
  };

  if (!activeCard) {
    return (
      <View style={styles.emptyWrap}>
        <Ionicons name="disc-outline" size={64} color={Colors.brassGoldSoft} />
        <Text style={styles.emptyTitle}>唱机空置中</Text>
        <Text style={styles.emptyDesc}>去「唱片墙」选一张黑胶，或在「制卡」页绑定新歌曲</Text>
        <Pressable style={styles.emptyBtn} onPress={() => setActiveTab('bind')}>
          <Text style={styles.emptyBtnText}>去制作黑胶卡片</Text>
        </Pressable>
      </View>
    );
  }

  const platformBadge = builtIn
    ? AUDIO_SOURCE_LABELS[activeCard.sourceType]
    : MUSIC_PLATFORMS[activeCard.platform].displayName;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* 顶部标题与桌面碰卡快捷配置 */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>碰胶 · VINYL NFC</Text>
          <Text style={styles.subBrand}>
            {isSpinning ? '唱针已落下 · 正在旋转' : '轻触黑胶盘面即可落针'}
          </Text>
        </View>
        <Pressable
          style={styles.nfcPill}
          onPress={() => onOpenShortcutGuide(activeCard)}
        >
          <Ionicons name="wifi-outline" size={15} color={Colors.brassGold} />
          <Text style={styles.nfcPillText}>桌面碰卡</Text>
        </Pressable>
      </View>

      {/* 黑胶唱盘或同步歌词视图 */}
      {showLyrics ? (
        <View style={styles.lyricsPanel}>
          <View style={styles.lyricsHeader}>
            <Text style={styles.lyricsHeaderTitle}>
              {parsedLyrics.isSynced ? 'LRC 同步歌词' : '纯文本歌词'}
            </Text>
            <Pressable style={styles.lyricsEditBtn} onPress={openLyricsEditor}>
              <Ionicons name="create-outline" size={14} color={Colors.brassGold} />
              <Text style={styles.lyricsEditText}>编辑歌词</Text>
            </Pressable>
          </View>
          {parsedLyrics.lines.length === 0 ? (
            <View style={styles.lyricsEmpty}>
              <Text style={styles.lyricsEmptyText}>暂无歌词，点击右上角粘贴 LRC 或纯文本歌词</Text>
            </View>
          ) : (
            <ScrollView
              style={styles.lyricsScroll}
              contentContainerStyle={styles.lyricsScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {parsedLyrics.lines.map((line, idx) => {
                const isActive = idx === activeLyricIndex;
                return (
                  <Pressable
                    key={`${idx}-${line.timeMs ?? 'p'}`}
                    onPress={() => {
                      if (builtIn && line.timeMs != null) {
                        seekToMs(line.timeMs);
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.lyricLine,
                        isActive && styles.lyricLineActive,
                      ]}
                    >
                      {line.text}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      ) : (
        <View style={styles.turntableWrap}>
          <VinylTurntable
            title={activeCard.title}
            accentColor={activeCard.accentColor}
            isSpinning={isSpinning}
            onPressDisc={togglePlayPause}
          />
          {parsedLyrics.lines.length > 0 ? (
            <Pressable onPress={() => setShowLyrics(true)} style={styles.miniLyricBar}>
              <Text numberOfLines={1} style={styles.miniLyricText}>
                {activeLyricIndex >= 0
                  ? parsedLyrics.lines[activeLyricIndex]?.text
                  : parsedLyrics.lines[0]?.text}
              </Text>
            </Pressable>
          ) : null}
        </View>
      )}

      {/* 曲目信息 */}
      <View style={styles.metaSection}>
        <View style={styles.badgeRow}>
          <View style={styles.sourceBadge}>
            <Text style={styles.sourceBadgeText}>{platformBadge}</Text>
          </View>
          <Text style={styles.playCountText}>已碰卡 {activeCard.playCount} 次</Text>
        </View>
        <Text style={styles.trackTitle} numberOfLines={1}>
          {activeCard.title}
        </Text>
        <Text style={styles.trackArtist} numberOfLines={1}>
          {activeCard.artist || '未知艺术家'}
        </Text>
      </View>

      {/* 进度条（内置唱机播放时显示） */}
      {builtIn ? (
        <View style={styles.progressSection}>
          <Pressable
            onLayout={(e) => setProgressBarWidth(Math.max(1, e.nativeEvent.layout.width))}
            onPress={(e) => {
              if (durationMs <= 0) return;
              const ratio = Math.min(1, Math.max(0, e.nativeEvent.locationX / progressBarWidth));
              seekToMs(Math.round(ratio * durationMs));
            }}
            style={styles.progressTouchArea}
          >
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.round(progressRatio * 100)}%` },
                ]}
              />
            </View>
          </Pressable>
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatMs(positionMs)}</Text>
            <Text style={styles.timeText}>
              {isBuffering ? '缓冲中...' : formatMs(durationMs)}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.thirdPartyHint}>
          <Ionicons name="open-outline" size={16} color={Colors.brassGold} />
          <Text style={styles.thirdPartyHintText}>
            第三方平台卡片：点击播放或桌面碰卡将落针 1.4 秒后直达 {platformBadge}
          </Text>
        </View>
      )}

      {/* 播放控制区 */}
      <View style={styles.controlsRow}>
        <Pressable
          style={styles.iconBtn}
          onPress={() => setShowLyrics((v) => !v)}
        >
          <Ionicons
            name={showLyrics ? 'disc-outline' : 'document-text-outline'}
            size={22}
            color={showLyrics ? Colors.brassGold : Colors.warmMutedText}
          />
        </Pressable>

        <Pressable
          style={styles.iconBtn}
          onPress={() => switchToAdjacentCard(-1)}
          disabled={cards.length <= 1}
        >
          <Ionicons name="play-skip-back" size={24} color={Colors.creamText} />
        </Pressable>

        <Pressable style={styles.playMainBtn} onPress={togglePlayPause}>
          <Ionicons
            name={builtIn && isPlaying ? 'pause' : 'play'}
            size={30}
            color={Colors.obsidianBg}
            style={!builtIn || !isPlaying ? { marginLeft: 3 } : undefined}
          />
        </Pressable>

        <Pressable
          style={styles.iconBtn}
          onPress={() => switchToAdjacentCard(1)}
          disabled={cards.length <= 1}
        >
          <Ionicons name="play-skip-forward" size={24} color={Colors.creamText} />
        </Pressable>

        <Pressable style={styles.iconBtn} onPress={openLyricsEditor}>
          <Ionicons name="musical-notes-outline" size={22} color={Colors.warmMutedText} />
        </Pressable>
      </View>

      {/* 歌词编辑弹窗 */}
      <Modal
        visible={editingLyrics}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingLyrics(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>编辑歌词（支持标准 LRC 时间轴）</Text>
            <TextInput
              style={styles.lyricsInput}
              multiline
              placeholder="[00:00.00]粘贴 LRC 歌词或纯文本歌词..."
              placeholderTextColor={Colors.warmMutedText}
              value={lyricsDraft}
              onChangeText={setLyricsDraft}
              textAlignVertical="top"
            />
            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setEditingLyrics(false)}
              >
                <Text style={styles.modalCancelText}>取消</Text>
              </Pressable>
              <Pressable style={styles.modalSaveBtn} onPress={handleSaveLyrics}>
                <Text style={styles.modalSaveText}>保存歌词</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  brand: {
    color: Colors.brassGold,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  subBrand: {
    color: Colors.warmMutedText,
    fontSize: 12,
    marginTop: 2,
  },
  nfcPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.walnutSurfaceHigh,
    borderColor: Colors.brassGoldSoft,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  nfcPillText: {
    color: Colors.brassGold,
    fontSize: 12,
    fontWeight: '700',
  },
  turntableWrap: {
    alignItems: 'center',
    marginVertical: 6,
  },
  miniLyricBar: {
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Colors.walnutSurface,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    maxWidth: '92%',
  },
  miniLyricText: {
    color: Colors.brassGold,
    fontSize: 12,
  },
  lyricsPanel: {
    height: 292,
    backgroundColor: Colors.walnutSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    padding: 16,
    marginVertical: 6,
  },
  lyricsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  lyricsHeaderTitle: {
    color: Colors.brassGold,
    fontSize: 13,
    fontWeight: '700',
  },
  lyricsEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: Colors.walnutSurfaceHigh,
  },
  lyricsEditText: {
    color: Colors.brassGold,
    fontSize: 12,
    fontWeight: '600',
  },
  lyricsEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lyricsEmptyText: {
    color: Colors.warmMutedText,
    fontSize: 13,
    textAlign: 'center',
  },
  lyricsScroll: {
    flex: 1,
  },
  lyricsScrollContent: {
    gap: 12,
    paddingVertical: 8,
  },
  lyricLine: {
    color: Colors.warmMutedText,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
  lyricLineActive: {
    color: Colors.brassGold,
    fontSize: 16,
    fontWeight: '700',
  },
  metaSection: {
    alignItems: 'center',
    marginTop: 14,
    gap: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sourceBadge: {
    backgroundColor: Colors.brassGoldSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  sourceBadgeText: {
    color: Colors.brassGold,
    fontSize: 11,
    fontWeight: '700',
  },
  playCountText: {
    color: Colors.warmMutedText,
    fontSize: 12,
  },
  trackTitle: {
    color: Colors.creamText,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2,
  },
  trackArtist: {
    color: Colors.warmMutedText,
    fontSize: 14,
    textAlign: 'center',
  },
  progressSection: {
    marginTop: 20,
  },
  progressTouchArea: {
    paddingVertical: 10,
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.subtleBorder,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.brassGold,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeText: {
    color: Colors.warmMutedText,
    fontSize: 12,
  },
  thirdPartyHint: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.walnutSurface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    padding: 12,
  },
  thirdPartyHintText: {
    flex: 1,
    color: Colors.warmMutedText,
    fontSize: 12,
    lineHeight: 17,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    paddingHorizontal: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.walnutSurface,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
  },
  playMainBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.brassGold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.brassGold,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  emptyWrap: {
    flex: 1,
    backgroundColor: Colors.obsidianBg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  emptyTitle: {
    color: Colors.creamText,
    fontSize: 20,
    fontWeight: '700',
  },
  emptyDesc: {
    color: Colors.warmMutedText,
    fontSize: 14,
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 8,
    backgroundColor: Colors.brassGold,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyBtnText: {
    color: Colors.obsidianBg,
    fontSize: 14,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: Colors.walnutSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    padding: 18,
    gap: 12,
  },
  modalTitle: {
    color: Colors.creamText,
    fontSize: 16,
    fontWeight: '700',
  },
  lyricsInput: {
    height: 200,
    backgroundColor: Colors.obsidianBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    padding: 12,
    color: Colors.creamText,
    fontSize: 13,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.walnutSurfaceHigh,
  },
  modalCancelText: {
    color: Colors.warmMutedText,
    fontSize: 14,
    fontWeight: '600',
  },
  modalSaveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.brassGold,
  },
  modalSaveText: {
    color: Colors.obsidianBg,
    fontSize: 14,
    fontWeight: '700',
  },
});
