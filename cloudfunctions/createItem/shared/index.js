// 统一出口。任何上层（云函数、小程序、未来后端 / RN / Web）只需要：
//   const shared = require("./shared");
// 即可拿到全部领域工具与常量。

const constants = require("./constants");
const credit = require("./domain/credit");
const pairKey = require("./domain/pairKey");
const price = require("./domain/price");
const identity = require("./domain/identity");
const itemValidator = require("./validators/item");
const profileValidator = require("./validators/profile");
const swipeValidator = require("./validators/swipe");
const respond = require("./respond");
const { resolveUserId } = require("./server/resolveUserId");

module.exports = {
  ...constants,
  ...credit,
  ...pairKey,
  ...price,
  ...identity,
  ...itemValidator,
  ...profileValidator,
  ...swipeValidator,
  respond,
  resolveUserId
};
