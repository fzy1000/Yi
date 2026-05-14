let inited = false;

function initCloud(envId) {
  if (inited) {
    return;
  }
  if (!wx.cloud) {
    console.error("[cloud] 当前基础库不支持云开发，请升级微信或开发者工具。");
    return;
  }
  // 占位或未填写时，使用开发者工具当前选中的云环境，避免 onLaunch 异常导致白屏/黑屏
  const placeholder = !envId || envId === "your-cloud-env-id";
  const env = placeholder ? wx.cloud.DYNAMIC_CURRENT_ENV : envId;
  try {
    wx.cloud.init({
      env,
      traceUser: true
    });
    inited = true;
  } catch (e) {
    console.error("[cloud] wx.cloud.init 失败", e);
  }
}

module.exports = {
  initCloud
};
