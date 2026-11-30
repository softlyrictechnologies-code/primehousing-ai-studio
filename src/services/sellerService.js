import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { formatFirebaseError } from './firebaseUtils';
import { deleteStorageFile, uploadSellerSubmissionImage } from './storageService';
import { sanitizeSafeUrl } from '../utils/urlSecurity';
import { buildSubmissionFingerprint, runWithSubmissionIdempotency } from '../utils/submissionIdempotency';
import {
  validateEmail,
  validateIndianMobile,
  validatePositiveNumber,
  validateTextLength,
} from '../utils/validation';

const SELLER_SUBMISSIONS_COLLECTION = 'sellerSubmissions';

function toAreaSqFt(area, areaUnit) {
  const numeric = Number(area) || 0;
  if (areaUnit === 'Acres') return Math.round(numeric * 43560);
  if (areaUnit === 'Hectares') return Math.round(numeric * 107639);
  if (areaUnit === 'Perches') return Math.round(numeric * 272.25);
  return numeric;
}

export async function createSellerSubmission(input, imageFiles = [], onProgress = () => {}) {
  const nameCheck = validateTextLength(input?.ownerName || input?.sellerName, 'Landowner full name', {
    required: true,
    min: 1,
    max: 120,
  });
  if (!nameCheck.valid) throw new Error('Landowner full name is required.');

  const phoneCheck = validateIndianMobile(input?.phone || input?.sellerPhone, { required: true });
  if (!phoneCheck.valid || !phoneCheck.normalized) {
    throw new Error(phoneCheck.error || 'A valid 10-digit mobile number is required.');
  }

  const emailCheck = validateEmail(input?.email || input?.sellerEmail, { required: false });
  if (!emailCheck.valid) {
    throw new Error('Please provide a valid email address or leave blank.');
  }

  const locationCheck = validateTextLength(input?.location, 'Primary location', {
    required: true,
    min: 1,
    max: 160,
  });
  const districtCheck = validateTextLength(input?.districtTownVillage, 'District / town / village', {
    required: true,
    min: 1,
    max: 160,
  });
  if (!locationCheck.valid || !districtCheck.valid) {
    throw new Error('Primary location and district / town / village are required.');
  }

  const typeCheck = validateTextLength(input?.propertyType || 'Residential Land', 'Property category', {
    required: true,
    min: 1,
    max: 80,
  });
  if (!typeCheck.valid) throw new Error('Property category is required.');

  const areaUnit = String(input?.areaUnit || 'Acres').trim().slice(0, 40);
  const areaCheck = validatePositiveNumber(input?.area, 'Land area');
  const areaValue = areaCheck.valid && areaCheck.normalized ? areaCheck.normalized : 0;
  const areaSqFt = toAreaSqFt(areaValue, areaUnit);
  if (!areaCheck.valid || !(areaValue > 0) || !(areaSqFt > 0)) {
    throw new Error('Land area must be greater than 0.');
  }

  const priceCheck = validatePositiveNumber(input?.expectedPrice, 'Expected price');
  if (!priceCheck.valid || !(priceCheck.normalized && priceCheck.normalized > 0)) {
    throw new Error('Expected price must be greater than 0.');
  }

  const descCheck = validateTextLength(input?.description, 'Property description', {
    required: true,
    min: 1,
    max: 2000,
  });
  if (!descCheck.valid) throw new Error('Property description is required.');

  const consentToContact = Boolean(input?.consentGiven ?? input?.consentToContact);
  if (!consentToContact) throw new Error('Consent to contact is required.');
  if (Array.isArray(imageFiles) && imageFiles.length > 10) {
    throw new Error('You may upload at most 10 property photos per submission.');
  }

  const sellerName = nameCheck.normalized;
  const sellerPhone = phoneCheck.normalized;
  const sellerEmail = emailCheck.normalized || '';
  const location = locationCheck.normalized;
  const districtTownVillage = districtCheck.normalized;
  const propertyType = typeCheck.normalized;
  const expectedPrice = priceCheck.normalized;
  const description = descCheck.normalized;

  const fingerprint = buildSubmissionFingerprint('sellerSubmission', {
    sellerName,
    sellerPhone,
    location,
    districtTownVillage,
    propertyType,
    areaSqFt,
    expectedPrice,
    description,
  });

  return runWithSubmissionIdempotency(fingerprint, async () => {
    const storagePaths = [];
    try {
      const submissionsRef = collection(db, SELLER_SUBMISSIONS_COLLECTION);
      const docRef = doc(submissionsRef);
      const submissionId = docRef.id;

      const uploadedUrls = [];

      for (let i = 0; i < imageFiles.length; i += 1) {
        const file = imageFiles[i];
        const { downloadUrl, storagePath } = await uploadSellerSubmissionImage(
          file,
          submissionId,
          (pct) => onProgress({ index: i, total: imageFiles.length, percent: pct })
        );
        uploadedUrls.push(downloadUrl);
        storagePaths.push(storagePath);
      }

      const existingUrls = Array.isArray(input?.images)
        ? input.images
            .map((url) => sanitizeSafeUrl(url))
            .filter(Boolean)
        : [];
      const finalImages = [...uploadedUrls, ...existingUrls].slice(0, 10);

      const title = (
        String(input?.title || '').trim() ||
        `${propertyType || 'Land'} in ${location || 'Prime Location'}`
      ).slice(0, 200);

      const payload = {
        title,
        sellerName,
        sellerPhone,
        sellerEmail,
        location,
        districtTownVillage,
        propertyType,
        areaSqFt,
        area: `${areaValue} ${areaUnit}`.slice(0, 80),
        areaUnit,
        areaValue,
        expectedPrice,
        description,
        roadAccess: String(input?.roadAccess || '').trim().slice(0, 160),
        approvalDetails: String(input?.approvalDetails || '').trim().slice(0, 200),
        additionalNotes: String(input?.additionalNotes || '').trim().slice(0, 1000),
        images: finalImages,
        storagePaths: storagePaths.slice(0, 10),
        status: 'pending',
        reviewStatus: 'pending',
        consentToContact,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (auth.currentUser?.uid) {
        payload.sellerId = auth.currentUser.uid;
      }

      // Write ONCE after images are uploaded (visitors can create but not update)
      await setDoc(docRef, payload);

      return {
        id: submissionId,
        submissionRef: submissionId.slice(0, 10).toUpperCase(),
      };
    } catch (error) {
      for (const uploadedPath of storagePaths) {
        await deleteStorageFile(uploadedPath).catch(() => undefined);
      }
      throw formatFirebaseError(error, 'createSellerSubmission', SELLER_SUBMISSIONS_COLLECTION);
    }
  });
}
