const mongoose = require('mongoose');
const Task = require('../models/Task');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../models/Task');
const { escapeRegex, parseDueDate, clampProgress } = require('../utils/helpers');

const validateTaskInput = (body) => {
  const title = (body.title || '').trim();
  const description = (body.description || '').trim();
  const category = CATEGORIES.includes(body.category) ? body.category : 'Academic';
  const priority = PRIORITIES.includes(body.priority) ? body.priority : 'Medium';
  const status = STATUSES.includes(body.status) ? body.status : 'Pending';
  const dueDateRaw = (body.dueDate || '').trim();
  const dueDate = parseDueDate(dueDateRaw);
  let progress = clampProgress(body.progress);

  const errors = {};
  if (!title) {
    errors.title = 'Task title is required.';
  } else if (title.length > 120) {
    errors.title = 'Title cannot exceed 120 characters.';
  }

  if (description.length > 2000) {
    errors.description = 'Description cannot exceed 2000 characters.';
  }

  if (!dueDate) {
    errors.dueDate = 'Please select a valid due date.';
  }

  if (status === 'Completed') {
    progress = 100;
  } else if (progress === 100) {
    // Allow progress=100 to naturally complete task
    return {
      data: {
        title,
        description,
        category,
        priority,
        status: 'Completed',
        dueDate,
        progress: 100,
      },
      raw: { title, description, category, priority, status, dueDate: dueDateRaw, progress },
      errors,
    };
  }

  return {
    data: { title, description, category, priority, status, dueDate, progress },
    raw: { title, description, category, priority, status, dueDate: dueDateRaw, progress },
    errors,
  };
};

const listTasks = async (req, res, next) => {
  try {
    const userId = req.session.userId;
    const search = (req.query.q || '').trim();
    const category = CATEGORIES.includes(req.query.category) ? req.query.category : '';
    const priority = PRIORITIES.includes(req.query.priority) ? req.query.priority : '';
    const status = STATUSES.includes(req.query.status) ? req.query.status : '';
    const sortKey = req.query.sort || 'due_asc';

    const query = { user: userId };

    if (search) {
      query.title = { $regex: escapeRegex(search), $options: 'i' };
    }
    if (category) query.category = category;
    if (priority) query.priority = priority;
    if (status) query.status = status;

    const sortOptions = {
      due_asc: { dueDate: 1, createdAt: -1 },
      due_desc: { dueDate: -1, createdAt: -1 },
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      title_asc: { title: 1 },
      progress_desc: { progress: -1, dueDate: 1 },
    };

    const sort = sortOptions[sortKey] || sortOptions.due_asc;
    let tasks = await Task.find(query).sort(sort).lean();

    if (sortKey === 'priority_desc') {
      const rank = { High: 1, Medium: 2, Low: 3 };
      tasks = tasks.sort(
        (a, b) => rank[a.priority] - rank[b.priority] || new Date(a.dueDate) - new Date(b.dueDate)
      );
    }

    const totalAllTasks = await Task.countDocuments({ user: userId });
    const hasActiveFilters = Boolean(search || category || priority || status);

    res.render('tasks/index', {
      title: 'My Tasks',
      tasks,
      totalAllTasks,
      hasActiveFilters,
      filters: {
        q: search,
        category,
        priority,
        status,
        sort: sortKey,
      },
    });
  } catch (err) {
    return next(err);
  }
};

const showNewForm = (req, res) => {
  const defaultDate = new Date();
  defaultDate.setDate(defaultDate.getDate() + 3);

  res.render('tasks/new', {
    title: 'New Task',
    task: {
      title: '',
      description: '',
      category: 'Academic',
      priority: 'Medium',
      status: 'Pending',
      dueDate: defaultDate.toISOString().split('T')[0],
      progress: 0,
    },
    errors: {},
  });
};

const createTask = async (req, res, next) => {
  try {
    const { data, raw, errors } = validateTaskInput(req.body);

    if (Object.keys(errors).length > 0) {
      return res.status(400).render('tasks/new', {
        title: 'New Task',
        task: raw,
        errors,
      });
    }

    const task = await Task.create({
      ...data,
      user: req.session.userId,
    });

    req.flash('success', `Task "${task.title}" created successfully.`);
    return res.redirect('/tasks');
  } catch (err) {
    return next(err);
  }
};

const findOwnedTask = async (taskId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    return null;
  }
  return Task.findOne({ _id: taskId, user: userId });
};

const showTask = async (req, res, next) => {
  try {
    const task = await findOwnedTask(req.params.id, req.session.userId);
    if (!task) {
      return res.status(404).render('errors/404', {
        title: 'Task Not Found',
        path: req.originalUrl,
        message: 'The task you are looking for does not exist or belongs to another account.',
      });
    }

    res.render('tasks/show', {
      title: task.title,
      task: task.toObject(),
    });
  } catch (err) {
    return next(err);
  }
};

const showEditForm = async (req, res, next) => {
  try {
    const task = await findOwnedTask(req.params.id, req.session.userId);
    if (!task) {
      return res.status(404).render('errors/404', {
        title: 'Task Not Found',
        path: req.originalUrl,
        message: 'The task you are trying to edit does not exist or belongs to another account.',
      });
    }

    res.render('tasks/edit', {
      title: `Edit: ${task.title}`,
      task: {
        ...task.toObject(),
        dueDate: task.dueDate.toISOString().split('T')[0],
      },
      errors: {},
    });
  } catch (err) {
    return next(err);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const task = await findOwnedTask(req.params.id, req.session.userId);
    if (!task) {
      req.flash('error', 'Task not found.');
      return res.redirect('/tasks');
    }

    const { data, raw, errors } = validateTaskInput(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).render('tasks/edit', {
        title: `Edit: ${task.title}`,
        task: { ...raw, _id: task._id },
        errors,
      });
    }

    task.title = data.title;
    task.description = data.description;
    task.category = data.category;
    task.priority = data.priority;
    task.dueDate = data.dueDate;
    task.status = data.status;
    task.progress = data.progress;

    await task.save();

    req.flash('success', `Task "${task.title}" updated successfully.`);
    return res.redirect(`/tasks/${task._id}`);
  } catch (err) {
    return next(err);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const task = await findOwnedTask(req.params.id, req.session.userId);
    if (!task) {
      req.flash('error', 'Task not found.');
      return res.redirect('/tasks');
    }

    const newStatus = req.body.status;
    if (!STATUSES.includes(newStatus)) {
      req.flash('error', 'Invalid status selected.');
      return res.redirect(req.get('Referrer') || '/tasks');
    }

    task.status = newStatus;
    if (newStatus === 'Completed') {
      task.progress = 100;
      task.completedAt = new Date();
    } else if (newStatus === 'Pending') {
      task.progress = 0;
      task.completedAt = null;
    } else if (newStatus === 'In Progress') {
      if (task.progress === 0) task.progress = 25;
      if (task.progress === 100) task.progress = 50;
      task.completedAt = null;
    }

    await task.save();
    req.flash('success', `"${task.title}" marked as ${task.status}.`);

    const redirectTo = req.body.redirectTo;
    if (
      typeof redirectTo === 'string' &&
      redirectTo.startsWith('/') &&
      !redirectTo.startsWith('//')
    ) {
      return res.redirect(redirectTo);
    }
    return res.redirect('/tasks');
  } catch (err) {
    return next(err);
  }
};

const updateProgress = async (req, res, next) => {
  try {
    const task = await findOwnedTask(req.params.id, req.session.userId);
    if (!task) {
      req.flash('error', 'Task not found.');
      return res.redirect('/tasks');
    }

    const progress = clampProgress(req.body.progress);
    const requestedStatus = STATUSES.includes(req.body.status) ? req.body.status : null;

    task.progress = progress;
    if (progress === 100 || requestedStatus === 'Completed') {
      task.status = 'Completed';
      task.progress = 100;
      task.completedAt = task.completedAt || new Date();
    } else if (progress === 0) {
      task.status = requestedStatus === 'In Progress' ? 'In Progress' : 'Pending';
      task.completedAt = null;
    } else {
      task.status = requestedStatus && requestedStatus !== 'Pending' ? requestedStatus : 'In Progress';
      task.completedAt = null;
    }

    await task.save();
    req.flash('success', `Progress for "${task.title}" updated to ${task.progress}% (${task.status}).`);

    const redirectTo = req.body.redirectTo;
    if (
      typeof redirectTo === 'string' &&
      redirectTo.startsWith('/') &&
      !redirectTo.startsWith('//')
    ) {
      return res.redirect(redirectTo);
    }
    return res.redirect(`/tasks/${task._id}`);
  } catch (err) {
    return next(err);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const task = await findOwnedTask(req.params.id, req.session.userId);
    if (!task) {
      req.flash('error', 'Task not found.');
      return res.redirect('/tasks');
    }

    const title = task.title;
    await task.deleteOne();

    req.flash('success', `Task "${title}" deleted.`);
    return res.redirect('/tasks');
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  listTasks,
  showNewForm,
  createTask,
  showTask,
  showEditForm,
  updateTask,
  updateStatus,
  updateProgress,
  deleteTask,
};
