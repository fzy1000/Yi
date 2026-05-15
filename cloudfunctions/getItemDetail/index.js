const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, validation, notFound } = shared.respond;
const { COLLECTION } = shared;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const itemId = String(event.itemId || "").trim();
  if (!itemId) return validation("缺少 itemId");
  const db = cloud.database();
  const res = await db.collection(COLLECTION.ITEMS).doc(itemId).get().catch(() => null);
  if (!res || !res.data || res.data.status === shared.STATUS.ITEM.DELETED) {
    return notFound("物品不存在");
  }
  return ok({ item: res.data });
};
