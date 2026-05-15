// 业务级 API：一个云函数对应一个具名方法。
// 优点：
//   1) 页面不必记函数名字符串；
//   2) IDE/CR 时能直接跳转；
//   3) 后期把 callFunction 替换为 HTTP 时只改这里一个文件。

const { cloud } = require("../platform");

const call = (name) => (data = {}) => cloud.callFunction(name, data);

module.exports = {
  login: call("login"),
  getProfile: call("getProfile"),
  updateProfile: call("updateProfile"),

  createItem: call("createItem"),
  listMyItems: call("listMyItems"),
  getItemDetail: call("getItemDetail"),

  getMatchCandidates: call("getMatchCandidates"),
  recordSwipe: call("recordSwipe"),

  listIncomingLikes: call("listIncomingLikes"),
  respondIncomingLike: call("respondIncomingLike")
};
