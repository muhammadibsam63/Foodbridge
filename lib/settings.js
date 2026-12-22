import Setting from '../models/Setting.js';
import { connectDB } from './mongodb.js';

export const SETTINGS_KEY = 'platform';

export const DEFAULT_SETTINGS = {
  contactEmail: process.env.CONTACT_EMAIL || 'hello@foodbridge.pk',
  contactPhone: '+92 21 3456 7890',
  supportHours: 'Monday to Saturday, 9:00 AM – 6:00 PM (PKT)',
  officeAddress: 'Shahrah-e-Faisal, Karachi, Pakistan',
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
