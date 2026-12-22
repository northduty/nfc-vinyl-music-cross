# 碰胶 · NFC 黑胶音乐 App（iOS + Android 跨平台版）

基于 **React Native + Expo (TypeScript)** 构建的跨平台 NFC 黑胶音乐播放器，针对 **iPhone 桌面直接碰卡播放** 做了专门适配，同时兼容 Android。

## 核心功能

1. **iPhone 桌面直接碰卡播放（免域名 · 免弹窗直达）**
   - 每张黑胶卡片自动生成专属深度链接 `nfcmusic://c/<8位ID>`。
   - 内置「iPhone 桌面碰卡向导」：一键复制链接并跳转系统「快捷指令」，在 `自动化 → NFC → 立即运行 → 打开 URL` 中绑定任意 NFC 贴纸、门禁卡或只读卡，实现真正的亮屏/桌面一碰直接落针播放。
   - 同时兼容标准 `https://<domain>/c/<ID>` Universal Link 路径解析。
2. **双引擎播放 + 1.4 秒黑胶落针仪式感**
   - **内置黑胶唱机（expo-audio）**：支持从 iPhone「文件」导入本地音频（MP3/FLAC/WAV/M4A）及 HTTPS 单曲直链，支持静音键穿透、后台播放、锁屏控播与 LRC 同步歌词。
   - **国内音乐 App 定向唤起**：粘贴网易云音乐、QQ音乐、汽水音乐分享文案自动解析平台与曲目 ID，碰卡后展示 1.4 秒黑胶旋转落针动画，再通过 iOS/Android URL Scheme (`orpheus://`、`qqmusic://`、`luna://`) 直达对应 App。
3. **黑胶唱片墙 & 兼容诊断页**
   - 本地持久化收藏管理、碰卡次数统计、一键模拟桌面碰卡自检、国内音乐 App 安装检测与唤起测试。

---

## 方案 B：无 Mac 免费云端打包 iOS `.ipa`（GitHub Actions + Sideloadly）

已内置工作流文件 [`.github/workflows/ios-unsigned-ipa.yml`](.github/workflows/ios-unsigned-ipa.yml)，**无需 Mac、无需 $99 付费开发者账号**：

### 第 1 步：推送代码到 GitHub
在 GitHub 新建一个仓库（**推荐设为 Public**，GitHub Actions 对公开仓库的 macOS runner 完全免费；私有仓库每月有免费额度，macOS 分钟数按 10x 折算），然后在本目录执行：

```powershell
git branch -M main
git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
git push -u origin main
```

### 第 2 步：云端自动编译并下载 `.ipa`
1. 打开你的 GitHub 仓库 → 点击顶部 **Actions** 标签。
2. 看到 `Build Unsigned iOS IPA` 正在运行（也可以点右侧 **Run workflow** 手动触发），大约 8～12 分钟完成。
3. 构建完成后点进该次运行记录，在底部 **Artifacts** 区域下载 `PengJiao-iOS-Unsigned-IPA.zip`，解压得到 `PengJiao-iOS-Unsigned.ipa`。

### 第 3 步：Windows 用 Sideloadly 免费装进 iPhone
1. Windows 安装 **iTunes**（非微软商店版）与 **Sideloadly**（官网 `sideloadly.io`）。
2. 数据线连接 iPhone，把 `PengJiao-iOS-Unsigned.ipa` 拖进 Sideloadly，填入你的**普通免费 Apple ID**，点击 **Start** 即可自动签名并安装到手机。
3. 首次打开前，在 iPhone 上前往：`设置 → 通用 → VPN与设备管理` → 信任你的 Apple ID 开发者证书（如为 iOS 16+ 还需在 `设置 → 隐私与安全性 → 开发者模式` 中开启开发者模式）。
4. 打开桌面上的 **碰胶** App，在「制卡」页添加歌曲并按弹窗指引配置 iPhone「快捷指令 → 自动化 → NFC」，即可实现**桌面直接碰卡播放**！

---

## 本地快速预览（Windows）

```powershell
npm install
npx expo start
```
