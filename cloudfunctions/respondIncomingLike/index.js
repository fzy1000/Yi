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

  const targetItemId = String(event.targetItemId || "").trim();
  const fromItemId = String(event.fromItemId || "").trim();
  const action = String(event.action || SWIPE_ACTION.LIKE).trim();

  if (!targetItemId || !fromItemId) return validation("缺少物品参数");
  if (targetItemId === fromItemId) return validation("不能操作同一物品");
  const av = shared.validateSwipeAction(action);
  if (!av.ok) return validation(av.message);

  const items = db.collection(COLLECTION.ITEMS);
  const swipes = db.collection(COLLECTION.SWIPES);
  const matches = db.collection(COLLECTION.MATCHES);
  const users = db.collection(COLLECTION.USERS);
  const now = Date.now();

  const [targetRes, fromRes] = await Promise.all([
    items.doc(targetItemId).get().catch(() => null),
    items.doc(fromItemId).get().catch(() => null)
  ]);
  if (!targetRes || !targetRes.data || !fromRes || !fromRes.data) return notFound("物品不存在");

  const targetItem = targetRes.data;
  const fromItem = fromRes.data;

  if (targetItem.ownerUserId !== userId) return forbidden("无权限处理该请求");
  if (fromItem.ownerUserId === userId) return validation("不能处理自己发起的请求");
  if (targetItem.status !== ITEM.ACTIVE || fromItem.status !== ITEM.ACTIVE) {
    return validation("仅可匹配上架中的物品");
  }
  if (!shared.isPriceMatchable(targetItem.price, fromItem.price)) {
    return validation(`候选物品价格差超过 ${shared.MATCH.PRICE_DIFF_RATIO_MAX * 100}%`);
  }

  await upsertSwipe(swipes, {
    fromUserId: userId,
    fromItemId: targetItemId,
    toItemId: fromItemId,
    action,
    now
  });

  if (action !== SWIPE_ACTION.LIKE) {
    return ok({ matched: false });
  }

  const oppositeRes = await swipes
    .where({
      fromItemId,
      toItemId: targetItemId,
      action: SWIPE_ACTION.LIKE
    })
    .limit(1)
    .get();
  if (!oppositeRes.data || oppositeRes.data.length === 0) {
    return ok({ matched: false });
  }

  const matched = await upsertMatch(matches, {
    aId: targetItemId,
    bId: fromItemId,
    aItem: targetItem,
    bItem: fromItem,
    now
  });

  if (matched.changed) {
    await Promise.all([
      items.doc(targetItemId).update({ data: { status: ITEM.MATCHED, updatedAt: now } }).catch(() => null),
      items.doc(fromItemId).update({ data: { status: ITEM.MATCHED, updatedAt: now } }).catch(() => null),
      users.doc(targetItem.ownerUserId).update({ data: { matchedCount: _.inc(1), updatedAt: now } }).catch(() => null),
      users.doc(fromItem.ownerUserId).update({ data: { matchedCount: _.inc(1), updatedAt: now } }).catch(() => null)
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

async function upsertMatch(matches, { aId, bId, aItem, bItem, now }) {
  const pairKey = shared.getPairKey(aId, bId);
  const existing = await matches.where({ pairKey }).limit(1).get();
  if (!existing.data || existing.data.length === 0) {
    await matches.add({
      data: {
        pairKey,
        itemAId: aId,
        itemBId: bId,
        userAUserId: aItem.ownerUserId,
        userBUserId: bItem.ownerUserId,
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
