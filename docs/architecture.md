# 架构设计

> 这份文档解释**为什么**仓库长成现在这样，以及**怎么扩展 / 移植**它。

## 1. 目标

1. **一份代码描述一条规则**：业务规则不能因为有 3 个端就写 3 遍。
2. **平台 API 与业务逻辑分离**：将来从微信小程序迁移到 React Native / Flutter / Web 时，不需要重写业务。
3. **可测**：纯逻辑全部有单测，`npm test` 一条命令跑完。
4. **可演进**：将来后端从云函数换成独立服务（Node/Go/Rust）时，`shared/` 同样能被服务端 require。

## 2. 三层视图

```
┌──────────────────────────────────────────────────────────────┐
│                    Pages（页面 / 视图层）                       │
│   只关心交互、setData、表单。绝对不直接 require wx.*。           │
│   修改 UI 时改这里。                                            │
└──────────────────────┬───────────────────────────────────────┘
                       │ 通过 platform / services / stores / shared
┌──────────────────────▼───────────────────────────────────────┐
│  Services / Stores（业务领域 + 状态）                          │
│  - services/api.js   ：业务 API 门面                            │
│  - services/auth.js  ：登录领域服务                             │
│  - stores/userStore  ：跨页用户态                                │
│  把业务流程"动名词"化，页面只看到 ensureLogin()、createItem(...)  │
└──────────────────────┬───────────────────────────────────────┘
                       │
┌──────────────────────▼───────────────────────────────────────┐
│  Platform（平台抽象层）                                         │
│  - platform/cloud      ：callFunction / uploadFile             │
│  - platform/ui         ：toast / modal / loading                │
│  - platform/nav        ：navigateTo / switchTab / back          │
│  - platform/storage    ：getStorage / setStorage                │
│  - platform/media      ：chooseMedia / previewImage             │
│  - platform/auth       ：wx.getUserProfile 兼容封装             │
│  ★ 唯一允许直接调用 wx.* 的层。移植到其它平台时只重写本层。       │
└──────────────────────┬───────────────────────────────────────┘
                       │
┌──────────────────────▼───────────────────────────────────────┐
│  Shared（平台无关纯逻辑，单一真理源）                            │
│  - shared/constants     ：业务常量（价格阈值、字段长度等）       │
│  - shared/domain/credit ：信用分 → 等级                          │
│  - shared/domain/pairKey：匹配对键                                │
│  - shared/domain/price  ：价差判定                                │
│  - shared/validators/*  ：物品 / 资料 / swipe 校验                 │
│  - shared/respond       ：云函数统一响应壳                        │
│  ★ 仅依赖 ECMAScript 内置。小程序、云函数、未来后端、RN 都引用。    │
└──────────────────────────────────────────────────────────────┘
```

## 3. `shared/` 的同步机制

`shared/` 的真理源在仓库根。它被以下位置消费：

- `miniprogram/shared/`：被小程序代码 require
- `cloudfunctions/<fn>/shared/`：被对应云函数 require（云函数部署时只打包自身目录）

两边都是**真实的副本**，由 `scripts/sync-shared.js` 维护：

```bash
npm run sync   # 把根目录 shared/ 同步到所有目标
```

仓库会同时 **commit 副本**，目的是让任何人 `git clone` 后能直接 `编译 / 部署`，不需要先跑同步脚本。

修改 `shared/` 之后：
1. `npm run sync`
2. `npm run check`（会校验副本与源完全一致）
3. 提交

也可以一条命令搞定：

```bash
npm run verify   # sync + check + test
```

## 4. 平台抽象的取舍

- **`platform/cloud.callFunction`**：返回标准化错误（`err.code`、`err.message`），让上层 catch 时不再写防御式判空。
- **`platform/nav.goToTab`**：自动从 `switchTab` 降级到 `reLaunch`，避免页面被移出 tabBar 时的崩溃。
- **`platform/auth.getUserProfile`**：失败一律返回 `null`，让登录流程在新基础库 / 拒绝授权时仍能继续。
- **`platform/media.uploadImages`**：内部用 `Promise.all`，单张失败时整体 reject。
  > 如果未来要做"部分失败容忍"，改这一层即可，业务页面不动。

## 5. 错误码契约

云函数 `shared/respond.js` 输出统一形态。前端 `platform/cloud.callFunction` 把这个形态转成 `Error`（`err.code` + `err.message`）。

| code | 前端典型动作 |
|------|--------------|
| `UNAUTHORIZED` | 跳转登录页 |
| `VALIDATION` | toast 给用户看 |
| `NOT_FOUND` | toast，可能回退 |
| `FORBIDDEN` | toast |
| `CONFLICT` | toast，刷新数据 |
| `NETWORK_ERROR` | toast「网络异常，请稍后再试」 |
| `INTERNAL` / `BUSINESS_ERROR` | toast |

## 6. 移植路线图

### 6.1 移到 React Native

要做的事：

| 替换内容 | 工作量 |
|----------|--------|
| `miniprogram/platform/cloud.js` → 用 `axios` 调你的 HTTP 后端 | 1 个文件 |
| `miniprogram/platform/storage.js` → 用 `@react-native-async-storage/async-storage` | 1 个文件 |
| `miniprogram/platform/ui.js` → 用 RN 的 Toast / Modal 库 | 1 个文件 |
| `miniprogram/platform/nav.js` → 用 `react-navigation` | 1 个文件 |
| `miniprogram/platform/media.js` → 用 `react-native-image-picker` + S3 / 自建上传 | 1 个文件 |
| 页面层 `.wxml` / `.wxss` → 重写为 RN 组件 | 7 个页面 |

**不需要动**：`shared/` 与 `services/` 大部分内容。

### 6.2 把后端从云函数搬到独立服务

要做的事：

| 步骤 | 说明 |
|------|------|
| 建一个 Node/Koa 工程 | 直接 `require("../barter-miniapp/shared")` 复用全部领域逻辑 |
| 把每个 `cloudfunctions/<fn>/index.js` 改写成 HTTP 路由 | 业务校验、DB 操作不变 |
| 小程序端只换 `platform/cloud.js` | 改为 `axios.post(url, data)`，返回结构保持 `{success, code, message, ...}` 即可 |

> 因为云函数和服务端都依赖 `shared/`，**领域规则不会出现"两份代码漂移"的风险**。

## 7. 测试策略

| 层 | 用什么测 |
|----|---------|
| `shared/`（纯逻辑） | `node --test`，已有 21 个用例覆盖 credit / pairKey / price / validators |
| 云函数 | 上线后用云开发控制台的"调试日志"；手动跑 PRD §9 验收用例 |
| 小程序 UI | 微信开发者工具的多账号调试 + 真机预览 |
| 集成 | `npm run verify`：同步 + 静态检查 + 单测 |

未来扩展：
- 用 `@cloudbase/node-sdk` 在本地连测试环境跑云函数集成测试
- 用 `miniprogram-automator` 跑端到端 UI 测试

## 8. 目录速查

```
shared/                  # 平台无关纯逻辑（真理源）
├── constants.js
├── domain/{credit,pairKey,price}.js
├── validators/{item,profile,swipe}.js
├── respond.js
└── index.js

miniprogram/
├── app.{js,json,wxss}
├── platform/            # 微信 SDK 适配层（移植时只重写这层）
├── stores/              # 跨页状态
├── services/            # 业务领域服务
├── shared/              # 由 sync-shared.js 生成的副本
├── pages/
└── sitemap.json

cloudfunctions/
└── <fn>/
    ├── index.js         # 业务入口
    ├── package.json
    └── shared/          # 由 sync-shared.js 生成的副本

scripts/
├── sync-shared.js
└── check.js

tests/                   # node --test 单测

docs/
├── architecture.md      # 本文
├── deploy-and-verify.md # 部署与验证
├── database-and-security.md
├── cloudbase-indexes.md
└── cloudbase-security-rules.jsonc

PRD.md                   # 产品规格
README.md                # 入门指引
package.json             # 仓库根脚本入口
```
