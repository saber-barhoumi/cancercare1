import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function activateDoctors() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected!');

    const result = await mongoose.connection.collection('users').updateMany(
      { role: 'doctor', status: 'pending_admin' },
      { $set: { status: 'active' } }
    );

    console.log(`Successfully activated ${result.modifiedCount} doctor account(s).`);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

activateDoctors();
