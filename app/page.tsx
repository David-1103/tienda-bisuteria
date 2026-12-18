import { Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import { CartProvider } from '@/components/CartContext';
import { CartDrawer } from '@/components/CartDrawer';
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

function SkeletonCatalogo() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse overflow-hidden rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-4 h-44 w-full rounded-xl bg-stone-200" />
          <div className="mb-3 h-5 w-24 rounded-full bg-stone-200" />
          <div className="mb-2 h-6 w-3/4 rounded bg-stone-200" />
          <div className="mb-4 h-4 w-full rounded bg-stone-200" />
          <div className="flex items-center justify-between border-t border-stone-100 pt-4">
            <div className="h-7 w-20 rounded bg-stone-200" />
            <div className="h-6 w-24 rounded-full bg-stone-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

async function ListaProductos() {
  const { data: productos, error } = await supabase
    .from('productos')
    .select('id, nombre, descripcion, precio, stock, categoria, imagen_url')
    .order('id', { ascending: true });

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900">
        <h2 className="text-lg font-semibold">Error al conectar con Supabase</h2>
        <p className="mt-1 text-sm text-red-700">{error.message}</p>
      </div>
    );
  }

  if (!productos || productos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
        <p className="text-base font-medium text-stone-700">
          Conexión exitosa con Supabase, pero aún no hay productos disponibles.
        </p>
        <p className="mt-1 text-sm text-stone-500">
          Agrega piezas en la tabla{' '}
          <code className="rounded bg-stone-100 px-1.5 py-0.5">productos</code>{' '}
          para verlas aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {(productos as Producto[]).map((producto) => {
        const agotado = producto.stock <= 0;
        const pocoStock = producto.stock > 0 && producto.stock <= 5;

        return (
          <article
            key={producto.id}
            className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-amber-300 hover:shadow-md"
          >
            <div>
              {/* Imagen del producto o respaldo por categoría */}
              {producto.imagen_url ? (
                <img
                  src={producto.imagen_url}
                  alt={producto.nombre}
                  className="mb-4 h-44 w-full rounded-xl border border-stone-100 object-cover"
                />
              ) : (
                <div className="mb-4 flex h-44 w-full items-center justify-center rounded-xl border border-stone-100 bg-gradient-to-br from-amber-50 via-stone-50 to-rose-50">
                  <span className="text-xs font-medium uppercase tracking-widest text-amber-800/70">
                    {producto.categoria || 'Bisutería'}
                  </span>
                </div>
              )}

              {/* Categoría */}
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                  {producto.categoria || 'Sin categoría'}
                </span>
              </div>

              {/* Nombre y descripción corta */}
              <h2 className="text-lg font-semibold tracking-tight text-stone-900">
                {producto.nombre}
              </h2>
              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-stone-600">
                {producto.descripcion ||
                  'Pieza de bisutería artesanal ideal para cualquier ocasión.'}
              </p>
            </div>

            <div>
              {/* Precio y stock */}
              <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
                <span className="text-xl font-bold text-stone-900">
                  {formatearPrecio(producto.precio)}
                </span>

                {agotado ? (
                  <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-200">
                    Agotado
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
                      pocoStock
                        ? 'bg-amber-50 text-amber-800 ring-amber-200'
                        : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                    }`}
                  >
                    {producto.stock}{' '}
                    {producto.stock === 1 ? 'disponible' : 'disponibles'}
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
  );
}

export default function Home() {
  return (
    <CartProvider>
      <div className="min-h-screen bg-stone-50 text-stone-900">
        {/* Encabezado limpio */}
        <header className="border-b border-stone-200 bg-white/90 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
                Colección
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                Tienda de Bisutería
              </h1>
              <p className="mt-1 text-sm text-stone-500">
                Accesorios delicados con disponibilidad actualizada en tiempo real.
              </p>
            </div>

            <div className="self-start sm:self-auto">
              <CartDrawer />
            </div>
          </div>
        </header>

        {/* Catálogo principal */}
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <Suspense fallback={<SkeletonCatalogo />}>
            <ListaProductos />
          </Suspense>
        </main>
      </div>
    </CartProvider>
  );
}