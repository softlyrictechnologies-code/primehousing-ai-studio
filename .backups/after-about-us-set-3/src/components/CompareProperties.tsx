import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompareArrows, Trash2, X } from 'lucide-react';
import { useCompareProperties } from '../hooks/useBuyerTools';
import type { Property } from '../types/realEstate';
import { computePricePerSqFt, formatArea, formatCompactCurrency } from '../utils/formatters';
import { Modal } from './Modal';
import { ResilientImage } from './ResilientImage';

interface ComparePropertiesProps {
  properties: Property[];
}

export function CompareProperties({ properties }: ComparePropertiesProps) {
  const { compareIds, removeCompare, clearCompare } = useCompareProperties();
  const [modalOpen, setModalOpen] = useState(false);

  const selectedProperties = useMemo(() => {
    const byId = new Map(properties.map((p) => [p.id, p]));
    return compareIds.map((id) => byId.get(id)).filter((p): p is Property => Boolean(p));
  }, [compareIds, properties]);

  if (selectedProperties.length === 0) {
    return null;
  }

  return (
    <>
      <div className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-xl z-40 bg-[#071A40] text-white border border-white/15 rounded-xl shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-8 rounded-lg bg-[#F47C1C] text-[#1F2937] grid place-items-center shrink-0">
            <GitCompareArrows className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">
              {selectedProperties.length} {selectedProperties.length === 1 ? 'Property' : 'Properties'} Selected
            </p>
            <p className="text-[11px] text-[#CBD5E1] truncate">
              {selectedProperties.map((p) => p.propertyRef || p.title).join(' · ')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3.5 py-1.5 text-xs font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] rounded-lg cursor-pointer"
          >
            Compare Now
          </button>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear property comparison"
            className="size-8 rounded-lg bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        titleId="compare-modal-title"
        maxWidthClass="max-w-4xl"
      >
        <div className="px-6 py-4 pr-14 border-b border-[#E7E0D8] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">Side-by-Side Comparison</p>
            <h2 id="compare-modal-title" className="font-display text-xl font-medium text-[#0C2D6B]">
              Compare Shortlisted Properties ({selectedProperties.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              clearCompare();
              setModalOpen(false);
            }}
            className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
          >
            Clear All
          </button>
        </div>

        <div className="p-6 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E7E0D8]">
                <th className="py-3 pr-4 font-semibold text-[#4B5563] w-36">Attribute</th>
                {selectedProperties.map((prop) => (
                  <th key={prop.id} className="py-3 px-3 min-w-[200px] align-top">
                    <div className="space-y-2">
                      <div className="relative aspect-[16/10] rounded-lg overflow-hidden bg-[#EEF3FA]">
                        <ResilientImage
                          src={prop.images[0]}
                          alt={prop.title}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeCompare(prop.id)}
                          aria-label={`Remove ${prop.title}`}
                          className="absolute top-1.5 right-1.5 size-6 rounded-full bg-white/90 text-[#1F2937] grid place-items-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <Link
                        to={`/properties/${prop.id}`}
                        onClick={() => setModalOpen(false)}
                        className="font-display text-sm font-medium text-[#0C2D6B] hover:underline block"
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
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Ref ID</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 font-mono text-xs text-[#0C2D6B]">
                    {prop.propertyRef || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Price</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 font-semibold text-[#9A3412] tabular-nums">
                    {formatCompactCurrency(prop.price)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Area</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 text-[#1F2937] tabular-nums">
                    {formatArea(prop.area, prop.areaUnit)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Rate / Sq. Ft.</td>
                {selectedProperties.map((prop) => {
                  const ppsf = computePricePerSqFt(prop.price, prop.area, prop.areaUnit);
                  return (
                    <td key={prop.id} className="py-3 px-3 text-[#1F2937] tabular-nums">
                      {ppsf !== null ? `₹${ppsf.toLocaleString('en-IN')}` : 'On Request'}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Location</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 text-[#374151]">
                    {prop.location}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Approvals</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 text-[#0F766E] font-medium">
                    {prop.approvalDetails || 'Clear Title'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#4B5563]">Road Access</td>
                {selectedProperties.map((prop) => (
                  <td key={prop.id} className="py-3 px-3 text-[#4B5563]">
                    {prop.roadAccess || '—'}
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
