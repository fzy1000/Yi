# 数据库与安全设计（微信云开发）

> 与 [`../PRD.md §5、§6`](../PRD.md) 完全对齐。
> 修改字段名前先改 PRD，再改 `shared/constants.js`，最后改本文与索引文档。

## 1. 集合定义

### 1.1 `users`
```json
{
  "_id": "<userId, 平台无关>",
  "nickName": "微信昵称",
  "avatarUrl": "头像 URL",
  "bio": "个人简介",
  "creditScore": 100,
  "creditLevel": "A",
  "matchedCount": 0,
  "complaintCount": 0,
  "createdAt": 1715600000000,
  "updatedAt": 1715600000000
}
```

> `_id` 不再绑定微信 openid。当前微信小程序版本下，`userId` 与 `openid` 数值相同，但不要在代码里依赖这个事实。

### 1.2 `identities`（新增，**身份桥接表**）
```json
{
  "_id": "<auto>",
  "userId": "<users._id>",
  "provider": "wechat | phone | email | apple | google",
  "providerUid": "在该 provider 下的唯一 id（微信下=openid）",
  "metadata": {},
  "createdAt": 1715600000000
}
```

一个用户可以拥有多条记录（同 `userId` 绑定多种登录方式）。

### 1.3 `items`
```json
{
  "_id": "<auto>",
  "ownerUserId": "<users._id>",
  "images": ["cloud://.../a.jpg"],
  "description": "九成新耳机",
  "tags": ["耳机", "数码"],
  "price": 299,
  "status": "active",
  "createdAt": 1715600000000,
  "updatedAt": 1715600000000
}
```

### 1.4 `swipes`
```json
{
  "_id": "<auto>",
  "fromUserId": "<users._id>",
  "fromItemId": "itemA",
  "toItemId": "itemB",
  "action": "like",
  "createdAt": 1715600000000
}
```

### 1.5 `matches`
```json
{
  "_id": "<auto>",
  "pairKey": "itemA#itemB",
  "itemAId": "itemA",
  "itemBId": "itemB",
  "userAUserId": "<users._id>",
  "userBUserId": "<users._id>",
  "status": "matched",
  "createdAt": 1715600000000,
  "matchedAt": 1715600001234
}
```

## 2. 索引建议
- `users`
  - 单字段：`creditScore`
- `identities`
  - **复合唯一**：`provider + providerUid`
  - 单字段：`userId`
- `items`
  - 复合：`ownerUserId + status + createdAt(desc)`
  - 单字段：`price`
- `swipes`
  - **复合唯一**：`fromItemId + toItemId`
  - 单字段：`fromUserId`
- `matches`
  - **复合唯一**：`pairKey`
  - 复合：`userAUserId + status`、`userBUserId + status`

## 3. 权限原则
- 客户端仅做读操作，且避免直接读写敏感字段
- 所有写操作经云函数完成，使用 `shared.resolveUserId({wxContext, db})` 解析当前身份
- 云函数内再次校验：
  - 物品拥有者校验（`ownerUserId === currentUserId`）
  - 参数合法性校验（`shared/validators/*`）
  - 去重校验（`swipes` 唯一索引、`matches.pairKey` 唯一索引）
- 可直接参考 [`cloudbase-security-rules.jsonc`](./cloudbase-security-rules.jsonc) 在云开发控制台配置数据库权限模板

## 4. 字段校验
- `items.images.length` 范围：`1-9`
- `items.description` 长度：`1-200`
- `items.tags.length` 范围：`0-10`
- `items.price > 0`
- `users.bio` 长度：`0-150`
- `users.creditScore` 范围：`0-100`

> 真理源：`shared/constants.js` 的 `ITEM` / `PROFILE` 对象。

## 5. 信用等级计算
- `90-100` → `A`
- `75-89` → `B`
- `60-74` → `C`
- `0-59` → `D`

由云函数统一计算并写回（`shared/domain/credit.js`），客户端不直接提交 `creditLevel`。

## 6. 历史数据迁移（如果你已经跑过老版本）

如果在采用本身份层之前，你的库里已经有数据，旧字段名 → 新字段名映射：

| 集合 | 旧字段 | 新字段 |
|------|--------|--------|
| `items` | `ownerOpenId` | `ownerUserId` |
| `swipes` | `fromOpenId` | `fromUserId` |
| `matches` | `userAOpenId` | `userAUserId` |
| `matches` | `userBOpenId` | `userBUserId` |

字段值不需要改（因为微信下 `userId === openid`），只需要在云开发控制台执行批量更新脚本重命名字段。示例（在控制台云函数中执行一次性脚本）：

```js
// 示例伪代码：把 items 集合的 ownerOpenId 字段改名为 ownerUserId
const db = cloud.database();
const _ = db.command;
const items = await db.collection("items").get();
for (const item of items.data) {
  if (item.ownerOpenId && !item.ownerUserId) {
    await db.collection("items").doc(item._id).update({
      data: { ownerUserId: item.ownerOpenId, ownerOpenId: _.remove() }
    });
  }
}
```

同时建一条 `identities` 兜底：

```js
const users = await db.collection("users").get();
for (const u of users.data) {
  await db.collection("identities").add({
    data: {
      userId: u._id,
      provider: "wechat",
      providerUid: u._id, // 历史数据：openid 即 _id
      metadata: {},
      createdAt: Date.now()
    }
  });
}
```

> MVP 阶段如果还没有任何真实用户，直接清空 4 个集合重建索引最快。
