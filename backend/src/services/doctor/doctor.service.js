import PDFDocument from 'pdfkit';
import XLSX from 'xlsx';
import { Appointment } from '../../models/Appointment.js';
import { MedicalDocument } from '../../models/MedicalDocument.js';
import { MedicalRecord } from '../../models/MedicalRecord.js';
import { Message } from '../../models/Message.js';
import { Treatment } from '../../models/Treatment.js';
import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';

export async function getDashboard(doctorId) {
  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999);
  const weekAgo = new Date(now - 7 * 86400000);
  const monthAgo = new Date(now - 30 * 86400000);

  const [patientCount, todayAppointments, weekCount, monthCount, pendingAppointments, urgentDocs] = await Promise.all([
    MedicalRecord.countDocuments({ doctor: doctorId }),
    Appointment.find({ doctor: doctorId, startsAt: { $gte: todayStart, $lte: todayEnd } })
      .populate('patient', 'firstName lastName')
      .sort({ startsAt: 1 }),
    Appointment.countDocuments({ doctor: doctorId, startsAt: { $gte: weekAgo }, status: 'done' }),
    Appointment.countDocuments({ doctor: doctorId, startsAt: { $gte: monthAgo }, status: 'done' }),
    Appointment.find({ doctor: doctorId, status: 'requested' })
      .populate('patient', 'firstName lastName')
      .sort({ startsAt: 1 })
      .limit(10),
    MedicalDocument.find({ riskLevel: 'urgent' })
      .populate('patient', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(10)
  ]);

  return {
    stats: {
      patientCount,
      todayAppointments: todayAppointments.length,
      weekConsultations: weekCount,
      monthConsultations: monthCount,
      pendingRequests: pendingAppointments.length,
      urgentAlerts: urgentDocs.length
    },
    todayAppointments,
    pendingAppointments,
    urgentDocs
  };
}

export async function listPatients(doctorId, status) {
  const filter = { doctor: doctorId };
  if (status) filter.status = status;
  const records = await MedicalRecord.find(filter)
    .populate('patient', 'firstName lastName email phone patientProfile')
    .sort({ updatedAt: -1 });
  return { patients: records };
}

export async function assignPatientToDoctor({ doctorUser, patientId, diagnosis, cancerType }) {
  const patient = await User.findOne({ _id: patientId, role: 'patient' });
  if (!patient) throw new ApiError(404, 'Patient introuvable');

  const record = await MedicalRecord.findOneAndUpdate(
    { patient: patient._id },
    {
      doctor: doctorUser._id,
      diagnosis,
      cancerType,
      $push: {
        timeline: {
          date: new Date(),
          type: 'doctor',
          title: 'Médecin traitant assigné',
          description: doctorUser.fullName
        }
      }
    },
    { upsert: true, new: true }
  );

  patient.patientProfile.treatingDoctor = doctorUser._id;
  await patient.save();
  return { record };
}

export async function unassignPatientFromDoctor({ doctorId, patientId }) {
  const record = await MedicalRecord.findOne({ patient: patientId, doctor: doctorId });
  if (!record) throw new ApiError(404, 'Relation médecin/patient introuvable');

  record.doctor = undefined;
  record.timeline.push({
    date: new Date(),
    type: 'doctor',
    title: 'Patient désassigné',
    description: `Désassigné par Dr. ${doctorId}`
  });
  await record.save();

  await User.findByIdAndUpdate(patientId, { $unset: { 'patientProfile.treatingDoctor': 1 } });
  return { message: 'Patient désassigné' };
}

export async function updatePatientRecord({ doctorUser, patientId, patch }) {
  const record = await MedicalRecord.findOneAndUpdate(
    { patient: patientId, doctor: doctorUser._id },
    {
      ...patch,
      $push: {
        timeline: {
          date: new Date(),
          type: 'update',
          title: 'Dossier mis à jour',
          description: `Par Dr. ${doctorUser.fullName}`
        }
      }
    },
    { new: true }
  ).populate('patient', 'firstName lastName email');

  if (!record) throw new ApiError(404, 'Dossier introuvable');
  return { record };
}

export async function addTimelineItem({ doctorId, patientId, item }) {
  const record = await MedicalRecord.findOne({ patient: patientId, doctor: doctorId });
  if (!record) throw new ApiError(404, 'Dossier introuvable');
  record.timeline.push({
    date: item.date ? new Date(item.date) : new Date(),
    type: item.type,
    title: item.title,
    description: item.description
  });
  await record.save();
  return { record };
}

export async function getPatientRecordBundle({ doctorId, patientId }) {
  const record = await MedicalRecord.findOne({ patient: patientId, doctor: doctorId })
    .populate('patient', 'firstName lastName email phone patientProfile');
  if (!record) throw new ApiError(404, 'Dossier introuvable');

  const [treatments, appointments] = await Promise.all([
    Treatment.find({ patient: patientId, doctor: doctorId }).sort({ createdAt: -1 }),
    Appointment.find({ patient: patientId, doctor: doctorId }).sort({ startsAt: -1 }).limit(20)
  ]);

  return { record, treatments, appointments };
}

export async function listAppointments({ doctorId, status }) {
  const filter = { doctor: doctorId };
  if (status) filter.status = status;
  const appointments = await Appointment.find(filter)
    .populate('patient', 'firstName lastName email')
    .sort({ startsAt: 1 });
  return { appointments };
}

export async function updateAppointmentStatus({ doctorId, id, status, notes }) {
  const appointment = await Appointment.findOneAndUpdate(
    { _id: id, doctor: doctorId },
    { status, ...(notes ? { notes } : {}) },
    { new: true }
  ).populate('patient', 'firstName lastName');
  if (!appointment) throw new ApiError(404, 'Rendez-vous introuvable');
  return { appointment };
}

export async function rescheduleAppointment({ doctorId, id, startsAt }) {
  const start = new Date(startsAt);
  const endsAt = new Date(start.getTime() + 30 * 60000);
  const appointment = await Appointment.findOneAndUpdate(
    { _id: id, doctor: doctorId },
    { startsAt: start, endsAt, status: 'confirmed' },
    { new: true }
  ).populate('patient', 'firstName lastName');
  if (!appointment) throw new ApiError(404, 'Rendez-vous introuvable');
  return { appointment };
}

export async function setAvailability({ doctorUser, availability }) {
  doctorUser.doctorProfile.availability = availability || [];
  await doctorUser.save();
  return { availability: doctorUser.doctorProfile.availability };
}

export async function listAlerts(doctorId) {
  const patientIds = (await MedicalRecord.find({ doctor: doctorId }).select('patient').lean()).map((r) => r.patient);
  const alerts = await MedicalDocument.find({ patient: { $in: patientIds }, riskLevel: { $in: ['urgent', 'warning'] } })
    .populate('patient', 'firstName lastName')
    .sort({ createdAt: -1 });
  return { alerts };
}

export async function updateAlertStatus({ doctorId, alertId, status }) {
  const doc = await MedicalDocument.findById(alertId);
  if (!doc) throw new ApiError(404, 'Alerte introuvable');
  const can = await MedicalRecord.findOne({ patient: doc.patient, doctor: doctorId }).select('_id').lean();
  if (!can) throw new ApiError(403, 'Accès refusé');

  doc.doctorAlertStatus = status;
  doc.doctorAlertHandledAt = status === 'handled' ? new Date() : null;
  doc.doctorAlertHandledBy = doctorId;
  await doc.save();
  return { alert: doc.toJSON() };
}

export async function listMessages(userId) {
  const messages = await Message.find({ $or: [{ sender: userId }, { receiver: userId }] })
    .populate('sender receiver', 'firstName lastName role')
    .sort({ createdAt: -1 })
    .limit(100);
  return { messages };
}

export async function exportPatientsXlsx(doctorId) {
  const records = await MedicalRecord.find({ doctor: doctorId })
    .populate('patient', 'firstName lastName email phone patientProfile')
    .lean();
  const rows = records.map((r) => ({
    Prénom: r.patient?.firstName,
    Nom: r.patient?.lastName,
    Email: r.patient?.email,
    Téléphone: r.patient?.phone,
    Statut: r.status,
    Cancer: r.cancerType || r.patient?.patientProfile?.cancerType,
    Créé: r.createdAt?.toISOString?.().slice(0, 10)
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Patients');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

export async function exportActivityPdfStream({ doctorUser, res }) {
  const now = new Date();
  const monthAgo = new Date(now - 30 * 86400000);
  const [patientCount, monthConsultations, records] = await Promise.all([
    MedicalRecord.countDocuments({ doctor: doctorUser._id }),
    Appointment.countDocuments({ doctor: doctorUser._id, startsAt: { $gte: monthAgo }, status: 'done' }),
    MedicalRecord.find({ doctor: doctorUser._id }).populate('patient', 'firstName lastName').lean()
  ]);

  const doc = new PDFDocument({ margin: 48 });
  doc.pipe(res);
  doc.fontSize(20).text('CancerCare — Rapport d\'activité mensuel', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`Médecin : Dr. ${doctorUser.firstName} ${doctorUser.lastName}`);
  doc.text(`Date : ${now.toLocaleDateString('fr-FR')}`);
  doc.moveDown();
  doc.fontSize(14).text('Statistiques');
  doc.fontSize(12).text(`Patients suivis : ${patientCount}`);
  doc.text(`Consultations ce mois : ${monthConsultations}`);
  doc.moveDown();
  doc.fontSize(14).text('Liste des patients');
  records.forEach((r) => doc.fontSize(11).text(`- ${r.patient?.firstName} ${r.patient?.lastName} (${r.status})`));
  doc.end();
}

export async function exportPatientRecordPdfStream({ doctorId, patientId, res }) {
  const record = await MedicalRecord.findOne({ patient: patientId, doctor: doctorId })
    .populate('patient', 'firstName lastName email phone patientProfile');
  if (!record) throw new ApiError(404, 'Dossier introuvable');
  const treatments = await Treatment.find({ patient: patientId, doctor: doctorId }).lean();

  const doc = new PDFDocument({ margin: 48 });
  doc.pipe(res);
  doc.fontSize(20).text('CancerCare — Dossier médical patient', { align: 'center' });
  doc.moveDown();
  doc
    .fontSize(12)
    .text(`Patient : ${record.patient.firstName} ${record.patient.lastName}`)
    .text(`Email : ${record.patient.email}`)
    .text(`Statut : ${record.status}`)
    .text(`Diagnostic : ${record.diagnosis || 'Non renseigné'}`)
    .text(`Type de cancer : ${record.cancerType || record.patient.patientProfile?.cancerType || 'Non renseigné'}`);
  doc.moveDown();
  doc.fontSize(14).text('Timeline médicale');
  (record.timeline || []).forEach((item) =>
    doc.fontSize(10).text(`${item.date?.toISOString?.().slice(0, 10) || ''} — ${item.title}: ${item.description || ''}`)
  );
  if (treatments.length) {
    doc.moveDown();
    doc.fontSize(14).text('Traitements');
    treatments.forEach((t) => doc.fontSize(10).text(`- ${t.name} ${t.dosage || ''} ${t.frequency || ''} (${t.status})`));
  }
  doc.end();
}

