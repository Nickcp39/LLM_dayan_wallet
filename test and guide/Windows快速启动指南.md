# Windows 快速启动指南

## ✅ 第1步：验证 Node.js 已安装（已完成）

你已经安装了 Node.js v24.13.0 和 npm 11.6.2，很好！

## 📂 第2步：打开命令行并进入项目文件夹

### 最简单的方法：

1. **打开文件资源管理器**
   - 按 `Win + E` 打开文件资源管理器
   - 或者双击"此电脑"

2. **进入项目文件夹**
   - 导航到：`C:\Users\nickc\yanda\dayan_wallet\frontend`
   - 或者直接复制这个路径到地址栏

3. **打开 PowerShell**
   - 在 `frontend` 文件夹里
   - 按住 `Shift` 键
   - 右键点击空白处
   - 选择"在此处打开 PowerShell 窗口"

**你会看到一个黑色的窗口打开，显示类似：**
```
PS C:\Users\nickc\yanda\dayan_wallet\frontend>
```

## 📦 第3步：安装依赖（只需要做一次）

### ⚠️ 如果遇到 PowerShell 执行策略错误

如果提示：
```
npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled
```

**解决方法（选择一种）：**

**方法1：设置执行策略（推荐）**
在 PowerShell 中输入：
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```
输入 `Y` 确认，然后**重新打开 PowerShell 窗口**。

**方法2：使用 CMD 代替（更简单）**
1. 关闭 PowerShell 窗口
2. 在 `frontend` 文件夹里，按住 `Shift` + 右键
3. 选择"**在此处打开命令提示符窗口**"（不是 PowerShell）
4. 然后运行 `npm install`

### 安装依赖

在命令行窗口中输入：

```powershell
npm install
```

**说明**：
- 这会下载项目需要的所有代码库
- 第一次需要几分钟，会看到很多文字滚动
- 看到类似 `added 1234 packages` 就说明完成了

**如果提示错误**：
- 检查网络连接
- 或者告诉我具体的错误信息

## 🚀 第4步：启动开发服务器

安装完成后，输入：

```powershell
npm run dev
```

**你会看到类似这样的输出：**
```
  VITE v5.0.8  ready in 500 ms

  ➜  Local:   http://localhost:3000/
```

**重要**：
- **不要关闭这个窗口！** 服务器在运行
- 如果关闭了，应用就打不开了

## 🌐 第5步：在浏览器中打开

1. **打开浏览器**（Chrome 或 Edge 推荐）

2. **在地址栏输入**：
   ```
   http://localhost:3000
   ```

3. **按回车**

应用应该就打开了！

## 📱 第6步：安装 PWA（可选，让应用像小程序一样）

### 在电脑上安装：

1. 在浏览器地址栏右侧，会看到一个"安装"图标（📥 或 + 号）
2. 点击它
3. 选择"安装"
4. 应用会安装到你的电脑，可以从开始菜单启动

### 如果看不到安装图标：

可能需要先创建图标文件，查看 [PWA安装指南.md](PWA安装指南.md) 了解如何创建图标。

## ✅ 完成！

现在你可以：
- 添加交易记录
- 查看仪表盘
- 管理资产和负债
- 所有数据会自动保存

## 🔄 下次使用（更简单）

下次想使用应用，只需要：

1. 在 `frontend` 文件夹里，按住 `Shift` + 右键，选择"在此处打开 PowerShell 窗口"
2. 输入：`npm run dev`
3. 在浏览器打开：`http://localhost:3000`

就这么简单！数据会自动保存。

## ❓ 如果遇到问题

### 问题1：提示"npm 不是内部或外部命令"
**解决**：重新打开 PowerShell 窗口（Node.js 安装后需要重启命令行）

### 问题2：提示"找不到 package.json"
**解决**：确保你在 `frontend` 文件夹里，不是 `dayan_wallet` 文件夹

### 问题3：npm install 很慢或失败
**解决**：
- 检查网络连接
- 或者告诉我具体的错误信息

### 问题4：浏览器打不开 localhost:3000
**解决**：
- 检查 PowerShell 窗口是否还在运行（不要关闭）
- 检查地址是否正确：`http://localhost:3000`（注意是 localhost，不是 localhots）

## 💡 小技巧

### 创建快速启动脚本（可选）

如果想更简单，可以创建一个批处理文件：

1. 在 `frontend` 文件夹里，创建一个新文件，命名为：`启动.bat`
2. 用记事本打开，输入：
   ```batch
   @echo off
   cd /d %~dp0
   npm run dev
   pause
   ```
3. 保存
4. 以后双击 `启动.bat` 就能直接启动

## 📚 相关文档

- [新手入门指南.md](新手入门指南.md) - 更详细的说明
- [日常使用流程.md](日常使用流程.md) - 每次使用的简化流程
- [PWA安装指南.md](PWA安装指南.md) - 如何安装到手机/电脑
