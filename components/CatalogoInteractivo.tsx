'use client';

import { useEffect, useMemo, useState } from 'react';
import { AddToCartButton } from '@/components/AddToCartButton';

type Producto = {
  id: number | string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  stock: number;
  categoria: string | null;
  imagen_url: string | null;
};

function formatearPrecio(precio: number) {
  return `$${Number(precio).toFixed(2)}`;
}

function crearSlug(texto: string) {
  return texto.trim().toLowerCase().replace(/\s+/g, '-');
}

function normalizarTexto(texto: string) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function CatalogoInteractivo({ productos }: { productos: Producto[] }) {
  const [busqueda, setBusqueda] = useState('');
  const [categoriaActiva, setCategoriaActiva] = useState('Todas');
  const [productoActivo, setProductoActivo] = useState<Producto | null>(null);

  // Cerrar vista rápida con Esc y bloquear scroll del fondo mientras está abierta
  useEffect(() => {
    if (!productoActivo) return;

    const manejarTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProductoActivo(null);
    };

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', manejarTecla);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', manejarTecla);
    };
  }, [productoActivo]);

  const { categorias, conteos } = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const producto of productos) {
      const cat = producto.categoria?.trim() || 'Otros';
      mapa.set(cat, (mapa.get(cat) ?? 0) + 1);
    }
    return {
      categorias: Array.from(mapa.keys()),
      conteos: mapa,
    };
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    const consulta = normalizarTexto(busqueda);

    return productos.filter((producto) => {
      const catProducto = producto.categoria?.trim() || 'Otros';
      const coincideCategoria =
        categoriaActiva === 'Todas' || catProducto === categoriaActiva;

      if (!coincideCategoria) return false;
      if (!consulta) return true;

      return [
        producto.nombre,
        producto.descripcion ?? '',
        producto.categoria ?? '',
      ].some((campo) => normalizarTexto(campo).includes(consulta));
    });
  }, [productos, busqueda, categoriaActiva]);

  const porCategoria = useMemo(() => {
    return productosFiltrados.reduce(
      (grupos, producto) => {
        const cat = producto.categoria?.trim() || 'Otros';
        if (!grupos[cat]) grupos[cat] = [];
        grupos[cat].push(producto);
        return grupos;
      },
      {} as Record<string, Producto[]>
    );
  }, [productosFiltrados]);

  const nombresCategorias = Object.keys(porCategoria);
  const hayFiltrosActivos =
    busqueda.trim() !== '' || categoriaActiva !== 'Todas';

  const limpiarFiltros = () => {
    setBusqueda('');
    setCategoriaActiva('Todas');
  };

  return (
    <div>
      {/* Barra sutil de búsqueda y filtro por categoría */}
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

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filtrar por categoría"
        >
          <button
            type="button"
            onClick={() => setCategoriaActiva('Todas')}
            className={`cursor-pointer border px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
              categoriaActiva === 'Todas'
                ? 'border-neutral-950 bg-neutral-950 text-white'
                : 'border-neutral-300 bg-white text-neutral-600 hover:border-neutral-950 hover:text-neutral-950'
            }`}
          >
            Todas ({productos.length})
          </button>

          {categorias.map((categoria) => {
            const activa = categoriaActiva === categoria;
            return (
              <button
                key={categoria}
                type="button"
                onClick={() => setCategoriaActiva(categoria)}
                className={`cursor-pointer border px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
                  activa
                    ? 'border-neutral-950 bg-neutral-950 text-white'
                    : 'border-neutral-300 bg-white text-neutral-600 hover:border-neutral-950 hover:text-neutral-950'
                }`}
              >
                {categoria} ({conteos.get(categoria) ?? 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Resultado vacío */}
      {productosFiltrados.length === 0 ? (
        <div className="border border-neutral-200 bg-white px-6 py-14 text-center">
          <p className="font-serif text-lg text-neutral-900">
            No encontramos piezas con ese filtro.
          </p>
          <p className="mt-2 text-xs text-neutral-500">
            Prueba con otra palabra o revisa todas las categorías disponibles.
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
          {nombresCategorias.map((categoria) => {
            const items = porCategoria[categoria];
            const slug = crearSlug(categoria);

            return (
              <section
                key={categoria}
                id={`cat-${slug}`}
                className="scroll-mt-24"
              >
                <div className="mb-8 flex items-end justify-between border-b border-neutral-200 pb-3">
                  <h3 className="font-serif text-2xl text-neutral-950">
                    {categoria}
                  </h3>
                  <span className="text-xs text-neutral-500">
                    {items.length} {items.length === 1 ? 'pieza' : 'piezas'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((producto) => {
                    const agotado = producto.stock <= 0;
                    const pocoStock = producto.stock > 0 && producto.stock <= 5;

                    return (
                      <article
                        key={producto.id}
                        className="group flex flex-col justify-between border border-neutral-200/80 bg-white transition-colors duration-300 hover:border-neutral-400"
                      >
                        <div>
                          {/* Foto clicable para abrir vista rápida */}
                          <button
                            type="button"
                            onClick={() => setProductoActivo(producto)}
                            aria-label={`Ver detalles de ${producto.nombre}`}
                            className="relative block aspect-[4/5] w-full cursor-pointer overflow-hidden bg-[#F3EFE9] text-left"
                          >
                            {producto.imagen_url ? (
                              <img
                                src={producto.imagen_url}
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

                            <span className="absolute right-3 bottom-3 bg-neutral-950/85 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                              Vista rápida
                            </span>
                          </button>

                          <div className="p-5 pb-0">
                            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#9A7B4F]">
                              {producto.categoria || 'Sin categoría'}
                            </p>
                            {/* Nombre clicable para abrir vista rápida */}
                            <h4 className="mt-1.5">
                              <button
                                type="button"
                                onClick={() => setProductoActivo(producto)}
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
                              <span className="text-[11px] font-medium text-red-700">
                                Agotado
                              </span>
                            ) : (
                              <span
                                className={`text-[11px] font-medium ${
                                  pocoStock
                                    ? 'text-[#9A7B4F]'
                                    : 'text-neutral-500'
                                }`}
                              >
                                {producto.stock}{' '}
                                {producto.stock === 1
                                  ? 'disponible'
                                  : 'disponibles'}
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
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Modal de vista rápida */}
      {productoActivo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/70 p-4 backdrop-blur-xs"
          onClick={() => setProductoActivo(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-producto-titulo"
        >
          <div
            className="relative grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto border border-neutral-200 bg-[#FAF9F6] shadow-2xl md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Botón cerrar */}
            <button
              type="button"
              onClick={() => setProductoActivo(null)}
              aria-label="Cerrar vista rápida"
              className="absolute top-3 right-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center border border-neutral-300 bg-white/95 text-neutral-900 transition-colors hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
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

            {/* Imagen grande */}
            <div className="relative aspect-[4/5] w-full bg-[#F3EFE9] md:aspect-auto md:min-h-[420px]">
              {productoActivo.imagen_url ? (
                <img
                  src={productoActivo.imagen_url}
                  alt={productoActivo.nombre}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[260px] w-full items-center justify-center bg-[#F3EFE9]">
                  <span className="font-serif text-sm uppercase tracking-[0.22em] text-neutral-500">
                    {productoActivo.categoria || 'Bisutería'}
                  </span>
                </div>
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

            {/* Detalles completos + botón del carrito */}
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
              </div>

              <div className="mt-8 border-t border-neutral-200 pt-5">
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-2xl font-semibold tracking-wide text-neutral-950">
                    {formatearPrecio(productoActivo.precio)}
                  </span>

                  {productoActivo.stock <= 0 ? (
                    <span className="text-xs font-medium text-red-700">
                      Agotado
                    </span>
                  ) : (
                    <span
                      className={`text-xs font-medium ${
                        productoActivo.stock <= 5
                          ? 'text-[#9A7B4F]'
                          : 'text-neutral-500'
                      }`}
                    >
                      {productoActivo.stock}{' '}
                      {productoActivo.stock === 1
                        ? 'disponible'
                        : 'disponibles'}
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