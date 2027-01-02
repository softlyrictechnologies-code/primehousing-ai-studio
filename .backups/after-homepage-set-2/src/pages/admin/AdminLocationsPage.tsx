import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  addCategoryAdmin,
  addLocationAdmin,
  deleteCategoryAdmin,
  deleteLocationAdmin,
  getAllCategoriesAdmin,
  getAllLocationsAdmin,
  toggleCategoryActiveAdmin,
  toggleLocationActiveAdmin,
} from '../../admin/services/adminInquiryService';
import type { CategoryOption, LocationOption } from '../../types/realEstate';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useAdminAuth } from '../../admin/context/AdminAuthContext';
import { focusFirstInvalidField, validateEnum, validateTextLength } from '../../utils/validation';

const LOCATION_TYPES: readonly LocationOption['type'][] = ['District', 'Town', 'Village'];

export function AdminLocationsPage() {
  const { role } = useAdminAuth();
  const normalizedRole = String(role || 'admin').toLowerCase().replace('-', '_');
  const canMutate = normalizedRole !== 'support';
  const canDelete = normalizedRole === 'super_admin' || normalizedRole === 'admin';
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [error, setError] = useState('');

  // Location Form
  const [locName, setLocName] = useState('');
  const [locDistrict, setLocDistrict] = useState('');
  const [locType, setLocType] = useState<LocationOption['type']>('District');
  const [savingLoc, setSavingLoc] = useState(false);
  const [locErrors, setLocErrors] = useState<
    Partial<Record<'locName' | 'locDistrict' | 'locType', string>>
  >({});

  // Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);
  const [catErrors, setCatErrors] = useState<Partial<Record<'catName' | 'catDesc', string>>>({});

  const locSubmitLockRef = useRef(false);
  const catSubmitLockRef = useRef(false);
  const locNameRef = useRef<HTMLInputElement>(null);
  const locDistrictRef = useRef<HTMLInputElement>(null);
  const locTypeRef = useRef<HTMLSelectElement>(null);
  const catNameRef = useRef<HTMLInputElement>(null);
  const catDescRef = useRef<HTMLInputElement>(null);

  const [deleteLocTarget, setDeleteLocTarget] = useState<LocationOption | null>(null);
  const [deleteCatTarget, setDeleteCatTarget] = useState<CategoryOption | null>(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const [locs, cats] = await Promise.all([getAllLocationsAdmin(), getAllCategoriesAdmin()]);
      setLocations(locs);
      setCategories(cats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load locations or categories.');
    }
  }, []);

  useEffect(() => {
    document.title = 'Locations & Categories — PRIME HOUSING Admin';
    load();
  }, [load]);

  const validateLocField = (field: 'locName' | 'locDistrict' | 'locType'): string | undefined => {
    if (field === 'locName') {
      const res = validateTextLength(locName, 'Location name', { required: true, min: 2, max: 100 });
      if (!res.valid) return res.error;
      const exists = locations.some(
        (loc) => loc.name.trim().toLowerCase() === res.normalized!.toLowerCase()
      );
      return exists ? 'This location name already exists.' : undefined;
    }
    if (field === 'locDistrict') {
      const res = validateTextLength(locDistrict, 'Parent district', {
        required: true,
        min: 2,
        max: 100,
      });
      return res.valid ? undefined : res.error;
    }
    const res = validateEnum(locType, LOCATION_TYPES, 'location type');
    return res.valid ? undefined : res.error;
  };

  const validateCatField = (field: 'catName' | 'catDesc'): string | undefined => {
    if (field === 'catName') {
      const res = validateTextLength(catName, 'Category name', { required: true, min: 2, max: 100 });
      if (!res.valid) return res.error;
      const exists = categories.some(
        (cat) => cat.name.trim().toLowerCase() === res.normalized!.toLowerCase()
      );
      return exists ? 'This property category already exists.' : undefined;
    }
    const res = validateTextLength(catDesc, 'Category description', {
      required: false,
      max: 300,
    });
    return res.valid ? undefined : res.error;
  };

  const handleAddLocation = async (e: FormEvent) => {
    e.preventDefault();
    if (!canMutate || savingLoc || locSubmitLockRef.current) return;
    setError('');

    const nextErrors: Partial<Record<'locName' | 'locDistrict' | 'locType', string>> = {};
    (['locName', 'locDistrict', 'locType'] as const).forEach((field) => {
      const err = validateLocField(field);
      if (err) nextErrors[field] = err;
    });

    if (Object.keys(nextErrors).length > 0) {
      setLocErrors(nextErrors);
      focusFirstInvalidField(['locName', 'locDistrict', 'locType'], nextErrors, {
        locName: locNameRef.current,
        locDistrict: locDistrictRef.current,
        locType: locTypeRef.current,
      });
      return;
    }

    locSubmitLockRef.current = true;
    setSavingLoc(true);
    try {
      await addLocationAdmin({
        name: locName.trim(),
        district: locDistrict.trim(),
        type: locType,
        active: true,
      });
      setLocName('');
      setLocDistrict('');
      setLocErrors({});
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add location.');
    } finally {
      locSubmitLockRef.current = false;
      setSavingLoc(false);
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!canMutate || savingCat || catSubmitLockRef.current) return;
    setError('');

    const nextErrors: Partial<Record<'catName' | 'catDesc', string>> = {};
    (['catName', 'catDesc'] as const).forEach((field) => {
      const err = validateCatField(field);
      if (err) nextErrors[field] = err;
    });

    if (Object.keys(nextErrors).length > 0) {
      setCatErrors(nextErrors);
      focusFirstInvalidField(['catName', 'catDesc'], nextErrors, {
        catName: catNameRef.current,
        catDesc: catDescRef.current,
      });
      return;
    }

    catSubmitLockRef.current = true;
    setSavingCat(true);
    try {
      await addCategoryAdmin({
        name: catName.trim(),
        description: catDesc.trim(),
        active: true,
      });
      setCatName('');
      setCatDesc('');
      setCatErrors({});
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add category.');
    } finally {
      catSubmitLockRef.current = false;
      setSavingCat(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1F2937]">
          Locations &amp; Property Categories
        </h1>
        <p className="text-xs text-[#4B5563] mt-1">
          Standardized options managed here automatically populate property forms and public search filters.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Locations Management */}
        <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#1F2937]">Approved Locations</h2>

          <form onSubmit={handleAddLocation} noValidate className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-start">
            <div>
              <input
                ref={locNameRef}
                type="text"
                maxLength={100}
                value={locName}
                onChange={(e) => {
                  setLocName(e.target.value);
                  if (locErrors.locName) setLocErrors((prev) => ({ ...prev, locName: undefined }));
                }}
                onBlur={() => setLocErrors((prev) => ({ ...prev, locName: validateLocField('locName') }))}
                placeholder="Location name"
                aria-label="Location name"
                aria-invalid={Boolean(locErrors.locName)}
                aria-describedby={locErrors.locName ? 'loc-name-error' : undefined}
                className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none ${
                  locErrors.locName
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {locErrors.locName && (
                <p id="loc-name-error" className="mt-1 text-[11px] text-red-600">
                  {locErrors.locName}
                </p>
              )}
            </div>
            <div>
              <input
                ref={locDistrictRef}
                type="text"
                maxLength={100}
                value={locDistrict}
                onChange={(e) => {
                  setLocDistrict(e.target.value);
                  if (locErrors.locDistrict) {
                    setLocErrors((prev) => ({ ...prev, locDistrict: undefined }));
                  }
                }}
                onBlur={() =>
                  setLocErrors((prev) => ({ ...prev, locDistrict: validateLocField('locDistrict') }))
                }
                placeholder="Parent district"
                aria-label="Parent district"
                aria-invalid={Boolean(locErrors.locDistrict)}
                aria-describedby={locErrors.locDistrict ? 'loc-district-error' : undefined}
                className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none ${
                  locErrors.locDistrict
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {locErrors.locDistrict && (
                <p id="loc-district-error" className="mt-1 text-[11px] text-red-600">
                  {locErrors.locDistrict}
                </p>
              )}
            </div>
            <div>
              <div className="flex gap-2">
                <select
                  ref={locTypeRef}
                  value={locType}
                  aria-label="Location type"
                  onChange={(e) => setLocType(e.target.value as LocationOption['type'])}
                  className="px-2 py-2 text-xs border border-[#D1C9BF] rounded-lg flex-1"
                >
                  <option value="District">District</option>
                  <option value="Town">Town</option>
                  <option value="Village">Village</option>
                </select>
                <button
                  type="submit"
                  disabled={!canMutate || savingLoc}
                  aria-label="Add location"
                  className="inline-flex items-center justify-center px-3 py-2 text-xs font-medium text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {locErrors.locType && (
                <p className="mt-1 text-[11px] text-red-600">{locErrors.locType}</p>
              )}
            </div>
          </form>

          <div className="divide-y divide-[#E7E0D8] border-t border-[#E7E0D8]">
            {locations.map((loc) => (
              <div key={loc.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-medium text-[#1F2937]">{loc.name}</p>
                  <p className="text-[#4B5563]">
                    {loc.type} · {loc.district}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!canMutate}
                    onClick={async () => {
                      setError('');
                      try {
                        await toggleLocationActiveAdmin(loc.id, loc.active);
                        await load();
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Unable to update location.');
                      }
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium disabled:opacity-45 disabled:cursor-not-allowed ${
                      loc.active
                        ? 'bg-[#EBF7F5] text-[#0F766E]'
                        : 'bg-[#FFF8F1] text-[#4B5563]'
                    }`}
                  >
                    {loc.active ? 'Active' : 'Inactive'}
                  </button>
                  <button
                    type="button"
                    disabled={!canDelete}
                    onClick={() => setDeleteLocTarget(loc)}
                    className="p-1.5 text-[#4B5563] hover:text-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label={`Delete ${loc.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Categories Management */}
        <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#1F2937]">Property Categories</h2>

          <form onSubmit={handleAddCategory} noValidate className="space-y-2.5">
            <div className="flex gap-2.5 items-start">
              <div className="flex-1">
                <input
                  ref={catNameRef}
                  type="text"
                  maxLength={100}
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    if (catErrors.catName) setCatErrors((prev) => ({ ...prev, catName: undefined }));
                  }}
                  onBlur={() =>
                    setCatErrors((prev) => ({ ...prev, catName: validateCatField('catName') }))
                  }
                  placeholder="Category name (e.g. Residential Plots)"
                  aria-label="Category name"
                  aria-invalid={Boolean(catErrors.catName)}
                  aria-describedby={catErrors.catName ? 'cat-name-error' : undefined}
                  className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none ${
                    catErrors.catName
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                  }`}
                />
                {catErrors.catName && (
                  <p id="cat-name-error" className="mt-1 text-[11px] text-red-600">
                    {catErrors.catName}
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={!canMutate || savingCat}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{savingCat ? 'Adding...' : 'Add'}</span>
              </button>
            </div>
            <div>
              <input
                ref={catDescRef}
                type="text"
                maxLength={300}
                value={catDesc}
                onChange={(e) => {
                  setCatDesc(e.target.value);
                  if (catErrors.catDesc) setCatErrors((prev) => ({ ...prev, catDesc: undefined }));
                }}
                onBlur={() =>
                  setCatErrors((prev) => ({ ...prev, catDesc: validateCatField('catDesc') }))
                }
                placeholder="Brief category description"
                aria-label="Category description"
                aria-invalid={Boolean(catErrors.catDesc)}
                aria-describedby={catErrors.catDesc ? 'cat-desc-error' : undefined}
                className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none ${
                  catErrors.catDesc
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {catErrors.catDesc && (
                <p id="cat-desc-error" className="mt-1 text-[11px] text-red-600">
                  {catErrors.catDesc}
                </p>
              )}
            </div>
          </form>

          <div className="divide-y divide-[#E7E0D8] border-t border-[#E7E0D8]">
            {categories.map((cat) => (
              <div key={cat.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-[#1F2937]">{cat.name}</p>
                  {cat.description && (
                    <p className="text-[#4B5563] truncate">{cat.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!canMutate}
                    onClick={async () => {
                      setError('');
                      try {
                        await toggleCategoryActiveAdmin(cat.id);
                        await load();
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Unable to update category.');
                      }
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium disabled:opacity-45 disabled:cursor-not-allowed ${
                      cat.active
                        ? 'bg-[#EBF7F5] text-[#0F766E]'
                        : 'bg-[#FFF8F1] text-[#4B5563]'
                    }`}
                  >
                    {cat.active ? 'Active' : 'Inactive'}
                  </button>
                  <button
                    type="button"
                    disabled={!canDelete}
                    onClick={() => setDeleteCatTarget(cat)}
                    className="p-1.5 text-[#4B5563] hover:text-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteLocTarget)}
        title="Delete Location"
        message={`Remove "${deleteLocTarget?.name}" from managed locations?`}
        confirmLabel="Remove"
        onConfirm={async () => {
          setError('');
          try {
            if (deleteLocTarget) {
              await deleteLocationAdmin(deleteLocTarget.id);
              await load();
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to delete location.');
          } finally {
            setDeleteLocTarget(null);
          }
        }}
        onCancel={() => setDeleteLocTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteCatTarget)}
        title="Delete Category"
        message={`Remove "${deleteCatTarget?.name}" from property categories?`}
        confirmLabel="Remove"
        onConfirm={async () => {
          setError('');
          try {
            if (deleteCatTarget) {
              await deleteCategoryAdmin(deleteCatTarget.id);
              await load();
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to delete category.');
          } finally {
            setDeleteCatTarget(null);
          }
        }}
        onCancel={() => setDeleteCatTarget(null)}
      />
    </div>
  );
}
