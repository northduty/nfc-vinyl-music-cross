import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

export interface PickedAudioFile {
  uri: string;
  fileName: string;
  suggestedTitle: string;
}

function stripExtension(name: string): string {
  return name.replace(/\.[^/.]+$/, '').trim();
}

/**
 * 从系统文件管理器选取本地音频（MP3/FLAC/WAV/M4A 等），
 * 在原生端复制到 App 持久化文档目录，避免 iOS 临时沙盒路径过期。
 */
export async function pickLocalAudioFile(): Promise<PickedAudioFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['audio/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const fileName = asset.name || `track_${Date.now()}.mp3`;
  const suggestedTitle = stripExtension(fileName) || '本地黑胶单曲';

  if (Platform.OS === 'web') {
    return {
      uri: asset.uri,
      fileName,
      suggestedTitle,
    };
  }

  try {
    const audioDir = new Directory(Paths.document, 'vinyl_audio');
    if (!audioDir.exists) {
      audioDir.create({ intermediates: true, idempotent: true });
    }
    const safeName = `${Date.now()}_${fileName.replace(/[^\w.\-\u4e00-\u9fa5]/g, '_')}`;
    const srcFile = new File(asset.uri);
    const destFile = new File(audioDir, safeName);
    srcFile.copy(destFile);
    return {
      uri: destFile.uri,
      fileName,
      suggestedTitle,
    };
  } catch {
    // 若复制失败则退回使用原始 URI
    return {
      uri: asset.uri,
      fileName,
      suggestedTitle,
    };
  }
}
