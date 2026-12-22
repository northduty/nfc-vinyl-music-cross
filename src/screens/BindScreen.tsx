import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, VinylLabelPalettes } from '../theme/colors';
import { useVinylApp } from '../context/VinylAppContext';
import {
  AudioSourceType,
  CONTENT_TYPE_LABELS,
  generateShortCardId,
  MUSIC_PLATFORMS,
  VinylCard,
} from '../types/vinyl';
import { isValidHttpUrl, parseShareText, resolveShareTextAsync } from '../domain/musicLinkParser';
import { pickLocalAudioFile } from '../services/localAudioImporter';

interface BindScreenProps {
  onCardCreated: (card: VinylCard) => void;
}

export function BindScreen({ onCardCreated }: BindScreenProps) {
  const { saveCard, showToast } = useVinylApp();

  const [sourceType, setSourceType] = useState<AudioSourceType>('THIRD_PARTY');
  const [shareInput, setShareInput] = useState('');
  const [directUrl, setDirectUrl] = useState('');
  const [localAudioUri, setLocalAudioUri] = useState('');
  const [localFileName, setLocalFileName] = useState('');
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [accentColor, setAccentColor] = useState<string>(VinylLabelPalettes[0]);

  const parsedShare = useMemo(() => parseShareText(shareInput), [shareInput]);

  const handleShareChange = (text: string) => {
    setShareInput(text);
    const parsed = parseShareText(text);
    if (parsed?.suggestedTitle && !title.trim()) {
      setTitle(parsed.suggestedTitle);
    }
  };

  const handlePickLocalAudio = async () => {
    try {
      const picked = await pickLocalAudioFile();
      if (!picked) return;
      setLocalAudioUri(picked.uri);
      setLocalFileName(picked.fileName);
      if (!title.trim()) {
        setTitle(picked.suggestedTitle);
      }
      showToast(`已导入音频：${picked.fileName}`);
    } catch {
      showToast('选取本地音频失败，请重试');
    }
  };

  const handleCreateCard = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      showToast('请填写唱片名称');
      return;
    }

    let mediaUri = '';
    let platform: VinylCard['platform'] = 'NONE';
    let contentType: VinylCard['contentType'] = 'UNKNOWN';
    let externalId: string | undefined;

    if (sourceType === 'THIRD_PARTY') {
      if (!parsedShare) {
        showToast('请粘贴有效的网易云 / QQ音乐 / 汽水音乐分享链接');
        return;
      }
      const resolved = await resolveShareTextAsync(shareInput);
      const finalParsed = resolved ?? parsedShare;
      mediaUri = finalParsed.cleanUrl;
      platform = finalParsed.platform;
      contentType = finalParsed.contentType;
      externalId = finalParsed.externalId;
    } else if (sourceType === 'DIRECT_URL') {
      if (!isValidHttpUrl(directUrl)) {
        showToast('请输入以 http:// 或 https:// 开头的音频直链');
        return;
      }
      mediaUri = directUrl.trim();
    } else {
      if (!localAudioUri) {
        showToast('请先从手机文件中选择一首本地音频');
        return;
      }
      mediaUri = localAudioUri;
    }

    const newCard: VinylCard = {
      id: generateShortCardId(),
      bindMode: 'IOS_SHORTCUT',
      title: cleanTitle,
      artist:
        artist.trim() ||
        (platform !== 'NONE' ? MUSIC_PLATFORMS[platform].displayName : '内置黑胶唱机'),
      accentColor,
      sourceType,
      mediaUri,
      platform,
      contentType,
      externalId,
      lyrics: lyrics.trim() || undefined,
      playCount: 0,
      lastPlayedAt: 0,
      createdAt: Date.now(),
    };

    await saveCard(newCard);

    // 清空表单并直接弹出「桌面直接碰卡配置向导」
    setShareInput('');
    setDirectUrl('');
    setLocalAudioUri('');
    setLocalFileName('');
    setTitle('');
    setArtist('');
    setLyrics('');
    onCardCreated(newCard);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>制作黑胶 NFC 卡片</Text>
      <Text style={styles.pageSubtitle}>
        保存后将自动生成专属 nfcmusic:// 直达链接，30 秒绑定 iPhone 桌面碰卡播放
      </Text>

      {/* 音源类型切换 */}
      <View style={styles.segmentRow}>
        {(
          [
            { key: 'THIRD_PARTY', label: '国内音乐App' },
            { key: 'LOCAL_FILE', label: '本地音频' },
            { key: 'DIRECT_URL', label: '单曲直链' },
          ] as { key: AudioSourceType; label: string }[]
        ).map((item) => {
          const active = sourceType === item.key;
          return (
            <Pressable
              key={item.key}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              onPress={() => setSourceType(item.key)}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 不同音源的输入区 */}
      {sourceType === 'THIRD_PARTY' ? (
        <View style={styles.cardBox}>
          <Text style={styles.label}>粘贴网易云 / QQ音乐 / 汽水音乐分享文案</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            multiline
            placeholder="例如：分享周杰伦的单曲《晴天》https://music.163.com/#/song?id=186016"
            placeholderTextColor={Colors.warmMutedText}
            value={shareInput}
            onChangeText={handleShareChange}
            textAlignVertical="top"
          />
          {parsedShare ? (
            <View style={styles.parsedPill}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.sageSuccess} />
              <Text style={styles.parsedText}>
                已识别：{MUSIC_PLATFORMS[parsedShare.platform].displayName} ·{' '}
                {CONTENT_TYPE_LABELS[parsedShare.contentType]}
                {parsedShare.externalId ? ` (${parsedShare.externalId})` : ''}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {sourceType === 'LOCAL_FILE' ? (
        <View style={styles.cardBox}>
          <Text style={styles.label}>选择手机本地音频（MP3 / FLAC / WAV / M4A）</Text>
          <Pressable style={styles.filePickerBtn} onPress={handlePickLocalAudio}>
            <Ionicons name="folder-open-outline" size={20} color={Colors.brassGold} />
            <Text style={styles.filePickerText}>
              {localFileName || '从 iPhone「文件」或本机存储导入音频'}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {sourceType === 'DIRECT_URL' ? (
        <View style={styles.cardBox}>
          <Text style={styles.label}>单曲音频直链（HTTPS）</Text>
          <TextInput
            style={styles.input}
            placeholder="https://example.com/song.mp3"
            placeholderTextColor={Colors.warmMutedText}
            autoCapitalize="none"
            autoCorrect={false}
            value={directUrl}
            onChangeText={setDirectUrl}
          />
        </View>
      ) : null}

      {/* 基础信息 */}
      <View style={styles.cardBox}>
        <Text style={styles.label}>唱片名称 *</Text>
        <TextInput
          style={styles.input}
          placeholder="输入歌名或专辑名"
          placeholderTextColor={Colors.warmMutedText}
          value={title}
          onChangeText={setTitle}
        />

        <Text style={[styles.label, { marginTop: 12 }]}>歌手 / 备注</Text>
        <TextInput
          style={styles.input}
          placeholder="可选，例如：周杰伦 · 2003 叶惠美"
          placeholderTextColor={Colors.warmMutedText}
          value={artist}
          onChangeText={setArtist}
        />

        <Text style={[styles.label, { marginTop: 12 }]}>唱片中心标配色</Text>
        <View style={styles.paletteRow}>
          {VinylLabelPalettes.map((hex) => {
            const selected = hex === accentColor;
            return (
              <Pressable
                key={hex}
                onPress={() => setAccentColor(hex)}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: hex },
                  selected && styles.colorSwatchSelected,
                ]}
              >
                {selected ? <Ionicons name="checkmark" size={16} color={Colors.obsidianBg} /> : null}
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { marginTop: 12 }]}>歌词（可选，支持 LRC 时间轴）</Text>
        <TextInput
          style={[styles.input, styles.multilineInput]}
          multiline
          placeholder="[00:00.00]可选粘贴歌词..."
          placeholderTextColor={Colors.warmMutedText}
          value={lyrics}
          onChangeText={setLyrics}
          textAlignVertical="top"
        />
      </View>

      <Pressable style={styles.submitBtn} onPress={handleCreateCard}>
        <Ionicons name="disc-outline" size={20} color={Colors.obsidianBg} />
        <Text style={styles.submitBtnText}>生成黑胶并配置桌面碰卡</Text>
      </Pressable>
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
    paddingBottom: 36,
    gap: 14,
  },
  pageTitle: {
    color: Colors.creamText,
    fontSize: 22,
    fontWeight: '700',
  },
  pageSubtitle: {
    color: Colors.warmMutedText,
    fontSize: 13,
    lineHeight: 19,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: Colors.walnutSurface,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: Colors.brassGold,
  },
  segmentText: {
    color: Colors.warmMutedText,
    fontSize: 13,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: Colors.obsidianBg,
    fontWeight: '700',
  },
  cardBox: {
    backgroundColor: Colors.walnutSurface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    padding: 16,
  },
  label: {
    color: Colors.creamText,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.obsidianBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.subtleBorder,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: Colors.creamText,
    fontSize: 14,
  },
  multilineInput: {
    minHeight: 84,
  },
  parsedPill: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(86, 168, 122, 0.14)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  parsedText: {
    color: Colors.sageSuccess,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  filePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.obsidianBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.brassGoldSoft,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  filePickerText: {
    color: Colors.creamText,
    fontSize: 13,
    flex: 1,
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  colorSwatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSwatchSelected: {
    borderWidth: 2.5,
    borderColor: Colors.creamText,
  },
  submitBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.brassGold,
    paddingVertical: 15,
    borderRadius: 16,
  },
  submitBtnText: {
    color: Colors.obsidianBg,
    fontSize: 15,
    fontWeight: '800',
  },
});
