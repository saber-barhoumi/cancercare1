import nodemailer from 'nodemailer';
import { env } from './env.js';

let transporter = null;

export function getMailer() {
  if (transporter) return transporter;
  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass || env.smtp.user.includes('your_')) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: { user: env.smtp.user, pass: env.smtp.pass }
  });
  return transporter;
}

export async function sendEmail({ to, subject, html }) {
  const mailer = getMailer();
  if (!mailer) return { skipped: true };
  try {
    return await mailer.sendMail({ from: env.smtp.from, to, subject, html });
  } catch (error) {
    console.error('Error sending email:', error.message);
    return { skipped: true, error: error.message };
  }
}

