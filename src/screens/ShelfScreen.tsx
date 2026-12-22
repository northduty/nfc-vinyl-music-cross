import React from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useVinylApp } from '../context/VinylAppContext';
import {
  AUDIO_SOURCE_LABELS,
  isBuiltInPlayback,
  MUSIC_PLATFORMS,
  VinylCard,
} from '../types/vinyl';

interface ShelfScreenProps {
  onOpenShortcutGuide: (card: VinylCard) => void;
}

export function ShelfScreen({ onOpenShortcutGuide }: ShelfScreenProps) {
  const { cards, activeCard, playCard, deleteCard, setActiveTab } = useVinylApp();

  const confirmDelete = (card: VinylCard) => {
    Alert.alert('移除黑胶唱片', `确定删除「${card.title}」吗？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () => {
          deleteCard(card.id);
        },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>黑胶唱片墙</Text>
          <Text style={styles.subtitle}>共收藏 {cards.length} 张 NFC 音乐卡片</Text>
        </View>
        <Pressable style={styles.addBtn} onPress={() => setActiveTab('bind')}>
          <Ionicons name="add" size={18} color={Colors.obsidianBg} />
          <Text style={styles.addBtnText}>新建卡片</Text>
        </Pressable>
      </View>

      <FlatList
        data={cards}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="albums-outline" size={48} color={Colors.brassGoldSoft} />
            <Text style={styles.emptyText}>唱片墙还没有黑胶，去「制卡」添加第一张吧</Text>
          </View>
        }
        renderItem={({ item }) => {
          const isCurrent = activeCard?.id === item.id;
          const badge = isBuiltInPlayback(item)
            ? AUDIO_SOURCE_LABELS[item.sourceType]
            : MUSIC_PLATFORMS[item.platform].displayName;

          return (
            <Pressable
              style={[styles.card, isCurrent && styles.cardActive]}
              onPress={() => playCard(item)}
            >
              {/* 黑胶唱片封套视觉 */}
              <View style={styles.sleeveWrap}>
                <View style={styles.vinylPeek}>
                  <View style={[styles.vinylPeekLabel, { backgroundColor: item.accentColor }]} />
                </View>
                <View style={[styles.sleeve, { backgroundColor: item.accentColor }]}>
                  <View style={styles.sleeveTopRow}>
                    <View style={styles.sleeveBadge}>
                      <Text style={styles.sleeveBadgeText} numberOfLines={1}>
                        {badge}
                      </Text>
                    </View>
                    <Pressable hitSlop={8} onPress={() => confirmDelete(item)}>
                      <Ionicons name="trash-outline" size={15} color="rgba(18,16,14,0.75)" />
                    </Pressable>
                  </View>
                  <Text style={styles.sleeveId}>ID: {item.id}</Text>
                </View>
              </View>

              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.cardArtist} numberOfLines={1}>
                {item.artist || '未知艺术家'}
              </Text>

              <View style={styles.cardFooter}>
                <Pressable
                  style={styles.shortcutBtn}
                  onPress={() => onOpenShortcutGuide(item)}
                >
                  <Ionicons name="wifi-outline" size={13} color={Colors.brassGold} />
                  <Text style={styles.shortcutBtnText}>桌面碰卡</Text>
                </Pressable>
                <Text style={styles.countText}>{item.playCount}次</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.obsidianBg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },
  title: {
    color: Colors.creamText,
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.warmMutedText,
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.brassGold,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addBtnText: {
    color: Colors.obsidianBg,
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 14,
  },
  row: {
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: Colors.walnutSurface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    padding: 12,
  },
  cardActive: {
    borderColor: Colors.brassGold,
  },
  sleeveWrap: {
    height: 112,
    marginBottom: 10,
    justifyContent: 'center',
    position: 'relative',
  },
  vinylPeek: {
    position: 'absolute',
    right: 2,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.vinylBlack,
    borderWidth: 2,
    borderColor: Colors.vinylGroove,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vinylPeekLabel: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colors.brassGold,
  },
  sleeve: {
    width: '78%',
    height: 106,
    borderRadius: 12,
    padding: 10,
    justifyContent: 'space-between',
  },
  sleeveTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  sleeveBadge: {
    backgroundColor: 'rgba(18,16,14,0.22)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    maxWidth: '75%',
  },
  sleeveBadgeText: {
    color: Colors.obsidianBg,
    fontSize: 10,
    fontWeight: '800',
  },
  sleeveId: {
    color: 'rgba(18,16,14,0.72)',
    fontSize: 10,
    fontWeight: '700',
  },
  cardTitle: {
    color: Colors.creamText,
    fontSize: 15,
    fontWeight: '700',
  },
  cardArtist: {
    color: Colors.warmMutedText,
    fontSize: 12,
    marginTop: 2,
  },
  cardFooter: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  shortcutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.walnutSurfaceHigh,
    borderColor: Colors.brassGoldSoft,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  shortcutBtnText: {
    color: Colors.brassGold,
    fontSize: 11,
    fontWeight: '600',
  },
  countText: {
    color: Colors.warmMutedText,
    fontSize: 11,
  },
  emptyBox: {
    paddingVertical: 64,
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    color: Colors.warmMutedText,
    fontSize: 14,
  },
});
