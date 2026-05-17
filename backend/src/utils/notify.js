import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { sendEmail } from '../config/mailer.js';
import { sendPushNotification } from '../config/firebase.js';

export async function createNotification({ user, title, body, type = 'in_app', channels = ['in_app'], data = {} }) {
  const notification = await Notification.create({ user, title, body, type, channels, data });
  
  if (channels.includes('email')) {
    let email = data.email;
    if (!email) {
      const u = await User.findById(user).select('email').lean();
      email = u?.email;
    }
    if (email) {
      await sendEmail({ to: email, subject: title, html: `<p>${body}</p>` }).catch(err => console.error('Email send error:', err));
    }
  }
  
  if (channels.includes('push') && data.fcmToken) {
    await sendPushNotification(data.fcmToken, { notification: { title, body }, data });
  }
  
  return notification;
}

