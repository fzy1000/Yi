const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, unauthorized, validation, notFound, forbidden } = shared.respond;
const { COLLECTION } = shared;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const { ITEM, SWIPE_ACTION } = shared.STATUS;

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  const _ = db.command;
  const userId = await shared.resolveUserId({ wxContext, db });
  if (!userId) return unauthorized();

  const fromItemId = String(event.fromItemId || "").trim();
  const toItemId = String(event.toItemId || "").trim();
  const action = String(event.action || "").trim();

  if (!fromItemId || !toItemId) return validation("缺少物品参数");
  if (fromItemId === toItemId) return validation("不能对同一物品滑动");
  const av = shared.validateSwipeAction(action);
  if (!av.ok) return validation(av.message);

  const items = db.collection(COLLECTION.ITEMS);
  const swipes = db.collection(COLLECTION.SWIPES);
  const matches = db.collection(COLLECTION.MATCHES);
  const users = db.collection(COLLECTION.USERS);
  const now = Date.now();

  const [fromRes, toRes] = await Promise.all([
    items.doc(fromItemId).get().catch(() => null),
    items.doc(toItemId).get().catch(() => null)
  ]);
  if (!fromRes || !fromRes.data || !toRes || !toRes.data) return notFound("物品不存在");

  const fromItem = fromRes.data;
  const toItem = toRes.data;

  if (fromItem.ownerUserId !== userId) return forbidden("无权限操作该物品");
  if (toItem.ownerUserId === userId) return validation("不能选择自己的物品");
  if (fromItem.status !== ITEM.ACTIVE || toItem.status !== ITEM.ACTIVE) {
    return validation("仅可匹配上架中的物品");
  }
  if (!shared.isPriceMatchable(fromItem.price, toItem.price)) {
    return validation(`候选物品价格差超过 ${shared.MATCH.PRICE_DIFF_RATIO_MAX * 100}%`);
  }

  await upsertSwipe(swipes, { fromUserId: userId, fromItemId, toItemId, action, now });

  if (action !== SWIPE_ACTION.LIKE) {
    return ok({ matched: false });
  }

  const reverseRes = await swipes
    .where({
      fromItemId: toItemId,
      toItemId: fromItemId,
      action: SWIPE_ACTION.LIKE
    })
    .limit(1)
    .get();
  if (!reverseRes.data || reverseRes.data.length === 0) {
    return ok({ matched: false });
  }

  const matched = await upsertMatch(matches, { fromItemId, toItemId, fromItem, toItem, now });

  if (matched.changed) {
    await Promise.all([
      items.doc(fromItemId).update({ data: { status: ITEM.MATCHED, updatedAt: now } }).catch(() => null),
      items.doc(toItemId).update({ data: { status: ITEM.MATCHED, updatedAt: now } }).catch(() => null),
      users.doc(fromItem.ownerUserId).update({ data: { matchedCount: _.inc(1), updatedAt: now } }).catch(() => null),
      users.doc(toItem.ownerUserId).update({ data: { matchedCount: _.inc(1), updatedAt: now } }).catch(() => null)
    ]);
  }

  return ok({ matched: true });
};

async function upsertSwipe(swipes, { fromUserId, fromItemId, toItemId, action, now }) {
  const existing = await swipes.where({ fromItemId, toItemId }).limit(1).get();
  if (existing.data && existing.data.length > 0) {
    await swipes.doc(existing.data[0]._id).update({ data: { action, createdAt: now } });
  } else {
    await swipes.add({ data: { fromUserId, fromItemId, toItemId, action, createdAt: now } });
  }
}

async function upsertMatch(matches, { fromItemId, toItemId, fromItem, toItem, now }) {
  const pairKey = shared.getPairKey(fromItemId, toItemId);
  const existing = await matches.where({ pairKey }).limit(1).get();
  if (!existing.data || existing.data.length === 0) {
    await matches.add({
      data: {
        pairKey,
        itemAId: fromItemId,
        itemBId: toItemId,
        userAUserId: fromItem.ownerUserId,
        userBUserId: toItem.ownerUserId,
        status: shared.STATUS.MATCH.MATCHED,
        createdAt: now,
        matchedAt: now
      }
    });
    return { changed: true };
  }
  if (existing.data[0].status !== shared.STATUS.MATCH.MATCHED) {
    await matches.doc(existing.data[0]._id).update({
      data: { status: shared.STATUS.MATCH.MATCHED, matchedAt: now }
    });
    return { changed: true };
  }
  return { changed: false };
}
