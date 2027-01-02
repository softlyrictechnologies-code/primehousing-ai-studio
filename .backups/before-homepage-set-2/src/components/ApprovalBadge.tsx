import { ShieldCheck } from 'lucide-react';

interface ApprovalBadgeProps {
  approvalText: string;
  compact?: boolean;
}

export function ApprovalBadge({ approvalText, compact = false }: ApprovalBadgeProps) {
  const clean = approvalText.trim();
  if (!clean) return null;

  const upper = clean.toUpperCase();
  let label = clean;
  if (compact) {
    if (upper.includes('DTCP') && upper.includes('RERA')) {
      label = 'DTCP & RERA Approved';
    } else if (upper.includes('CMDA') && upper.includes('RERA')) {
      label = 'CMDA & RERA Approved';
    } else if (upper.includes('DTCP')) {
      label = 'DTCP Approved';
    } else if (upper.includes('CMDA')) {
      label = 'CMDA Approved';
    } else if (upper.includes('RERA')) {
      label = 'RERA Registered';
    } else if (upper.includes('PATTA')) {
      label = 'Clear Patta Title';
    } else if (clean.length > 34) {
      label = `${clean.slice(0, 32).trim()}…`;
    }
  }

  return (
    <span
      title={clean}
      className={`inline-flex items-center gap-1.5 rounded-md bg-[#EBF7F5] border border-[#0F766E]/25 text-[#0F766E] font-semibold ${
        compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-xs'
      }`}
    >
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate max-w-[220px]">{label}</span>
    </span>
  );
}
