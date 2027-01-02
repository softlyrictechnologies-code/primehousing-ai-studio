import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { formatFirebaseError } from './firebaseUtils';
import { validateEmail, validateIndianMobile, validateTextLength } from '../utils/validation';
import { buildSubmissionFingerprint, runWithSubmissionIdempotency } from '../utils/submissionIdempotency';

const INQUIRIES_COLLECTION = 'inquiries';

export async function createInquiry({
  name,
  phone,
  email = '',
  address = '',
  message,
  propertyId = '',
  propertyTitle = '',
  projectId = '',
  projectName = '',
  projectSlug = '',
  enquiryCategory = '',
  source = 'website',
}) {
  const nameCheck = validateTextLength(name, 'your full name', { required: true, min: 1, max: 120 });
  if (!nameCheck.valid) {
    throw new Error('Please enter your full name.');
  }
  const phoneCheck = validateIndianMobile(phone, { required: true });
  if (!phoneCheck.valid || !phoneCheck.normalized) {
    throw new Error(phoneCheck.error || 'Please provide a valid 10-digit mobile number.');
  }
  const emailCheck = validateEmail(email, { required: false });
  if (!emailCheck.valid) {
    throw new Error('Please provide a valid email address or leave blank.');
  }
  const messageCheck = validateTextLength(message, 'an enquiry message', { required: true, min: 1, max: 2000 });
  if (!messageCheck.valid) {
    throw new Error('Please enter an enquiry message.');
  }

  const cleanName = nameCheck.normalized;
  const cleanPhone = phoneCheck.normalized;
  const cleanEmail = emailCheck.normalized || '';
  const cleanMessage = messageCheck.normalized;

  try {
    const cleanProjectName = String(projectName || '').trim().slice(0, 200);
    const cleanProjectId = String(projectId || '').trim().slice(0, 120);
    const cleanProjectSlug = String(projectSlug || '').trim().slice(0, 160);
    const cleanPropertyId = String(propertyId || '').trim().slice(0, 120);
    const cleanPropertyTitle = String(propertyTitle || cleanProjectName || '').trim().slice(0, 200);
    const cleanAddress = String(address || '').trim().slice(0, 300);
    const cleanSource = String(source || 'website').trim().slice(0, 80);
    const cleanCategory = String(enquiryCategory || '').trim().slice(0, 120);

    const fingerprint = buildSubmissionFingerprint('inquiry', {
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      target: cleanProjectId || cleanPropertyId || cleanProjectSlug || cleanPropertyTitle,
      category: cleanCategory,
      message: cleanMessage,
    });

    const payload = {
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      address: cleanAddress,
      message: cleanMessage,
      propertyId: cleanPropertyId,
      propertyTitle: cleanPropertyTitle,
      projectId: cleanProjectId,
      projectName: cleanProjectName,
      projectSlug: cleanProjectSlug,
      enquiryCategory: cleanCategory || (cleanSource === 'project-detail' ? 'General Enquiry' : ''),
      source: cleanSource,
      status: 'new',
      createdAt: serverTimestamp(),
    };

    return await runWithSubmissionIdempotency(fingerprint, async () => {
      try {
        // Public CREATE only: never read document before or after writing
        const docRef = await addDoc(collection(db, INQUIRIES_COLLECTION), payload);
        return {
          id: docRef.id,
          enquiryRef: docRef.id.slice(0, 10).toUpperCase(),
        };
      } catch (primaryError) {
        const code = primaryError?.code || '';
        const msg = String(primaryError?.message || '').toLowerCase();
        const isPermissionDenied = code === 'permission-denied' || msg.includes('insufficient permissions');
        const hasProjectFields = Boolean(
          cleanProjectId || cleanProjectName || cleanProjectSlug || cleanCategory || cleanSource === 'project-detail'
        );

        if (!isPermissionDenied || !hasProjectFields) {
          throw primaryError;
        }

        // Compatibility fallback if live Firestore rules only allow the 10-key legacy inquiries schema
        const projectPrefix = cleanProjectName
          ? `[${cleanProjectName}${cleanCategory ? ` — ${cleanCategory}` : ''}] `
          : '';
        const fallbackMessage = cleanMessage.includes(cleanProjectName)
          ? cleanMessage
          : `${projectPrefix}${cleanMessage}`.trim().slice(0, 2000);

        const legacyPayload = {
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          address: cleanAddress,
          message: fallbackMessage,
          propertyId: cleanPropertyId || cleanProjectId || cleanProjectSlug || 'project-inquiry',
          propertyTitle: cleanPropertyTitle || cleanProjectName || 'Project Enquiry',
          source: 'property-detail',
          status: 'new',
          createdAt: serverTimestamp(),
        };

        const fallbackRef = await addDoc(collection(db, INQUIRIES_COLLECTION), legacyPayload);
        return {
          id: fallbackRef.id,
          enquiryRef: fallbackRef.id.slice(0, 10).toUpperCase(),
        };
      }
    });
  } catch (error) {
    throw formatFirebaseError(error, 'createInquiry', INQUIRIES_COLLECTION);
  }
}
