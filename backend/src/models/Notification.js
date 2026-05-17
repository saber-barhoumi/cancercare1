import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    type: { type: String, default: 'in_app' },
    channels: [{ type: String, enum: ['in_app', 'email', 'push'], default: 'in_app' }],
    data: mongoose.Schema.Types.Mixed,
    readAt: Date
  },
  { timestamps: true }
);

export const Notification = mongoose.model('Notification', notificationSchema);

