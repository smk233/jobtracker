import Job from '../models/Job.js';

export async function getAnalytics(req, res, next) {
  try {
    const since = new Date();
    since.setDate(1);
    since.setMonth(since.getMonth() - 5);
    const [byStatus, monthly] = await Promise.all([
      Job.aggregate([{ $match: { owner: req.user._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Job.aggregate([
        { $match: { owner: req.user._id, createdAt: { $gte: since } } },
        { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ])
    ]);
    const total = byStatus.reduce((sum, row) => sum + row.count, 0);
    const counts = Object.fromEntries(byStatus.map(({ _id, count }) => [_id, count]));
    const monthRows = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - offset);
      const year = date.getFullYear(); const month = date.getMonth() + 1;
      const row = monthly.find((entry) => entry._id.year === year && entry._id.month === month);
      monthRows.push({ month: `${year}-${String(month).padStart(2, '0')}`, count: row?.count || 0 });
    }
    const interviews = (counts.Interview || 0) + (counts.Offer || 0) + (counts.Selected || 0);
    return res.json({ total, byStatus: counts, monthlyActivity: monthRows, conversion: { interviewRate: total ? Math.round(interviews * 100 / total) : 0, selectedRate: total ? Math.round((counts.Selected || 0) * 100 / total) : 0 } });
  } catch (error) { next(error); }
}
