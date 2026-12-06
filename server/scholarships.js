export const SCHOLARSHIPS = [
  { title: 'HEC Need-Based Scholarship', category: 'Need-based', deadline: '2026-10-18' },
  { title: 'Punjab Educational Endowment Fund', category: 'Merit + Need', deadline: '2026-11-02' },
  { title: 'Digital Skills Access Scholarship', category: 'Skills development', deadline: '2026-12-10' },
  { title: 'University Merit Support Grant', category: 'Merit', deadline: '2026-11-15' },
];

const calendarDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit',
});
const deadlineDisplay = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', year: 'numeric', month: 'short', day: '2-digit',
});

export function getScholarshipDate(now = new Date()) {
  const parts = Object.fromEntries(calendarDate.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function isScholarshipOpen(scholarship, date = getScholarshipDate()) {
  return date <= scholarship.deadline;
}

export function formatScholarshipDeadline(deadline) {
  return deadlineDisplay.format(new Date(`${deadline}T00:00:00Z`));
}

export const SCHOLARSHIP_CLOSED_MESSAGE = 'This scholarship has closed. Choose an open scholarship to submit your application.';
