// 微信云开发初始化 + 单次 callFunction 封装。
// 将来移植到 RN/Web 时只需要替换这一层（例如换成 axios + 自建后端）。

let inited = false;

function isPlaceholder(envId) {
  if (envId == null) return true;
  const v = String(envId).trim();
  return !v || v === "your-cloud-env-id";
}

function initCloud(envId) {
  if (inited) return true;
  if (typeof wx === "undefined" || !wx.cloud) {
    console.error("[platform/cloud] 当前基础库不支持云开发");
    return false;
  }
  const env = isPlaceholder(envId) ? (wx.cloud.DYNAMIC_CURRENT_ENV || undefined) : envId;
  try {
    wx.cloud.init({ env, traceUser: true });
    inited = true;
    return true;
  } catch (e) {
    console.error("[platform/cloud] init 失败", e);
    return false;
  }
}

function ensureCloud() {
  if (inited) return true;
  const app = typeof getApp === "function" ? getApp() : null;
  const envId = (app && app.globalData && app.globalData.envId) || "";
  return initCloud(envId);
}

function callFunction(name, data = {}) {
  if (!ensureCloud()) {
    return Promise.reject(makeError("CLOUD_NOT_READY", "云开发未初始化，请稍后再试"));
  }
  return wx.cloud
    .callFunction({ name, data })
    .then((res) => {
      const result = (res && res.result) || {};
      if (result.success === false) {
        throw makeError(result.code || "BUSINESS_ERROR", result.message || "请求失败");
      }
      return result;
    })
    .catch((err) => {
      if (err && err.__normalized) throw err;
      throw makeError("NETWORK_ERROR", (err && err.errMsg) || (err && err.message) || "网络异常");
    });
}

function makeError(code, message) {
  const e = new Error(message || code);
  e.code = code;
  e.__normalized = true;
  return e;
}

function uploadFile({ cloudPath, filePath }) {
  if (!ensureCloud()) {
    return Promise.reject(makeError("CLOUD_NOT_READY", "云开发未初始化"));
  }
  return wx.cloud.uploadFile({ cloudPath, filePath }).then((r) => r.fileID);
}

module.exports = {
  initCloud,
  ensureCloud,
  callFunction,
  uploadFile
};
