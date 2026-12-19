const User = require('../models/User');

const showRegister = (req, res) => {
  res.render('auth/register', {
    title: 'Create Account',
    formData: {},
    errors: {},
  });
};

const register = async (req, res, next) => {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const course = (req.body.course || '').trim();
    const password = req.body.password || '';
    const confirmPassword = req.body.confirmPassword || '';

    const errors = {};
    if (name.length < 2) errors.name = 'Full name must be at least 2 characters.';
    if (name.length > 80) errors.name = 'Full name cannot exceed 80 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (course.length > 80) errors.course = 'Course name cannot exceed 80 characters.';
    if (password.length < 6) errors.password = 'Password must be at least 6 characters.';
    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).render('auth/register', {
        title: 'Create Account',
        formData: { name, email, course },
        errors,
      });
    }

    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
      return res.status(409).render('auth/register', {
        title: 'Create Account',
        formData: { name, email, course },
        errors: { email: 'An account with this email already exists.' },
      });
    }

    const user = await User.create({ name, email, course, password });

    // Regenerate session to prevent session fixation
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.userId = user._id.toString();
      req.flash('success', `Welcome to StudyFlow, ${user.name}! Your account is ready.`);
      return req.session.save((saveErr) => {
        if (saveErr) return next(saveErr);
        return res.redirect('/dashboard');
      });
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).render('auth/register', {
        title: 'Create Account',
        formData: {
          name: (req.body.name || '').trim(),
          email: (req.body.email || '').trim().toLowerCase(),
          course: (req.body.course || '').trim(),
        },
        errors: { email: 'An account with this email already exists.' },
      });
    }
    return next(err);
  }
};

const showLogin = (req, res) => {
  res.render('auth/login', {
    title: 'Log In',
    formData: {},
    errors: {},
    loggedOut: req.query.loggedOut === '1',
  });
};

const login = async (req, res, next) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    const errors = {};
    if (!email) errors.email = 'Email address is required.';
    if (!password) errors.password = 'Password is required.';

    if (Object.keys(errors).length > 0) {
      return res.status(400).render('auth/login', {
        title: 'Log In',
        formData: { email },
        errors,
      });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).render('auth/login', {
        title: 'Log In',
        formData: { email },
        errors: { general: 'Invalid email or password.' },
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).render('auth/login', {
        title: 'Log In',
        formData: { email },
        errors: { general: 'Invalid email or password.' },
      });
    }

    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.userId = user._id.toString();
      req.flash('success', `Welcome back, ${user.name}!`);
      return req.session.save((saveErr) => {
        if (saveErr) return next(saveErr);
        return res.redirect('/dashboard');
      });
    });
  } catch (err) {
    return next(err);
  }
};

const logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('stms.sid');
    return res.redirect('/auth/login?loggedOut=1');
  });
};

module.exports = {
  showRegister,
  register,
  showLogin,
  login,
  logout,
};
