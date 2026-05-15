// 云函数统一响应壳。让所有云函数返回相同 shape：
//   { success: true,  ... }
//   { success: false, code, message }
// 前端 services/api.js 仅根据这两种形态分流。

const { ERROR_CODE } = require("./constants");

function ok(payload = {}) {
  return { success: true, ...payload };
}

function fail(code, message) {
  const c = code && ERROR_CODE[code] ? ERROR_CODE[code] : ERROR_CODE.INTERNAL;
  return { success: false, code: c, message: message || c };
}

const unauthorized = (msg = "未登录") => fail("UNAUTHORIZED", msg);
const validation = (msg) => fail("VALIDATION", msg);
const notFound = (msg = "资源不存在") => fail("NOT_FOUND", msg);
const forbidden = (msg = "无权限") => fail("FORBIDDEN", msg);
const conflict = (msg) => fail("CONFLICT", msg);
const internal = (msg = "内部错误") => fail("INTERNAL", msg);

module.exports = {
  ok,
  fail,
  unauthorized,
  validation,
  notFound,
  forbidden,
  conflict,
  internal
};
