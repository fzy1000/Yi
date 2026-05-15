const { ITEM } = require("../constants");

// 物品创建校验。返回 { ok, message, normalized }。
// normalized 是清洗后的字段，供云函数直接落库，避免重复 trim/Number。
function validateCreateItem(payload) {
  const raw = payload || {};

  const images = Array.isArray(raw.images) ? raw.images.map((x) => String(x || "").trim()).filter(Boolean) : [];
  if (images.length < ITEM.IMAGES_MIN || images.length > ITEM.IMAGES_MAX) {
    return fail(`图片数量需在 ${ITEM.IMAGES_MIN}-${ITEM.IMAGES_MAX} 张`);
  }

  const description = String(raw.description || "").trim();
  if (!description) {
    return fail("请填写物品描述");
  }
  if (description.length > ITEM.DESC_MAX) {
    return fail(`描述不能超过 ${ITEM.DESC_MAX} 字`);
  }

  const tagsInput = Array.isArray(raw.tags) ? raw.tags : [];
  const tags = tagsInput.map((t) => String(t || "").trim()).filter(Boolean);
  if (tags.length > ITEM.TAGS_MAX) {
    return fail(`标签最多 ${ITEM.TAGS_MAX} 个`);
  }
  if (tags.some((t) => t.length > ITEM.TAG_LEN_MAX)) {
    return fail(`单个标签不能超过 ${ITEM.TAG_LEN_MAX} 字`);
  }

  const price = Number(raw.price);
  if (!Number.isFinite(price) || price <= ITEM.PRICE_MIN_EXCLUSIVE) {
    return fail("价格必须大于 0");
  }

  return {
    ok: true,
    normalized: {
      images,
      description,
      tags,
      price: round2(price)
    }
  };
}

function fail(message) {
  return { ok: false, message };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

module.exports = { validateCreateItem };
