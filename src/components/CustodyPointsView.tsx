import { Clock, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { CUSTODY_POINTS, ITEM_IMAGE_ASSETS } from '../types';

export function CustodyPointsView() {
  const campusAsset = ITEM_IMAGE_ASSETS.campus;

  return (
    <div className="space-y-8">
      {/* Editorial Hero Split */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-blue-700 mb-2">
              Red oficial de resguardo universitario
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight text-balance">
              Módulos de custodia y protocolo de entrega en campus
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-xl">
              Cualquier objeto hallado puede entregarse en el módulo de vigilancia o biblioteca más cercano. Los artículos de alto valor o identificaciones oficiales se concentran en Biblioteca Central y Atención Estudiantil tras 48 horas.
            </p>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <div className="font-semibold text-slate-900">1. Entrega segura</div>
              <div className="text-slate-500 mt-0.5">Registra el folio y deposita el objeto en caseta.</div>
            </div>
            <div>
              <div className="font-semibold text-slate-900">2. Validación</div>
              <div className="text-slate-500 mt-0.5">El propietario describe señas particulares en su solicitud.</div>
            </div>
            <div>
              <div className="font-semibold text-slate-900">3. Devolución</div>
              <div className="text-slate-500 mt-0.5">Presenta credencial universitaria vigente al recoger.</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-slate-100 min-h-[240px]">
          <img
            src={campusAsset.src}
            alt={campusAsset.alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Custody Points Grid */}
      <section>
        <h3 className="font-display text-lg font-semibold text-slate-900 mb-4">
          Horarios y ubicaciones de atención
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CUSTODY_POINTS.map((point) => (
            <article
              key={point.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-blue-700">{point.building}</span>
                  <span className="text-xs font-mono tabular-nums text-slate-500 inline-flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {point.extension}
                  </span>
                </div>
                <h4 className="font-display text-base font-semibold text-slate-900">
                  {point.name}
                </h4>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{point.notes}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {point.floor}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {point.hours}
                </span>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3 text-xs text-slate-600">
          <ShieldCheck className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
          <p className="leading-relaxed">
            Los objetos no reclamados después de 90 días naturales al cierre del semestre son canalizados al archivo general universitario conforme al reglamento interno de servicios estudiantiles.
          </p>
        </div>
      </section>
    </div>
  );
}
