import React, { useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  Edit3,
  MapPin,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  CATEGORY_LABELS,
  ItemClaim,
  LostFoundItem,
  VALIDATION_LIMITS,
} from '../types';
import { loadItemClaims, resolveClaim, submitClaim } from '../services/registryService';
import { ItemMedia } from './ItemMedia';
import { ItemStatusIndicator, ReportTypeIndicator } from './StatusText';

interface ItemDetailDrawerProps {
  item: LostFoundItem | null;
  currentUser: User;
  isAdmin: boolean;
  onClose: () => void;
  onEdit: (item: LostFoundItem) => void;
  onDelete: (itemId: string) => Promise<void>;
  onMarkDelivered: (item: LostFoundItem) => Promise<void>;
}

export function ItemDetailDrawer({
  item,
  currentUser,
  isAdmin,
  onClose,
  onEdit,
  onDelete,
  onMarkDelivered,
}: ItemDetailDrawerProps) {
  const [claims, setClaims] = useState<ItemClaim[]>([]);
  const [loadingClaims, setLoadingClaims] = useState(false);
  const [contactInfo, setContactInfo] = useState(currentUser.email || '');
  const [proofDetails, setProofDetails] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [claimFeedback, setClaimFeedback] = useState('');
  const [claimError, setClaimError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

  const isReporter = item ? item.reporterUid === currentUser.uid : false;
  const canManage = isReporter || isAdmin;

  useEffect(() => {
    setConfirmDelete(false);
    setClaimFeedback('');
    setClaimError('');
    setProofDetails('');
    setContactInfo(currentUser.email || '');

    if (!item) {
      setClaims([]);
      return;
    }

    let cancelled = false;
    setLoadingClaims(true);
    loadItemClaims(item, currentUser.uid, isAdmin)
      .then((list) => {
        if (!cancelled) setClaims(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setClaimError(err instanceof Error ? err.message : 'Error al cargar solicitudes.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingClaims(false);
      });

    return () => {
      cancelled = true;
    };
  }, [item, currentUser.uid, currentUser.email, isAdmin]);

  if (!item) return null;

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError('');
    setClaimFeedback('');
    setSubmittingClaim(true);
    try {
      await submitClaim(currentUser, item, { contactInfo, proofDetails });
      setProofDetails('');
      setClaimFeedback(
        item.reportType === 'encontrado'
          ? 'Tu solicitud de propiedad fue enviada. Solo el responsable del resguardo podrá ver tu contacto.'
          : 'Tu aviso de hallazgo fue registrado y notificado al propietario.'
      );
      const updated = await loadItemClaims(item, currentUser.uid, isAdmin);
      setClaims(updated);
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'No se pudo enviar la solicitud.');
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleResolve = async (claim: ItemClaim, decision: 'aprobada' | 'rechazada') => {
    setResolvingId(claim.id);
    try {
      const note = resolutionNotes[claim.id] || (decision === 'aprobada' ? 'Identidad y detalles verificados.' : 'Los detalles no coinciden con el objeto.');
      await resolveClaim(item, claim, decision, note);
      const updated = await loadItemClaims(item, currentUser.uid, isAdmin);
      setClaims(updated);
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-item-title"
    >
      <div className="bg-white border-l border-slate-200 w-full max-w-xl h-full flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono tabular-nums text-xs font-semibold text-slate-500">
              {item.folioCode}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              /
            </span>
            <ReportTypeIndicator reportType={item.reportType} />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <ItemMedia
            imageKey={item.imageKey}
            category={item.category}
            title={item.title}
            folioCode={item.folioCode}
            className="aspect-[16/10] rounded-lg border border-slate-200"
          />

          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mb-2">
              <span>{CATEGORY_LABELS[item.category]}</span>
              <span aria-hidden="true">·</span>
              <ItemStatusIndicator status={item.status} />
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{item.claimCount} solicitudes</span>
            </div>
            <h2 id="drawer-item-title" className="font-display text-2xl font-semibold text-slate-900">
              {item.title}
            </h2>
            <p className="mt-3 text-sm text-slate-700 leading-relaxed">{item.description}</p>
          </div>

          <div className="border-t border-b border-slate-200 py-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-slate-500">Edificio</div>
                <div className="font-medium text-slate-900">{item.building}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-slate-500">Ubicación exacta</div>
                <div className="font-medium text-slate-900">{item.locationDetail}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-slate-500">Fecha del evento</div>
                <div className="font-mono tabular-nums font-medium text-slate-900">{item.eventDate}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <UserIcon className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs text-slate-500">Reportado por</div>
                <div className="font-medium text-slate-900">{item.reporterName}</div>
              </div>
            </div>
            {item.custodyPoint && (
              <div className="sm:col-span-2 flex items-start gap-2.5 pt-1">
                <ShieldCheck className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">Punto de custodia</div>
                  <div className="font-medium text-slate-900">{item.custodyPoint}</div>
                </div>
              </div>
            )}
          </div>

          {/* Owner / Admin controls */}
          {canManage && (
            <div className="flex flex-wrap items-center justify-between gap-3 py-1">
              <div className="flex flex-wrap items-center gap-2">
                {(item.status !== 'entregado' || isAdmin) && (
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar reporte
                  </button>
                )}
                {item.status !== 'entregado' && (
                  <button
                    type="button"
                    onClick={() => onMarkDelivered(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Marcar entregado
                  </button>
                )}
              </div>

              {(item.status !== 'entregado' || isAdmin) && (
                <div>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Eliminar
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDelete(item.id);
                          onClose();
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-rose-700 rounded-lg hover:bg-rose-800"
                      >
                        Confirmar eliminación
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Claim / Sighting Submission Form for non-reporters */}
          {!isReporter && item.status !== 'entregado' && (
            <section className="pt-2">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-1">
                {item.reportType === 'encontrado'
                  ? 'Solicitar entrega o reclamar propiedad'
                  : 'Avisar que encontraste este objeto'}
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Tu información de contacto permanece privada y solo es visible para quien publicó este caso y la oficina de custodia.
              </p>

              {claimFeedback && (
                <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  {claimFeedback}
                </div>
              )}
              {claimError && (
                <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {claimError}
                </div>
              )}

              <form onSubmit={handleClaimSubmit} className="space-y-3">
                <div>
                  <label htmlFor="claim-contact" className="block text-xs font-medium text-slate-700 mb-1">
                    Correo institucional o teléfono de contacto
                  </label>
                  <input
                    id="claim-contact"
                    type="text"
                    required
                    minLength={VALIDATION_LIMITS.CONTACT_MIN}
                    maxLength={VALIDATION_LIMITS.CONTACT_MAX}
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="nombre@universidad.edu o 55-1234-5678"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="claim-proof" className="text-xs font-medium text-slate-700">
                      {item.reportType === 'encontrado'
                        ? 'Detalles de verificación (calcomanías, contenido o señas particulares)'
                        : 'Detalles del hallazgo y punto donde se entregó'}
                    </label>
                    <span className="text-xs font-mono tabular-nums text-slate-400">
                      {proofDetails.length}/{VALIDATION_LIMITS.PROOF_MAX}
                    </span>
                  </div>
                  <textarea
                    id="claim-proof"
                    rows={3}
                    required
                    minLength={VALIDATION_LIMITS.PROOF_MIN}
                    maxLength={VALIDATION_LIMITS.PROOF_MAX}
                    value={proofDetails}
                    onChange={(e) => setProofDetails(e.target.value)}
                    placeholder={
                      item.reportType === 'encontrado'
                        ? 'Describe un detalle que no aparece en el registro público para acreditar que es tuyo...'
                        : 'Indica en qué lugar exacto lo viste o en qué módulo de custodia quedó resguardado...'
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingClaim}
                  className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
                >
                  {submittingClaim
                    ? 'Enviando solicitud...'
                    : item.reportType === 'encontrado'
                    ? 'Enviar reclamo de propiedad'
                    : 'Enviar aviso de hallazgo'}
                </button>
              </form>
            </section>
          )}

          {/* Claims List (visible to reporter, admin, or claimant's own submissions) */}
          {(canManage || claims.length > 0) && (
            <section className="pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {canManage ? 'Solicitudes recibidas' : 'Tus solicitudes en este caso'}
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {claims.length} registradas
                </span>
              </div>

              {loadingClaims ? (
                <div className="text-xs text-slate-500 py-4">Cargando solicitudes...</div>
              ) : claims.length === 0 ? (
                <div className="text-xs text-slate-500 py-3">
                  Aún no hay solicitudes de verificación registradas para este objeto.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/50">
                  {claims.map((claim) => (
                    <div key={claim.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900">{claim.claimantName}</span>
                        <span
                          className={`font-medium ${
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
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{claim.proofDetails}</p>
                      <div className="text-xs text-slate-500">
                        Contacto: <span className="font-medium text-slate-800">{claim.contactInfo}</span>
                      </div>

                      {claim.resolutionNote && (
                        <div className="text-xs text-slate-600 pt-1">
                          Nota de resolución: {claim.resolutionNote}
                        </div>
                      )}

                      {canManage && claim.status === 'pendiente' && (
                        <div className="pt-2 space-y-2">
                          <input
                            type="text"
                            maxLength={VALIDATION_LIMITS.RESOLUTION_MAX}
                            value={resolutionNotes[claim.id] || ''}
                            onChange={(e) =>
                              setResolutionNotes((prev) => ({
                                ...prev,
                                [claim.id]: e.target.value,
                              }))
                            }
                            placeholder="Nota opcional de entrega o motivo..."
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={resolvingId === claim.id}
                              onClick={() => handleResolve(claim, 'aprobada')}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800 disabled:opacity-60"
                            >
                              Aprobar y marcar entregado
                            </button>
                            <button
                              type="button"
                              disabled={resolvingId === claim.id}
                              onClick={() => handleResolve(claim, 'rechazada')}
                              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-60"
                            >
                              Rechazar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
