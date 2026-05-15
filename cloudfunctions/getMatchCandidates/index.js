const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, unauthorized, validation, notFound, forbidden } = shared.respond;
const { COLLECTION } = shared;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  const _ = db.command;
  const userId = await shared.resolveUserId({ wxContext, db });
  if (!userId) return unauthorized();

  const baseItemId = String(event.baseItemId || "").trim();
  if (!baseItemId) return validation("缺少 baseItemId");

  const baseRes = await db.collection(COLLECTION.ITEMS).doc(baseItemId).get().catch(() => null);
  if (!baseRes || !baseRes.data) return notFound("基准物品不存在");

  const baseItem = baseRes.data;
  if (baseItem.ownerUserId !== userId) return forbidden("无权限使用该物品匹配");

  const window = shared.getPriceWindow(baseItem.price);
  if (!window) return validation("基准物品价格非法");

  const swipeRes = await db
    .collection(COLLECTION.SWIPES)
    .where({ fromItemId: baseItemId })
    .get();
  const swipedIds = (swipeRes.data || []).map((i) => i.toItemId);

  const where = {
    ownerUserId: _.neq(userId),
    status: shared.STATUS.ITEM.ACTIVE,
    price: _.gte(window.min).and(_.lte(window.max))
  };
  if (swipedIds.length > 0) where._id = _.nin(swipedIds);

  const res = await db
    .collection(COLLECTION.ITEMS)
    .where(where)
    .orderBy("createdAt", "desc")
    .limit(shared.MATCH.CANDIDATES_LIMIT)
    .get();

  const candidates = (res.data || []).map((item) => ({
    ...item,
    diffPercent: formatPercent(shared.getPriceDiffPercent(baseItem.price, item.price))
  }));

  return ok({ candidates, baseItem });
};

function formatPercent(n) {
  if (n == null) return "";
  return n.toFixed(2);
}
