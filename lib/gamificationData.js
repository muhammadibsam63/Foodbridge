import Donation from '../models/Donation.js';
import DonationRequest from '../models/DonationRequest.js';
import Distribution from '../models/Distribution.js';
import VolunteerAssignment from '../models/VolunteerAssignment.js';
import User from '../models/User.js';
import { mealsEstimate } from '../services/analyticsService.js';
import { summarize } from './gamification.js';

// Real-data aggregates per role. Names only on leaderboards (no emails).
export async function donorStats(userId) {
  const rows = await Donation.aggregate([
    { $match: { donor: userId, status: 'completed' } },
    { $group: { _id: '$quantityUnit', completed: { $sum: 1 }, quantity: { $sum: '$quantity' } } },
  ]);
  const completed = rows.reduce((s, r) => s + r.completed, 0);
  const meals = rows.reduce((s, r) => s + mealsEstimate(r.quantity, r._id), 0);
  return { completed, mealsEstimate: Math.round(meals) };
}

export async function welfareStats(userId) {
  const [completed, distributions] = await Promise.all([
    DonationRequest.countDocuments({ organization: userId, status: 'completed' }),
    Distribution.aggregate([
      { $match: { organization: userId } },
      { $group: { _id: null, beneficiaries: { $sum: '$beneficiaries' }, events: { $sum: 1 } } },
    ]),
  ]);
  return {
    completed,
    beneficiaries: distributions[0]?.beneficiaries || 0,
    distributionEvents: distributions[0]?.events || 0,
  };
}

export async function volunteerStats(userId) {
  const completed = await VolunteerAssignment.countDocuments({ volunteer: userId, status: 'delivered' });
  return { completed };
}

export async function statsForUser(user) {
  const mongoose = (await import('mongoose')).default;
  const id = new mongoose.Types.ObjectId(user.id || user._id);
  if (user.role === 'donor') return donorStats(id);
  if (user.role === 'welfare') return welfareStats(id);
  if (user.role === 'volunteer') return volunteerStats(id);
  return { completed: 0 };
}

export async function summaryForUser(user) {
  const stats = await statsForUser(user);
  return { ...summarize(user.role, stats), stats };
}

async function namesFor(ids) {
  const users = await User.find({ _id: { $in: ids } }).select('name role').lean();
  return new Map(users.map((u) => [String(u._id), u]));
}

export async function leaderboard(limit = 10) {
  const [donors, orgs, volunteers] = await Promise.all([
    Donation.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: { donor: '$donor', unit: '$quantityUnit' }, completed: { $sum: 1 }, quantity: { $sum: '$quantity' } } },
    ]).then((rows) => {
      const byDonor = new Map();
      for (const r of rows) {
        const key = String(r._id.donor);
        const entry = byDonor.get(key) || { _id: r._id.donor, completed: 0, mealsEstimate: 0 };
        entry.completed += r.completed;
        entry.mealsEstimate += mealsEstimate(r.quantity, r._id.unit);
        byDonor.set(key, entry);
      }
      return [...byDonor.values()].sort((a, b) => b.completed - a.completed).slice(0, limit);
    }),
    DonationRequest.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: '$organization', completed: { $sum: 1 } } },
      { $sort: { completed: -1 } },
      { $limit: limit },
    ]),
    VolunteerAssignment.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: '$volunteer', completed: { $sum: 1 } } },
      { $sort: { completed: -1 } },
      { $limit: limit },
    ]),
  ]);
  const names = await namesFor([...donors, ...orgs, ...volunteers].map((r) => r._id));
  const shape = (rows, role) =>
    rows.map((r, i) => ({
      rank: i + 1,
      userId: String(r._id),
      name: names.get(String(r._id))?.name || 'FoodBridge member',
      role,
      completed: r.completed,
      points: summarize(role, { completed: r.completed, mealsEstimate: r.mealsEstimate || 0 }).points,
      level: summarize(role, { completed: r.completed }).level,
    }));
  return {
    donors: shape(donors, 'donor'),
    organizations: shape(orgs, 'welfare'),
    volunteers: shape(volunteers, 'volunteer'),
    note: 'Ranked by verified completed activity only.',
  };
}
