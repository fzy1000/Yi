const { ui, nav, media } = require("../../../platform");
const api = require("../../../services/api");
const shared = require("../../../shared");

const { ITEM } = shared;

Page({
  data: {
    images: [],
    description: "",
    tagsInput: "",
    price: "",
    submitting: false,
    maxImages: ITEM.IMAGES_MAX,
    maxDesc: ITEM.DESC_MAX
  },

  async onChooseImage() {
    const remain = ITEM.IMAGES_MAX - this.data.images.length;
    if (remain <= 0) {
      ui.toast(`最多 ${ITEM.IMAGES_MAX} 张图`);
      return;
    }
    try {
      const tempPaths = await media.chooseImages(remain);
      if (tempPaths.length === 0) return;
      ui.loading("上传中");
      const userIdPrefix = (require("../../../stores/userStore").getState().userId || "anon").slice(0, 16);
      const fileIDs = await media.uploadImages(tempPaths, { dir: `items/${userIdPrefix}` });
      this.setData({ images: this.data.images.concat(fileIDs).slice(0, ITEM.IMAGES_MAX) });
    } catch (err) {
      ui.error("图片上传失败");
      console.error("[create] choose/upload", err);
    } finally {
      ui.hideLoading();
    }
  },

  onRemoveImage(e) {
    const index = Number(e.currentTarget.dataset.index);
    if (!Number.isFinite(index)) return;
    const images = this.data.images.slice();
    images.splice(index, 1);
    this.setData({ images });
  },

  onDescInput(e) {
    this.setData({ description: String(e.detail.value || "").slice(0, ITEM.DESC_MAX) });
  },

  onTagsInput(e) {
    this.setData({ tagsInput: String(e.detail.value || "").slice(0, 200) });
  },

  onPriceInput(e) {
    let v = String(e.detail.value || "").replace(/[^0-9.]/g, "");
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

  async onSubmit() {
    if (this.data.submitting) return;
    const payload = {
      images: this.data.images,
      description: this.data.description.trim(),
      tags: this.parseTags(),
      price: Number(this.data.price)
    };
    // 复用云函数同一份 validator，无需再写一遍
    const v = shared.validateCreateItem(payload);
    if (!v.ok) {
      ui.toast(v.message);
      return;
    }
    this.setData({ submitting: true });
    try {
      await api.createItem(v.normalized);
      ui.success("发布成功");
      setTimeout(() => nav.back(), 600);
    } catch (err) {
      ui.error(err);
    } finally {
      this.setData({ submitting: false });
    }
  }
});
