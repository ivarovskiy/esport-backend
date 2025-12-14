// scripts/createSuperadmin.js
require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const connectDB = require("../config/db"); // якщо в тебе є такий модуль
const User = require("../models/User");

async function run() {
  try {
    await connectDB(); // підʼєднуємося до MongoDB

    const [,, nameArg, emailArg, passArg] = process.argv;

    if (!nameArg || !emailArg || !passArg) {
      console.log(
        "Використання:\n  node scripts/createSuperadmin.js \"Ім'я\" \"email\" \"пароль\""
      );
      process.exit(1);
    }

    const name = nameArg;
    const email = emailArg.toLowerCase();
    const password = passArg;

    let existing = await User.findOne({ email });
    if (existing) {
      console.log(`Користувач з email ${email} вже існує.`);

      if (existing.role !== "superadmin") {
        existing.role = "superadmin";
        await existing.save();
        console.log("Роль користувача оновлено до superadmin ✅");
      } else {
        console.log("У нього вже роль superadmin ✅");
      }

      process.exit(0);
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    const user = new User({
      name,
      email,
      password: hashed,
      role: "superadmin",
      isBlocked: false,
    });

    await user.save();

    console.log("Супер-адміна створено успішно ✅");
    console.log("ID:", user._id.toString());
    console.log("E-mail:", user.email);
    console.log("Роль:", user.role);

    process.exit(0);
  } catch (err) {
    console.error("Помилка при створенні супер-адміна:", err);
    process.exit(1);
  }
}

run();
// ==================== АДМІНСЬКА ЧАСТИНА ====================