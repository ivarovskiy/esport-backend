// middleware/admin.js
module.exports = function (req, res, next) {
  if (!req.user) {
    return res.status(401).json({ msg: "Немає авторизації" });
  }

  // ✅ пускаємо і admin, і superadmin
  if (req.user.role !== "admin" && req.user.role !== "superadmin") {
    return res
      .status(403)
      .json({ msg: "Доступ дозволено лише адміністраторам" });
  }

  next();
};
