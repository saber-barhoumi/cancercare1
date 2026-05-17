import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    category: { type: String, enum: ['prevention', 'treatment', 'nutrition', 'psychology'], required: true },
    type: { type: String, enum: ['article', 'video'], default: 'article' },
    summary: String,
    content: String,
    url: String,
    coverUrl: String,
    views: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

resourceSchema.index({ title: 'text', summary: 'text', content: 'text' });

export const Resource = mongoose.model('Resource', resourceSchema);

