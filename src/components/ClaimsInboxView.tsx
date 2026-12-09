import { ArrowUpRight, Inbox } from 'lucide-react';
import { ItemClaim, LostFoundItem } from '../types';

interface ClaimsInboxViewProps {
  claims: ItemClaim[];
  itemsById: Record<string, LostFoundItem>;
  currentUid: string;
  loading: boolean;
  onInspectItem: (item: LostFoundItem) => void;
  onBackToCatalog: () => void;
}

export function ClaimsInboxView({
  claims,
  itemsById,
  currentUid,
  loading,
  onInspectItem,
  onBackToCatalog,
}: ClaimsInboxViewProps) {
  const receivedClaims = claims.filter((c) => c.itemReporterUid === currentUid);
  const sentClaims = claims.filter((c) => c.claimantUid === currentUid);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
        Consultando solicitudes de verificación vinculadas a tu cuenta...
      </div>
    );
  }

  if (claims.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
        <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
          <Inbox className="w-5 h-5" />
        </div>
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Sin solicitudes activas
        </h2>
        <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
          Aquí aparecerán los reclamos de propiedad que envíes sobre objetos encontrados, así como las respuestas que recibas en tus propios reportes.
        </p>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="mt-5 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
        >
          Explorar registro general
        </button>
      </div>
    );
  }

  const renderSection = (title: string, subtitle: string, list: ItemClaim[]) => (
    <section className="space-y-3">
      <div>
        <h3 className="font-display text-base font-semibold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      {list.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-5 text-xs text-slate-500">
          No hay registros en esta sección.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
          {list.map((claim) => {
            const parentItem = itemsById[claim.itemId];
            return (
              <div
                key={claim.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      {claim.claimType === 'reclamo_propiedad'
                        ? 'Reclamo de propiedad'
                        : 'Aviso de hallazgo'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        claim.status === 'aprobada'
                          ? 'text-emerald-700'
                          : claim.status === 'rechazada'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {claim.status === 'aprobada'
                        ? 'Aprobada'
                        : claim.status === 'rechazada'
                        ? 'Rechazada'
                        : 'Pendiente'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{claim.claimantName}</span>
                  </div>
                  <div className="font-display text-base font-semibold text-slate-900 truncate">
                    {claim.itemTitle}
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">{claim.proofDetails}</p>
                  <div className="text-xs text-slate-500">
                    Contacto: <span className="font-medium text-slate-800">{claim.contactInfo}</span>
                  </div>
                </div>

                {parentItem && (
                  <button
                    type="button"
                    onClick={() => onInspectItem(parentItem)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <span>Ver caso</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-8">
      {renderSection(
        'Solicitudes recibidas en tus reportes',
        'Revisa los detalles de verificación y aprueba o rechaza entregas.',
        receivedClaims
      )}
      {renderSection(
        'Solicitudes enviadas por ti',
        'Seguimiento de tus reclamos de propiedad y avisos de hallazgo.',
        sentClaims
      )}
    </div>
  );
}
