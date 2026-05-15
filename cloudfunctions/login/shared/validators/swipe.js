const { STATUS } = require("../constants");

function validateSwipeAction(action) {
  const ACTIONS = STATUS.SWIPE_ACTION;
  if (action === ACTIONS.LIKE || action === ACTIONS.DISLIKE) {
    return { ok: true };
  }
  return { ok: false, message: "非法操作类型" };
}

module.exports = { validateSwipeAction };
