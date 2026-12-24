
import { Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import { CartProvider } from '@/components/CartContext';
import { CartDrawer } from '@/components/CartDrawer';
import {
  CatalogoInteractivo,
  type Producto,
  type Seccion,
} from '@/components/CatalogoInteractivo';
import { ScrollToTop } from '@/components/ScrollToTop';

type ConfigTienda = {
  nombre_marca: string;
  barra_anuncio: string;
  hero_etiqueta: string;
  hero_titulo: string;
  hero_subtitulo: string;
  whatsapp_numero: string;
  color_primario: string;
  color_acento: string;
  color_fondo: string;
  texto_footer: string;
};

const CONFIG_DEFAULT: ConfigTienda = {
  nombre_marca: 'Bisuterías Mirei',
  barra_anuncio: 'Envíos a todo el país · Atención directa por WhatsApp',
  hero_etiqueta: 'Colección Actual',
  hero_titulo: 'Accesorios delicados para brillar cada día',
  hero_subtitulo:
    'Explora nuestra selección con disponibilidad actualizada en tiempo real y realiza tu pedido fácil desde el carrito.',
  whatsapp_numero: '593999999999',
  color_primario: '#161616',
  color_acento: '#D4B98A',
  color_fondo: '#FAF9F6',
  texto_footer: '© 2026 Bisuterías Mirei. Todos los derechos reservados.',
};

async function obtenerConfig(): Promise<ConfigTienda> {
  const { data } = await supabase
    .from('configuracion_tienda')
    .select('*')
    .eq('id', 1)
    .single();

  if (!data) return CONFIG_DEFAULT;
  return { ...CONFIG_DEFAULT, ...data };
}

function SkeletonCatalogo() {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="animate-pulse">
          <div className="aspect-[4/5] w-full bg-neutral-200" />
          <div className="mt-4 h-3 w-20 bg-neutral-200" />
          <div className="mt-2 h-5 w-3/4 bg-neutral-200" />
          <div className="mt-2 h-4 w-full bg-neutral-200" />
          <div className="mt-4 flex items-center justify-between border-t border-neutral-200 pt-3">
            <div className="h-5 w-16 bg-neutral-200" />
            <div className="h-4 w-20 bg-neutral-200" />
          </div>
          <div className="mt-4 h-10 w-full bg-neutral-200" />
        </div>
      ))}
    </div>
  );
}

async function ListaProductos() {
  const [{ data: seccionesData, error: secError }, { data: productosData, error: prodError }] =
    await Promise.all([
      supabase
        .from('secciones_catalogo')
        .select('id, titulo, slug, subtitulo, orden, activa, seccion_padre_id')
        .eq('activa', true)
        .order('orden', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from('productos')
        .select(
          'id, nombre, descripcion, materiales, precio, stock, categoria, seccion_id, imagen_url, imagenes_galeria'
        )
        .order('id', { ascending: true }),
    ]);

  if (prodError) {
    return (
      <div className="border border-red-200 bg-red-50 p-6 text-red-900">
        <h2 className="text-base font-semibold">Error al conectar con Supabase</h2>
        <p className="mt-1 text-sm text-red-700">{prodError.message}</p>
      </div>
    );
  }

  const productos: Producto[] = (productosData ?? []).map((p) => ({
    ...p,
    precio: Number(p.precio) || 0,
    stock: Number(p.stock) || 0,
    seccion_id: p.seccion_id ?? null,
    imagenes_galeria: Array.isArray(p.imagenes_galeria) ? p.imagenes_galeria : [],
  }));

  if (productos.length === 0) {
    return (
      <div className="border border-neutral-200 bg-white p-12 text-center">
        <p className="font-serif text-lg text-neutral-800">
          Conexión exitosa con Supabase, pero aún no hay productos disponibles.
        </p>
        <p className="mt-2 text-sm text-neutral-500">
          Agrega piezas desde{' '}
          <code className="bg-neutral-100 px-1.5 py-0.5 text-neutral-800">
            /admin
          </code>{' '}
          para verlas aquí.
        </p>
      </div>
    );
  }

  const secciones: Seccion[] = secError
    ? []
    : (seccionesData ?? []).map((s) => ({
        ...s,
        seccion_padre_id: s.seccion_padre_id ?? null,
      }));

  return <CatalogoInteractivo productos={productos} secciones={secciones} />;
}

async function TiendaDinamica() {
  const config = await obtenerConfig();

  return (
    <div
      className="min-h-screen text-neutral-900"
      style={{ backgroundColor: config.color_fondo }}
    >
      <div
        className="px-4 py-2 text-center text-[11px] uppercase tracking-[0.18em] text-neutral-200"
        style={{ backgroundColor: config.color_primario }}
      >
        {config.barra_anuncio}
      </div>

      <header
        className="sticky top-0 z-30 border-b border-neutral-200/80 backdrop-blur-sm"
        style={{ backgroundColor: `${config.color_fondo}F2` }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <a
            href="#"
            className="font-serif text-xl tracking-[0.22em] text-neutral-950 uppercase sm:text-2xl"
          >
            {config.nombre_marca}
          </a>

          <nav className="hidden items-center gap-8 text-xs uppercase tracking-[0.16em] text-neutral-600 md:flex">
            <a href="#catalogo" className="transition-colors hover:text-neutral-950">
              Colección
            </a>
            <a href="#beneficios" className="transition-colors hover:text-neutral-950">
              Servicios
            </a>
          </nav>

          <div className="flex items-center">
            <CartDrawer />
          </div>
        </div>
      </header>

      <section
        className="relative overflow-hidden text-white"
        style={{ backgroundColor: config.color_primario }}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:px-8">
          <div>
            <p
              className="text-xs uppercase tracking-[0.28em]"
              style={{ color: config.color_acento }}
            >
              {config.hero_etiqueta}
            </p>
            <h1 className="mt-4 font-serif text-4xl leading-tight font-normal tracking-tight sm:text-5xl">
              {config.hero_titulo}
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-300">
              {config.hero_subtitulo}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#catalogo"
                className="bg-white px-7 py-3 text-xs font-medium uppercase tracking-[0.18em] text-neutral-950 transition-all duration-300 hover:-translate-y-0.5"
              >
                Explorar colección
              </a>
            </div>
          </div>

          <div className="hidden lg:flex lg:justify-end">
            <div className="flex aspect-[4/5] w-72 items-center justify-center border border-neutral-700 bg-gradient-to-br from-neutral-800 to-neutral-900 p-8 text-center">
              <div>
                <p
                  className="text-[10px] uppercase tracking-[0.3em]"
                  style={{ color: config.color_acento }}
                >
                  Edición Curada
                </p>
                <p className="mt-3 font-serif text-2xl text-neutral-100">
                  Atemporal &amp; Delicado
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main
        id="catalogo"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="mb-12 flex flex-col gap-2 border-b border-neutral-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">
              Selección disponible
            </p>
            <h2 className="mt-1 font-serif text-2xl text-neutral-950 sm:text-3xl">
              Catálogo completo
            </h2>
          </div>
          <p className="text-xs text-neutral-500">
            Stock actualizado en tiempo real
          </p>
        </div>

        <Suspense fallback={<SkeletonCatalogo />}>
          <ListaProductos />
        </Suspense>
      </main>

      <section
        id="beneficios"
        className="mt-10 border-y border-neutral-200 bg-white"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 text-center sm:grid-cols-3 sm:px-6 lg:px-8">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-950">
              Empaque de regalo
            </p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-500">
              Cada pieza se entrega protegida y lista para regalar.
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-950">
              Envíos seguros
            </p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-500">
              Coordinación ágil y entrega segura a nivel nacional.
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-950">
              Atención por WhatsApp
            </p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-500">
              Asesoría directa para confirmar disponibilidad y tu pedido.
            </p>
          </div>
        </div>
      </section>

      <footer
        className="text-neutral-400"
        style={{ backgroundColor: config.color_primario }}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-10 text-xs sm:flex-row sm:px-6 lg:px-8">
          <p className="font-serif text-sm tracking-[0.22em] text-white uppercase">
            {config.nombre_marca}
          </p>
          <p>{config.texto_footer}</p>
        </div>
      </footer>
      <ScrollToTop />
    </div>
  );
}

export default function Home() {
  return (
    <CartProvider>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#FAF9F6] p-8 text-center text-sm text-neutral-500">
            Cargando tienda...
          </div>
        }
      >
        <TiendaDinamica />
      </Suspense>
    </CartProvider>
  );
}