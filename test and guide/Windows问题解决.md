# Windows 常见问题解决

## 问题：npm 命令被阻止

### 错误信息
```
npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system.
```

### 原因
Windows PowerShell 默认不允许运行脚本，这是安全设置。

### 解决方法

#### 方法1：临时允许（推荐，最简单）

在 PowerShell 窗口中输入：

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

然后输入 `Y` 确认。

**说明**：
- 这只会影响当前用户
- 不会影响系统安全
- 只需要设置一次

#### 方法2：使用 CMD 代替 PowerShell

1. 关闭当前的 PowerShell 窗口
2. 在 `frontend` 文件夹里，按住 `Shift` + 右键
3. 选择"在此处打开命令提示符窗口"（不是 PowerShell）
4. 然后运行 `npm install`

**CMD 不需要设置执行策略**，可以直接使用。

#### 方法3：绕过执行策略（临时）

在 PowerShell 中，每次运行 npm 命令前加上：

```powershell
powershell -ExecutionPolicy Bypass -Command "npm install"
```

但这样每次都要输入，比较麻烦。

### 推荐方案

**推荐使用方法1**，设置一次，以后就可以正常使用了：

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

输入 `Y` 确认，然后就可以正常使用 `npm install` 了。

## 其他常见问题

### 问题1：拼写错误 `nmp` 应该是 `npm`

**解决**：注意拼写，是 `npm` 不是 `nmp`

### 问题2：提示"找不到 npm"

**解决**：
1. 重新打开 PowerShell 窗口（Node.js 安装后需要重启）
2. 或者重启电脑

### 问题3：npm install 很慢

**解决**：
- 这是正常的，第一次需要下载很多文件
- 耐心等待，通常 2-5 分钟
- 如果网络很慢，可以尝试使用国内镜像（可选）

## 设置执行策略后的步骤

设置好执行策略后，继续：

1. **安装依赖**
   ```powershell
   npm install
   ```

2. **启动服务器**
   ```powershell
   npm run dev
   ```

3. **在浏览器打开**
   - 访问 `http://localhost:3000`

## 如果还是不行

如果设置执行策略后还是有问题，可以：

1. **使用 CMD 代替 PowerShell**（方法2）
2. **或者告诉我具体的错误信息**，我帮你解决
