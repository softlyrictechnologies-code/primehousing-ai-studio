import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import type {
  AreaUnit,
  CategoryOption,
  LocationOption,
  Property,
  PropertyStatus,
} from '../types/realEstate';
import {
  getAllCategoriesAdmin,
  getAllLocationsAdmin,
} from '../admin/services/adminInquiryService';
import { validateStorageFile } from '../services/storageService';
import { generateReference } from '../utils/formatters';
import { sanitizeImageUrl } from '../utils/urlSecurity';
import {
  focusFirstInvalidField,
  validateEnum,
  validateFileCount,
  validateLatitude,
  validateLongitude,
  validatePositiveNumber,
  validateTextLength,
} from '../utils/validation';

export type PropertyDraftInput = Omit<Property, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

interface PendingImageFile {
  file: File;
  previewUrl: string;
}

interface PropertyFormModalProps {
  open: boolean;
  heading: string;
  initialData?: Partial<PropertyDraftInput>;
  submitLabel?: string;
  onSave: (data: PropertyDraftInput, imageFiles: File[]) => Promise<void>;
  onClose: () => void;
}

type PropertyField =
  | 'title'
  | 'propertyRef'
  | 'price'
  | 'area'
  | 'areaUnit'
  | 'latitude'
  | 'longitude'
  | 'description'
  | 'status';

const AREA_UNIT_VALUES: readonly AreaUnit[] = ['Acres', 'Perches', 'Sq. Ft.', 'Hectares'];
const PROPERTY_STATUS_VALUES: readonly PropertyStatus[] = ['draft', 'published', 'sold', 'unavailable'];
const MAX_PROPERTY_IMAGES = 12;

export function PropertyFormModal({
  open,
  heading,
  initialData,
  submitLabel = 'Save Property',
  onSave,
  onClose,
}: PropertyFormModalProps) {
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [title, setTitle] = useState('');
  const [propertyRef, setPropertyRef] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [district, setDistrict] = useState('');
  const [town, setTown] = useState('');
  const [village, setVillage] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [area, setArea] = useState('');
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('Acres');
  const [price, setPrice] = useState('');
  const [roadAccess, setRoadAccess] = useState('');
  const [approvalDetails, setApprovalDetails] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [pendingFiles, setPendingFiles] = useState<PendingImageFile[]>([]);
  const previewUrlsRef = useRef<string[]>([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [status, setStatus] = useState<PropertyStatus>('draft');

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<PropertyField, string>>>({});
  const [saving, setSaving] = useState(false);
  const submitLockRef = useRef(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const propertyRefInputRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLInputElement>(null);
  const areaUnitRef = useRef<HTMLSelectElement>(null);
  const latitudeRef = useRef<HTMLInputElement>(null);
  const longitudeRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const statusRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (!open) return;
    Promise.all([getAllLocationsAdmin(), getAllCategoriesAdmin()])
      .then(([locs, cats]) => {
        setLocations(locs);
        setCategories(cats);
        if (!initialData?.location && locs[0]) {
          setLocation(locs[0].name);
          setDistrict(locs[0].district);
        }
        if (!initialData?.propertyType && cats[0]) {
          setPropertyType(cats[0].name);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load locations or categories.');
      });
  }, [open, initialData]);

  useEffect(() => {
    if (!open) return;
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current = [];
    setPendingFiles([]);
    setTitle(initialData?.title || '');
    setPropertyRef(initialData?.propertyRef || generateReference('VLE'));
    setPropertyType(initialData?.propertyType || 'Residential Land');
    setDescription(initialData?.description || '');
    setLocation(initialData?.location || '');
    setDistrict(initialData?.district || '');
    setTown(initialData?.town || '');
    setVillage(initialData?.village || '');
    setFullAddress(initialData?.fullAddress || '');
    setLatitude(initialData?.latitude !== undefined ? String(initialData.latitude) : '');
    setLongitude(initialData?.longitude !== undefined ? String(initialData.longitude) : '');
    setArea(initialData?.area !== undefined ? String(initialData.area) : '');
    setAreaUnit(initialData?.areaUnit || 'Acres');
    setPrice(initialData?.price !== undefined ? String(initialData.price) : '');
    setRoadAccess(initialData?.roadAccess || '');
    setApprovalDetails(initialData?.approvalDetails || '');
    setFeaturesText((initialData?.features || []).join('\n'));
    setImages(initialData?.images || []);
    setIsFeatured(Boolean(initialData?.isFeatured));
    setStatus(initialData?.status || 'draft');
    setError('');
    setFieldErrors({});
    submitLockRef.current = false;

    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, [open, initialData]);

  if (!open) return null;

  const validateSingleField = (field: PropertyField): string | undefined => {
    switch (field) {
      case 'title': {
        const res = validateTextLength(title, 'Property title', { required: true, min: 2, max: 200 });
        return res.valid ? undefined : res.error;
      }
      case 'propertyRef': {
        const res = validateTextLength(propertyRef, 'Reference ID', { required: true, min: 2, max: 60 });
        return res.valid ? undefined : res.error;
      }
      case 'price': {
        const res = validatePositiveNumber(price, 'Asking price');
        return res.valid ? undefined : res.error;
      }
      case 'area': {
        const res = validatePositiveNumber(area, 'Land area');
        return res.valid ? undefined : res.error;
      }
      case 'areaUnit': {
        const res = validateEnum(areaUnit, AREA_UNIT_VALUES, 'area unit');
        return res.valid ? undefined : res.error;
      }
      case 'latitude': {
        const res = validateLatitude(latitude);
        return res.valid ? undefined : res.error;
      }
      case 'longitude': {
        const res = validateLongitude(longitude);
        return res.valid ? undefined : res.error;
      }
      case 'description': {
        const res = validateTextLength(description, 'Property description', {
          required: true,
          min: 10,
          max: 5000,
        });
        return res.valid ? undefined : res.error;
      }
      case 'status': {
        const res = validateEnum(status, PROPERTY_STATUS_VALUES, 'listing status');
        return res.valid ? undefined : res.error;
      }
    }
  };

  const handleFieldBlur = (field: PropertyField) => {
    const err = validateSingleField(field);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const clearFieldError = (field: PropertyField) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const countCheck = validateFileCount(
      images.length + pendingFiles.length,
      files.length,
      MAX_PROPERTY_IMAGES
    );
    if (!countCheck.valid) {
      setError(countCheck.error || `Maximum ${MAX_PROPERTY_IMAGES} property images allowed.`);
      return;
    }

    const added: PendingImageFile[] = [];
    for (const file of files) {
      const check = validateStorageFile(file);
      if (!check.valid) {
        setError(check.error || 'Invalid image');
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.push(previewUrl);
      added.push({ file, previewUrl });
    }
    if (added.length > 0) {
      setPendingFiles((prev) => [...prev, ...added]);
    }
  };

  const removeExistingImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const removePendingFile = (idx: number) => {
    setPendingFiles((prev) => {
      const target = prev[idx];
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current = previewUrlsRef.current.filter((u) => u !== target.previewUrl);
      }
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async (e: FormEvent, overrideStatus?: PropertyStatus) => {
    e.preventDefault();
    if (saving || submitLockRef.current) return;
    setError('');

    const nextStatus = overrideStatus ?? status;
    const fieldsToCheck: PropertyField[] = [
      'title',
      'propertyRef',
      'price',
      'area',
      'areaUnit',
      'latitude',
      'longitude',
      'description',
      'status',
    ];
    const nextErrors: Partial<Record<PropertyField, string>> = {};
    for (const field of fieldsToCheck) {
      const err =
        field === 'status'
          ? (() => {
              const res = validateEnum(nextStatus, PROPERTY_STATUS_VALUES, 'listing status');
              return res.valid ? undefined : res.error;
            })()
          : validateSingleField(field);
      if (err) nextErrors[field] = err;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError('Please fix the highlighted property fields before saving.');
      focusFirstInvalidField(fieldsToCheck, nextErrors, {
        title: titleRef.current,
        propertyRef: propertyRefInputRef.current,
        price: priceRef.current,
        area: areaRef.current,
        areaUnit: areaUnitRef.current,
        latitude: latitudeRef.current,
        longitude: longitudeRef.current,
        description: descriptionRef.current,
        status: statusRef.current,
      });
      return;
    }

    const parsedArea = Number(area);
    const parsedPrice = Number(price);
    const parsedLat = latitude.trim() ? Number(latitude) : undefined;
    const parsedLng = longitude.trim() ? Number(longitude) : undefined;

    submitLockRef.current = true;
    setSaving(true);
    try {
      await onSave(
        {
          id: initialData?.id,
          title: title.trim(),
          propertyRef: propertyRef.trim(),
          propertyType: propertyType.trim(),
          description: description.trim(),
          location: location.trim(),
          district: district.trim(),
          town: town.trim(),
          village: village.trim(),
          fullAddress: fullAddress.trim(),
          latitude: Number.isFinite(parsedLat) ? parsedLat : undefined,
          longitude: Number.isFinite(parsedLng) ? parsedLng : undefined,
          area: parsedArea,
          areaUnit,
          price: parsedPrice,
          roadAccess: roadAccess.trim(),
          approvalDetails: approvalDetails.trim(),
          features: featuresText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          images,
          isFeatured,
          verified: initialData?.verified,
          sourceSubmissionId: initialData?.sourceSubmissionId,
          status: nextStatus,
        },
        pendingFiles.map((item) => item.file)
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save property.');
    } finally {
      submitLockRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#13264F]/65 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white border border-[#E5E3EC] rounded-xl shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E3EC]">
          <h2 className="font-display text-xl font-medium text-[#181826]">{heading}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close property modal"
            className="p-1.5 rounded-lg text-[#626078] hover:bg-[#F7F6FA]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => handleSubmit(e)} noValidate className="p-6 max-h-[80vh] overflow-y-auto space-y-5">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prop-title" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Property Title <span className="text-red-600">*</span>
              </label>
              <input
                ref={titleRef}
                id="prop-title"
                type="text"
                maxLength={200}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  clearFieldError('title');
                }}
                onBlur={() => handleFieldBlur('title')}
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? 'prop-title-error' : undefined}
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.title
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D2CEDE] focus:border-[#5B105C]'
                }`}
              />
              {fieldErrors.title && (
                <p id="prop-title-error" className="mt-1 text-xs text-red-600">
                  {fieldErrors.title}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="prop-ref" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Reference ID <span className="text-red-600">*</span>
              </label>
              <input
                ref={propertyRefInputRef}
                id="prop-ref"
                type="text"
                maxLength={60}
                value={propertyRef}
                onChange={(e) => {
                  setPropertyRef(e.target.value);
                  clearFieldError('propertyRef');
                }}
                onBlur={() => handleFieldBlur('propertyRef')}
                aria-invalid={Boolean(fieldErrors.propertyRef)}
                aria-describedby={fieldErrors.propertyRef ? 'prop-ref-error' : undefined}
                className={`w-full px-3 py-2 text-sm font-mono border rounded-lg focus:outline-none ${
                  fieldErrors.propertyRef
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D2CEDE] focus:border-[#5B105C]'
                }`}
              />
              {fieldErrors.propertyRef && (
                <p id="prop-ref-error" className="mt-1 text-xs text-red-600">
                  {fieldErrors.propertyRef}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prop-type" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Property Type
              </label>
              <select
                id="prop-type"
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D2CEDE] rounded-lg focus:outline-none focus:border-[#5B105C]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prop-price" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Asking Price (₹) <span className="text-red-600">*</span>
              </label>
              <input
                ref={priceRef}
                id="prop-price"
                type="number"
                inputMode="decimal"
                min="1"
                step="any"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  clearFieldError('price');
                }}
                onBlur={() => handleFieldBlur('price')}
                aria-invalid={Boolean(fieldErrors.price)}
                aria-describedby={fieldErrors.price ? 'prop-price-error' : undefined}
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.price
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D2CEDE] focus:border-[#5B105C]'
                }`}
              />
              {fieldErrors.price && (
                <p id="prop-price-error" className="mt-1 text-xs text-red-600">
                  {fieldErrors.price}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="prop-area" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Land Area <span className="text-red-600">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  ref={areaRef}
                  id="prop-area"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="any"
                  value={area}
                  onChange={(e) => {
                    setArea(e.target.value);
                    clearFieldError('area');
                  }}
                  onBlur={() => handleFieldBlur('area')}
                  aria-invalid={Boolean(fieldErrors.area)}
                  aria-describedby={fieldErrors.area ? 'prop-area-error' : undefined}
                  className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                    fieldErrors.area
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-[#D2CEDE] focus:border-[#5B105C]'
                  }`}
                />
                <select
                  ref={areaUnitRef}
                  aria-label="Area unit"
                  value={areaUnit}
                  onChange={(e) => {
                    setAreaUnit(e.target.value as AreaUnit);
                    clearFieldError('areaUnit');
                  }}
                  className={`px-2 py-2 text-sm border rounded-lg ${
                    fieldErrors.areaUnit ? 'border-red-500' : 'border-[#D2CEDE]'
                  }`}
                >
                  <option value="Acres">Acres</option>
                  <option value="Perches">Perches</option>
                  <option value="Sq. Ft.">Sq. Ft.</option>
                  <option value="Hectares">Hectares</option>
                </select>
              </div>
              {(fieldErrors.area || fieldErrors.areaUnit) && (
                <p id="prop-area-error" className="mt-1 text-xs text-red-600">
                  {fieldErrors.area || fieldErrors.areaUnit}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label htmlFor="prop-location" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Location
              </label>
              <select
                id="prop-location"
                value={location}
                onChange={(e) => {
                  const chosen = locations.find((l) => l.name === e.target.value);
                  setLocation(e.target.value);
                  if (chosen) setDistrict(chosen.district);
                }}
                className="w-full px-3 py-2 text-sm border border-[#D2CEDE] rounded-lg"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.name}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prop-district" className="block text-xs font-medium text-[#3E3D52] mb-1">
                District
              </label>
              <input
                id="prop-district"
                type="text"
                maxLength={120}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D2CEDE] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="prop-town" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Town
              </label>
              <input
                id="prop-town"
                type="text"
                maxLength={120}
                value={town}
                onChange={(e) => setTown(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D2CEDE] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="prop-village" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Village
              </label>
              <input
                id="prop-village"
                type="text"
                maxLength={120}
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D2CEDE] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prop-full-address" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Full Address / Location Description
              </label>
              <input
                id="prop-full-address"
                type="text"
                maxLength={300}
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D2CEDE] rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="prop-lat" className="block text-xs font-medium text-[#3E3D52] mb-1">
                  Lat (Opt.)
                </label>
                <input
                  ref={latitudeRef}
                  id="prop-lat"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={latitude}
                  onChange={(e) => {
                    setLatitude(e.target.value);
                    clearFieldError('latitude');
                  }}
                  onBlur={() => handleFieldBlur('latitude')}
                  aria-invalid={Boolean(fieldErrors.latitude)}
                  aria-describedby={fieldErrors.latitude ? 'prop-lat-error' : undefined}
                  className={`w-full px-2.5 py-2 text-sm border rounded-lg ${
                    fieldErrors.latitude ? 'border-red-500' : 'border-[#D2CEDE]'
                  }`}
                />
                {fieldErrors.latitude && (
                  <p id="prop-lat-error" className="mt-1 text-[11px] text-red-600">
                    {fieldErrors.latitude}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="prop-lng" className="block text-xs font-medium text-[#3E3D52] mb-1">
                  Lng (Opt.)
                </label>
                <input
                  ref={longitudeRef}
                  id="prop-lng"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={longitude}
                  onChange={(e) => {
                    setLongitude(e.target.value);
                    clearFieldError('longitude');
                  }}
                  onBlur={() => handleFieldBlur('longitude')}
                  aria-invalid={Boolean(fieldErrors.longitude)}
                  aria-describedby={fieldErrors.longitude ? 'prop-lng-error' : undefined}
                  className={`w-full px-2.5 py-2 text-sm border rounded-lg ${
                    fieldErrors.longitude ? 'border-red-500' : 'border-[#D2CEDE]'
                  }`}
                />
                {fieldErrors.longitude && (
                  <p id="prop-lng-error" className="mt-1 text-[11px] text-red-600">
                    {fieldErrors.longitude}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="prop-description" className="block text-xs font-medium text-[#3E3D52] mb-1">
              Description <span className="text-red-600">*</span>
            </label>
            <textarea
              ref={descriptionRef}
              id="prop-description"
              rows={3}
              maxLength={5000}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clearFieldError('description');
              }}
              onBlur={() => handleFieldBlur('description')}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={fieldErrors.description ? 'prop-description-error' : undefined}
              className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                fieldErrors.description
                  ? 'border-red-500 focus:border-red-600'
                  : 'border-[#D2CEDE] focus:border-[#5B105C]'
              }`}
            />
            {fieldErrors.description && (
              <p id="prop-description-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prop-road" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Road Access
              </label>
              <input
                id="prop-road"
                type="text"
                maxLength={160}
                value={roadAccess}
                onChange={(e) => setRoadAccess(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D2CEDE] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="prop-approval" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Approval &amp; Documentation Status
              </label>
              <input
                id="prop-approval"
                type="text"
                maxLength={200}
                value={approvalDetails}
                onChange={(e) => setApprovalDetails(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D2CEDE] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prop-features" className="block text-xs font-medium text-[#3E3D52] mb-1">
              Property Features (one per line)
            </label>
            <textarea
              id="prop-features"
              rows={3}
              maxLength={2000}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              placeholder={'Freehold clear deed\n24-ft paved road frontage\nWater & power available'}
              className="w-full px-3 py-2 text-sm border border-[#D2CEDE] rounded-lg"
            />
          </div>

          {/* Images */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[#3E3D52]">
                Property Images ({images.length + pendingFiles.length}/{MAX_PROPERTY_IMAGES})
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5B105C] bg-[#F3EDF7] hover:bg-[#E6DCEF] rounded-lg cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Upload Images</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            {(images.length > 0 || pendingFiles.length > 0) && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                {images.map((img, i) => {
                  const safeImg = sanitizeImageUrl(img);
                  if (!safeImg) return null;
                  return (
                    <div
                      key={`saved-${i}`}
                      className="relative aspect-square rounded-lg overflow-hidden border border-[#E5E3EC]"
                    >
                      <img src={safeImg} alt={`Property ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeExistingImage(i)}
                        aria-label={`Remove saved image ${i + 1}`}
                        className="absolute top-1 right-1 p-1 rounded bg-black/70 text-white hover:bg-red-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
                {pendingFiles.map((item, i) => (
                  <div
                    key={item.previewUrl}
                    className="relative aspect-square rounded-lg overflow-hidden border border-[#E5E3EC]"
                  >
                    <img
                      src={item.previewUrl}
                      alt={`New property ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePendingFile(i)}
                      aria-label={`Remove pending image ${i + 1}`}
                      className="absolute top-1 right-1 p-1 rounded bg-black/70 text-white hover:bg-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Publication Status & Featured Flag */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E5E3EC]">
            <div>
              <label htmlFor="prop-status" className="block text-xs font-medium text-[#3E3D52] mb-1">
                Listing Status
              </label>
              <select
                ref={statusRef}
                id="prop-status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as PropertyStatus);
                  clearFieldError('status');
                }}
                aria-invalid={Boolean(fieldErrors.status)}
                className="w-full px-3 py-2 text-sm border border-[#D2CEDE] rounded-lg"
              >
                <option value="draft">Draft (Hidden from Public)</option>
                <option value="published">Published (Live on Website)</option>
                <option value="sold">Sold</option>
                <option value="unavailable">Unavailable</option>
              </select>
              {fieldErrors.status && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.status}</p>
              )}
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2.5 text-sm text-[#181826] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[#5B105C]"
                />
                <span>Feature on Homepage</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#E5E3EC]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#3E3D52] hover:bg-[#F7F6FA] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSubmit(e, 'draft')}
              className="px-4 py-2 text-sm font-medium text-[#181826] bg-[#F7F6FA] hover:bg-[#E5E3EC] disabled:opacity-50 rounded-lg"
            >
              Save as Draft
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#5B105C] hover:bg-[#460B47] disabled:opacity-50 rounded-lg"
            >
              {saving ? 'Saving...' : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
