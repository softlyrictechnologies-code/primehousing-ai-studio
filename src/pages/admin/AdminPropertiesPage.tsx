import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Edit2, Plus, Star, Trash2 } from 'lucide-react';
import {
  deletePropertyAdmin,
  getAllPropertiesAdmin,
  savePropertyAdmin,
  togglePropertyFeaturedAdmin,
  updatePropertyStatusAdmin,
} from '../../admin/services/adminPropertyService';
import type { Property, PropertyStatus } from '../../types/realEstate';
import { formatArea, formatCurrency } from '../../utils/formatters';
import { PropertyFormModal, type PropertyDraftInput } from '../../components/PropertyFormModal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useAdminAuth } from '../../admin/context/AdminAuthContext';

const PAGE_SIZE = 10;
type PropertySortKey = 'updated_desc' | 'title_asc' | 'price_desc' | 'price_asc' | 'area_desc';

export function AdminPropertiesPage() {
  const { role } = useAdminAuth();
  const normalizedRole = String(role || 'admin').toLowerCase().replace('-', '_');
  const canMutate = normalizedRole !== 'support';
  const canDelete = normalizedRole === 'super_admin' || normalizedRole === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState<Property[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | PropertyStatus>('all');
  const [sortBy, setSortBy] = useState<PropertySortKey>('updated_desc');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Property | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await getAllPropertiesAdmin();
      setProperties(data);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to load properties.');
    }
  }, []);

  useEffect(() => {
    document.title = 'Property Management — PRIME HOUSING Admin';
    load();
  }, [load]);

  useEffect(() => {
    if (searchParams.get('new') === '1' && canMutate) {
      setEditingProperty(null);
      setFormOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [canMutate, searchParams, setSearchParams]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search, sortBy]);

  const filtered = properties
    .filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.propertyRef.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'title_asc') return a.title.localeCompare(b.title);
      if (sortBy === 'price_desc') return Number(b.price || 0) - Number(a.price || 0);
      if (sortBy === 'price_asc') return Number(a.price || 0) - Number(b.price || 0);
      if (sortBy === 'area_desc') return Number(b.area || 0) - Number(a.area || 0);
      return (
        new Date(b.updatedAt || b.createdAt || 0).getTime() -
        new Date(a.updatedAt || a.createdAt || 0).getTime()
      );
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSaveProperty = async (data: PropertyDraftInput, imageFiles: File[]) => {
    setActionError('');
    await savePropertyAdmin(data, imageFiles);
    await load();
  };

  const handleToggleFeatured = async (propertyId: string) => {
    setActionError('');
    try {
      await togglePropertyFeaturedAdmin(propertyId);
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update featured status.');
    }
  };

  const handleStatusChange = async (propertyId: string, nextStatus: PropertyStatus) => {
    setActionError('');
    try {
      await updatePropertyStatusAdmin(propertyId, nextStatus);
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update listing status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError('');
    try {
      await deletePropertyAdmin(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete property.');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#181826]">
            Property Management
          </h1>
          <p className="text-xs text-[#626078] mt-1">
            Add, edit, feature, publish, unpublish, mark sold, or remove properties.
          </p>
        </div>
        <button
          type="button"
          disabled={!canMutate}
          onClick={() => {
            setEditingProperty(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-[#5B105C] hover:bg-[#460B47] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Property</span>
        </button>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {actionError}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-[#E5E3EC] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'published', 'draft', 'sold', 'unavailable'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
                statusFilter === status
                  ? 'bg-[#5B105C] text-white'
                  : 'bg-[#F7F6FA] text-[#3E3D52] hover:bg-[#E5E3EC]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as PropertySortKey)}
            aria-label="Sort properties"
            className="px-3 py-2 text-xs border border-[#D2CEDE] rounded-lg bg-[#F7F6FA] text-[#181826] focus:outline-none focus:border-[#5B105C]"
          >
            <option value="updated_desc">Sort: Recently Updated</option>
            <option value="title_asc">Sort: Title (A–Z)</option>
            <option value="price_desc">Sort: Price (High–Low)</option>
            <option value="price_asc">Sort: Price (Low–High)</option>
            <option value="area_desc">Sort: Area (High–Low)</option>
          </select>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, ref, location..."
            className="px-3.5 py-2 text-xs border border-[#D2CEDE] rounded-lg w-full sm:w-64 focus:outline-none focus:border-[#5B105C]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5E3EC] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#626078]">
            No properties found for the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F6FA] text-[#626078] border-b border-[#E5E3EC]">
                <tr>
                  <th className="px-4 py-3 font-medium">Ref ID</th>
                  <th className="px-4 py-3 font-medium">Title &amp; Location</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium text-right">Area</th>
                  <th className="px-4 py-3 font-medium text-right">Price</th>
                  <th className="px-4 py-3 font-medium text-center">Featured</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3EC]">
                {paginated.map((prop) => (
                  <tr key={prop.id} className="hover:bg-[#F7F6FA]/60">
                    <td className="px-4 py-3 font-mono text-[#5B105C]">{prop.propertyRef}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#181826] max-w-[230px] truncate">
                        {prop.title}
                      </p>
                      <p className="text-[11px] text-[#626078]">
                        {prop.location} · {prop.district}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#626078]">{prop.propertyType}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatArea(prop.area, prop.areaUnit)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">
                      {formatCurrency(prop.price)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        disabled={!canMutate}
                        onClick={() => handleToggleFeatured(prop.id)}
                        title={prop.isFeatured ? 'Remove from featured' : 'Feature on homepage'}
                        className={`p-1.5 rounded-md transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                          prop.isFeatured
                            ? 'text-amber-600 bg-amber-50'
                            : 'text-[#D2CEDE] hover:text-[#626078]'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${prop.isFeatured ? 'fill-amber-500' : ''}`} />
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={prop.status}
                        disabled={!canMutate}
                        onChange={(e) =>
                          handleStatusChange(prop.id, e.target.value as PropertyStatus)
                        }
                        className="px-2 py-1 text-xs border border-[#D2CEDE] rounded-md bg-white capitalize disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="sold">Sold</option>
                        <option value="unavailable">Unavailable</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!canMutate}
                          onClick={() => {
                            setEditingProperty(prop);
                            setFormOpen(true);
                          }}
                          className="p-1.5 rounded-md text-[#3E3D52] hover:bg-[#F3EDF7] hover:text-[#5B105C] disabled:opacity-45 disabled:cursor-not-allowed"
                          aria-label={`Edit ${prop.title}`}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!canDelete}
                          onClick={() => setDeleteTarget(prop)}
                          className="p-1.5 rounded-md text-[#626078] hover:bg-red-50 hover:text-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
                          aria-label={`Delete ${prop.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-[#E5E3EC] bg-[#F7F6FA] flex items-center justify-between text-xs text-[#626078]">
                <span>
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} properties
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-md border border-[#D2CEDE] bg-white text-[#181826] disabled:opacity-45"
                  >
                    Previous
                  </button>
                  <span className="tabular-nums font-medium text-[#181826]">
                    Page {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1 rounded-md border border-[#D2CEDE] bg-white text-[#181826] disabled:opacity-45"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <PropertyFormModal
        open={formOpen}
        heading={editingProperty ? `Edit Property (${editingProperty.propertyRef})` : 'Add New Property'}
        initialData={editingProperty ?? undefined}
        submitLabel={editingProperty ? 'Update Property' : 'Save Property'}
        onSave={handleSaveProperty}
        onClose={() => {
          setFormOpen(false);
          setEditingProperty(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Property Listing"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}" (${deleteTarget?.propertyRef})? This action cannot be undone.`}
        confirmLabel="Delete Property"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
