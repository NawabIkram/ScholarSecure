import { json, Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import Application from '../models/Application.js';
import Counter from '../models/Counter.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { parseDocument } from '../documents.js';
import { getScholarshipDate, isScholarshipOpen, SCHOLARSHIPS, SCHOLARSHIP_CLOSED_MESSAGE } from '../scholarships.js';

const router = Router();
router.use(authenticate, authorize('student', 'officer'));

const fields = Application.schema.paths;
const createValidation = [
  body('scholarship').isString().bail().isIn(fields.scholarship.enumValues)
    .withMessage('Please select a valid scholarship.'),
  body('studyLevel').isString().bail().isIn(fields.studyLevel.enumValues)
    .withMessage('Please select a valid study level.'),
  body('cgpa').isString().bail().trim().matches(/^(?:[0-3](?:\.\d{1,2})?|4(?:\.0{1,2})?)$/)
    .withMessage('Enter a CGPA between 0.00 and 4.00 with up to two decimal places.'),
  body('statement').isString().bail().trim().isLength({ min: 20, max: 500 })
    .withMessage('Personal statement must be between 20 and 500 characters.'),
];
const reference = param('appId').matches(/^APP-\d{1,16}$/).withMessage('Invalid application reference.');
const parseSmallBody = json({ limit: '32kb' });
const reviewStatuses = ['Verified', 'Document rejected'];

function validate(req, res, next) {
  const error = validationResult(req).array()[0];
  if (error) return res.status(400).json({ message: typeof error.msg === 'string' && error.msg !== 'Invalid value' ? error.msg : 'Check the submitted fields.' });
  next();
}

function visibleRecords(user) {
  return user.role === 'student' ? { studentId: user.id } : {};
}

function serialize(application, role) {
  const { appId, studentName, scholarship, studyLevel, cgpa, statement, status, documentStatus, createdAt } = application;
  const result = {
    appId, studentName, scholarship, studyLevel, cgpa, statement, status, documentStatus, createdAt,
    documentName: application.document?.name || null,
  };
  if (role === 'officer') {
    return { ...result, phone: application.phone, cnic: application.cnic, internalNote: application.internalNote };
  }
  return {
    ...result,
    phone: application.phone && application.phone !== 'Not provided'
      ? `${application.phone.slice(0, 4)}-***-${application.phone.slice(-4)}` : 'Not provided',
    cnic: application.cnic && application.cnic !== 'Not provided'
      ? `${application.cnic.slice(0, 5)}-*******` : 'Not provided',
  };
}

const notFound = (res) => res.status(404).json({ message: 'Application or document not found.' });

router.post('/', authorize('student'), json({ limit: '7mb' }), createValidation, validate, async (req, res, next) => {
  const { scholarship, studyLevel, cgpa, statement } = req.body;
  const offering = SCHOLARSHIPS.find(({ title }) => title === scholarship);
  if (!isScholarshipOpen(offering, getScholarshipDate())) {
    return res.status(409).json({ code: 'SCHOLARSHIP_CLOSED', message: SCHOLARSHIP_CLOSED_MESSAGE });
  }

  let document;
  if (req.body.document !== undefined) {
    try {
      document = parseDocument(req.body.document);
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
  }

  try {
    const counter = await Counter.findByIdAndUpdate('applications', { $inc: { value: 1 } }, { new: true });
    const application = await Application.create({
      appId: `APP-${counter.value}`,
      studentId: req.user.id,
      studentName: req.user.name,
      scholarship, studyLevel, cgpa: Number(cgpa).toFixed(2), statement, document,
      documentStatus: document ? 'Awaiting verification' : 'No document submitted',
    });
    res.status(201).json({
      message: `${application.appId} submitted successfully.`,
      application: serialize(application, req.user.role),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const applications = await Application.find(visibleRecords(req.user)).sort({ createdAt: -1 }).lean();
    res.json(applications.map((application) => serialize(application, req.user.role)));
  } catch (error) {
    next(error);
  }
});

router.get('/:appId', reference, validate, async (req, res, next) => {
  try {
    const application = await Application.findOne({ appId: req.params.appId, ...visibleRecords(req.user) }).lean();
    if (!application) return notFound(res);
    res.json(serialize(application, req.user.role));
  } catch (error) {
    next(error);
  }
});

router.get('/:appId/document', reference, validate, async (req, res, next) => {
  try {
    const application = await Application.findOne({ appId: req.params.appId, ...visibleRecords(req.user) })
      .select('document.name +document.data');
    if (!application?.document?.data) return notFound(res);
    res.attachment(application.document.name).type('application/octet-stream').send(application.document.data);
  } catch (error) {
    next(error);
  }
});

router.patch('/:appId/status', authorize('officer'), reference, parseSmallBody, [
  body('status').isString().bail().isIn(fields.status.enumValues).withMessage('Invalid status value.'),
], validate, async (req, res, next) => {
  try {
    const { appId } = req.params;
    const { status } = req.body;
    const application = await Application.findOneAndUpdate({ appId }, { status }, { new: true, runValidators: true });
    if (!application) return notFound(res);
    res.json({ message: `${appId} marked as ${status}.`, application: serialize(application, req.user.role) });
  } catch (error) {
    next(error);
  }
});

router.patch('/:appId/document', authorize('officer'), reference, parseSmallBody, [
  body('documentStatus').isString().bail().isIn(reviewStatuses).withMessage('Invalid document review status.'),
], validate, async (req, res, next) => {
  try {
    const { appId } = req.params;
    const { documentStatus } = req.body;
    const application = await Application.findOneAndUpdate(
      { appId, 'document.name': { $exists: true } }, { documentStatus }, { new: true, runValidators: true },
    );
    if (!application) return notFound(res);
    res.json({ message: `${appId} document marked as ${documentStatus.toLowerCase()}.`, application: serialize(application, req.user.role) });
  } catch (error) {
    next(error);
  }
});

export default router;
