# 以物换物小程序 MVP 产品规格（PRD）

> 版本：v0.2 · 范围：MVP 上线版 · 维护者：本仓库
> 任何业务规则一旦改动，**先改这份文档，再改代码（同时改 `shared/`）**。

---

## 1. 产品目标

让用户在微信生态内跑通 **「发布物品 → 价格区间匹配 → 双向喜欢 → 匹配成功」** 这条主链路，验证以物换物的市场假设。

- **不做** 现金结算、物流、IM 聊天、信用申诉。
- 用户身份只用微信 `openid`，不接手机号、不接三方登录。

## 2. 用户角色

| 角色 | 描述 |
|------|------|
| 普通用户 | 发布物品、对其他物品左/右滑、查看喜欢自己的人、回赞促成匹配 |

无管理员、无客服、无后台。

## 3. 页面与导航

| 页面 | 路径 | 入口 |
|------|------|------|
| 登录 | `pages/login/index` | 未登录访问任意页时跳转 |
| 我的物品（tab） | `pages/items/index` | 底部 tabBar |
| 发布物品 | `pages/items/create/index` | 「我的物品」页右上角 |
| 物品详情 | `pages/items/detail/index` | 列表 / 我的页 / incoming |
| 匹配滑动 | `pages/match/swipe/index` | 物品详情「去匹配」 |
| 喜欢我的 | `pages/match/incoming/index` | 物品详情「查看喜欢我的」 |
| 我的（tab） | `pages/profile/index` | 底部 tabBar |

## 4. 业务规则（与 `shared/constants.js` 一一对应）

### 4.1 发布物品（`createItem`）
| 字段 | 约束 | 常量 |
|------|------|------|
| 图片 | 1–9 张 | `ITEM.IMAGES_MIN/MAX` |
| 描述 | 1–200 字（trim 后） | `ITEM.DESC_MAX` |
| 标签 | ≤10 个 | `ITEM.TAGS_MAX` |
| 单个标签 | ≤12 字 | `ITEM.TAG_LEN_MAX` |
| 价格 | `> 0`，保留 2 位小数 | `ITEM.PRICE_MIN_EXCLUSIVE` |

### 4.2 匹配规则（`getMatchCandidates`、`recordSwipe`）
- 价差判定：`|candidate.price - base.price| / base.price <= MATCH.PRICE_DIFF_RATIO_MAX`（默认 **10%**）
- 候选必须同时满足：
  - `status = active`
  - `ownerOpenId != currentOpenId`
  - 当前用户未对它有过 swipe 记录（不论是 like 还是 dislike）
- 左滑 → 写 `swipes.action = dislike`
- 右滑 → 写 `swipes.action = like`，若反向 `like` 已存在 → 进入双向喜欢流程

### 4.3 双向喜欢与成交（`recordSwipe`、`respondIncomingLike`）
- 写 `matches.pairKey = sort([itemAId, itemBId]).join("#")`；`pairKey` 是**唯一索引**
- `matches.status = matched`，两件物品 `items.status = matched`，两位用户 `matchedCount += 1`
- 同一对物品最多产生一条 matched 记录
- "忽略"操作（在 incoming 里）= `respondIncomingLike{action: dislike}`：写一条 target→from 的 dislike，不会产生匹配，且把这个人从我的 incoming 列表里移除

### 4.4 个人资料（`getProfile`、`updateProfile`）
- 简介 `bio`：trim 后 ≤150 字
- 信用分 `creditScore`：初始 100，范围 0–100
- 信用等级映射（`shared/domain/credit.js`）：
  | 分数 | 等级 |
  |------|------|
  | 90–100 | A |
  | 75–89 | B |
  | 60–74 | C |
  | 0–59 | D |
- 最近发布默认返回 5 条，可扩展到 10 条；不返回 `status = deleted` 的物品

## 5. 身份模型（重要）

业务表全部用 **平台无关的 `userId`**，与具体登录方式（微信 / 手机号 / Apple ID 等）解耦。`userId` 与"登录方式下的唯一 id"（如微信 openid、手机号、Apple sub）的对应关系存在独立的 `identities` 表中。

```
identities
  _id          自动
  userId       指向 users._id
  provider     "wechat" | "phone" | "email" | "apple" | "google"
  providerUid  该 provider 下的唯一 id（微信下就是 openid）
  metadata     {}（各 provider 自定义）
  createdAt
  唯一索引：(provider, providerUid)
  普通索引：userId
```

**`userId` 派生规则**（详见 `shared/domain/identity.js`）：
- `provider = wechat`：`userId = openid`，零成本兼容历史数据
- 其它 provider：生成 UUID v4（去掉横杠，32 位十六进制）

一个真实用户可以拥有多条 `identities` 记录（同一 `userId` 绑定多种登录方式），账号不会被分裂。

> 当前微信小程序版本只在云函数侧启用了 `wechat` provider；其它 provider 留作未来扩展，迁到独立后端时启用。

## 6. 数据模型

> **唯一字典在 `shared/constants.js` 的 `STATUS / COLLECTION / PROVIDER`，下方文字仅作可读形式。**

### 6.1 `users`
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | string | userId（平台无关） |
| `nickName` | string | |
| `avatarUrl` | string | |
| `bio` | string | ≤150 字 |
| `creditScore` | number | 0–100 |
| `creditLevel` | string | A/B/C/D，由云函数维护 |
| `matchedCount` | number | 累计匹配数 |
| `complaintCount` | number | 预留，本期未用 |
| `createdAt` / `updatedAt` | number | 毫秒时间戳 |

### 6.2 `identities`
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | string | 自动 |
| `userId` | string | 指向 `users._id` |
| `provider` | string | `wechat` / `phone` / `email` / `apple` / `google` |
| `providerUid` | string | 该 provider 下唯一 id |
| `metadata` | object | provider 特定数据 |
| `createdAt` | number | |

唯一约束：`(provider, providerUid)`。

### 6.3 `items`
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | string | |
| `ownerUserId` | string | |
| `images` | string[] | fileID 或 URL |
| `description` | string | |
| `tags` | string[] | |
| `price` | number | |
| `status` | string | `active` / `matched` / `offline` / `deleted` |
| `createdAt` / `updatedAt` | number | |

### 6.4 `swipes`
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | string | |
| `fromUserId` | string | 实际写入者 userId |
| `fromItemId` | string | "用谁去喜欢"|
| `toItemId` | string | "喜欢谁" |
| `action` | string | `like` / `dislike` |
| `createdAt` | number | |

唯一约束：`(fromItemId, toItemId)`。

### 6.5 `matches`
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | string | |
| `pairKey` | string | `[a,b].sort().join("#")` |
| `itemAId` / `itemBId` | string | |
| `userAUserId` / `userBUserId` | string | |
| `status` | string | `pending` / `matched` / `closed` |
| `createdAt` / `matchedAt` | number | |

唯一约束：`pairKey`。

## 7. 云函数契约

所有云函数遵循统一壳（`shared/respond.js`）：

```js
// 成功
{ "success": true, ...payload }
// 失败
{ "success": false, "code": "UNAUTHORIZED|VALIDATION|NOT_FOUND|FORBIDDEN|CONFLICT|INTERNAL", "message": "中文用户文案" }
```

| 函数 | 入参 | 成功返回字段 |
|------|------|--------------|
| `login` | `{ provider?, userInfo?, metadata? }` | `{ userId, user }` |
| `getProfile` | `{ limit? }` | `{ profile, recentItems }` |
| `updateProfile` | `{ bio }` | `{}` |
| `createItem` | `{ images, description, tags?, price }` | `{ itemId }` |
| `listMyItems` | `{ limit? }` | `{ items }` |
| `getItemDetail` | `{ itemId }` | `{ item }` |
| `getMatchCandidates` | `{ baseItemId }` | `{ candidates, baseItem }` |
| `recordSwipe` | `{ fromItemId, toItemId, action }` | `{ matched }` |
| `listIncomingLikes` | `{ targetItemId }` | `{ list }` |
| `respondIncomingLike` | `{ targetItemId, fromItemId, action }` | `{ matched }` |

> `login.provider` 当前云函数侧只接受 `wechat`（且 `providerUid` 强制为 `wxContext.OPENID`，前端无法伪造）。其它 provider 在云函数侧返回 `UNAUTHORIZED`，待独立后端版本启用。

## 8. 状态流转

`items.status`：
```
active ──双向匹配──▶ matched
   │
   └──手动下架──▶ offline
   │
   └──软删除──▶ deleted
```

`matches.status`（本期只用到 `matched`）：
```
pending ──双向 like──▶ matched ──预留──▶ closed
```

## 9. 非功能需求 / 安全口径

- **所有写操作**都走云函数，客户端不直写数据库（详见 `docs/cloudbase-security-rules.jsonc`）
- 云函数内**再次**校验：身份（`shared.resolveUserId`）、所有权（`ownerUserId === currentUserId`）、参数（`shared/validators/*`）、价格区间（`shared/domain/price.js`）
- 价差判定的真理源是 `shared/domain/price.js`，前后端共用，杜绝边界漂移
- 信用等级真理源是 `shared/domain/credit.js`
- 错误码用 `shared/constants.js#ERROR_CODE`；前端只根据 `code` 做分支（如 `UNAUTHORIZED` 跳登录）

## 10. MVP 验收用例

1. 微信登录成功并能看到自己的资料；`users` 表新增一条 `_id = userId` 的文档；`identities` 表新增一条 `(wechat, openid) -> userId` 的记录
2. 发布带图、描述、标签、价格的物品；不合规输入被拦截（在前端和后端都被拦截）；落库的 `items.ownerUserId` 与当前 `userId` 一致
3. **用户隔离**：用户 A 的"我的物品"列表里看不到用户 B 的任何物品；A 点 B 的物品详情页时 `isOwner = false`，无"去匹配 / 看 incoming"按钮
4. 匹配页只出现价差 ≤ 10% 的候选；恰好 10% 也允许；候选不会出现"自己的物品"
5. 左滑不进入对方 incoming，右滑进入对方 incoming
6. 对方"我也喜欢" → 两端 toast 匹配成功；两件物品状态变 `matched`；两人 `matchedCount` +1
7. 「我的」页面可见昵称、信用分/等级、最近发布；简介可编辑且校验长度
8. 「忽略」按钮把对方从 incoming 移除（写一条 dislike）

## 11. 已知 v1.1 候选（不在本期范围）
- 我喜欢过谁的列表 / 取消喜欢
- 匹配后的 IM
- 真实信用分体系（积累 / 衰减）
- 手机号 / 邮箱 / Apple ID 登录（**模型已就位**，等独立后端版本启用）
- 同账号绑定多种登录方式
- 物品取消匹配回到 active
