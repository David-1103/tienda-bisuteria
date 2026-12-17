import { Suspense } from 'react';
import { supabase } from '@/lib/supabase';

async function ListaProductos() {
  const { data: productos, error } = await supabase
    .from('productos')
    .select('*');

  if (error) {
    return (
      <div>
        <h2 className="text-xl font-bold text-red-600">Error al conectar con Supabase</h2>
        <p className="mt-2 text-gray-700">{error.message}</p>
      </div>
    );
  }

  if (!productos || productos.length === 0) {
    return (
      <p className="text-gray-600">
        Conexión exitosa con Supabase, pero aún no hay productos en la tabla.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
      {productos.map((producto) => (
        <div key={producto.id} className="border rounded-lg p-4 shadow-sm">
          <h2 className="text-lg font-semibold">{producto.nombre}</h2>
          <p className="text-gray-600 mt-1">${producto.precio}</p>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <main className="p-8 font-sans">
      <h1 className="text-3xl font-bold mb-6">Catálogo — Tienda Bisutería</h1>
      <Suspense fallback={<p className="text-gray-500">Cargando catálogo...</p>}>
        <ListaProductos />
      </Suspense>
    </main>
  );
}