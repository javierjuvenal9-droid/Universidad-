import { CheckCircle2, Clock, Compass, Search } from 'lucide-react';
import { ItemStatus, REPORT_TYPE_LABELS, ReportType, STATUS_LABELS } from '../types';

export function ReportTypeIndicator({ reportType }: { reportType: ReportType }) {
  if (reportType === 'perdido') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 whitespace-nowrap">
        <Search className="w-3.5 h-3.5 shrink-0" />
        <span>{REPORT_TYPE_LABELS.perdido}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
      <Compass className="w-3.5 h-3.5 shrink-0" />
      <span>{REPORT_TYPE_LABELS.encontrado}</span>
    </span>
  );
}

export function ItemStatusIndicator({ status }: { status: ItemStatus }) {
  if (status === 'entregado') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{STATUS_LABELS.entregado}</span>
      </span>
    );
  }
  if (status === 'en_revision') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{STATUS_LABELS.en_revision}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>{STATUS_LABELS.activo}</span>
    </span>
  );
}
