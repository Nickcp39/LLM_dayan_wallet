# PWA 图标生成指南

## 快速生成图标

### 方法1：使用在线工具（推荐）

1. 访问 https://www.pwabuilder.com/imageGenerator
2. 上传你的应用图标（建议 512x512 或更大）
3. 自动生成所有尺寸的图标
4. 下载并放到 `frontend/public/` 目录

### 方法2：使用 ImageMagick（命令行）

```bash
# 安装 ImageMagick（如果还没安装）
# Windows: choco install imagemagick
# Mac: brew install imagemagick
# Linux: sudo apt-get install imagemagick

# 创建图标（假设你有一个 logo.png）
cd frontend/public
convert logo.png -resize 192x192 pwa-192x192.png
convert logo.png -resize 512x512 pwa-512x512.png
```

### 方法3：使用简单占位图标

如果暂时没有图标，可以使用纯色占位图：

```bash
# 使用 ImageMagick 创建纯色图标
cd frontend/public
convert -size 192x192 xc:#2563eb pwa-192x192.png
convert -size 512x512 xc:#2563eb pwa-512x512.png
```

### 方法4：手动创建（最简单）

1. 使用任何图片编辑软件（如 Paint、Photoshop、GIMP）
2. 创建 192x192 和 512x512 的图片
3. 保存为 PNG 格式
4. 放到 `frontend/public/` 目录

## 图标要求

- **格式**：PNG
- **尺寸**：
  - 192x192（必需）
  - 512x512（必需）
- **内容**：应用 Logo 或图标
- **背景**：建议透明或纯色

## 临时解决方案

如果暂时没有图标，可以：
1. 从网上下载一个免费的图标
2. 或者使用纯色占位图（如上方法3）

图标文件必须存在，否则 PWA 安装可能失败。
