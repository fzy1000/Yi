// UI 提示抽象（toast / modal / loading）。
// 业务代码统一调这里，禁止直接 wx.showToast。

function toast(title, options = {}) {
  wx.showToast({
    title: String(title || ""),
    icon: options.icon || "none",
    duration: options.duration || 2000,
    mask: !!options.mask
  });
}

function success(title) {
  toast(title, { icon: "success" });
}

function error(err) {
  const message =
    (typeof err === "string" && err) ||
    (err && err.message) ||
    "操作失败";
  toast(message, { icon: "none" });
}

function loading(title = "加载中") {
  wx.showLoading({ title, mask: true });
}
function hideLoading() {
  wx.hideLoading();
}

function confirm({ title = "提示", content = "", confirmText = "确定", cancelText = "取消", showCancel = true } = {}) {
  return new Promise((resolve) => {
    wx.showModal({
      title,
      content,
      confirmText,
      cancelText,
      showCancel,
      success: (res) => resolve(!!res.confirm),
      fail: () => resolve(false)
    });
  });
}

module.exports = { toast, success, error, loading, hideLoading, confirm };
