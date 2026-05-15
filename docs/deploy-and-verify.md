# 部署与验证

> 配套阅读：[`../PRD.md`](../PRD.md) · [`./architecture.md`](./architecture.md) · [`./database-and-security.md`](./database-and-security.md)

## 1. 准备

| 项 | 说明 |
|----|------|
| Node | ≥ 18（仓库根 `npm test` / `npm run check` 需要） |
| 微信开发者工具 | 最新稳定版 |
| AppID | 必须是 **小程序** 类型 |
| 云开发环境 ID | 公众平台 → 开发管理 → 微信云开发 |

## 2. 本地自检（先在终端跑一遍）

```bash
npm install
npm run verify      # = npm run sync && npm run check && npm test
```

期望输出：
- `[check] 全部通过 ✓`
- `tests N pass / 0 fail`

跑不通先不要打开微信开发者工具，避免开发者工具误报掩盖真错。

## 3. 导入项目到开发者工具

- **导入目录** = 仓库根目录（与 `project.config.json`、`miniprogram/`、`cloudfunctions/` 同级）
- **项目类型** = 小程序（不是小游戏）
- **AppID** = 你的小程序 AppID

`miniprogram/app.js` 里把 `envId` 改成真实云开发环境 ID（占位也能跑，但发布前必须填）。

## 4. 云数据库初始化（一次性）

1. 在云开发面板创建集合：`users` / `identities` / `items` / `swipes` / `matches`（**5 个**，注意有新增 `identities`）
2. 按 [`cloudbase-indexes.md`](./cloudbase-indexes.md) 建索引——**包括以下三条必须的唯一索引**：
   - `identities`：复合唯一 `(provider, providerUid)`
   - `swipes`：复合唯一 `(fromItemId, toItemId)`
   - `matches`：唯一 `pairKey`
3. 按 [`cloudbase-security-rules.jsonc`](./cloudbase-security-rules.jsonc) 配置权限

> 如果从旧版本迁移（库里已有以 `openid` 命名的字段），见 [`database-and-security.md §6 历史数据迁移`](./database-and-security.md#6-历史数据迁移如果你已经跑过老版本)。

## 5. 部署云函数

开发者工具左侧展开 `cloudfunctions/`，**依次** 右键每个函数 → `上传并部署：云端安装依赖（不上传 node_modules）`，顺序：

```
login → createItem → listMyItems → getItemDetail
     → getMatchCandidates → recordSwipe
     → listIncomingLikes → respondIncomingLike
     → getProfile → updateProfile
```

> 每个云函数目录里都有自己的 `shared/` 副本（由 `npm run sync` 维护，已 commit）。开发者工具上传时会一并打包，无需额外处理。改了 `shared/` 之后再次部署前请先跑 `npm run sync`。

## 6. 真机验收（按 PRD §9 逐条跑）

建议至少 2 个微信号联调，开发者工具支持 **多账号调试**，或者用 **预览** 二维码扫码到真机。

最小冒烟（双账号 A、B）：

| # | A | B | 期望 |
|---|---|---|------|
| 1 | 登录 | 登录 | users 各多一条 `_id = userId` 的文档；identities 各多一条 `(wechat, openid) → userId` |
| 2 | 发布 100 元物品 X | 发布 105 元物品 Y | items 各多一条 active，`ownerUserId` 等于各自 userId |
| 3 | A 进自己的"我的物品" tab | B 进自己的"我的物品" tab | A 只看到 X，B 只看到 Y（**用户互相隔离**） |
| 4 | X 详情 → 去匹配 → 右滑 Y | — | swipes +1（fromUserId=A.userId，X→Y like） |
| 5 | — | Y 详情 → 看 incoming，"我也喜欢" | matches +1 status=matched，`userAUserId/userBUserId` 各自正确；X、Y 状态变 matched；A、B 的 matchedCount +1 |

价差边界（必须验）：

- A 改发 100 元，B 改发 110 元 → 应当能匹配
- B 改发 110.01 元 → A 在匹配页看不到，即使强行触发 `recordSwipe` 也应被云函数拒绝

异常分支（建议验）：

- 登录页拒绝授权 `getUserProfile` → 仍能登录成功（默认昵称）
- 同一对物品先 dislike 再 like → `swipes` 只有一条记录，且 `action = like`

## 7. 上线发布（须本机完成）

> 自动化 CI 上传（`miniprogram-ci`）需要 AppID 私钥；MVP 阶段不必。

1. 确认 `app.js` 的 `envId` 是真实值，关闭 "不校验合法域名" 等开发开关
2. 开发者工具 **上传** → 填版本号（例 `0.2.0`）和备注
3. 公众平台 → **管理 → 版本管理**：
   - 设为 **体验版**，邀请 5–10 个体验成员跑一遍 §6
   - 没问题再 **提交审核**（准备类目资质与隐私政策）
   - 审核通过 → **发布**

## 8. 日常迭代节奏

| 改动类型 | 必跑命令 |
|----------|----------|
| 改 `shared/` | `npm run sync` → `npm test` → 部署受影响云函数 |
| 改某个云函数 `index.js` | 部署它即可 |
| 改 `miniprogram/` 业务页面 | 不需要重传云函数；开发者工具点编译即可 |
| 改 `app.json` 的 pages | `npm run check`（验路径） |
| 任何提交前 | `npm run verify` |
