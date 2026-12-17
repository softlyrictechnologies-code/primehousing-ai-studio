import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitCompareArrows, Trash2, X } from 'lucide-react';
import type { Property } from '../types/realEstate';
import { useCompareProperties } from '../hooks/useBuyerTools';
import { computePricePerSqFt, formatArea, formatCompactCurrency, formatCurrency } from '../utils/formatters';
import { ApprovalBadge } from './ApprovalBadge';
import { Modal } from './Modal';
import { ResilientImage } from './ResilientImage';

interface ComparePropertiesProps {
  properties: Property[];
  showInlineEmpty?: boolean;
}

export function CompareProperties({
  properties,
  showInlineEmpty = false,
}: ComparePropertiesProps) {
  const { compareIds, maxCompare, removeCompare, clearCompare } = useCompareProperties();
  const [modalOpen, setModalOpen] = useState(false);

  const selectedProperties = useMemo(() => {
    const byId = new Map(properties.map((p) => [p.id, p]));
    return compareIds.map((id) => byId.get(id)).filter((p): p is Property => Boolean(p));
  }, [properties, compareIds]);

  if (selectedProperties.length === 0) {
    if (!showInlineEmpty) return null;
    return (
      <div className="p-6 rounded-xl bg-white border border-[#E7E0D8] text-center">
        <GitCompareArrows className="w-6 h-6 text-[#0F766E] mx-auto mb-2" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#0C2D6B]">Compare Up to {maxCompare} Properties</p>
        <p className="text-xs text-[#4B5563] mt-1">
          Click the compare icon on any property card to view pricing, plot dimensions, and approvals side by side.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Bottom-left Floating Comparison Bar so it never collides with bottom-right WhatsApp/Call actions */}
      <div
        role="region"
        aria-label="Property comparison tray"
        className="fixed bottom-4 left-4 z-40 max-w-[calc(100vw-2rem)] sm:max-w-md bg-white border border-[#0C2D6B]/30 rounded-xl shadow-[0_18px_40px_-12px_rgba(12,45,107,0.3)] p-3 flex items-center gap-3"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="size-9 rounded-lg bg-[#EEF3FA] text-[#0C2D6B] grid place-items-center shrink-0">
            <GitCompareArrows className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0C2D6B] truncate">
              Compare ({selectedProperties.length}/{maxCompare})
            </p>
            <p className="text-[11px] text-[#4B5563] truncate">
              {selectedProperties.map((p) => p.title).join(', ')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-9 px-3 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Compare
          </button>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear comparison tray"
            title="Clear comparison"
            className="inline-flex items-center justify-center size-9 rounded-lg text-[#4B5563] hover:bg-[#FFF8F1] hover:text-red-600 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        titleId="compare-modal-title"
        maxWidthClass="max-w-4xl"
      >
        <div className="px-6 py-4 pr-14 border-b border-[#E7E0D8]">
          <p className="text-xs font-medium text-[#0F766E]">Side-by-Side Comparison</p>
          <h2 id="compare-modal-title" className="font-display text-xl font-medium text-[#0C2D6B]">
            Compare Selected Properties ({selectedProperties.length}/{maxCompare})
          </h2>
        </div>

        <div className="p-6 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E7E0D8]">
                <th className="py-3 pr-4 font-semibold text-[#4B5563] w-36 align-top">Attribute</th>
                {selectedProperties.map((prop) => (
                  <th key={prop.id} className="py-3 px-3 align-top">
                    <div className="space-y-2">
                      <div className="relative aspect-[16/10] rounded-lg overflow-hidden bg-[#EEF3FA] border border-[#E7E0D8]">
                        <ResilientImage
                          src={prop.images[0]}
                          alt={prop.title}
                          fallbackTitle={prop.title}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeCompare(prop.id)}
                          aria-label={`Remove ${prop.title}`}
                          className="absolute top-1.5 right-1.5 size-6 rounded-full bg-white/95 text-[#374151] hover:text-red-600 grid place-items-center shadow cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <Link
                        to={`/properties/${prop.id}`}
                        onClick={() => setModalOpen(false)}
                        className="block font-semibold text-[#0C2D6B] hover:underline line-clamp-2"
                      >
                        {prop.title}
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E0D8]">
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Price</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 font-bold text-[#9A3412] tabular-nums">
                    {formatCompactCurrency(prop.price)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Plot Area</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 font-semibold text-[#0C2D6B] tabular-nums">
                    {formatArea(prop.area, prop.areaUnit)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Approx. Rate</td>
                {selectedProperties.map((prop) => {
                  const perSqFt = computePricePerSqFt(prop.price, prop.area, prop.areaUnit);
                  return (
                    <td key={prop.id} className="py-3 px-3 text-[#374151] tabular-nums">
                      {perSqFt ? `${formatCurrency(perSqFt)} / sq.ft` : '—'}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Location</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 text-[#374151]">
                    {[prop.location, prop.district].filter(Boolean).join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Property Type</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 text-[#374151]">
                    {prop.propertyType}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Road Access</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 text-[#374151]">
                    {prop.roadAccess || 'Surveyed road access'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Approvals</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3">
                    {prop.approvalDetails ? (
                      <div className="space-y-1">
                        <ApprovalBadge approvalText={prop.approvalDetails} compact />
                        <p className="text-xs text-[#4B5563]">{prop.approvalDetails}</p>
                      </div>
                    ) : (
                      'Verified title review'
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Action</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3">
                    <Link
                      to={`/properties/${prop.id}`}
                      onClick={() => setModalOpen(false)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0C2D6B] hover:underline"
                    >
                      <span>View Property</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  );
}
