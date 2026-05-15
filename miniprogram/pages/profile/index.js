const { call } = require("../../services/api");

const DEFAULT_AVATAR = "https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0";

Page({
  data: {
    profile: null,
    recentItems: [],
    editingBio: false,
    bioInput: "",
    loading: true,
    defaultAvatar: DEFAULT_AVATAR
  },
  onShow() {
    this.loadProfile();
  },
  async loadProfile() {
    this.setData({ loading: true });
    try {
      const result = await call("getProfile", { limit: 5 });
      this.setData({
        profile: result.profile,
        recentItems: result.recentItems || [],
        bioInput: (result.profile && result.profile.bio) || "",
        loading: false
      });
    } catch (error) {
      this.setData({ loading: false });
      const msg = String((error && error.message) || "");
      if (msg.includes("未登录") || msg.includes("请先登录")) {
        wx.redirectTo({ url: "/pages/login/index" });
        return;
      }
      wx.showToast({ title: msg || "加载失败", icon: "none" });
    }
  },
  onEditBio() {
    this.setData({ editingBio: true });
  },
  onCancelEditBio() {
    this.setData({
      editingBio: false,
      bioInput: (this.data.profile && this.data.profile.bio) || ""
    });
  },
  onBioInput(e) {
    this.setData({ bioInput: String(e.detail.value || "").slice(0, 150) });
  },
  async onSaveBio() {
    try {
      await call("updateProfile", { bio: this.data.bioInput });
      this.setData({ editingBio: false });
      wx.showToast({ title: "已保存", icon: "success" });
      this.loadProfile();
    } catch (error) {
      const msg = (error && error.message) || "保存失败";
      wx.showToast({ title: msg, icon: "none" });
    }
  },
  onItemTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/items/detail/index?id=${id}` });
  }
});
