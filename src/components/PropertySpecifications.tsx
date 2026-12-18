import type { Property } from '../types/realEstate';
import { computePricePerSqFt, formatArea, formatCurrency } from '../utils/formatters';

interface PropertySpecificationsProps {
  property: Property;
}

export function PropertySpecifications({ property }: PropertySpecificationsProps) {
  const perSqFt = computePricePerSqFt(property.price, property.area, property.areaUnit);
  const statusLabel =
    property.status === 'sold'
      ? 'Sold'
      : property.status === 'unavailable'
        ? 'Under Negotiation'
        : 'Available for Immediate Sale';

  const specs = [
    { label: 'Reference ID', value: property.propertyRef || '—', mono: true },
    { label: 'Category', value: property.propertyType || '—' },
    { label: 'Total Area', value: formatArea(property.area, property.areaUnit), tabular: true },
    {
      label: 'Rate / Sq. Ft.',
      value: perSqFt !== null ? `${formatCurrency(perSqFt)} / sq.ft` : 'On Request',
      tabular: true,
    },
    { label: 'District', value: property.district || property.location || '—' },
    { label: 'Town / Locality', value: property.town || property.location || '—' },
    { label: 'Approvals', value: property.approvalDetails || 'Clear Title Verified' },
    { label: 'Listing Status', value: statusLabel },
  ];

  return (
    <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8">
      <h2 className="font-display text-2xl font-medium text-[#0C2D6B] mb-5">
        Property Specifications
      </h2>
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {specs.map((spec) => (
          <div
            key={spec.label}
            className="p-3.5 rounded-lg bg-[#FFF8F1] border border-[#E7E0D8]"
          >
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
              {spec.label}
            </dt>
            <dd
              className={`mt-1 text-sm font-semibold text-[#0C2D6B] ${
                spec.mono ? 'font-mono' : ''
              } ${spec.tabular ? 'tabular-nums' : ''}`}
            >
              {spec.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
