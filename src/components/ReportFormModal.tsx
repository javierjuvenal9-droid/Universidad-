import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CAMPUS_BUILDINGS,
  CATEGORY_OPTIONS,
  CUSTODY_POINTS,
  ImageKey,
  ItemCategory,
  ITEM_IMAGE_ASSETS,
  ItemStatus,
  LostFoundItem,
  ReportType,
  VALIDATION_LIMITS,
} from '../types';
import { CreateReportInput, UpdateReportInput } from '../services/registryService';

interface ReportFormModalProps {
  isOpen: boolean;
  editingItem: LostFoundItem | null;
  onClose: () => void;
  onCreate: (input: CreateReportInput) => Promise<void>;
  onUpdate: (itemId: string, input: UpdateReportInput) => Promise<void>;
}

export function ReportFormModal({
  isOpen,
  editingItem,
  onClose,
  onCreate,
  onUpdate,
}: ReportFormModalProps) {
  const todayStr = new Date().toISOString().slice(0, 10);

  const [reportType, setReportType] = useState<ReportType>('encontrado');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('electronica');
  const [building, setBuilding] = useState(CAMPUS_BUILDINGS[0]);
  const [locationDetail, setLocationDetail] = useState('');
  const [eventDate, setEventDate] = useState(todayStr);
  const [description, setDescription] = useState('');
  const [custodyPoint, setCustodyPoint] = useState(CUSTODY_POINTS[0].name);
  const [imageKey, setImageKey] = useState<ImageKey>('none');
  const [status, setStatus] = useState<ItemStatus>('activo');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (editingItem) {
      setReportType(editingItem.reportType);
      setTitle(editingItem.title);
      setCategory(editingItem.category);
      setBuilding(editingItem.building);
      setLocationDetail(editingItem.locationDetail);
      setEventDate(editingItem.eventDate);
      setDescription(editingItem.description);
      setCustodyPoint(editingItem.custodyPoint || CUSTODY_POINTS[0].name);
      setImageKey(editingItem.imageKey);
      setStatus(editingItem.status);
    } else {
      setReportType('encontrado');
      setTitle('');
      setCategory('electronica');
      setBuilding(CAMPUS_BUILDINGS[0]);
      setLocationDetail('');
      setEventDate(todayStr);
      setDescription('');
      setCustodyPoint(CUSTODY_POINTS[0].name);
      setImageKey('none');
      setStatus('activo');
    }
  }, [isOpen, editingItem, todayStr]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      if (editingItem) {
        await onUpdate(editingItem.id, {
          title,
          category,
          building,
          locationDetail,
          eventDate,
          description,
          custodyPoint: reportType === 'encontrado' ? custodyPoint : '',
          imageKey,
          status,
        });
      } else {
        await onCreate({
          reportType,
          title,
          category,
          building,
          locationDetail,
          eventDate,
          description,
          custodyPoint: reportType === 'encontrado' ? custodyPoint : '',
          imageKey,
        });
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar el reporte.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="report-modal-title" className="font-display text-lg font-semibold text-slate-900">
            {editingItem ? `Editar registro ${editingItem.folioCode}` : 'Registrar objeto en el campus'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          {!editingItem && (
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-2">
                Tipo de reporte
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setReportType('encontrado')}
                  className={`py-2 px-3 text-sm font-medium rounded-md transition-colors ${
                    reportType === 'encontrado'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Objeto encontrado
                </button>
                <button
                  type="button"
                  onClick={() => setReportType('perdido')}
                  className={`py-2 px-3 text-sm font-medium rounded-md transition-colors ${
                    reportType === 'perdido'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Objeto perdido
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="item-title" className="text-xs font-medium text-slate-700">
                  Nombre o descripción breve del objeto
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {title.length}/{VALIDATION_LIMITS.TITLE_MAX}
                </span>
              </div>
              <input
                id="item-title"
                type="text"
                required
                minLength={VALIDATION_LIMITS.TITLE_MIN}
                maxLength={VALIDATION_LIMITS.TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Calculadora científica gris o Mochila azul"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="item-category" className="block text-xs font-medium text-slate-700 mb-1.5">
                Categoría
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                {reportType === 'encontrado' ? 'Fecha del hallazgo' : 'Fecha aproximada de extravío'}
              </label>
              <input
                id="item-date"
                type="date"
                required
                max={todayStr}
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="item-building" className="block text-xs font-medium text-slate-700 mb-1.5">
                Edificio o zona universitaria
              </label>
              <select
                id="item-building"
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CAMPUS_BUILDINGS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="item-location" className="text-xs font-medium text-slate-700">
                  Ubicación específica
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {locationDetail.length}/{VALIDATION_LIMITS.LOCATION_MAX}
                </span>
              </div>
              <input
                id="item-location"
                type="text"
                required
                minLength={VALIDATION_LIMITS.LOCATION_MIN}
                maxLength={VALIDATION_LIMITS.LOCATION_MAX}
                value={locationDetail}
                onChange={(e) => setLocationDetail(e.target.value)}
                placeholder="Ej. Aula B-204, 2do piso junto a ventanas"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {reportType === 'encontrado' && (
              <div className="sm:col-span-2">
                <label htmlFor="item-custody" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Punto de custodia asignado
                </label>
                <select
                  id="item-custody"
                  value={custodyPoint}
                  onChange={(e) => setCustodyPoint(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {CUSTODY_POINTS.map((cp) => (
                    <option key={cp.id} value={cp.name}>
                      {cp.name} ({cp.floor})
                    </option>
                  ))}
                  <option value="En resguardo directo con quien reporta">
                    En resguardo directo con quien reporta
                  </option>
                </select>
              </div>
            )}

            {editingItem && (
              <div className="sm:col-span-2">
                <label htmlFor="item-status" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Estado del registro
                </label>
                <select
                  id="item-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ItemStatus)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="activo">Vigente</option>
                  <option value="en_revision">En verificación</option>
                  <option value="entregado">Entregado</option>
                </select>
              </div>
            )}

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="item-description" className="text-xs font-medium text-slate-700">
                  Características generales (evita publicar números de serie o datos confidenciales)
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {description.length}/{VALIDATION_LIMITS.DESCRIPTION_MAX}
                </span>
              </div>
              <textarea
                id="item-description"
                rows={3}
                required
                minLength={VALIDATION_LIMITS.DESCRIPTION_MIN}
                maxLength={VALIDATION_LIMITS.DESCRIPTION_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Color, marca general, estado físico y contexto del hallazgo o extravío..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="item-image" className="block text-xs font-medium text-slate-700 mb-1.5">
                Referencia visual (opcional)
              </label>
              <select
                id="item-image"
                value={imageKey}
                onChange={(e) => setImageKey(e.target.value as ImageKey)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="none">Ficha documental sin fotografía</option>
                <option value="laptop">{ITEM_IMAGE_ASSETS.laptop.label}</option>
                <option value="headphones">{ITEM_IMAGE_ASSETS.headphones.label}</option>
                <option value="keys">{ITEM_IMAGE_ASSETS.keys.label}</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Guardando...'
                : editingItem
                ? 'Guardar cambios'
                : 'Publicar registro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
