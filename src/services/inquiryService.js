import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { formatFirebaseError } from './firebaseUtils';
import { validateEmail, validateIndianMobile, validateTextLength } from '../utils/validation';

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
    const cleanSource = String(source || 'website').trim().slice(0, 80);
    const cleanCategory = String(enquiryCategory || '').trim().slice(0, 120);

    const payload = {
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      address: String(address || '').trim().slice(0, 300),
      message: cleanMessage,
      propertyId: String(propertyId || '').trim().slice(0, 120),
      propertyTitle: String(propertyTitle || cleanProjectName || '').trim().slice(0, 200),
      projectId: cleanProjectId,
      projectName: cleanProjectName,
      projectSlug: String(projectSlug || '').trim().slice(0, 160),
      enquiryCategory: cleanCategory || (cleanSource === 'project-detail' ? 'General Enquiry' : ''),
      source: cleanSource,
      status: 'new',
      createdAt: serverTimestamp(),
    };

    // Public CREATE only: never read document before or after writing
    const docRef = await addDoc(collection(db, INQUIRIES_COLLECTION), payload);
    return {
      id: docRef.id,
      enquiryRef: docRef.id.slice(0, 10).toUpperCase(),
    };
  } catch (error) {
    throw formatFirebaseError(error, 'createInquiry', INQUIRIES_COLLECTION);
  }
}
