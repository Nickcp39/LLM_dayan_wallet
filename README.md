# 富爸爸财务自由App

基于《穷爸爸富爸爸》现金流思维的财务自由追踪应用。

## 核心设计理念

**不是传统账本，而是现金流追踪系统**

- ✅ **只关注现金流**：被动收入（资产产生的现金流）vs 必要支出（生存必需的开销）
- ✅ **不关注资产市值**：不计算、不显示净资产、总资产、投资组合价值
- ✅ **零压力架构**：冷启动零成本、极简同步协议、功能模块化
- ✅ **数据永不丢失**：本地优先，云端仅作备份和跨设备同步

## 🚀 快速开始

**想要立即测试？** 查看 [快速开始指南](plan%20and%20design/快速开始指南.md)

### 最简单的启动方式

```bash
# 1. 安装前端依赖
cd frontend
npm install

# 2. 安装后端依赖
cd ../backend
npm install

# 3. 启动后端（终端 1）
npm run dev

# 4. 启动前端（终端 2，新开一个终端）
cd ../frontend
npm run dev
```

然后打开浏览器访问 `http://localhost:3000`

**注意**：开发环境下，验证码会打印在后端控制台，不会真正发送邮件。

## 技术栈

### 前端
- React 18 + Vite 5
- Tailwind CSS
- Dexie.js (IndexedDB)
- PWA 支持

### 后端
- Cloudflare Workers
- Cloudflare D1 (SQLite)
- Magic Link 认证

## 项目结构

```
dayan_wallet/
├── frontend/          # React PWA 前端
├── backend/           # Cloudflare Workers
├── tests/             # 自动化测试
└── plan and design/   # 设计文档
```

## 核心功能

1. **现金流记录**：记录被动收入和必要支出
2. **财务自由率计算**：被动收入 / 必要支出
3. **多端同步**：iOS（PWA）和电脑端数据同步
4. **离线支持**：本地优先，离线可用

## 设计文档

详细设计文档请查看 [plan and design/](plan%20and%20design/) 目录：

- [快速开始指南](plan%20and%20design/快速开始指南.md) - **从这里开始！**
- [项目概述](plan%20and%20design/Z01-项目概述.md)
- [架构设计](plan%20and%20design/Z02-架构设计.md)
- [数据模型设计](plan%20and%20design/Z03-数据模型设计.md)
- [核心功能设计](plan%20and%20design/Z04-核心功能设计.md)
- [API 设计](plan%20and%20design/Z05-API设计.md)
- [UI 设计规范](plan%20and%20design/Z06-UI设计规范.md)
- [测试策略](plan%20and%20design/Z07-测试策略.md)
- [部署方案](plan%20and%20design/Z08-部署方案.md)
- [数据项清单](plan%20and%20design/Z09-数据项清单.md)
- [开发计划](plan%20and%20design/A01-开发计划.md)

## 开发命令

### 前端

```bash
cd frontend
npm run dev      # 开发服务器
npm run build    # 构建生产版本
npm run preview  # 预览构建结果
```

### 后端

```bash
cd backend
npm run dev           # 开发服务器
npm run deploy        # 部署到 Cloudflare
npm run db:create     # 创建 D1 数据库
npm run db:migrate    # 运行数据库迁移
```

## 测试

```bash
# 运行测试
npm test

# 运行 UI 约束测试（确保不显示净资产）
npm run test:constraints
```

## License

ISC
