// routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { check, validationResult } = require('express-validator');
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret";

const User = require('../models/User');
const auth = require('../middleware/auth');

// const JWT_SECRET = 'your_jwt_secret'; // винесеш в .env, коли буде настрій

// @route   POST api/auth/register
// @desc    Реєстрація користувача
// @access  Public
router.post(
  '/register',
  [
    check('name', "Ім'я є обов'язковим").not().isEmpty(),
    check('email', 'Некоректний email').isEmail(),
    check('password', 'Пароль повинен містити щонайменше 8 символів').isLength({ min: 8 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password } = req.body;

    try {
      let user = await User.findOne({ email });
      if (user) {
        return res.status(400).json({ msg: 'Користувач з таким email вже існує' });
      }

      user = new User({
        name,
        email,
        password,
      });

      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);

      await user.save();

      const payload = {
        user: {
          id: user.id,
          role: user.role,
        },
      };

      jwt.sign(
        payload,
        JWT_SECRET,
        { expiresIn: '1h' },
        (err, token) => {
          if (err) throw err;
          res.json({
            token,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
            },
          });
        },
      );
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server error');
    }
  },
);

// @route   POST api/auth/login
// @desc    Логін користувача
// @access  Public
router.post(
  '/login',
  [
    check('email', 'Некоректний email').isEmail(),
    check('password', 'Введіть пароль').exists(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    try {
      let user = await User.findOne({ email });
      if (!user) {
        return res.status(400).json({ msg: 'Невірні облікові дані' });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ msg: 'Невірні облікові дані' });
      }

      const payload = {
        user: {
          id: user.id,
          role: user.role,
        },
      };

      jwt.sign(
        payload,
        JWT_SECRET,
        { expiresIn: '1h' },
        (err, token) => {
          if (err) throw err;
          res.json({
            token,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
            },
          });
        },
      );
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server error');
    }
  },
);

// @route   GET api/auth/me
// @desc    Отримати поточного користувача
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ msg: 'Користувача не знайдено' });
    }

    res.json(user);
  } catch (err) {   
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;
