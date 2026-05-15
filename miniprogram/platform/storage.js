// 持久存储抽象。RN 上换成 AsyncStorage / SecureStore，接口签名保持不变。

function get(key) {
  try {
    return wx.getStorageSync(key);
  } catch (_) {
    return "";
  }
}

function set(key, value) {
  try {
    wx.setStorageSync(key, value);
    return true;
  } catch (_) {
    return false;
  }
}

function remove(key) {
  try {
    wx.removeStorageSync(key);
    return true;
  } catch (_) {
    return false;
  }
}

module.exports = { get, set, remove };
