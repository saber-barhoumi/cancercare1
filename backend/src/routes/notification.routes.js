import express from 'express';
import { protect } from '../middlewares/auth.js';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/', protect, asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  const unread = await Notification.countDocuments({ user: req.user._id, readAt: null });
  res.json({ notifications, unread });
}));

router.get('/unread-count', protect, asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({ user: req.user._id, readAt: null });
  res.json({ count });
}));

router.patch('/read-all', protect, asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ message: 'All marked as read' });
}));

router.patch('/:id/read', protect, asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { readAt: new Date() },
    { new: true }
  );
  if (!notification) throw new ApiError(404, 'Notification introuvable');
  res.json({ notification });
}));

router.delete('/:id', protect, asyncHandler(async (req, res) => {
  await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  res.json({ message: 'Notification deleted' });
}));

router.post('/fcm-token', protect, asyncHandler(async (req, res) => {
  if (req.body.token && !req.user.fcmTokens.includes(req.body.token)) {
    req.user.fcmTokens.push(req.body.token);
    await req.user.save();
  }
  res.json({ fcmTokens: req.user.fcmTokens });
}));

export default router;

