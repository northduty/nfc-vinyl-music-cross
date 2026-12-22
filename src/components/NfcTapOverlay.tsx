import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { CeremonyState, NfcTapBurst } from '../context/VinylAppContext';

interface NfcTapOverlayProps {
  burst: NfcTapBurst | null;
  ceremony: CeremonyState | null;
  onCancelCeremony: () => void;
}

export function NfcTapOverlay({ burst, ceremony, onCancelCeremony }: NfcTapOverlayProps) {
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!burst) return;
    pulseAnim.setValue(0);
    Animated.timing(pulseAnim, {
      toValue: 1,
      duration: 950,
      useNativeDriver: true,
    }).start();
  }, [burst, pulseAnim]);

  const scale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.6, 1.5],
  });

  const opacity = pulseAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 0.9, 0],
  });

  return (
    <>
      {burst ? (
        <View pointerEvents="none" style={styles.burstOverlay}>
          <Animated.View
            style={[
              styles.burstRing,
              {
                borderColor: burst.accentColor || Colors.brassGold,
                transform: [{ scale }],
                opacity,
              },
            ]}
          />
          <View style={styles.burstBadge}>
            <Ionicons name="radio-outline" size={18} color={Colors.brassGold} />
            <Text style={styles.burstText}>
              {burst.isColdStart ? '桌面碰卡直达 · ' : 'NFC 感应成功 · '}
              {burst.cardTitle}
            </Text>
          </View>
        </View>
      ) : null}

      {ceremony ? (
        <View style={styles.ceremonyWrap}>
          <View style={styles.ceremonyCard}>
            <View style={styles.ceremonyHeader}>
              <Ionicons name="disc-outline" size={20} color={Colors.brassGold} />
              <Text style={styles.ceremonyTitle}>{ceremony.statusText}</Text>
            </View>
            <Text style={styles.ceremonySub} numberOfLines={1}>
              {ceremony.card.title}
            </Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.round(ceremony.progress * 100)}%` },
                ]}
              />
            </View>
            <Pressable onPress={onCancelCeremony} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>取消跳转</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  burstOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 40,
  },
  burstRing: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 3,
    position: 'absolute',
  },
  burstBadge: {
    position: 'absolute',
    top: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(29,25,22,0.95)',
    borderColor: Colors.brassGold,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  burstText: {
    color: Colors.creamText,
    fontSize: 13,
    fontWeight: '600',
  },
  ceremonyWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 92,
    zIndex: 50,
  },
  ceremonyCard: {
    backgroundColor: Colors.walnutSurfaceHigh,
    borderColor: Colors.brassGold,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 10,
  },
  ceremonyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ceremonyTitle: {
    color: Colors.brassGold,
    fontSize: 14,
    fontWeight: '700',
  },
  ceremonySub: {
    color: Colors.creamText,
    fontSize: 15,
    fontWeight: '600',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.subtleBorder,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.brassGold,
  },
  cancelBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Colors.walnutSurface,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
  },
  cancelBtnText: {
    color: Colors.warmMutedText,
    fontSize: 12,
    fontWeight: '600',
  },
});
