# API 设计

## API 基础信息

### 基础 URL
```
https://your-domain.workers.dev/api/v1
```

### 认证方式
- 所有 API 请求（除认证接口外）必须携带 JWT Token
- Token 放在请求头：`Authorization: Bearer <token>`

### 响应格式
```json
{
  "success": true,
  "data": { ... },
  "error": null
}
```

错误响应：
```json
{
  "success": false,
  "data": null,
  "error": "错误信息"
}
```

## API 端点

### 1. 认证相关

#### POST /auth/magic-link
发送验证码到邮箱

**请求**
```json
{
  "email": "user@example.com"
}
```

**响应**
```json
{
  "success": true,
  "data": {
    "message": "验证码已发送到邮箱"
  }
}
```

#### POST /auth/verify
验证 Magic Link Token

**请求**
```json
{
  "email": "user@example.com",
  "code": "123456"
}
```

**响应**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "userId": "user-uuid"
  }
}
```

### 2. 同步相关

#### GET /sync/check
检查云端最后修改时间（用于比对）

**请求头**
```
Authorization: Bearer <token>
```

**查询参数**
- `userId`: 用户ID（从 Token 中提取，此参数可选）

**响应**
```json
{
  "success": true,
  "data": {
    "lastCloudUpdate": 1234567890
  }
}
```

#### POST /sync/push
推送本地数据到云端

**请求头**
```
Authorization: Bearer <token>
```

**请求体**
```json
{
  "userId": "user-uuid",
  "transactions": [
    {
      "id": 1,
      "userId": "user-uuid",
      "type": "passive_income",
      "category": "租金收入",
      "amount": 5000,
      "date": "2024-01-15",
      "is_recurring": true,
      "updatedAt": 1234567890
    }
  ],
  "lastUpdate": 1234567890
}
```

**响应**
```json
{
  "success": true,
  "data": {
    "synced": 1
  }
}
```

#### GET /sync/pull
拉取云端数据到本地

**请求头**
```
Authorization: Bearer <token>
```

**查询参数**
- `userId`: 用户ID（从 Token 中提取，此参数可选）

**响应**
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": 1,
        "userId": "user-uuid",
        "type": "essential_expense",
        "category": "房贷",
        "amount": 3000,
        "date": "2024-01-10",
        "updatedAt": 1234567900
      }
    ],
    "lastUpdate": 1234567900
  }
}
```

### 3. 健康检查

#### GET /health
健康检查

**响应**
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "timestamp": 1234567890
  }
}
```

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权（Token 无效或过期） |
| 403 | 禁止访问（用户无权限） |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

## 数据验证

### 请求验证
- `email` 必须是有效的邮箱格式
- `amount` 必须 > 0
- `date` 格式必须是 YYYY-MM-DD
- `type` 只能是 `'active_income'` | `'passive_income'` | `'hard_expense'` | `'flex_expense'` | `'asset_build'`
- `is_recurring` 必须是布尔值
- `category` 必须是预设分类之一

### 权限验证
- 所有同步接口必须验证 Token
- 验证 `userId` 是否匹配 Token 中的用户ID
- 防止用户访问其他用户的数据
