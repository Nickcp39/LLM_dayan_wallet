# PWA 安装使用指南

## 什么是 PWA？

PWA（Progressive Web App）是一种可以像原生应用一样安装和使用的网页应用。你可以：
- 📱 添加到手机主屏幕
- 💻 安装到电脑桌面
- 🔄 离线使用（数据存储在本地）
- 🚀 快速启动（像原生应用一样）

## 如何安装使用

> 💡 **如果你是第一次使用，不知道如何启动服务器，请先查看 [新手入门指南.md](新手入门指南.md)**

### 方法1：开发环境测试（最简单，推荐新手）

#### 第1步：打开命令行/终端

**Windows 用户：**
- 按 `Win + R`，输入 `cmd` 或 `powershell`，回车
- 或者按 `Win + X`，选择"Windows PowerShell"或"命令提示符"
- 或者直接在项目文件夹里，按住 `Shift` 键，右键点击空白处，选择"在此处打开 PowerShell 窗口"

**Mac 用户：**
- 按 `Cmd + 空格`，输入"终端"，回车
- 或者打开"应用程序" > "实用工具" > "终端"

**Linux 用户：**
- 按 `Ctrl + Alt + T` 打开终端

#### 第2步：进入项目文件夹

在命令行中输入（根据你的实际路径调整）：

```bash
cd C:\Users\nickc\yanda\dayan_wallet\frontend
```

**说明**：
- `cd` 是"切换目录"的命令
- 把上面的路径改成你项目实际存放的位置
- 如果已经在项目根目录，只需要输入 `cd frontend`

#### 第3步：安装依赖（第一次需要）

```bash
npm install
```

**说明**：
- 这会下载项目需要的所有代码库
- 第一次运行需要几分钟，之后就不用了
- 如果看到很多文字滚动，这是正常的，它在下载文件

**如果提示"npm 不是内部或外部命令"**：
- 说明还没安装 Node.js
- 去 https://nodejs.org 下载安装 Node.js（选择 LTS 版本）
- 安装后重新打开命令行

#### 第4步：启动开发服务器

```bash
npm run dev
```

**说明**：
- 这会启动一个"开发服务器"
- 服务器 = 一个程序，让你的电脑可以像网站一样访问你的应用
- 看到类似 `Local: http://localhost:3000` 的文字就说明成功了

**你会看到类似这样的输出：**
```
  VITE v5.0.8  ready in 500 ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

#### 第5步：在浏览器中打开

1. **打开浏览器**（Chrome 或 Edge 推荐）
2. **在地址栏输入**：`http://localhost:3000`
3. **按回车**

**说明**：
- `localhost` = 你的本地电脑
- `3000` = 端口号（就像门牌号）
- 如果浏览器自动打开了，直接看就行

#### 第6步：安装 PWA

**在电脑上（Chrome/Edge）：**
- 地址栏右侧会出现一个"安装"图标（📥 或 + 号）
- 点击它，选择"安装"
- 应用会安装到你的电脑上

**如果看不到安装图标：**
- 确保使用的是 Chrome 或 Edge 浏览器
- 确保地址是 `localhost` 或 `https://` 开头
- 检查浏览器控制台是否有错误（按 F12 打开）

**在手机上：**
- 确保手机和电脑在同一 WiFi
- 在手机浏览器访问 `http://[你的电脑IP]:3000`
- 选择"添加到主屏幕"

### 方法2：生产环境部署

#### 步骤1：构建生产版本

```bash
cd frontend
npm run build
```

这会生成 `frontend/dist/` 目录，包含所有静态文件。

#### 步骤2：部署到服务器

你可以部署到：

**选项A：Cloudflare Pages（推荐，免费）**
```bash
# 安装 Wrangler CLI
npm install -g wrangler

# 登录 Cloudflare
wrangler login

# 部署
cd frontend
wrangler pages deploy dist
```

**选项B：Vercel（推荐，免费）**
```bash
# 安装 Vercel CLI
npm install -g vercel

# 部署
cd frontend
vercel --prod
```

**选项C：Netlify（推荐，免费）**
```bash
# 安装 Netlify CLI
npm install -g netlify-cli

# 部署
cd frontend
netlify deploy --prod --dir=dist
```

**选项D：GitHub Pages**
```bash
# 构建后，将 dist 目录内容推送到 gh-pages 分支
cd frontend
npm run build
# 然后手动上传 dist 目录到 GitHub Pages
```

**选项E：自己的服务器**
- 将 `dist` 目录内容上传到你的 Web 服务器
- 确保服务器支持 HTTPS（PWA 必需）

#### 步骤3：访问并安装

1. 访问部署后的网址（必须是 HTTPS）
2. 浏览器会自动检测 PWA
3. 按照浏览器提示安装

### 方法3：本地文件测试（简单但有限制）

如果你想快速测试，可以使用简单的 HTTP 服务器：

```bash
cd frontend
npm run build

# 使用 Python 简单服务器（需要 Python）
cd dist
python -m http.server 8000

# 或使用 Node.js serve
npx serve -s dist -p 8000
```

然后访问 `http://localhost:8000`

**注意**：某些 PWA 功能（如 Service Worker）可能需要 HTTPS，本地文件可能无法完全测试。

## 安装后的使用

### 手机端（iOS/Android）

1. **添加到主屏幕**
   - iOS：Safari > 分享 > 添加到主屏幕
   - Android：Chrome > 菜单 > 添加到主屏幕

2. **使用**
   - 像普通 App 一样从主屏幕打开
   - 全屏显示，没有浏览器地址栏
   - 可以离线使用（数据存储在本地）

### 电脑端（Windows/Mac/Linux）

1. **安装**
   - Chrome/Edge：地址栏右侧的"安装"按钮
   - 或菜单 > 安装应用

2. **使用**
   - 从开始菜单/应用程序启动
   - 独立窗口运行
   - 可以固定到任务栏

## 功能特性

### ✅ 已实现

- ✅ 离线支持（数据存储在 IndexedDB）
- ✅ 添加到主屏幕
- ✅ 独立窗口运行
- ✅ 自动更新（有新版本时提示）

### 📱 移动端体验

- 全屏显示
- 触摸优化
- 响应式设计
- 快速启动

## 常见问题

### Q1: 为什么看不到"安装"按钮？

**可能原因：**
1. 不是 HTTPS 或 localhost
2. 缺少 manifest.json
3. 缺少 Service Worker
4. 浏览器不支持 PWA

**解决：**
- 确保使用 HTTPS 或 localhost
- 检查浏览器控制台是否有错误
- 使用 Chrome/Edge 浏览器（支持最好）

### Q2: 安装后数据会丢失吗？

**不会！** 数据存储在本地 IndexedDB，即使：
- 卸载应用
- 清除浏览器缓存（如果选择保留网站数据）
- 重新安装

数据都会保留（除非手动清除）。

### Q3: 如何更新应用？

应用会自动检测更新：
- 有新版本时会提示
- 点击"更新"即可
- 数据不会丢失

### Q4: 可以离线使用吗？

**可以！** 
- 所有数据存储在本地
- 可以离线添加、查看、编辑数据
- 网络恢复后自动同步（如果配置了后端）

### Q5: 图标显示不正确？

**解决：**
1. 确保 `frontend/public/` 目录有图标文件：
   - `pwa-192x192.png`
   - `pwa-512x512.png`
2. 重新构建：`npm run build`
3. 清除浏览器缓存

## 测试清单

- [ ] 开发服务器可以启动
- [ ] 浏览器显示"安装"提示
- [ ] 可以成功安装到主屏幕/桌面
- [ ] 安装后可以正常打开
- [ ] 数据可以正常保存和读取
- [ ] 离线可以正常使用
- [ ] 图标显示正确
- [ ] 全屏显示正常（无地址栏）

## 下一步

安装成功后，你可以：
1. 开始使用应用记录财务数据
2. 配置后端同步（可选）
3. 自定义图标和主题
4. 添加更多功能
