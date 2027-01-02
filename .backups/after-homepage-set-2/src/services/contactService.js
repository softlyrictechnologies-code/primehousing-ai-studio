import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { formatFirebaseError } from './firebaseUtils';
import { validateEmail, validateIndianMobile, validateTextLength } from '../utils/validation';
import { buildSubmissionFingerprint, runWithSubmissionIdempotency } from '../utils/submissionIdempotency';

const CONTACT_MESSAGES_COLLECTION = 'contactMessages';

export async function createContactMessage({
  name,
  email = '',
  phone,
  subject = 'General Contact Enquiry',
  message,
  source = 'contact-page',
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
  const messageCheck = validateTextLength(message, 'your message', { required: true, min: 1, max: 2000 });
  if (!messageCheck.valid) {
    throw new Error('Please enter your message.');
  }

  const cleanName = nameCheck.normalized;
  const cleanPhone = phoneCheck.normalized;
  const cleanEmail = emailCheck.normalized || '';
  const cleanMessage = messageCheck.normalized;
  const cleanSubject = String(subject || 'General Contact Enquiry').trim().slice(0, 200);

  const fingerprint = buildSubmissionFingerprint('contactMessage', {
    name: cleanName,
    phone: cleanPhone,
    email: cleanEmail,
    subject: cleanSubject,
    message: cleanMessage,
  });

  try {
    const payload = {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'new',
      source: String(source || 'contact-page').trim().slice(0, 80),
      createdAt: serverTimestamp(),
    };
    return await runWithSubmissionIdempotency(fingerprint, async () => {
      const docRef = await addDoc(collection(db, CONTACT_MESSAGES_COLLECTION), payload);
      return {
        id: docRef.id,
        enquiryRef: docRef.id.slice(0, 10).toUpperCase(),
      };
    });
  } catch (error) {
    throw formatFirebaseError(error, 'createContactMessage', CONTACT_MESSAGES_COLLECTION);
  }
}
