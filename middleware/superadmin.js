// middleware/superadmin.js
module.exports = function (req, res, next) {
  if (!req.user) {
    return res.status(401).json({ msg: "Немає авторизації" });
  }

  if (req.user.role !== "superadmin") {
    return res
      .status(403)
      .json({ msg: "Доступ дозволено лише супер-адміністратору" });
  }

  next();
};
