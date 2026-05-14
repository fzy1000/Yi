# 以物换物小程序（MVP）

微信原生小程序 + 微信云开发（云函数、云数据库、云存储）。

## 目录说明

| 目录 | 说明 |
|------|------|
| `miniprogram/` | 小程序前端，用微信开发者工具打开此目录为项目根 |
| `cloudfunctions/` | 云函数源码 |
| `docs/` | 数据库索引、权限模板、部署与验证说明 |
| `PRD.md` | MVP 产品规格 |

## 本地开发

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。
2. **导入项目**，目录选择本仓库下的 `miniprogram/`。
3. 在 `miniprogram/app.js` 中将 `envId` 改为你的云开发环境 ID。
4. 在 `miniprogram/project.config.json` 中填写你的小程序 **AppID**（或通过导入向导填写）。
5. 按 `docs/deploy-and-verify.md` 初始化数据库、部署云函数。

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
