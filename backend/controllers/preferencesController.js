import Preferences from '../models/Preferences.js';

const fields = ['theme', 'weekStartsOn', 'dateFormat', 'emailReminders'];
const pickFields = (body) => Object.fromEntries(fields.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));

export async function getPreferences(req, res, next) {
  try {
    const preferences = await Preferences.findOneAndUpdate({ owner: req.user._id }, { $setOnInsert: { owner: req.user._id } }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
    return res.json(preferences);
  } catch (error) { next(error); }
}

export async function updatePreferences(req, res, next) {
  try {
    const preferences = await Preferences.findOneAndUpdate({ owner: req.user._id }, { $set: pickFields(req.body ?? {}), $setOnInsert: { owner: req.user._id } }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
    return res.json(preferences);
  } catch (error) { next(error); }
}
