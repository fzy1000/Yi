# 以物换物小程序（MVP）

微信原生小程序 + 微信云开发（云函数、云数据库、云存储）。

## 目录说明

| 目录 | 说明 |
|------|------|
| `miniprogram/` | 小程序前端页面与逻辑 |
| `cloudfunctions/` | 云函数源码 |
| `docs/` | 数据库索引、权限模板、部署与验证说明 |
| `PRD.md` | MVP 产品规格 |

## 本地开发

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。
2. **导入项目**时，目录请选择 **本仓库根目录**（包含 `miniprogram/`、`cloudfunctions/`、`project.config.json` 的那一层），**不要**选成「小游戏」，也不要用错成「小游戏」的 AppID。
3. 根目录 `project.config.json` 已设置 `"compileType": "miniprogram"`、`miniprogramRoot`、`cloudfunctionRoot`。如需填写 AppID，可在根目录 `project.config.json` 或导入向导中填写。
4. 在 `miniprogram/app.js` 中将 `envId` 改为你的云开发环境 ID（开发阶段也可先保留占位，工具里选中云环境后会走动态环境）。
5. 按 `docs/deploy-and-verify.md` 初始化数据库、部署云函数。

### 真机调试提示 `game.json` 找不到？

常见原因：

1. **AppID 对应的是「小游戏」账号**：公众平台里该 AppID 必须是 **小程序**，不能是 **小游戏**。小游戏工程才需要根目录 `game.json`。
2. **本地 `project.private.config.json` 把类型改乱**：可关闭开发者工具后，删除仓库内的 `miniprogram/project.private.config.json`（或根目录 `project.private.config.json`），再重新打开项目并确认项目类型为 **小程序**。
3. **导入目录不对**：请改为导入 **仓库根目录**，不要只导入 `miniprogram` 后又混用旧缓存；导入后点 **编译** 再真机调试。

## 推送到你自己的 Git 远程

在 `barter-miniapp` 目录下（本独立仓库根目录）执行：

```bash
git remote add origin <你的新仓库 SSH 或 HTTPS 地址>
git push -u origin main
```

若远程仓库已有 README 产生的首次提交，可先：

```bash
git pull origin main --allow-unrelated-histories
# 解决冲突后再 push
```

## 许可证

按你的组织策略自行补充。
