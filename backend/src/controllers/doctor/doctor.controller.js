import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as doctorService from '../../services/doctor/doctor.service.js';

export const getDashboard = asyncHandler(async (req, res) => {
  res.json(await doctorService.getDashboard(req.user._id));
});

export const listPatients = asyncHandler(async (req, res) => {
  res.json(await doctorService.listPatients(req.user._id, req.query.status));
});

export const assignPatient = asyncHandler(async (req, res) => {
  const { patientId, diagnosis, cancerType } = req.validated.body;
  res.status(201).json(await doctorService.assignPatientToDoctor({ doctorUser: req.user, patientId, diagnosis, cancerType }));
});

export const unassignPatient = asyncHandler(async (req, res) => {
  res.json(await doctorService.unassignPatientFromDoctor({ doctorId: req.user._id, patientId: req.params.patientId }));
});

export const updateRecord = asyncHandler(async (req, res) => {
  res.json(await doctorService.updatePatientRecord({ doctorUser: req.user, patientId: req.params.patientId, patch: req.validated.body }));
});

export const addTimeline = asyncHandler(async (req, res) => {
  res.status(201).json(await doctorService.addTimelineItem({ doctorId: req.user._id, patientId: req.params.patientId, item: req.validated.body }));
});

export const getPatientRecord = asyncHandler(async (req, res) => {
  res.json(await doctorService.getPatientRecordBundle({ doctorId: req.user._id, patientId: req.params.patientId }));
});

export const listAppointments = asyncHandler(async (req, res) => {
  res.json(await doctorService.listAppointments({ doctorId: req.user._id, status: req.query.status }));
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const allowed = ['confirmed', 'refused', 'done', 'cancelled'];
  if (!allowed.includes(req.body.status)) throw new ApiError(422, 'Statut invalide');
  res.json(await doctorService.updateAppointmentStatus({ doctorId: req.user._id, id: req.params.id, status: req.body.status, notes: req.body.notes }));
});

export const rescheduleAppointment = asyncHandler(async (req, res) => {
  res.json(await doctorService.rescheduleAppointment({ doctorId: req.user._id, id: req.params.id, startsAt: req.validated.body.startsAt }));
});

export const updateAvailability = asyncHandler(async (req, res) => {
  res.json(await doctorService.setAvailability({ doctorUser: req.user, availability: req.body.availability || [] }));
});

export const listAlerts = asyncHandler(async (req, res) => {
  res.json(await doctorService.listAlerts(req.user._id));
});

export const updateAlertStatus = asyncHandler(async (req, res) => {
  const allowed = ['in_progress', 'handled'];
  if (!allowed.includes(req.body.status)) throw new ApiError(422, 'Statut invalide');
  res.json(await doctorService.updateAlertStatus({ doctorId: req.user._id, alertId: req.params.id, status: req.body.status }));
});

export const listMessages = asyncHandler(async (req, res) => {
  res.json(await doctorService.listMessages(req.user._id));
});

export const exportPatientsXlsx = asyncHandler(async (req, res) => {
  const buf = await doctorService.exportPatientsXlsx(req.user._id);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="patients.xlsx"');
  res.send(buf);
});

export const exportActivityPdf = asyncHandler(async (req, res) => {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="rapport-activite.pdf"');
  await doctorService.exportActivityPdfStream({ doctorUser: req.user, res });
});

export const exportPatientRecordPdf = asyncHandler(async (req, res) => {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="dossier-patient.pdf"');
  await doctorService.exportPatientRecordPdfStream({ doctorId: req.user._id, patientId: req.params.id, res });
});

