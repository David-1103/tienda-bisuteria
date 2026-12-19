'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface Producto {
  id: number;
  nombre: string;
  descripcion: string | null;
  materiales: string | null;
  precio: number;
  stock: number;
  categoria: string | null;
  imagen_url: string | null;
  imagenes_galeria: string[] | null;
}

const BUCKET = 'productos-bisuteria';

function slugify(texto: string) {
  return (
    texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'producto'
  );
}

function getExtension(file: File) {
  const fromName = file.name.split('.').pop()?.toLowerCase();
  if (fromName && ['jpg', 'jpeg', 'png', 'webp'].includes(fromName)) {
    return fromName === 'jpeg' ? 'jpg' : fromName;
  }
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

function extraerRutaStorage(publicUrl: string | null): string | null {
  if (!publicUrl) return null;
  const marker = `/object/public/${BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length).split('?')[0]);
}

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [verificandoSesion, setVerificandoSesion] = useState(true);
  const [emailLogin, setEmailLogin] = useState('');
  const [passwordLogin, setPasswordLogin] = useState('');
  const [errorLogin, setErrorLogin] = useState<string | null>(null);
  const [iniciandoSesion, setIniciandoSesion] = useState(false);

  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [loading, setLoading] = useState(true);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);
  const [ocupadoId, setOcupadoId] = useState<number | null>(null);

  const [nuevo, setNuevo] = useState({
    nombre: '',
    categoria: 'Collares',
    precio: '15.00',
    stock: '10',
    descripcion: '',
    materiales: '',
  });
  const [archivoNuevo, setArchivoNuevo] = useState<File | null>(null);
  const [creando, setCreando] = useState(false);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setVerificandoSesion(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setVerificandoSesion(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function cargarProductos() {
    setLoading(true);
    const { data, error } = await supabase
      .from('productos')
      .select('*')
      .order('id', { ascending: true });

    if (error) {
      setMensaje({ tipo: 'err', texto: `Error al cargar: ${error.message}` });
    } else {
      setProductos(
        (data ?? []).map((p) => ({
          ...p,
          precio: Number(p.precio) || 0,
          stock: Number(p.stock) || 0,
          imagenes_galeria: Array.isArray(p.imagenes_galeria) ? p.imagenes_galeria : [],
        }))
      );
    }
    setLoading(false);
  }

  useEffect(() => {
    if (session) {
      cargarProductos();
    } else {
      setProductos([]);
      setLoading(false);
    }
  }, [session]);

  async function iniciarSesion(e: FormEvent) {
    e.preventDefault();
    setErrorLogin(null);
    setIniciandoSesion(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: emailLogin.trim(),
      password: passwordLogin,
    });

    setIniciandoSesion(false);

    if (error) {
      setErrorLogin(error.message);
    }
  }

  async function cerrarSesion() {
    await supabase.auth.signOut();
    setMensaje(null);
  }

  function actualizarCampoLocal(
    id: number,
    campo: keyof Producto,
    valor: string | number | string[]
  ) {
    setProductos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [campo]: valor } : p))
    );
  }

  async function subirImagenBucket(
    productoId: number,
    nombreProducto: string,
    etiqueta: string,
    file: File
  ) {
    const slug = slugify(nombreProducto);
    const ext = getExtension(file);
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const ruta = `${productoId}/${slug}-${etiqueta}-${stamp}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(ruta, file, {
        upsert: false,
        contentType: file.type || 'image/jpeg',
      });

    if (uploadError) throw new Error(uploadError.message);

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(ruta);
    return data.publicUrl;
  }

  async function borrarArchivoStorageSiExiste(publicUrl: string | null) {
    const ruta = extraerRutaStorage(publicUrl);
    if (!ruta) return;
    await supabase.storage.from(BUCKET).remove([ruta]);
  }

  async function guardarProducto(producto: Producto) {
    if (!producto.nombre.trim()) {
      setMensaje({ tipo: 'err', texto: 'El nombre del producto no puede estar vacío.' });
      return;
    }

    setOcupadoId(producto.id);
    setMensaje(null);

    const precioLimpio = Number.isFinite(Number(producto.precio))
      ? Math.max(0, Number(producto.precio))
      : 0;
    const stockLimpio = Number.isFinite(Number(producto.stock))
      ? Math.max(0, Math.floor(Number(producto.stock)))
      : 0;

    const { error } = await supabase
      .from('productos')
      .update({
        nombre: producto.nombre.trim(),
        categoria: (producto.categoria ?? '').trim() || 'General',
        precio: precioLimpio,
        stock: stockLimpio,
        descripcion: (producto.descripcion ?? '').trim(),
        materiales: (producto.materiales ?? '').trim(),
        imagen_url: producto.imagen_url,
        imagenes_galeria: producto.imagenes_galeria ?? [],
      })
      .eq('id', producto.id);

    setOcupadoId(null);

    if (error) {
      setMensaje({ tipo: 'err', texto: `Error al guardar #${producto.id}: ${error.message}` });
      return;
    }

    actualizarCampoLocal(producto.id, 'precio', precioLimpio);
    actualizarCampoLocal(producto.id, 'stock', stockLimpio);
    setMensaje({ tipo: 'ok', texto: `Guardado: "${producto.nombre.trim()}"` });
  }

  async function handlePortadaUpload(producto: Producto, file: File | null) {
    if (!file) return;
    setOcupadoId(producto.id);
    setMensaje(null);

    try {
      const urlAnterior = producto.imagen_url;
      const nuevaUrl = await subirImagenBucket(producto.id, producto.nombre, 'portada', file);

      const { error } = await supabase
        .from('productos')
        .update({ imagen_url: nuevaUrl })
        .eq('id', producto.id);

      if (error) throw new Error(error.message);

      await borrarArchivoStorageSiExiste(urlAnterior);

      actualizarCampoLocal(producto.id, 'imagen_url', nuevaUrl);
      setMensaje({ tipo: 'ok', texto: `Portada actualizada para "${producto.nombre}"` });
    } catch (err) {
      setMensaje({
        tipo: 'err',
        texto: `Error subiendo portada: ${err instanceof Error ? err.message : 'desconocido'}`,
      });
    } finally {
      setOcupadoId(null);
    }
  }

  async function handleGaleriaUpload(producto: Producto, files: FileList | null) {
    if (!files || files.length === 0) return;
    setOcupadoId(producto.id);
    setMensaje(null);

    try {
      const actuales = producto.imagenes_galeria ?? [];
      const nuevasUrls: string[] = [];

      for (let i = 0; i < files.length; i++) {
        const url = await subirImagenBucket(
          producto.id,
          producto.nombre,
          `vista-${actuales.length + i + 1}`,
          files[i]
        );
        nuevasUrls.push(url);
      }

      const actualizada = [...actuales, ...nuevasUrls];
      const { error } = await supabase
        .from('productos')
        .update({ imagenes_galeria: actualizada })
        .eq('id', producto.id);

      if (error) throw new Error(error.message);

      actualizarCampoLocal(producto.id, 'imagenes_galeria', actualizada);
      setMensaje({
        tipo: 'ok',
        texto: `Se añadieron ${nuevasUrls.length} foto(s) a "${producto.nombre}"`,
      });
    } catch (err) {
      setMensaje({
        tipo: 'err',
        texto: `Error subiendo galería: ${err instanceof Error ? err.message : 'desconocido'}`,
      });
    } finally {
      setOcupadoId(null);
    }
  }

  async function moverFotoGaleria(producto: Producto, index: number, direccion: -1 | 1) {
    const lista = [...(producto.imagenes_galeria ?? [])];
    const destino = index + direccion;
    if (destino < 0 || destino >= lista.length) return;

    [lista[index], lista[destino]] = [lista[destino], lista[index]];

    setOcupadoId(producto.id);
    const { error } = await supabase
      .from('productos')
      .update({ imagenes_galeria: lista })
      .eq('id', producto.id);
    setOcupadoId(null);

    if (error) {
      setMensaje({ tipo: 'err', texto: `Error al reordenar: ${error.message}` });
      return;
    }

    actualizarCampoLocal(producto.id, 'imagenes_galeria', lista);
  }

  async function quitarFotoGaleria(producto: Producto, urlAEliminar: string) {
    const confirmar = window.confirm('¿Quitar esta foto de la galería y borrarla de Storage?');
    if (!confirmar) return;

    setOcupadoId(producto.id);
    const actualizada = (producto.imagenes_galeria ?? []).filter((u) => u !== urlAEliminar);

    const { error } = await supabase
      .from('productos')
      .update({ imagenes_galeria: actualizada })
      .eq('id', producto.id);

    if (error) {
      setOcupadoId(null);
      setMensaje({ tipo: 'err', texto: `Error al quitar foto: ${error.message}` });
      return;
    }

    await borrarArchivoStorageSiExiste(urlAEliminar);
    setOcupadoId(null);

    actualizarCampoLocal(producto.id, 'imagenes_galeria', actualizada);
    setMensaje({ tipo: 'ok', texto: `Foto quitada de "${producto.nombre}"` });
  }

  async function eliminarProducto(producto: Producto) {
    const confirmar = window.confirm(
      `¿Eliminar "${producto.nombre}" del catálogo? Esto no borra las fotos del bucket por seguridad.`
    );
    if (!confirmar) return;

    setOcupadoId(producto.id);
    const { error } = await supabase.from('productos').delete().eq('id', producto.id);
    setOcupadoId(null);

    if (error) {
      setMensaje({ tipo: 'err', texto: `Error al eliminar: ${error.message}` });
      return;
    }

    setProductos((prev) => prev.filter((p) => p.id !== producto.id));
    setMensaje({ tipo: 'ok', texto: `Producto "${producto.nombre}" eliminado.` });
  }

  async function crearProducto(e: React.FormEvent) {
    e.preventDefault();
    if (!nuevo.nombre.trim()) return;
    setCreando(true);
    setMensaje(null);

    try {
      const { data: creado, error: insertError } = await supabase
        .from('productos')
        .insert({
          nombre: nuevo.nombre.trim(),
          categoria: nuevo.categoria.trim() || 'General',
          precio: Math.max(0, Number(nuevo.precio) || 0),
          stock: Math.max(0, Math.floor(Number(nuevo.stock) || 0)),
          descripcion: nuevo.descripcion.trim(),
          materiales: nuevo.materiales.trim(),
          imagen_url: null,
          imagenes_galeria: [],
        })
        .select()
        .single();

      if (insertError || !creado) {
        throw new Error(insertError?.message || 'No se pudo crear');
      }

      if (archivoNuevo) {
        const url = await subirImagenBucket(creado.id, creado.nombre, 'portada', archivoNuevo);
        const { error: updateError } = await supabase
          .from('productos')
          .update({ imagen_url: url })
          .eq('id', creado.id);
        if (updateError) throw new Error(updateError.message);
      }

      setNuevo({
        nombre: '',
        categoria: 'Collares',
        precio: '15.00',
        stock: '10',
        descripcion: '',
        materiales: '',
      });
      setArchivoNuevo(null);
      setMensaje({ tipo: 'ok', texto: `Producto "${creado.nombre}" creado.` });
      await cargarProductos();
    } catch (err) {
      setMensaje({
        tipo: 'err',
        texto: `Error al crear: ${err instanceof Error ? err.message : 'desconocido'}`,
      });
    } finally {
      setCreando(false);
    }
  }

  if (verificandoSesion) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center p-6">
        <p className="text-sm text-neutral-500">Verificando sesión...</p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center p-6">
        <form onSubmit={iniciarSesion} className="space-y-4 rounded-lg border p-6">
          <h1 className="text-xl font-bold">Acceso Admin</h1>
          <p className="text-sm text-neutral-500">
            Inicia sesión con tu cuenta autorizada de Supabase Auth.
          </p>
          <input
            type="email"
            required
            value={emailLogin}
            onChange={(e) => setEmailLogin(e.target.value)}
            placeholder="Correo de administrador"
            className="w-full rounded border px-3 py-2 text-sm"
          />
          <input
            type="password"
            required
            value={passwordLogin}
            onChange={(e) => setPasswordLogin(e.target.value)}
            placeholder="Contraseña"
            className="w-full rounded border px-3 py-2 text-sm"
          />
          {errorLogin && <p className="text-xs text-red-600">{errorLogin}</p>}
          <button
            type="submit"
            disabled={iniciandoSesion}
            className="w-full rounded bg-black py-2 text-sm text-white disabled:opacity-50"
          >
            {iniciandoSesion ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </main>
    );
  }

  const filtrados = productos.filter((p) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nombre.toLowerCase().includes(q) ||
      (p.categoria ?? '').toLowerCase().includes(q) ||
      (p.materiales ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold">Panel Admin — Catálogo y Galería</h1>
          <p className="text-sm text-neutral-500">
            Sesión: {session.user.email} · Nombres automáticos por producto y limpieza en Storage.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar ítem o material..."
            className="rounded border px-3 py-2 text-sm"
          />
          <Link href="/" className="rounded border px-4 py-2 text-sm hover:bg-neutral-100">
            Volver a la tienda
          </Link>
          <button
            type="button"
            onClick={cerrarSesion}
            className="rounded border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-100"
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      {mensaje && (
        <div
          className={`rounded border px-4 py-3 text-sm ${
            mensaje.tipo === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-red-300 bg-red-50 text-red-900'
          }`}
        >
          {mensaje.texto}
        </div>
      )}

      {/* Crear nuevo */}
      <form onSubmit={crearProducto} className="grid gap-3 rounded-lg border p-4 md:grid-cols-6">
        <h2 className="text-base font-semibold md:col-span-6">Nuevo ítem</h2>
        <input
          required
          placeholder="Nombre (ej. Collar Perlas Doradas)"
          value={nuevo.nombre}
          onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
          className="rounded border px-3 py-2 text-sm md:col-span-2"
        />
        <input
          placeholder="Categoría"
          value={nuevo.categoria}
          onChange={(e) => setNuevo({ ...nuevo, categoria: e.target.value })}
          className="rounded border px-3 py-2 text-sm"
        />
        <input
          type="number"
          step="0.01"
          min="0"
          placeholder="Precio"
          value={nuevo.precio}
          onChange={(e) => setNuevo({ ...nuevo, precio: e.target.value })}
          className="rounded border px-3 py-2 text-sm"
        />
        <input
          type="number"
          min="0"
          placeholder="Stock"
          value={nuevo.stock}
          onChange={(e) => setNuevo({ ...nuevo, stock: e.target.value })}
          className="rounded border px-3 py-2 text-sm"
        />
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setArchivoNuevo(e.target.files?.[0] ?? null)}
          className="text-xs"
        />
        <input
          placeholder="Materiales (ej. Acero inoxidable, baño 18k, perlas)"
          value={nuevo.materiales}
          onChange={(e) => setNuevo({ ...nuevo, materiales: e.target.value })}
          className="rounded border px-3 py-2 text-sm md:col-span-3"
        />
        <input
          placeholder="Descripción corta"
          value={nuevo.descripcion}
          onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })}
          className="rounded border px-3 py-2 text-sm md:col-span-2"
        />
        <button
          type="submit"
          disabled={creando}
          className="rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {creando ? 'Creando...' : 'Agregar'}
        </button>
      </form>

      {/* Lista editable */}
      {loading ? (
        <p className="text-sm text-neutral-500">Cargando productos...</p>
      ) : (
        <div className="space-y-4">
          {filtrados.map((p) => {
            const ocupado = ocupadoId === p.id;
            const galeria = p.imagenes_galeria ?? [];

            return (
              <div key={p.id} className="space-y-4 rounded-lg border p-4">
                <div className="grid gap-4 md:grid-cols-[120px_1fr_auto] md:items-start">
                  <div className="space-y-2">
                    <div className="aspect-square overflow-hidden rounded border bg-neutral-100">
                      {p.imagen_url ? (
                        <img src={p.imagen_url} alt={p.nombre} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                          Sin portada
                        </div>
                      )}
                    </div>
                    <label className="block cursor-pointer rounded border px-2 py-1 text-center text-xs hover:bg-neutral-50">
                      Cambiar portada
                      <input
                        type="file"
                        accept="image/*"
                        disabled={ocupado}
                        className="hidden"
                        onChange={(e) => {
                          handlePortadaUpload(p, e.target.files?.[0] ?? null);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-4">
                    <input
                      value={p.nombre}
                      onChange={(e) => actualizarCampoLocal(p.id, 'nombre', e.target.value)}
                      className="rounded border px-3 py-2 text-sm sm:col-span-2"
                      placeholder="Nombre"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={p.precio}
                      onChange={(e) => actualizarCampoLocal(p.id, 'precio', e.target.value)}
                      className="rounded border px-3 py-2 text-sm"
                      placeholder="Precio"
                    />
                    <input
                      type="number"
                      min="0"
                      value={p.stock}
                      onChange={(e) => actualizarCampoLocal(p.id, 'stock', e.target.value)}
                      className="rounded border px-3 py-2 text-sm"
                      placeholder="Stock"
                    />
                    <input
                      value={p.categoria ?? ''}
                      onChange={(e) => actualizarCampoLocal(p.id, 'categoria', e.target.value)}
                      className="rounded border px-3 py-2 text-sm"
                      placeholder="Categoría"
                    />
                    <input
                      value={p.materiales ?? ''}
                      onChange={(e) => actualizarCampoLocal(p.id, 'materiales', e.target.value)}
                      className="rounded border px-3 py-2 text-sm sm:col-span-3"
                      placeholder="Materiales (baño, aleación, piedras, cuidado)"
                    />
                    <textarea
                      rows={2}
                      value={p.descripcion ?? ''}
                      onChange={(e) => actualizarCampoLocal(p.id, 'descripcion', e.target.value)}
                      className="rounded border px-3 py-2 text-sm sm:col-span-4"
                      placeholder="Descripción detallada"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => guardarProducto(p)}
                      disabled={ocupado}
                      className="rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                    >
                      {ocupado ? 'Guardando...' : 'Guardar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => eliminarProducto(p)}
                      disabled={ocupado}
                      className="rounded border border-red-300 px-4 py-2 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>

                {/* Galería multi-ángulo */}
                <div className="border-t pt-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-600">
                      Galería extra ({galeria.length} fotos)
                    </span>
                    <label className="cursor-pointer rounded border px-3 py-1 text-xs hover:bg-neutral-50">
                      + Añadir vistas (tez clara, oscura, uso...)
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={ocupado}
                        className="hidden"
                        onChange={(e) => {
                          handleGaleriaUpload(p, e.target.files);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {galeria.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {galeria.map((url, idx) => (
                        <div key={url} className="group relative h-24 w-24 overflow-hidden rounded border">
                          <img src={url} alt={`${p.nombre} vista ${idx + 1}`} className="h-full w-full object-cover" />
                          <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/70 px-1 py-0.5 text-[10px] text-white">
                            <button
                              type="button"
                              disabled={idx === 0 || ocupado}
                              onClick={() => moverFotoGaleria(p, idx, -1)}
                              className="disabled:opacity-30"
                              title="Mover izquierda"
                            >
                              ←
                            </button>
                            <button
                              type="button"
                              disabled={idx === galeria.length - 1 || ocupado}
                              onClick={() => moverFotoGaleria(p, idx, 1)}
                              className="disabled:opacity-30"
                              title="Mover derecha"
                            >
                              →
                            </button>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => quitarFotoGaleria(p, url)}
                              className="text-red-300"
                              title="Quitar"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}