import Setting from '../models/Setting.js';
import { connectDB } from './mongodb.js';

export const SETTINGS_KEY = 'platform';

export const DEFAULT_SETTINGS = {
  contactEmail: process.env.CONTACT_EMAIL || 'muhammadibsam63@gmail.com',
  contactPhone: process.env.CONTACT_PHONE || '',
  supportHours: process.env.CONTACT_SUPPORT_HOURS || '',
  officeAddress: process.env.CONTACT_OFFICE_ADDRESS || '',
  announcement: '',
};

export async function getSettings() {
  try {
    await connectDB();
    const doc = await Setting.findOne({ key: SETTINGS_KEY }).lean();
    return { ...DEFAULT_SETTINGS, ...(doc?.value || {}) };
  } catch (error) {
    console.error('[settings] Falling back to defaults:', error.message);
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(value) {
  await connectDB();
  await Setting.findOneAndUpdate(
    { key: SETTINGS_KEY },
    { $set: { value } },
    { upsert: true, new: true, runValidators: true }
  );
  return { ...DEFAULT_SETTINGS, ...value };
}

export async function getSettingValue(key, fallback = null) {
  await connectDB();
  const doc = await Setting.findOne({ key }).lean();
  return doc ? doc.value : fallback;
}

export async function setSettingValue(key, value) {
  await connectDB();
  await Setting.findOneAndUpdate({ key }, { $set: { value } }, { upsert: true, new: true });
  return value;
}
