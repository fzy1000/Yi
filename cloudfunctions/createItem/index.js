const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, unauthorized, validation } = shared.respond;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  if (!wxContext.OPENID) {
    return unauthorized();
  }
  const v = shared.validateCreateItem(event);
  if (!v.ok) {
    return validation(v.message);
  }
  const db = cloud.database();
  const now = Date.now();
  const res = await db.collection("items").add({
    data: {
      ownerOpenId: wxContext.OPENID,
      images: v.normalized.images,
      description: v.normalized.description,
      tags: v.normalized.tags,
      price: v.normalized.price,
      status: shared.STATUS.ITEM.ACTIVE,
      createdAt: now,
      updatedAt: now
    }
  });
  return ok({ itemId: res._id });
};
