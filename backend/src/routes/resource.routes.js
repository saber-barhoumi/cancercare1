import express from 'express';
import { z } from 'zod';
import { authorize, protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { Resource } from '../models/Resource.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/', asyncHandler(async (req, res) => {
  const filter = { published: true };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.q) filter.$text = { $search: req.query.q };
  const resources = await Resource.find(filter).sort({ createdAt: -1 }).limit(50);
  res.json({ resources });
}));

router.post(
  '/',
  protect,
  authorize('admin'),
  validate(
    z.object({
      body: z.object({
        title: z.string().min(3),
        category: z.enum(['prevention', 'treatment', 'nutrition', 'psychology']),
        type: z.enum(['article', 'video']).default('article'),
        summary: z.string().optional(),
        content: z.string().optional(),
        url: z.string().optional()
      })
    })
  ),
  asyncHandler(async (req, res) => {
    const resource = await Resource.create({ ...req.validated.body, createdBy: req.user._id });
    res.status(201).json({ resource });
  })
);

router.patch('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const resource = await Resource.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ resource });
}));

router.delete('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  await Resource.findByIdAndUpdate(req.params.id, { published: false });
  res.json({ message: 'Ressource masquée' });
}));

export default router;

