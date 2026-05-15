const { ui, nav } = require("../../../platform");
const api = require("../../../services/api");

const SWIPE_THRESHOLD = 80;
const MAX_OFFSET = 200;

Page({
  data: {
    baseItemId: "",
    candidates: [],
    index: 0,
    loading: true,
    busy: false,
    offsetX: 0,
    offsetY: 0,
    rotate: 0,
    startX: 0,
    startY: 0,
    dragging: false
  },

  onLoad(query) {
    const baseItemId = (query && query.baseItemId) || "";
    if (!baseItemId) {
      ui.toast("缺少基准物品");
      setTimeout(() => nav.back(), 500);
      return;
    }
    this.setData({ baseItemId });
    this.loadCandidates();
  },

  async loadCandidates() {
    this.setData({ loading: true });
    try {
      const result = await api.getMatchCandidates({ baseItemId: this.data.baseItemId });
      this.setData({
        candidates: result.candidates || [],
        index: 0,
        offsetX: 0,
        offsetY: 0,
        rotate: 0
      });
    } catch (err) {
      ui.error(err);
    } finally {
      this.setData({ loading: false });
    }
  },

  currentCandidate() {
    return this.data.candidates[this.data.index] || null;
  },

  onTouchStart(e) {
    if (this.data.busy) return;
    const t = e.touches[0];
    this.setData({ startX: t.clientX, startY: t.clientY, dragging: true });
  },

  onTouchMove(e) {
    if (!this.data.dragging || this.data.busy) return;
    const t = e.touches[0];
    let dx = t.clientX - this.data.startX;
    let dy = t.clientY - this.data.startY;
    if (dx > MAX_OFFSET) dx = MAX_OFFSET;
    if (dx < -MAX_OFFSET) dx = -MAX_OFFSET;
    this.setData({ offsetX: dx, offsetY: dy / 2, rotate: dx / 20 });
  },

  onTouchEnd() {
    if (!this.data.dragging || this.data.busy) return;
    const dx = this.data.offsetX;
    this.setData({ dragging: false });
    if (dx > SWIPE_THRESHOLD) {
      this.commitSwipe("like");
    } else if (dx < -SWIPE_THRESHOLD) {
      this.commitSwipe("dislike");
    } else {
      this.setData({ offsetX: 0, offsetY: 0, rotate: 0 });
    }
  },

  onActionTap(e) {
    if (this.data.busy) return;
    const action = e.currentTarget.dataset.action;
    if (action !== "like" && action !== "dislike") return;
    this.commitSwipe(action);
  },

  async commitSwipe(action) {
    const candidate = this.currentCandidate();
    if (!candidate) return;
    this.setData({
      busy: true,
      offsetX: action === "like" ? MAX_OFFSET * 2 : -MAX_OFFSET * 2,
      rotate: action === "like" ? 20 : -20
    });
    try {
      const res = await api.recordSwipe({
        fromItemId: this.data.baseItemId,
        toItemId: candidate._id,
        action
      });
      if (res.matched) {
        await ui.confirm({
          title: "匹配成功",
          content: "你和对方的物品形成了双向喜欢，快去联系完成交换吧！",
          showCancel: false
        });
        nav.back();
        return;
      }
    } catch (err) {
      ui.error(err);
    } finally {
      this.advanceCard();
    }
  },

  advanceCard() {
    this.setData({
      index: this.data.index + 1,
      offsetX: 0,
      offsetY: 0,
      rotate: 0,
      busy: false
    });
  },

  onReload() {
    this.loadCandidates();
  },

  onBack() {
    nav.back();
  }
});
