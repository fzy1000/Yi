// 媒体抽象：选图 / 上传 / 预览。

const { uploadFile } = require("./cloud");

function chooseImages(remain = 9) {
  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count: Math.max(1, remain),
      mediaType: ["image"],
      sizeType: ["compressed"],
      sourceType: ["album", "camera"],
      success: (res) => resolve((res.tempFiles || []).map((f) => f.tempFilePath)),
      fail: (err) => {
        if (err && err.errMsg && err.errMsg.includes("cancel")) {
          resolve([]);
        } else {
          reject(err);
        }
      }
    });
  });
}

function previewImage(current, urls) {
  return new Promise((resolve) => {
    wx.previewImage({
      current,
      urls,
      success: () => resolve(true),
      fail: () => resolve(false)
    });
  });
}

async function uploadImages(tempPaths, { dir = "items" } = {}) {
  if (!tempPaths || tempPaths.length === 0) return [];
  const tasks = tempPaths.map((p, idx) => {
    const ext = (p.match(/\.([a-zA-Z0-9]+)$/) || ["", "jpg"])[1];
    const cloudPath = `${dir}/${Date.now()}_${idx}.${ext}`;
    return uploadFile({ cloudPath, filePath: p });
  });
  return Promise.all(tasks);
}

module.exports = { chooseImages, previewImage, uploadImages };
