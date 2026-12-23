import { connectDB } from '@/lib/mongodb';
import VolunteerProfile from '@/models/VolunteerProfile';
import VolunteerAssignment from '@/models/VolunteerAssignment';
import User from '@/models/User';
import { requireUser, ok, handleError, escapeRegex } from '@/lib/api';
import { shapeVolunteer } from '@/lib/volunteer';

export const dynamic = 'force-dynamic';

// Approved, active volunteers a welfare organization can assign. Each item's
// `id` is the volunteer user id, ready to send as volunteerId to
// POST /api/welfare/assignments. Phone/email are not exposed in this list;
// contact details are shared only inside a live assignment.
export async function GET(req) {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const area = (searchParams.get('area') || '').trim().slice(0, 80);
    const q = (searchParams.get('q') || '').trim().slice(0, 80);

    const query = { status: 'approved' };
    if (area) query.area = area;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      const matchingUsers = await User.find({ role: 'volunteer', name: rx }).select('_id').lean();
      query.$or = [{ area: rx }, { vehicleType: rx }, { user: { $in: matchingUsers.map((u) => u._id) } }];
    }

    const profiles = await VolunteerProfile.find(query).sort({ area: 1, createdAt: -1 }).limit(100).lean();
    const userIds = profiles.map((p) => p.user);
    const [users, deliveredRows, activeRows] = await Promise.all([
      User.find({ _id: { $in: userIds }, role: 'volunteer', status: 'active' }).select('name status').lean(),
      VolunteerAssignment.aggregate([
        { $match: { volunteer: { $in: userIds }, status: 'delivered' } },
        { $group: { _id: '$volunteer', count: { $sum: 1 } } },
      ]),
      VolunteerAssignment.aggregate([
        {
          $match: {
            volunteer: { $in: userIds },
            status: { $in: ['assigned', 'accepted', 'on_the_way', 'arrived', 'collected'] },
          },
        },
        { $group: { _id: '$volunteer', count: { $sum: 1 } } },
      ]),
    ]);
    const userMap = new Map(users.map((u) => [String(u._id), u]));
    const deliveredMap = new Map(deliveredRows.map((r) => [String(r._id), r.count]));
    const activeMap = new Map(activeRows.map((r) => [String(r._id), r.count]));

    const volunteers = profiles
      .filter((p) => userMap.has(String(p.user)))
      .map((p) => {
        const shaped = shapeVolunteer(p, userMap.get(String(p.user)), {
          completedTasks: deliveredMap.get(String(p.user)) || 0,
          activeTasks: activeMap.get(String(p.user)) || 0,
        });
        // List view: no private contact details before an assignment exists.
        delete shaped.email;
        delete shaped.phone;
        return shaped;
      });

    return ok({ volunteers });
  } catch (error) {
    return handleError(error);
  }
}
