import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../config/env.js';
import { protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';

const upload = multer({ dest: env.uploadDir, limits: { fileSize: env.maxUploadMb * 1024 * 1024 } });
const router = express.Router();

router.get('/conversations', protect, asyncHandler(async (req, res) => {
  const messages = await Message.find({ $or: [{ sender: req.user._id }, { receiver: req.user._id }] })
    .populate('sender receiver', 'firstName lastName role')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ messages });
}));

router.post(
  '/',
  protect,
  upload.array('attachments', 4),
  validate(z.object({ body: z.object({ receiverId: z.string(), body: z.string().min(1) }) })),
  asyncHandler(async (req, res) => {
    const receiver = await User.findById(req.validated.body.receiverId);
    if (!receiver) throw new ApiError(404, 'Destinataire introuvable');
    const message = await Message.create({
      sender: req.user._id,
      receiver: receiver._id,
      body: req.validated.body.body,
      attachments: (req.files || []).map((file) => ({
        fileUrl: `/${env.uploadDir}/${file.filename}`,
        mimeType: file.mimetype,
        originalName: file.originalname
      }))
    });
    await message.populate('sender receiver', 'firstName lastName role');
    
    await createNotification({
      user: receiver._id,
      title: 'Nouveau message CancerCare',
      body: `${req.user.firstName} ${req.user.lastName} vous a envoyé un message.`,
      channels: ['in_app', 'email'],
      data: { messageId: String(message._id) }
    });
    res.status(201).json({ message });
  })
);

router.patch('/:id/read', protect, asyncHandler(async (req, res) => {
  const message = await Message.findOneAndUpdate({ _id: req.params.id, receiver: req.user._id }, { readAt: new Date() }, { new: true });
  res.json({ message });
}));

export default router;

