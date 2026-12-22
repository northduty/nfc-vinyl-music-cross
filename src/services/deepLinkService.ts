/**
 * 解析来自桌面碰卡（iOS 快捷指令 NFC / Universal Link / Android NDEF+AAR）的深度链接：
 * 支持：
 * - nfcmusic://c/<cardId>
 * - https://<any-domain>/c/<cardId>
 * - exp://<host>/--/c/<cardId>
 * - nfcmusic://play?id=<cardId>
 */
export function extractCardIdFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // 匹配 /c/<id> 或 ://c/<id>
  const pathMatch = trimmed.match(/(?:^nfcmusic:\/\/c\/|\/c\/)([A-Za-z0-9_-]{4,32})/i);
  if (pathMatch?.[1]) {
    return pathMatch[1];
  }

  // 兼容 ?id=<cardId> 或 ?cardId=<cardId>
  const queryMatch = trimmed.match(/[?&](?:id|cardId)=([A-Za-z0-9_-]{4,32})/i);
  if (queryMatch?.[1]) {
    return queryMatch[1];
  }

  return null;
}
