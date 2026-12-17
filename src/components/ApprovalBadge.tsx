import { ShieldCheck } from 'lucide-react';

interface ApprovalBadgeProps {
  approvalText?: string;
  reraNumber?: string;
  approvalNumber?: string;
  compact?: boolean;
  className?: string;
}

export function extractApprovalTags(
  approvalText?: string,
  reraNumber?: string
): string[] {
  const raw = String(approvalText || '').trim();
  const tags: string[] = [];

  if (/\bDTCP\b/i.test(raw)) tags.push('DTCP Approved');
  if (/\bCMDA\b/i.test(raw)) tags.push('CMDA Approved');
  if (/\bRERA\b/i.test(raw) || (reraNumber && reraNumber.trim())) tags.push('RERA Registered');

  if (tags.length === 0 && raw) {
    if (/\bpatta\b/i.test(raw)) {
      tags.push('Registered Patta');
    } else if (/verified|approved|clear/i.test(raw)) {
      tags.push('Verified Title');
    }
  }

  return tags;
}

export function ApprovalBadge({
  approvalText,
  reraNumber,
  approvalNumber,
  compact = false,
  className = '',
}: ApprovalBadgeProps) {
  const tags = extractApprovalTags(approvalText, reraNumber);
  if (tags.length === 0 && !approvalNumber) return null;

  const primaryLabel = tags[0] || approvalText || 'Verified Approval';

  return (
    <span
      title={[approvalText, approvalNumber ? `Approval: ${approvalNumber}` : '', reraNumber ? `RERA: ${reraNumber}` : '']
        .filter(Boolean)
        .join(' · ')}
      className={`inline-flex items-center gap-1.5 rounded bg-[#EBF7F5] border border-[#0F766E]/25 text-[#0F766E] font-semibold whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${className}`}
    >
      <ShieldCheck className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} aria-hidden="true" />
      <span>{primaryLabel}</span>
      {!compact && tags.length > 1 && (
        <span className="text-[#4B5563] font-medium">+{tags.length - 1}</span>
      )}
    </span>
  );
}
