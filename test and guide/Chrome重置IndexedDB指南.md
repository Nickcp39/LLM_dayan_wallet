# Chrome IndexedDB 重置指南

## 问题说明

如果遇到"数据库未正确初始化"错误，很可能是Chrome的IndexedDB缓存问题。换浏览器能解决，说明是浏览器端的问题。

## 快速解决方案

### 方法1：开发者工具删除（最快，推荐）

1. **打开开发者工具**
   - 按 `F12` 或 `Ctrl+Shift+I`（Windows）
   - 或 `Cmd+Option+I`（Mac）

2. **找到IndexedDB**
   - 点击顶部标签 **"Application"**（应用）
   - 左侧找到 **"Storage"** → **"IndexedDB"**
   - 展开后找到 **"RichDadDB"**

3. **删除数据库**
   - 右键点击 **"RichDadDB"**
   - 选择 **"Delete database"**（删除数据库）
   - 或直接点击数据库名称，然后点击右侧的 **"Delete"** 按钮

4. **刷新页面**
   - 按 `F5` 或点击刷新按钮
   - 数据库会重新创建

### 方法2：清除浏览数据

1. **打开设置**
   - 地址栏输入：`chrome://settings/clearBrowserData`
   - 或：设置 → 隐私和安全 → 清除浏览数据

2. **选择清除范围**
   - 点击 **"高级"** 标签
   - 时间范围：选择 **"全部时间"**

3. **选择数据类型**
   - ✅ 勾选 **"网站数据"**（包含IndexedDB）
   - ✅ 可选：勾选 **"缓存的图片和文件"**

4. **清除数据**
   - 点击 **"清除数据"** 按钮
   - 等待完成

5. **刷新应用**
   - 重新打开应用页面

### 方法3：清除特定网站数据

1. **打开网站信息**
   - 点击地址栏左侧的 **锁图标** 或 **信息图标**
   - 或按 `F12` → `Application` → `Storage`

2. **清除网站数据**
   - 找到 **"网站数据"** 或 **"Storage"**
   - 点击 **"清除数据"** 或 **"Clear site data"**

3. **刷新页面**

### 方法4：使用隐私模式测试

如果隐私模式正常，说明是浏览器缓存问题：

1. **打开隐私窗口**
   - `Ctrl+Shift+N`（Windows）
   - `Cmd+Shift+N`（Mac）

2. **访问应用**
   - 如果正常，说明是缓存问题
   - 可以清除浏览器数据（方法2）

### 方法5：完全重置Chrome（最后手段）

如果以上方法都不行：

1. **备份重要数据**
   - 导出书签、密码等

2. **重置Chrome**
   - 地址栏输入：`chrome://settings/reset`
   - 点击 **"将设置还原为默认值"**
   - 确认重置

3. **重新安装Chrome**
   - 卸载Chrome
   - 重新下载安装

## 验证重置是否成功

重置后，打开浏览器控制台（F12），运行：

```javascript
// 检查数据库是否存在
indexedDB.databases().then(dbs => {
  console.log('所有数据库:', dbs);
  const richDadDB = dbs.find(db => db.name === 'RichDadDB');
  if (richDadDB) {
    console.log('RichDadDB 版本:', richDadDB.version);
  } else {
    console.log('RichDadDB 不存在（已清除）');
  }
});
```

刷新页面后，应该看到数据库重新创建。

## 预防措施

1. **定期清理浏览器缓存**
   - 建议每月清理一次

2. **使用隐私模式测试**
   - 开发时用隐私模式，避免缓存干扰

3. **检查Chrome版本**
   - 确保使用最新版本的Chrome
   - 旧版本可能有IndexedDB bug

## 常见问题

**Q: 清除数据会丢失我的财务记录吗？**
A: 会丢失本地未同步的数据。建议先同步到云端，或导出数据。

**Q: 为什么换浏览器就好了？**
A: 不同浏览器的IndexedDB是独立的，Chrome的缓存问题不影响其他浏览器。

**Q: 清除后需要重新登录吗？**
A: 如果清除的是"网站数据"，可能需要重新登录。如果只清除IndexedDB，不需要。

**Q: 可以只清除IndexedDB，保留其他数据吗？**
A: 可以，使用方法1（开发者工具），只删除RichDadDB数据库。

## 技术说明

IndexedDB是浏览器本地数据库，存储在：
- **Windows**: `%LOCALAPPDATA%\Google\Chrome\User Data\Default\IndexedDB\`
- **Mac**: `~/Library/Application Support/Google/Chrome/Default/IndexedDB/`
- **Linux**: `~/.config/google-chrome/Default/IndexedDB/`

直接删除这些文件也可以，但不推荐（可能损坏其他数据）。
