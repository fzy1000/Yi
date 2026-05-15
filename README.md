# 以物换物小程序（MVP）

微信原生小程序 + 微信云开发（云函数 / 云数据库 / 云存储）。

> 设计目标除了"跑通主链路"，还有三件事：
>
> 1. **用户隔离与可演进的身份系统** —— 业务表用平台无关的 `userId`；登录方式（微信 / 手机号 / Apple ID / 邮箱 ...）通过独立的 `identities` 表桥接，不绑死任何具体平台。详见 [`PRD.md §5`](PRD.md#5-身份模型重要)。
> 2. **代码质量** —— 业务规则只有一份；纯逻辑全部有单测；一条命令做自检。
> 3. **可移植性** —— 将来要去 React Native / Web / Flutter，只需要重写 `miniprogram/platform/` 这一薄层，`shared/` 与业务流程不动。
>
> 详见 [`docs/architecture.md`](docs/architecture.md)。

## 仓库结构（快览）

```
shared/                  # 平台无关纯逻辑（真理源，被小程序与云函数共享）
miniprogram/
├── platform/            # 微信 SDK 适配层（唯一允许直接调 wx.* 的地方）
├── stores/              # 跨页状态（如登录态）
├── services/            # 业务领域服务（api、auth）
├── shared/              # 由 sync-shared.js 同步而来，请勿手改
└── pages/
cloudfunctions/<fn>/
├── index.js
├── package.json
└── shared/              # 由 sync-shared.js 同步而来，请勿手改
scripts/                 # sync / check
tests/                   # node --test 单测
docs/                    # 架构、部署、安全
PRD.md                   # 产品规格（业务规则与数据模型的真理源）
```

详细文档：

- 产品规格：[`PRD.md`](PRD.md)
- 架构与移植路线：[`docs/architecture.md`](docs/architecture.md)
- 部署与验证：[`docs/deploy-and-verify.md`](docs/deploy-and-verify.md)
- 数据库与权限：[`docs/database-and-security.md`](docs/database-and-security.md)
- 索引清单：[`docs/cloudbase-indexes.md`](docs/cloudbase-indexes.md)

---

## 快速开始（争取一次跑通）

> 假设你已经有 **微信小程序 AppID**（不是「小游戏」）和 **微信云开发环境 ID**。
> 没有 AppID 可以先用「测试号」临时跑，但发布需要正式 AppID。

### 1. 安装与自检

```bash
git clone <你的仓库>
cd barter-miniapp
npm install        # 自动跑 postinstall -> sync-shared
npm run verify     # sync + 静态检查 + 单元测试
```

`npm run verify` 全绿之后再继续，可避免"上传到微信开发者工具才发现编译错"。

### 2. 配置云环境 ID

编辑 `miniprogram/app.js`：

```12:16:miniprogram/app.js
App({
  globalData: {
    envId: "your-cloud-env-id"
  },
```

把字符串改成你的环境 ID。**临时**可以保留占位，`platform/cloud` 会自动用 `DYNAMIC_CURRENT_ENV`（开发者工具云开发面板当前选中的环境）。正式发布前必须填真实值。

### 3. 导入到微信开发者工具

- 下载 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。
- **导入项目** → 目录选 **本仓库根目录**（与 `project.config.json`、`miniprogram/`、`cloudfunctions/` 同级）。
- 项目类型确认是 **小程序**（不是小游戏）。
- 填写 AppID。

### 4. 初始化云数据库

打开开发者工具顶部 **云开发** → **数据库**：

1. 新建 **5 个** 集合：`users`、`identities`、`items`、`swipes`、`matches`
2. 按 [`docs/cloudbase-indexes.md`](docs/cloudbase-indexes.md) 建索引（包括 `identities.(provider,providerUid)` 唯一索引、`swipes.(fromItemId,toItemId)` 唯一索引、`matches.pairKey` 唯一索引——**三条必须**）
3. 按 [`docs/cloudbase-security-rules.jsonc`](docs/cloudbase-security-rules.jsonc) 配权限

### 5. 部署云函数

左侧目录展开 `cloudfunctions/`，依次右键每个函数 → **上传并部署：云端安装依赖（不上传 node_modules）**。顺序：

```
login → createItem → listMyItems → getItemDetail
       → getMatchCandidates → recordSwipe
       → listIncomingLikes → respondIncomingLike
       → getProfile → updateProfile
```

### 6. 真机预览 + 验收

- 点击工具栏 **编译** → 进入"我的物品"页（如未登录会跳登录页）。
- 用两个微信号（**多账号调试** 或 **预览** 二维码）跑 [`PRD.md §9`](PRD.md#9-mvp-验收用例) 的 7 条验收用例。

---

## 开发常用命令

| 命令 | 作用 |
|------|------|
| `npm run sync` | 把根目录 `shared/` 同步到 `miniprogram/shared/` 与每个云函数 `shared/`（**改完 `shared/` 必跑**） |
| `npm run check` | 全仓静态健康检查（JS 语法 / JSON / app.json pages / 云函数完整性 / shared 一致性） |
| `npm test` | 运行 `tests/` 下的单元测试（仅依赖 Node 内置 test runner） |
| `npm run verify` | 一条命令做完 sync + check + test |

> 仅依赖 Node ≥ 18，无第三方测试框架。

## 改动业务规则的"黄金路径"

任何业务规则改动（价格阈值、字段长度、信用映射等）都按这个顺序：

1. 改 [`PRD.md`](PRD.md) 对应章节
2. 改 `shared/` 下对应文件（`constants` / `domain/` / `validators/`）
3. 改 `tests/` 中对应单测（红 → 绿）
4. `npm run verify` 全绿
5. 云函数与小程序不用改，直接重新部署（它们都 require `./shared`）

## 移植到 React Native / 独立后端

详细路线图见 [`docs/architecture.md §6`](docs/architecture.md)。一句话：**只重写 `miniprogram/platform/`，其它都能复用**。

## 常见坑

| 现象 | 原因 / 解决 |
|------|------------|
| 真机调试报 `game.json` 不存在 | AppID 指向了「小游戏」类型，或本地 `project.private.config.json` 被改乱。删它重导。 |
| 云函数报 `Cannot find module 'wx-server-sdk'` | 上传时没选「云端安装依赖」。重新部署勾上。 |
| 云函数报 `Cannot find module './shared'` | 没跑 `npm run sync`。该目录由脚本生成。 |
| 价差刚好 10% 却被拒绝 | 旧版本 bug，本期已修。重新部署 `getMatchCandidates` 和 `recordSwipe`。 |
| 登录后白屏 | `app.js` 的 `envId` 还是 `your-cloud-env-id` 且开发者工具没选环境。任选其一。 |

## 推送到你自己的远程

```bash
git remote add origin <你的仓库地址>
git push -u origin main
```

## 许可证

按你的组织策略自行补充。
