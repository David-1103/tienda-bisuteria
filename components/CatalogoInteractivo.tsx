'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AddToCartButton } from '@/components/AddToCartButton';

export type Seccion = {
  id: number;
  titulo: string;
  slug: string;
  subtitulo: string | null;
  orden: number;
  activa: boolean;
  seccion_padre_id?: number | null;
};

export type Producto = {
  id: number | string;
  nombre: string;
  descripcion: string | null;
  materiales?: string | null;
  precio: number;
  stock: number;
  categoria: string | null;
  seccion_id?: number | null;
  imagen_url: string | null;
  imagenes_galeria?: string[] | null;
};

function formatearPrecio(precio: number) {
  return `$${Number(precio).toFixed(2)}`;
}

function crearSlug(texto: string) {
  return (
    texto
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'seccion'
  );
}

function normalizarTexto(texto: string) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function obtenerFotos(producto: Producto): string[] {
  const urls = [
    ...(producto.imagen_url ? [producto.imagen_url] : []),
    ...(Array.isArray(producto.imagenes_galeria) ? producto.imagenes_galeria : []),
  ].filter(Boolean);

  return Array.from(new Set(urls));
}

function TarjetaProducto({
  producto,
  onAbrirDetalle,
}: {
  producto: Producto;
  onAbrirDetalle: (producto: Producto) => void;
}) {
  const fotos = obtenerFotos(producto);
  const portada = fotos[0] ?? null;
  const agotado = producto.stock <= 0;
  const pocoStock = producto.stock > 0 && producto.stock <= 5;

  return (
    <article className="group flex flex-col justify-between border border-neutral-200/80 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-400">
      <div>
        <button
          type="button"
          onClick={() => onAbrirDetalle(producto)}
          aria-label={`Ver detalles de ${producto.nombre}`}
          className="relative block aspect-[4/5] w-full cursor-pointer overflow-hidden bg-[#F3EFE9] text-left"
        >
          {portada ? (
            <img
              src={portada}
              alt={producto.nombre}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#F3EFE9]">
              <span className="font-serif text-xs uppercase tracking-[0.22em] text-neutral-500">
                {producto.categoria || 'Bisutería'}
              </span>
            </div>
          )}

          {agotado ? (
            <span className="absolute top-3 left-3 bg-neutral-950 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest text-white">
              Agotado
            </span>
          ) : pocoStock ? (
            <span className="absolute top-3 left-3 bg-white/95 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest text-neutral-900">
              Últimas {producto.stock}
            </span>
          ) : null}

          {fotos.length > 1 && (
            <span className="absolute top-3 right-3 bg-neutral-950/80 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-white backdrop-blur-xs">
              {fotos.length} vistas
            </span>
          )}

          <span className="absolute right-3 bottom-3 bg-neutral-950/85 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            Vista rápida
          </span>
        </button>

        <div className="p-5 pb-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#9A7B4F]">
            {producto.categoria || 'Sin categoría'}
          </p>
          <h4 className="mt-1.5">
            <button
              type="button"
              onClick={() => onAbrirDetalle(producto)}
              className="cursor-pointer text-left text-base font-medium tracking-tight text-neutral-950 transition-colors hover:text-[#9A7B4F]"
            >
              {producto.nombre}
            </button>
          </h4>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-500">
            {producto.descripcion ||
              'Pieza de bisutería artesanal ideal para cualquier ocasión.'}
          </p>
        </div>
      </div>

      <div className="p-5 pt-4">
        <div className="mb-4 flex items-center justify-between border-t border-neutral-200 pt-3">
          <span className="text-lg font-semibold tracking-wide text-neutral-950">
            {formatearPrecio(producto.precio)}
          </span>

          {agotado ? (
            <span className="text-[11px] font-medium text-red-700">Agotado</span>
          ) : (
            <span
              className={`text-[11px] font-medium ${
                pocoStock ? 'text-[#9A7B4F]' : 'text-neutral-500'
              }`}
            >
              {producto.stock} {producto.stock === 1 ? 'disponible' : 'disponibles'}
            </span>
          )}
        </div>

        <AddToCartButton
          producto={{
            id: producto.id,
            nombre: producto.nombre,
            precio: producto.precio,
            stock: producto.stock,
            categoria: producto.categoria,
          }}
        />
      </div>
    </article>
  );
}

function BloqueSeccionRaiz({
  seccion,
  subsecciones,
  productos,
  onAbrirDetalle,
}: {
  seccion: Seccion;
  subsecciones: Seccion[];
  productos: Producto[];
  onAbrirDetalle: (producto: Producto) => void;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [subActiva, setSubActiva] = useState<string>('todas');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const subIds = new Set(subsecciones.map((s) => s.id));
  const directos = productos.filter((p) => p.seccion_id === seccion.id);
  const enSubsecciones = productos.filter(
    (p) => p.seccion_id != null && subIds.has(p.seccion_id)
  );
  const totalEnGrupo = directos.length + enSubsecciones.length;

  if (totalEnGrupo === 0) return null;

  const subseccionesVisibles =
    subActiva === 'todas'
      ? subsecciones
      : subsecciones.filter((s) => String(s.id) === subActiva);

  const mostrarDirectos = subActiva === 'todas' || subActiva === 'directos';

  return (
    <section
      ref={ref}
      id={`sec-${seccion.slug || crearSlug(seccion.titulo)}`}
      className={`scroll-mt-24 transition-all duration-700 ease-out ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      }`}
    >
      <div className="mb-6 flex flex-col gap-3 border-b border-neutral-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="font-serif text-2xl text-neutral-950">{seccion.titulo}</h3>
          {seccion.subtitulo && (
            <p className="mt-1 text-xs text-neutral-500">{seccion.subtitulo}</p>
          )}
        </div>
        <span className="text-xs text-neutral-500">
          {totalEnGrupo} {totalEnGrupo === 1 ? 'pieza' : 'piezas'}
        </span>
      </div>

      {subsecciones.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubActiva('todas')}
            className={`cursor-pointer border px-3 py-1 text-[11px] uppercase tracking-[0.14em] transition-colors ${
              subActiva === 'todas'
                ? 'border-neutral-950 bg-neutral-950 text-white'
                : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-950'
            }`}
          >
            Todas ({totalEnGrupo})
          </button>

          {directos.length > 0 && (
            <button
              type="button"
              onClick={() => setSubActiva('directos')}
              className={`cursor-pointer border px-3 py-1 text-[11px] uppercase tracking-[0.14em] transition-colors ${
                subActiva === 'directos'
                  ? 'border-neutral-950 bg-neutral-950 text-white'
                  : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-950'
              }`}
            >
              General ({directos.length})
            </button>
          )}

          {subsecciones.map((sub) => {
            const count = productos.filter((p) => p.seccion_id === sub.id).length;
            if (count === 0) return null;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSubActiva(String(sub.id))}
                className={`cursor-pointer border px-3 py-1 text-[11px] uppercase tracking-[0.14em] transition-colors ${
                  subActiva === String(sub.id)
                    ? 'border-neutral-950 bg-neutral-950 text-white'
                    : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-950'
                }`}
              >
                {sub.titulo} ({count})
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-12">
        {mostrarDirectos && directos.length > 0 && (
          <div>
            {subsecciones.length > 0 && (
              <h4 className="mb-5 font-serif text-lg text-neutral-800">General</h4>
            )}
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {directos.map((producto) => (
                <TarjetaProducto
                  key={producto.id}
                  producto={producto}
                  onAbrirDetalle={onAbrirDetalle}
                />
              ))}
            </div>
          </div>
        )}

        {subseccionesVisibles.map((sub) => {
          const itemsSub = productos.filter((p) => p.seccion_id === sub.id);
          if (itemsSub.length === 0) return null;

          return (
            <div key={sub.id} id={`sub-${sub.slug || crearSlug(sub.titulo)}`}>
              <div className="mb-5 flex items-end justify-between border-b border-neutral-200/70 pb-2">
                <div>
                  <h4 className="font-serif text-xl text-neutral-900">{sub.titulo}</h4>
                  {sub.subtitulo && (
                    <p className="text-xs text-neutral-500">{sub.subtitulo}</p>
                  )}
                </div>
                <span className="text-xs text-neutral-400">
                  {itemsSub.length} {itemsSub.length === 1 ? 'pieza' : 'piezas'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {itemsSub.map((producto) => (
                  <TarjetaProducto
                    key={producto.id}
                    producto={producto}
                    onAbrirDetalle={onAbrirDetalle}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function CatalogoInteractivo({
  productos,
  secciones = [],
}: {
  productos: Producto[];
  secciones?: Seccion[];
}) {
  const [busqueda, setBusqueda] = useState('');
  const [seccionActiva, setSeccionActiva] = useState<string>('todas');
  const [productoActivo, setProductoActivo] = useState<Producto | null>(null);
  const [indiceFoto, setIndiceFoto] = useState(0);

  const fotosModal = useMemo(
    () => (productoActivo ? obtenerFotos(productoActivo) : []),
    [productoActivo]
  );

  useEffect(() => {
    setIndiceFoto(0);
  }, [productoActivo?.id]);

  useEffect(() => {
    if (!productoActivo) return;

    const manejarTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProductoActivo(null);
      } else if (e.key === 'ArrowRight' && fotosModal.length > 1) {
        setIndiceFoto((prev) => (prev + 1) % fotosModal.length);
      } else if (e.key === 'ArrowLeft' && fotosModal.length > 1) {
        setIndiceFoto((prev) => (prev - 1 + fotosModal.length) % fotosModal.length);
      }
    };

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', manejarTecla);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', manejarTecla);
    };
  }, [productoActivo, fotosModal.length]);

  const seccionesRaiz = useMemo(
    () => secciones.filter((s) => s.seccion_padre_id == null),
    [secciones]
  );

  const subseccionesPorPadre = useMemo(() => {
    const mapa = new Map<number, Seccion[]>();
    for (const s of secciones) {
      if (s.seccion_padre_id != null) {
        const arr = mapa.get(s.seccion_padre_id) ?? [];
        arr.push(s);
        mapa.set(s.seccion_padre_id, arr);
      }
    }
    return mapa;
  }, [secciones]);

  const productosFiltrados = useMemo(() => {
    const consulta = normalizarTexto(busqueda);

    return productos.filter((producto) => {
      if (seccionActiva !== 'todas') {
        const padreId = Number(seccionActiva);
        const hijos = (subseccionesPorPadre.get(padreId) ?? []).map((s) => s.id);
        const idsPermitidos = new Set<number>([padreId, ...hijos]);
        if (producto.seccion_id == null || !idsPermitidos.has(producto.seccion_id)) {
          return false;
        }
      }

      if (!consulta) return true;

      return [
        producto.nombre,
        producto.descripcion ?? '',
        producto.materiales ?? '',
        producto.categoria ?? '',
      ].some((campo) => normalizarTexto(campo).includes(consulta));
    });
  }, [productos, busqueda, seccionActiva, subseccionesPorPadre]);

  const hayFiltrosActivos = busqueda.trim() !== '' || seccionActiva !== 'todas';

  const limpiarFiltros = () => {
    setBusqueda('');
    setSeccionActiva('todas');
  };

  function anteriorFoto() {
    if (fotosModal.length <= 1) return;
    setIndiceFoto((prev) => (prev - 1 + fotosModal.length) % fotosModal.length);
  }

  function siguienteFoto() {
    if (fotosModal.length <= 1) return;
    setIndiceFoto((prev) => (prev + 1) % fotosModal.length);
  }

  const idsSeccionesActivas = new Set(secciones.map((s) => s.id));
  const sinSeccion = productosFiltrados.filter(
    (p) => p.seccion_id == null || !idsSeccionesActivas.has(p.seccion_id)
  );

  return (
    <div>
      {/* Barra de búsqueda y secciones raíz */}
      <div className="mb-12 flex flex-col gap-4 border-b border-neutral-200 pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>

            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar collar, aretes, perlas..."
              aria-label="Buscar productos"
              className="w-full border border-neutral-300 bg-white py-2.5 pr-9 pl-10 text-sm text-neutral-900 transition-colors placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />

            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-neutral-400 transition-colors hover:text-neutral-950"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 text-xs text-neutral-500 sm:justify-end">
            <span>
              Mostrando {productosFiltrados.length} de {productos.length}{' '}
              {productos.length === 1 ? 'pieza' : 'piezas'}
            </span>

            {hayFiltrosActivos && (
              <button
                type="button"
                onClick={limpiarFiltros}
                className="cursor-pointer font-medium text-neutral-900 underline underline-offset-4 transition-colors hover:text-[#9A7B4F]"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        {seccionesRaiz.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" aria-label="Filtrar por sección">
            <button
              type="button"
              onClick={() => setSeccionActiva('todas')}
              className={`cursor-pointer border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
                seccionActiva === 'todas'
                  ? 'border-[#9A7B4F] bg-[#9A7B4F] text-white'
                  : 'border-neutral-300 bg-[#FAF9F6] text-neutral-700 hover:border-neutral-950'
              }`}
            >
              Todas las secciones
            </button>

            {seccionesRaiz.map((sec) => {
              const activa = seccionActiva === String(sec.id);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setSeccionActiva(String(sec.id));
                    document
                      .getElementById(`sec-${sec.slug || crearSlug(sec.titulo)}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`cursor-pointer border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
                    activa
                      ? 'border-[#9A7B4F] bg-[#9A7B4F] text-white'
                      : 'border-neutral-300 bg-[#FAF9F6] text-neutral-700 hover:border-neutral-950'
                  }`}
                >
                  {sec.titulo}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Contenido */}
      {productosFiltrados.length === 0 ? (
        <div className="border border-neutral-200 bg-white px-6 py-14 text-center">
          <p className="font-serif text-lg text-neutral-900">
            No encontramos piezas con ese filtro.
          </p>
          <p className="mt-2 text-xs text-neutral-500">
            Prueba con otra palabra o revisa todas las secciones disponibles.
          </p>
          <button
            type="button"
            onClick={limpiarFiltros}
            className="mt-5 cursor-pointer bg-neutral-950 px-6 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#D4B98A] hover:text-neutral-950"
          >
            Ver toda la colección
          </button>
        </div>
      ) : (
        <div className="space-y-16">
          {seccionesRaiz.map((sec) => (
            <BloqueSeccionRaiz
              key={sec.id}
              seccion={sec}
              subsecciones={subseccionesPorPadre.get(sec.id) ?? []}
              productos={productosFiltrados}
              onAbrirDetalle={setProductoActivo}
            />
          ))}

          {sinSeccion.length > 0 && (
            <BloqueSeccionRaiz
              seccion={{
                id: -1,
                titulo: 'Otras piezas',
                slug: 'otras-piezas',
                subtitulo: 'Disponibles en el catálogo',
                orden: 999,
                activa: true,
                seccion_padre_id: null,
              }}
              subsecciones={[]}
              productos={sinSeccion}
              onAbrirDetalle={setProductoActivo}
            />
          )}
        </div>
      )}

      {/* Modal de vista rápida con carrusel multi-ángulo */}
      {productoActivo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/70 p-4 backdrop-blur-xs transition-opacity duration-200"
          onClick={() => setProductoActivo(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-producto-titulo"
        >
          <div
            className="relative grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto border border-neutral-200 bg-[#FAF9F6] shadow-2xl md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setProductoActivo(null)}
              aria-label="Cerrar vista rápida"
              className="absolute top-3 right-3 z-20 flex h-9 w-9 cursor-pointer items-center justify-center border border-neutral-300 bg-white/95 text-neutral-900 transition-colors hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>

            <div className="flex flex-col bg-[#F3EFE9] p-4">
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-neutral-200">
                {fotosModal[indiceFoto] ? (
                  <img
                    src={fotosModal[indiceFoto]}
                    alt={`${productoActivo.nombre} vista ${indiceFoto + 1}`}
                    className="h-full w-full object-cover transition-opacity duration-300"
                  />
                ) : (
                  <div className="flex h-full min-h-[260px] w-full items-center justify-center bg-[#F3EFE9]">
                    <span className="font-serif text-sm uppercase tracking-[0.22em] text-neutral-500">
                      {productoActivo.categoria || 'Bisutería'}
                    </span>
                  </div>
                )}

                {fotosModal.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={anteriorFoto}
                      aria-label="Vista anterior"
                      className="absolute top-1/2 left-3 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-neutral-950/75 text-white transition hover:bg-neutral-950"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={siguienteFoto}
                      aria-label="Siguiente vista"
                      className="absolute top-1/2 right-3 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-neutral-950/75 text-white transition hover:bg-neutral-950"
                    >
                      →
                    </button>
                    <span className="absolute right-3 bottom-3 bg-neutral-950/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest text-white">
                      {indiceFoto + 1} / {fotosModal.length}
                    </span>
                  </>
                )}

                {productoActivo.stock <= 0 ? (
                  <span className="absolute top-3 left-3 bg-neutral-950 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest text-white">
                    Agotado
                  </span>
                ) : productoActivo.stock <= 5 ? (
                  <span className="absolute top-3 left-3 bg-white/95 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest text-neutral-900">
                    Últimas {productoActivo.stock}
                  </span>
                ) : null}
              </div>

              {fotosModal.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {fotosModal.map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setIndiceFoto(idx)}
                      aria-label={`Ver vista ${idx + 1}`}
                      className={`h-16 w-16 shrink-0 cursor-pointer overflow-hidden border transition ${
                        idx === indiceFoto
                          ? 'border-neutral-950 ring-2 ring-neutral-950/20'
                          : 'border-neutral-300 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={url}
                        alt={`Miniatura ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#9A7B4F]">
                  {productoActivo.categoria || 'Sin categoría'}
                </p>

                <h3
                  id="modal-producto-titulo"
                  className="mt-2 pr-8 font-serif text-2xl leading-snug text-neutral-950 sm:text-3xl"
                >
                  {productoActivo.nombre}
                </h3>

                <p className="mt-4 text-sm leading-relaxed text-neutral-600">
                  {productoActivo.descripcion ||
                    'Pieza de bisutería artesanal ideal para cualquier ocasión.'}
                </p>

                {productoActivo.materiales && (
                  <div className="mt-4 border-t border-neutral-200 pt-3">
                    <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-400">
                      Materiales
                    </p>
                    <p className="mt-1 text-xs text-neutral-700">
                      {productoActivo.materiales}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-8 border-t border-neutral-200 pt-5">
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-2xl font-semibold tracking-wide text-neutral-950">
                    {formatearPrecio(productoActivo.precio)}
                  </span>

                  {productoActivo.stock <= 0 ? (
                    <span className="text-xs font-medium text-red-700">Agotado</span>
                  ) : (
                    <span
                      className={`text-xs font-medium ${
                        productoActivo.stock <= 5 ? 'text-[#9A7B4F]' : 'text-neutral-500'
                      }`}
                    >
                      {productoActivo.stock}{' '}
                      {productoActivo.stock === 1 ? 'disponible' : 'disponibles'}
                    </span>
                  )}
                </div>

                <AddToCartButton
                  producto={{
                    id: productoActivo.id,
                    nombre: productoActivo.nombre,
                    precio: productoActivo.precio,
                    stock: productoActivo.stock,
                    categoria: productoActivo.categoria,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}