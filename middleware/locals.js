const User = require('../models/User');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../models/Task');
const {
  formatDate,
  formatDateInput,
  getDueMeta,
  getInitials,
  slugify,
} = require('../utils/helpers');

const attachLocals = async (req, res, next) => {
  res.locals.currentUser = null;
  res.locals.currentPath = req.path;
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.categories = CATEGORIES;
  res.locals.priorities = PRIORITIES;
  res.locals.statuses = STATUSES;
  res.locals.helpers = {
    formatDate,
    formatDateInput,
    getDueMeta,
    getInitials,
    slugify,
  };

  if (req.session && req.session.userId) {
    try {
      const user = await User.findById(req.session.userId)
        .select('name email course createdAt')
        .lean();
      if (user) {
        res.locals.currentUser = user;
      } else {
        req.session.destroy(() => {});
      }
    } catch (err) {
      return next(err);
    }
  }

  return next();
};

module.exports = attachLocals;
