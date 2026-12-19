const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatDate = (dateValue) => {
  if (!dateValue) return 'No due date';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const formatDateInput = (dateValue) => {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
};

const getDueMeta = (dateValue, status) => {
  if (status === 'Completed') {
    return { label: 'Completed', tone: 'completed', isOverdue: false };
  }
  if (!dateValue) {
    return { label: 'No date', tone: 'neutral', isOverdue: false };
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(dateValue);
  const dueUtc = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const diffDays = Math.round((dueUtc - todayUtc) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      label: overdueDays === 1 ? '1 day overdue' : `${overdueDays} days overdue`,
      tone: 'overdue',
      isOverdue: true,
    };
  }
  if (diffDays === 0) {
    return { label: 'Due today', tone: 'today', isOverdue: false };
  }
  if (diffDays === 1) {
    return { label: 'Due tomorrow', tone: 'soon', isOverdue: false };
  }
  if (diffDays <= 7) {
    return { label: `Due in ${diffDays} days`, tone: 'soon', isOverdue: false };
  }
  return { label: `Due in ${diffDays} days`, tone: 'upcoming', isOverdue: false };
};

const getInitials = (name) => {
  if (!name) return 'S';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
};

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-');

const parseDueDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed;
};

const clampProgress = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
};

module.exports = {
  escapeRegex,
  formatDate,
  formatDateInput,
  getDueMeta,
  getInitials,
  slugify,
  parseDueDate,
  clampProgress,
};
