const { call } = require("../../../services/api");

const MAX_IMAGES = 9;
const MAX_DESC = 200;
const MAX_TAGS = 10;
const MAX_TAG_LEN = 12;

Page({
  data: {
    images: [],
    description: "",
    tagsInput: "",
    price: "",
    submitting: false,
    maxImages: MAX_IMAGES,
    maxDesc: MAX_DESC
  },

  onChooseImage() {
    const remain = MAX_IMAGES - this.data.images.length;
    if (remain <= 0) {
      wx.showToast({ title: `最多 ${MAX_IMAGES} 张图`, icon: "none" });
      return;
    }
    wx.chooseMedia({
      count: remain,
      mediaType: ["image"],
      sizeType: ["compressed"],
      sourceType: ["album", "camera"],
      success: (res) => {
        const files = (res.tempFiles || []).map((f) => f.tempFilePath);
        this.uploadImages(files);
      },
      fail: (err) => {
        if (err && err.errMsg && err.errMsg.indexOf("cancel") < 0) {
          wx.showToast({ title: "选择图片失败", icon: "none" });
        }
      }
    });
  },

  async uploadImages(tempPaths) {
    if (!tempPaths.length) return;
    wx.showLoading({ title: "上传中...", mask: true });
    try {
      const openid = (getApp().globalData && getApp().globalData.openid) || "anon";
      const tasks = tempPaths.map((p, idx) => {
        const ext = (p.match(/\.([a-zA-Z0-9]+)$/) || ["", "jpg"])[1];
        const cloudPath = `items/${openid}/${Date.now()}_${idx}.${ext}`;
        return wx.cloud.uploadFile({ cloudPath, filePath: p }).then((r) => r.fileID);
      });
      const fileIDs = await Promise.all(tasks);
      this.setData({ images: this.data.images.concat(fileIDs).slice(0, MAX_IMAGES) });
    } catch (e) {
      console.error("[create] upload", e);
      wx.showToast({ title: "图片上传失败", icon: "none" });
    } finally {
      wx.hideLoading();
    }
  },

  onRemoveImage(e) {
    const index = Number(e.currentTarget.dataset.index);
    if (Number.isNaN(index)) return;
    const images = this.data.images.slice();
    images.splice(index, 1);
    this.setData({ images });
  },

  onDescInput(e) {
    this.setData({ description: String(e.detail.value || "").slice(0, MAX_DESC) });
  },

  onTagsInput(e) {
    this.setData({ tagsInput: String(e.detail.value || "").slice(0, 200) });
  },

  onPriceInput(e) {
    let v = String(e.detail.value || "");
    v = v.replace(/[^0-9.]/g, "");
    const dot = v.indexOf(".");
    if (dot >= 0) {
      v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, "");
      v = v.slice(0, dot + 3);
    }
    this.setData({ price: v });
  },

  parseTags() {
    return this.data.tagsInput
      .split(/[,，\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);
  },

  validate() {
    const { images, description, price } = this.data;
    if (images.length < 1) return "至少需要 1 张图片";
    if (images.length > MAX_IMAGES) return `最多 ${MAX_IMAGES} 张图片`;
    const desc = description.trim();
    if (!desc) return "请填写描述";
    if (desc.length > MAX_DESC) return `描述不能超过 ${MAX_DESC} 字`;
    const tags = this.parseTags();
    if (tags.length > MAX_TAGS) return `标签最多 ${MAX_TAGS} 个`;
    if (tags.some((t) => t.length > MAX_TAG_LEN)) return `单个标签不能超过 ${MAX_TAG_LEN} 字`;
    const p = Number(price);
    if (!p || p <= 0) return "请填写大于 0 的价格";
    return "";
  },

  async onSubmit() {
    if (this.data.submitting) return;
    const err = this.validate();
    if (err) {
      wx.showToast({ title: err, icon: "none" });
      return;
    }
    this.setData({ submitting: true });
    try {
      await call("createItem", {
        images: this.data.images,
        description: this.data.description.trim(),
        tags: this.parseTags(),
        price: Number(this.data.price)
      });
      wx.showToast({ title: "发布成功", icon: "success" });
      setTimeout(() => {
        wx.navigateBack();
      }, 600);
    } catch (e) {
      const msg = (e && e.message) || "发布失败";
      wx.showToast({ title: msg, icon: "none" });
    } finally {
      this.setData({ submitting: false });
    }
  }
});
