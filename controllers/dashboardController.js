const mongoose = require('mongoose');
const Task = require('../models/Task');

const getDashboard = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.session.userId);
    const now = new Date();
    const todayStartUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const nextWeekEndUtc = new Date(todayStartUtc);
    nextWeekEndUtc.setUTCDate(nextWeekEndUtc.getUTCDate() + 7);
    nextWeekEndUtc.setUTCHours(23, 59, 59, 999);

    const [
      statusCounts,
      categoryBreakdown,
      priorityBreakdown,
      upcomingTasks,
      overdueCount,
      dueThisWeekCount,
      recentCompleted,
      avgProgressResult,
    ] = await Promise.all([
      Task.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Task.aggregate([
        { $match: { user: userId, status: { $ne: 'Completed' } } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Task.find({
        user: userId,
        status: { $ne: 'Completed' },
      })
        .sort({ dueDate: 1 })
        .limit(12)
        .lean(),
      Task.countDocuments({
        user: userId,
        status: { $ne: 'Completed' },
        dueDate: { $lt: todayStartUtc },
      }),
      Task.countDocuments({
        user: userId,
        status: { $ne: 'Completed' },
        dueDate: { $gte: todayStartUtc, $lte: nextWeekEndUtc },
      }),
      Task.find({
        user: userId,
        status: 'Completed',
      })
        .sort({ completedAt: -1, updatedAt: -1 })
        .limit(4)
        .lean(),
      Task.aggregate([
        { $match: { user: userId } },
        { $group: { _id: null, avgProgress: { $avg: '$progress' } } },
      ]),
    ]);

    const statusMap = {
      Pending: 0,
      'In Progress': 0,
      Completed: 0,
    };
    statusCounts.forEach((item) => {
      if (Object.prototype.hasOwnProperty.call(statusMap, item._id)) {
        statusMap[item._id] = item.count;
      }
    });

    const total = statusMap.Pending + statusMap['In Progress'] + statusMap.Completed;
    const completionRate = total > 0 ? Math.round((statusMap.Completed / total) * 100) : 0;
    const averageProgress =
      avgProgressResult.length > 0 && avgProgressResult[0].avgProgress !== null
        ? Math.round(avgProgressResult[0].avgProgress)
        : 0;

    const priorityMap = { High: 0, Medium: 0, Low: 0 };
    priorityBreakdown.forEach((item) => {
      if (Object.prototype.hasOwnProperty.call(priorityMap, item._id)) {
        priorityMap[item._id] = item.count;
      }
    });

    const priorityRank = { High: 1, Medium: 2, Low: 3 };
    const sortedUpcomingTasks = upcomingTasks
      .sort(
        (a, b) =>
          new Date(a.dueDate) - new Date(b.dueDate) ||
          (priorityRank[a.priority] || 4) - (priorityRank[b.priority] || 4)
      )
      .slice(0, 6);

    const activeTotal = statusMap.Pending + statusMap['In Progress'];

    const todayLabel = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });

    res.render('dashboard/index', {
      title: 'Dashboard',
      todayLabel,
      stats: {
        total,
        pending: statusMap.Pending,
        inProgress: statusMap['In Progress'],
        completed: statusMap.Completed,
        overdue: overdueCount,
        dueThisWeek: dueThisWeekCount,
        activeTotal,
        completionRate,
        averageProgress,
      },
      categoryBreakdown,
      priorityMap,
      upcomingTasks: sortedUpcomingTasks,
      recentCompleted,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getDashboard };
