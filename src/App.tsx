import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowUpRight,
  Database,
  LayoutGrid,
  LogIn,
  LogOut,
  Plus,
  Search,
  Table as TableIcon,
} from 'lucide-react';
import { auth, googleProvider, isCampusAdmin } from './firebase';
import {
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  CAMPUS_BUILDINGS,
  ItemCategory,
  ItemClaim,
  ITEM_IMAGE_ASSETS,
  LostFoundItem,
} from './types';
import {
  createReport,
  CreateReportInput,
  deleteReport,
  ensureUserProfile,
  loadMyRelatedClaims,
  seedCampusExamples,
  subscribePublicItems,
  updateReport,
  UpdateReportInput,
} from './services/registryService';
import { Header, NavSection } from './components/Header';
import { ItemMedia } from './components/ItemMedia';
import { ItemStatusIndicator, ReportTypeIndicator } from './components/StatusText';
import { ReportFormModal } from './components/ReportFormModal';
import { ItemDetailDrawer } from './components/ItemDetailDrawer';
import { CustodyPointsView } from './components/CustodyPointsView';
import { ClaimsInboxView } from './components/ClaimsInboxView';

type FilterTab = 'todos' | 'perdido' | 'encontrado' | 'entregado';
type ViewMode = 'grid' | 'table';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('registro');
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);

  const [filterTab, setFilterTab] = useState<FilterTab>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | 'todas'>('todas');
  const [buildingFilter, setBuildingFilter] = useState<string>('todos');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LostFoundItem | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const [myClaims, setMyClaims] = useState<ItemClaim[]>([]);
  const [loadingClaims, setLoadingClaims] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const adminUser = isCampusAdmin(user);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        ensureUserProfile(currentUser).catch((err) => {
          console.error('Error asegurando perfil:', err);
        });
      } else {
        setItems([]);
        setMyClaims([]);
        setSelectedItemId(null);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    setLoadingItems(true);
    setFirestoreError(null);

    const unsubscribe = subscribePublicItems(
      (list) => {
        setItems(list);
        setLoadingItems(false);
      },
      (err) => {
        setLoadingItems(false);
        setFirestoreError(err);
      }
    );

    return unsubscribe;
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !user || activeSection !== 'solicitudes') return;
    let cancelled = false;
    setLoadingClaims(true);
    loadMyRelatedClaims(items, user.uid, adminUser)
      .then((list) => {
        if (!cancelled) setMyClaims(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingClaims(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, activeSection, items, adminUser]);

  if (firestoreError) {
    throw firestoreError;
  }

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) || null,
    [items, selectedItemId]
  );

  const itemsById = useMemo(() => {
    const map: Record<string, LostFoundItem> = {};
    for (const item of items) {
      map[item.id] = item;
    }
    return map;
  }, [items]);

  const metrics = useMemo(() => {
    let lostActive = 0;
    let foundActive = 0;
    let delivered = 0;
    let mine = 0;
    for (const item of items) {
      if (item.status === 'entregado') {
        delivered += 1;
      } else if (item.reportType === 'perdido') {
        lostActive += 1;
      } else {
        foundActive += 1;
      }
      if (user && item.reporterUid === user.uid) {
        mine += 1;
      }
    }
    return { lostActive, foundActive, delivered, mine };
  }, [items, user]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (activeSection === 'mis_reportes' && user && item.reporterUid !== user.uid) {
        return false;
      }
      if (filterTab === 'perdido' && (item.reportType !== 'perdido' || item.status === 'entregado')) {
        return false;
      }
      if (filterTab === 'encontrado' && (item.reportType !== 'encontrado' || item.status === 'entregado')) {
        return false;
      }
      if (filterTab === 'entregado' && item.status !== 'entregado') {
        return false;
      }
      if (categoryFilter !== 'todas' && item.category !== categoryFilter) {
        return false;
      }
      if (buildingFilter !== 'todos' && item.building !== buildingFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.folioCode} ${item.title} ${item.description} ${item.building} ${item.locationDetail}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeSection, user, filterTab, categoryFilter, buildingFilter, searchQuery]);

  const handleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar sesión con Google. Verifica que las ventanas emergentes estén permitidas.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveSection('registro');
  };

  const handlePrimaryHeaderAction = () => {
    if (!user) {
      handleSignIn();
      return;
    }
    setEditingItem(null);
    setReportModalOpen(true);
  };

  const handleCreateReport = async (input: CreateReportInput) => {
    if (!user) return;
    const newId = await createReport(user, input);
    setSelectedItemId(newId);
  };

  const handleUpdateReport = async (itemId: string, input: UpdateReportInput) => {
    await updateReport(itemId, input);
  };

  const handleMarkDelivered = async (item: LostFoundItem) => {
    await updateReport(item.id, {
      title: item.title,
      category: item.category,
      building: item.building,
      locationDetail: item.locationDetail,
      eventDate: item.eventDate,
      description: item.description,
      custodyPoint: item.custodyPoint,
      imageKey: item.imageKey,
      status: 'entregado',
    });
  };

  const handleSeedExamples = async () => {
    if (!user || seeding) return;
    setSeeding(true);
    try {
      await seedCampusExamples(user);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Header
        activeSection={activeSection}
        onNavigate={(section) => setActiveSection(section)}
        isAuthenticated={Boolean(user)}
        onPrimaryAction={handlePrimaryHeaderAction}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {!authReady ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-sm text-slate-500">
            Verificando sesión universitaria...
          </div>
        ) : !user ? (
          /* Unauthenticated Campus Portal Entrance */
          <div className="space-y-10">
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-blue-700 mb-3">
                    Dirección de Servicios Estudiantiles · Campus Central
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
                    Registro universitario de objetos perdidos y encontrados
                  </h1>
                  <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                    Consulta artículos resguardados en biblioteca y facultades, reporta extravíos en tiempo real y acredita propiedad de forma privada sin exponer tus datos de contacto.
                  </p>

                  {authError && (
                    <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                      {authError}
                    </div>
                  )}

                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={handleSignIn}
                      className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
                    >
                      <LogIn className="w-4 h-4 shrink-0" />
                      <span>{signingIn ? 'Conectando...' : 'Acceder con cuenta Google'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('custodia')}
                      className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      <span>Consultar módulos de custodia</span>
                    </button>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">4</div>
                    <div className="text-slate-500 mt-0.5">Módulos en campus</div>
                  </div>
                  <div>
                    <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">90 d</div>
                    <div className="text-slate-500 mt-0.5">Plazo de resguardo</div>
                  </div>
                  <div>
                    <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">100%</div>
                    <div className="text-slate-500 mt-0.5">Contacto privado</div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 bg-slate-100 min-h-[280px]">
                <img
                  src={ITEM_IMAGE_ASSETS.campus.src}
                  alt={ITEM_IMAGE_ASSETS.campus.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </section>

            {activeSection === 'custodia' && <CustodyPointsView />}
          </div>
        ) : (
          /* Authenticated Workspace */
          <div className="space-y-6">
            {/* Workspace Context & Account Strip */}
            <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  {activeSection === 'registro' && 'Registro general del campus'}
                  {activeSection === 'mis_reportes' && 'Mis reportes publicados'}
                  {activeSection === 'solicitudes' && 'Solicitudes y entregas'}
                  {activeSection === 'custodia' && 'Puntos de custodia universitarios'}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{user.displayName || user.email}</span>
                  <span aria-hidden="true">·</span>
                  <span>{user.email}</span>
                  {adminUser && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-blue-700">Coordinación de Custodia</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 self-start sm:self-auto">
                {items.length === 0 && !loadingItems && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedExamples}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>{seeding ? 'Cargando...' : 'Cargar 6 ejemplos'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </section>

            {/* 4-Column KPI Summary Strip (Single Elevation, No Nested Cards) */}
            <section
              aria-label="Resumen operativo del registro"
              className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200"
            >
              <div className="p-5">
                <div className="text-xs text-slate-500">Perdidos vigentes</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-rose-700">
                  {metrics.lostActive}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-slate-500">Encontrados en resguardo</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-emerald-700">
                  {metrics.foundActive}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-slate-500">Entregas completadas</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-slate-900">
                  {metrics.delivered}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-slate-500">Publicados por ti</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-blue-700">
                  {metrics.mine}
                </div>
              </div>
            </section>

            {activeSection === 'custodia' ? (
              <CustodyPointsView />
            ) : activeSection === 'solicitudes' ? (
              <ClaimsInboxView
                claims={myClaims}
                itemsById={itemsById}
                currentUid={user.uid}
                loading={loadingClaims}
                onInspectItem={(item) => setSelectedItemId(item.id)}
                onBackToCatalog={() => setActiveSection('registro')}
              />
            ) : (
              /* Catalog View (Registro general or Mis reportes) */
              <div className="space-y-5">
                {/* Filter & Search Toolbar */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div
                    role="tablist"
                    aria-label="Filtrar por estado"
                    className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start overflow-x-auto max-w-full"
                  >
                    {(
                      [
                        { id: 'todos', label: 'Todos' },
                        { id: 'encontrado', label: 'Encontrados' },
                        { id: 'perdido', label: 'Perdidos' },
                        { id: 'entregado', label: 'Entregados' },
                      ] as { id: FilterTab; label: string }[]
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={filterTab === tab.id}
                        onClick={() => setFilterTab(tab.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          filterTab === tab.id
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 flex-1 lg:justify-end">
                    <div className="relative flex-1 min-w-[200px] max-w-xs">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar por folio, objeto o aula..."
                        aria-label="Buscar objetos"
                        className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <select
                      aria-label="Filtrar por categoría"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value as ItemCategory | 'todas')}
                      className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="todas">Todas las categorías</option>
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filtrar por edificio"
                      value={buildingFilter}
                      onChange={(e) => setBuildingFilter(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="todos">Todos los edificios</option>
                      {CAMPUS_BUILDINGS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>

                    <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        aria-label="Vista en cuadrícula"
                        className={`p-1.5 rounded-md transition-colors ${
                          viewMode === 'grid'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('table')}
                        aria-label="Vista en tabla"
                        className={`p-1.5 rounded-md transition-colors ${
                          viewMode === 'table'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        <TableIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Loading State */}
                {loadingItems ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
                      >
                        <div className="aspect-[4/3] bg-slate-100" />
                        <div className="p-5 space-y-3">
                          <div className="h-3 bg-slate-100 rounded w-1/2" />
                          <div className="h-5 bg-slate-100 rounded w-3/4" />
                          <div className="h-3 bg-slate-100 rounded w-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredItems.length === 0 ? (
                  /* Empty State */
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      {items.length === 0
                        ? 'El registro universitario aún no tiene reportes'
                        : 'Ningún objeto coincide con los filtros actuales'}
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                      {items.length === 0
                        ? 'Publica un objeto perdido o encontrado en el campus, o carga casos demostrativos para explorar el flujo completo.'
                        : 'Ajusta el término de búsqueda, edificio o categoría para ver más resultados.'}
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItem(null);
                          setReportModalOpen(true);
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Registrar objeto</span>
                      </button>
                      {items.length === 0 ? (
                        <button
                          type="button"
                          disabled={seeding}
                          onClick={handleSeedExamples}
                          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors"
                        >
                          <Database className="w-4 h-4" />
                          <span>{seeding ? 'Cargando...' : 'Cargar 6 registros de ejemplo'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setFilterTab('todos');
                            setCategoryFilter('todas');
                            setBuildingFilter('todos');
                            setSearchQuery('');
                          }}
                          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                        >
                          Limpiar filtros
                        </button>
                      )}
                    </div>
                  </div>
                ) : viewMode === 'grid' ? (
                  /* Architectural Card Grid */
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredItems.map((item) => (
                      <article
                        key={item.id}
                        className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
                      >
                        <div>
                          <ItemMedia
                            imageKey={item.imageKey}
                            category={item.category}
                            title={item.title}
                            folioCode={item.folioCode}
                          />

                          <div className="p-5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-2">
                              <ReportTypeIndicator reportType={item.reportType} />
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{item.folioCode}</span>
                              <span aria-hidden="true">·</span>
                              <span>{CATEGORY_LABELS[item.category]}</span>
                            </div>

                            <h3 className="font-display text-lg font-semibold text-slate-900 leading-snug line-clamp-2">
                              <button
                                type="button"
                                onClick={() => setSelectedItemId(item.id)}
                                className="text-left hover:text-blue-700 transition-colors focus-visible:outline-none focus-visible:underline"
                              >
                                {item.title}
                              </button>
                            </h3>

                            <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>

                            <div className="mt-4 text-xs text-slate-500 truncate">
                              {item.building} — {item.locationDetail}
                            </div>
                          </div>
                        </div>

                        <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <ItemStatusIndicator status={item.status} />
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{item.eventDate}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedItemId(item.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                          >
                            <span>Ver ficha</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  /* High-Density Operational Table */
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                            <th className="py-3 px-4 whitespace-nowrap">Folio</th>
                            <th className="py-3 px-4 whitespace-nowrap">Objeto</th>
                            <th className="py-3 px-4 whitespace-nowrap">Tipo</th>
                            <th className="py-3 px-4 whitespace-nowrap">Edificio / Custodia</th>
                            <th className="py-3 px-4 whitespace-nowrap">Fecha</th>
                            <th className="py-3 px-4 whitespace-nowrap">Estado</th>
                            <th className="py-3 px-4 text-right whitespace-nowrap">Solicitudes</th>
                            <th className="py-3 px-4 text-right whitespace-nowrap">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-sm">
                          {filteredItems.map((item) => (
                            <tr
                              key={item.id}
                              className="hover:bg-slate-50/80 transition-colors"
                            >
                              <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                                {item.folioCode}
                              </td>
                              <td className="py-3 px-4 max-w-[260px]">
                                <div className="font-medium text-slate-900 truncate">{item.title}</div>
                                <div className="text-xs text-slate-500 truncate">
                                  {CATEGORY_LABELS[item.category]}
                                </div>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <ReportTypeIndicator reportType={item.reportType} />
                              </td>
                              <td className="py-3 px-4 max-w-[240px]">
                                <div className="text-xs font-medium text-slate-800 truncate">
                                  {item.building}
                                </div>
                                <div className="text-xs text-slate-500 truncate">
                                  {item.custodyPoint || item.locationDetail}
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                                {item.eventDate}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <ItemStatusIndicator status={item.status} />
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                                {item.claimCount}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedItemId(item.id)}
                                  className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                                >
                                  Abrir
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Archivo Campus · Dirección de Servicios Estudiantiles</span>
          <span>Módulo central en Biblioteca Planta Baja · Lunes a viernes 08:00 – 20:00 h</span>
        </div>
      </footer>

      {user && (
        <>
          <ReportFormModal
            isOpen={reportModalOpen}
            editingItem={editingItem}
            onClose={() => {
              setReportModalOpen(false);
              setEditingItem(null);
            }}
            onCreate={handleCreateReport}
            onUpdate={handleUpdateReport}
          />

          <ItemDetailDrawer
            item={selectedItem}
            currentUser={user}
            isAdmin={adminUser}
            onClose={() => setSelectedItemId(null)}
            onEdit={(item) => {
              setEditingItem(item);
              setReportModalOpen(true);
            }}
            onDelete={deleteReport}
            onMarkDelivered={handleMarkDelivered}
          />
        </>
      )}
    </div>
  );
}
