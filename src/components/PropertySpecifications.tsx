import { CalendarDays, Compass, FileCheck2, Hash, Maximize2, Route, Tag } from 'lucide-react';
import type { Property } from '../types/realEstate';
import { formatArea, formatDate } from '../utils/formatters';

interface PropertySpecificationsProps {
  property: Property;
}

export function PropertySpecifications({ property }: PropertySpecificationsProps) {
  const specs = [
    {
      label: 'Plot Area & Unit',
      value: formatArea(property.area, property.areaUnit),
      icon: Maximize2,
    },
    {
      label: 'Property Type',
      value: property.propertyType || 'Plot / Land',
      icon: Tag,
    },
    {
      label: 'Location & District',
      value: [property.town, property.district].filter(Boolean).join(', ') || property.location,
      icon: Compass,
    },
    {
      label: 'Road Access',
      value: property.roadAccess || 'Surveyed road frontage',
      icon: Route,
    },
    {
      label: 'Approval Status',
      value: property.approvalDetails || 'Verified title & deed review',
      icon: FileCheck2,
    },
    {
      label: 'Reference ID',
      value: property.propertyRef || property.id.slice(0, 10).toUpperCase(),
      icon: Hash,
    },
    {
      label: 'Listed On',
      value: formatDate(property.createdAt),
      icon: CalendarDays,
    },
  ];

  return (
    <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8">
      <h2 className="font-display text-2xl font-medium text-[#0C2D6B] mb-5">
        Property Specifications
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {specs.map((spec) => {
          const Icon = spec.icon;
          return (
            <div
              key={spec.label}
              className="p-4 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] flex items-start gap-3"
            >
              <div className="size-9 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#4B5563]">{spec.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-[#0C2D6B] break-words tabular-nums">
                  {spec.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
