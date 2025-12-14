// middleware/auth.js
// const jwt = require("jsonwebtoken");
// const JWT_SECRET = "your_jwt_secret"; // 👈 той самий, що в routes/auth.js
// middleware/auth.js
const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret";
module.exports = function (req, res, next) {
  const token = req.header("x-auth-token");

  if (!token) {
    return res.status(401).json({ msg: "Нема токена, доступ заборонено" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    // ВАЖЛИВО: в токені має бути decoded.user = { id, role }
    req.user = decoded.user;

    next();
  } catch (err) {
    console.error("JWT verify error:", err.message);
    res.status(401).json({ msg: "Некоректний токен" });
  }
};
