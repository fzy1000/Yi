const { ui, nav } = require("../../platform");
const api = require("../../services/api");
const userStore = require("../../stores/userStore");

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
      const result = await api.getProfile({ limit: 5 });
      userStore.patchUser(result.profile);
      this.setData({
        profile: result.profile,
        recentItems: result.recentItems || [],
        bioInput: (result.profile && result.profile.bio) || "",
        loading: false
      });
    } catch (err) {
      this.setData({ loading: false });
      if (err && (err.code === "UNAUTHORIZED" || /未登录|请先登录/.test(err.message || ""))) {
        nav.redirectTo("/pages/login/index");
        return;
      }
      ui.error(err);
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
      await api.updateProfile({ bio: this.data.bioInput });
      this.setData({ editingBio: false });
      ui.success("已保存");
      this.loadProfile();
    } catch (err) {
      ui.error(err);
    }
  },
  onItemTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    nav.navigateTo(`/pages/items/detail/index?id=${id}`);
  }
});
