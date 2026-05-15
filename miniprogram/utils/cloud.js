let inited = false;

function isPlaceholder(envId) {
  if (!envId) return true;
  const v = String(envId).trim();
  return !v || v === "your-cloud-env-id";
}

function initCloud(envId) {
  if (inited) {
    return true;
  }
  if (!wx.cloud) {
    console.error("[cloud] 当前基础库不支持云开发，请升级微信或开发者工具。");
    return false;
  }
  // 占位或未填写时，使用开发者工具当前选中的云环境，避免 onLaunch 异常导致白屏/黑屏
  const placeholder = isPlaceholder(envId);
  const env = placeholder ? (wx.cloud.DYNAMIC_CURRENT_ENV || undefined) : envId;
  try {
    wx.cloud.init({
      env,
      traceUser: true
    });
    inited = true;
    return true;
  } catch (e) {
    console.error("[cloud] wx.cloud.init 失败", e);
    return false;
  }
}

function ensureCloud() {
  if (inited) return true;
  const app = getApp && getApp();
  const envId = (app && app.globalData && app.globalData.envId) || "";
  return initCloud(envId);
}

module.exports = {
  initCloud,
  ensureCloud
};
