import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({ _id: String, seq: Number });
export const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

// Atomic: two checkouts at the same moment can never get the same number.
export async function nextOrderNumber() {
  const doc = await Counter.findOneAndUpdate(
    { _id: 'order' },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return 1000 + doc.seq;
}
