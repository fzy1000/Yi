// 平台无关的业务常量。供小程序、云函数、未来后端 / RN / Web 共用。
// 任何"魔法数字"都集中在这里，禁止其它地方硬编码。

const ITEM = Object.freeze({
  IMAGES_MIN: 1,
  IMAGES_MAX: 9,
  DESC_MAX: 200,
  TAGS_MAX: 10,
  TAG_LEN_MAX: 12,
  PRICE_MIN_EXCLUSIVE: 0
});

const PROFILE = Object.freeze({
  BIO_MAX: 150,
  CREDIT_INIT: 100,
  CREDIT_MIN: 0,
  CREDIT_MAX: 100
});

const MATCH = Object.freeze({
  PRICE_DIFF_RATIO_MAX: 0.1, // |a-b| / base <= 0.1
  PAIR_KEY_SEP: "#",
  CANDIDATES_LIMIT: 50,
  INCOMING_LIMIT: 100
});

const STATUS = Object.freeze({
  ITEM: Object.freeze({
    ACTIVE: "active",
    MATCHED: "matched",
    OFFLINE: "offline",
    DELETED: "deleted"
  }),
  MATCH: Object.freeze({
    PENDING: "pending",
    MATCHED: "matched",
    CLOSED: "closed"
  }),
  SWIPE_ACTION: Object.freeze({
    LIKE: "like",
    DISLIKE: "dislike"
  })
});

const ERROR_CODE = Object.freeze({
  UNAUTHORIZED: "UNAUTHORIZED",
  VALIDATION: "VALIDATION",
  NOT_FOUND: "NOT_FOUND",
  FORBIDDEN: "FORBIDDEN",
  CONFLICT: "CONFLICT",
  INTERNAL: "INTERNAL"
});

// 身份提供方枚举。前后端、未来的独立后端都通过这里取值，禁止硬编码字符串。
const PROVIDER = Object.freeze({
  WECHAT: "wechat",
  PHONE: "phone",
  EMAIL: "email",
  APPLE: "apple",
  GOOGLE: "google"
});

// 集合名常量。统一在这里登记，避免拼写漂移。
const COLLECTION = Object.freeze({
  USERS: "users",
  IDENTITIES: "identities",
  ITEMS: "items",
  SWIPES: "swipes",
  MATCHES: "matches"
});

module.exports = {
  ITEM,
  PROFILE,
  MATCH,
  STATUS,
  ERROR_CODE,
  PROVIDER,
  COLLECTION
};
