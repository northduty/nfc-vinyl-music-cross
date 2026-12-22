import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from './src/theme/colors';
import { AppTab, useVinylApp, VinylAppProvider } from './src/context/VinylAppContext';
import { TurntableScreen } from './src/screens/TurntableScreen';
import { ShelfScreen } from './src/screens/ShelfScreen';
import { BindScreen } from './src/screens/BindScreen';
import { DiagnosticScreen } from './src/screens/DiagnosticScreen';
import { NfcTapOverlay } from './src/components/NfcTapOverlay';
import { ShortcutGuideModal } from './src/components/ShortcutGuideModal';
import { VinylCard } from './src/types/vinyl';

const TABS: {
  key: AppTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'turntable', label: '唱机', icon: 'disc-outline', activeIcon: 'disc' },
  { key: 'shelf', label: '唱片墙', icon: 'albums-outline', activeIcon: 'albums' },
  { key: 'bind', label: '制卡', icon: 'add-circle-outline', activeIcon: 'add-circle' },
  { key: 'diagnostic', label: '诊断', icon: 'pulse-outline', activeIcon: 'pulse' },
];

function MainShell() {
  const {
    activeTab,
    setActiveTab,
    ceremonyState,
    nfcTapBurst,
    toastMessage,
    clearToast,
    showToast,
    cancelCeremony,
    simulateNfcTap,
  } = useVinylApp();

  const [guideCard, setGuideCard] = useState<VinylCard | null>(null);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      <View style={styles.contentArea}>
        {activeTab === 'turntable' ? (
          <TurntableScreen onOpenShortcutGuide={setGuideCard} />
        ) : null}
        {activeTab === 'shelf' ? (
          <ShelfScreen onOpenShortcutGuide={setGuideCard} />
        ) : null}
        {activeTab === 'bind' ? (
          <BindScreen
            onCardCreated={(newCard) => {
              setActiveTab('shelf');
              setGuideCard(newCard);
            }}
          />
        ) : null}
        {activeTab === 'diagnostic' ? <DiagnosticScreen /> : null}
      </View>

      {/* 底部导航栏 */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              style={styles.tabItem}
              onPress={() => setActiveTab(tab.key)}
            >
              <Ionicons
                name={active ? tab.activeIcon : tab.icon}
                size={22}
                color={active ? Colors.brassGold : Colors.warmMutedText}
              />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 碰卡感应波纹与第三方落针倒计时 */}
      <NfcTapOverlay
        burst={nfcTapBurst}
        ceremony={ceremonyState}
        onCancelCeremony={cancelCeremony}
      />

      {/* iPhone 桌面碰卡向导弹窗 */}
      <ShortcutGuideModal
        card={guideCard}
        onClose={() => setGuideCard(null)}
        onCopied={showToast}
        onSimulateTap={simulateNfcTap}
      />

      {/* 全局 Toast */}
      {toastMessage ? (
        <Pressable style={styles.toast} onPress={clearToast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <VinylAppProvider>
        <MainShell />
      </VinylAppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.obsidianBg,
  },
  contentArea: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.walnutSurface,
    borderTopWidth: 1,
    borderTopColor: Colors.subtleBorder,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  tabLabel: {
    color: Colors.warmMutedText,
    fontSize: 11,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: Colors.brassGold,
    fontWeight: '700',
  },
  toast: {
    position: 'absolute',
    bottom: 84,
    alignSelf: 'center',
    maxWidth: '88%',
    backgroundColor: Colors.walnutSurfaceHigh,
    borderColor: Colors.brassGold,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    zIndex: 60,
  },
  toastText: {
    color: Colors.creamText,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
