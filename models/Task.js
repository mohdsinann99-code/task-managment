const mongoose = require('mongoose');

const CATEGORIES = ['Academic', 'Assignment', 'Exam', 'Project', 'Personal', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const STATUSES = ['Pending', 'In Progress', 'Completed'];

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    category: {
      type: String,
      enum: {
        values: CATEGORIES,
        message: 'Invalid task category',
      },
      default: 'Academic',
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    priority: {
      type: String,
      enum: {
        values: PRIORITIES,
        message: 'Invalid task priority',
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'Invalid task status',
      },
      default: 'Pending',
    },
    progress: {
      type: Number,
      min: [0, 'Progress cannot be less than 0%'],
      max: [100, 'Progress cannot exceed 100%'],
      default: 0,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

taskSchema.index({ user: 1, status: 1, dueDate: 1 });
taskSchema.index({ user: 1, category: 1, priority: 1 });

// Keep status, progress, and completedAt consistent on save
taskSchema.pre('save', function syncStatusAndProgress() {
  if (this.status === 'Completed') {
    this.progress = 100;
    if (!this.completedAt) {
      this.completedAt = new Date();
    }
  } else {
    this.completedAt = null;
    if (this.progress === 100) {
      this.status = 'Completed';
      this.completedAt = new Date();
    } else if (this.status === 'Pending' && this.progress > 0) {
      this.status = 'In Progress';
    }
  }
});

const Task = mongoose.model('Task', taskSchema);

module.exports = Task;
module.exports.CATEGORIES = CATEGORIES;
module.exports.PRIORITIES = PRIORITIES;
module.exports.STATUSES = STATUSES;
