const { ensureCloud } = require("../utils/cloud");

function call(name, data = {}) {
  if (!ensureCloud()) {
    return Promise.reject(new Error("云开发未初始化，请稍后再试"));
  }
  return wx.cloud
    .callFunction({ name, data })
    .then((res) => {
      const result = res && res.result ? res.result : {};
      if (result.success === false) {
        const err = new Error(result.message || "请求失败");
        err.code = result.code || "BUSINESS_ERROR";
        return Promise.reject(err);
      }
      return result;
    })
    .catch((err) => {
      if (err && err.code) {
        return Promise.reject(err);
      }
      const e = new Error((err && err.errMsg) || (err && err.message) || "网络异常，请稍后再试");
      e.code = "NETWORK_ERROR";
      return Promise.reject(e);
    });
}

module.exports = {
  call
};
