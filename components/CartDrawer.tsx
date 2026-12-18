'use client';

import { useEffect, useState } from 'react';
import { useCart } from './CartContext';

function formatearPrecio(precio: number) {
  return `$${Number(precio).toFixed(2)}`;
}

export function CartDrawer() {
  const [open, setOpen] = useState(false);
  const { items, updateQuantity, removeItem, clearCart, totalItems, totalPrice } =
    useCart();

  const whatsappNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '593990000000';

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function buildWhatsAppUrl() {
    const lineas = [
      'Hola, quiero confirmar este pedido de *Tienda de Bisutería*:',
      '',
      ...items.map(
        (item) =>
          `• ${item.cantidad}x ${item.nombre} (${formatearPrecio(item.precio)} c/u) = ${formatearPrecio(Number(item.precio) * item.cantidad)}`
      ),
      '',
      `*Total estimado: ${formatearPrecio(totalPrice)}*`,
      '',
      '¿Me confirmas disponibilidad de stock y cómo coordinamos la entrega?',
    ];

    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      lineas.join('\n')
    )}`;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-900 shadow-sm transition hover:border-amber-300 hover:bg-amber-50"
      >
        <span>Carrito</span>
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-700 px-1.5 text-xs font-bold text-white">
          {totalItems}
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Fondo oscuro */}
          <div
            className="fixed inset-0 z-40 bg-stone-900/45 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />

          {/* Panel lateral */}
          <aside
            aria-label="Carrito de compras"
            className="relative z-50 flex h-dvh w-full max-w-lg flex-col bg-white shadow-2xl"
          >
            {/* Cabecera fija */}
            <div className="flex shrink-0 items-center justify-between border-b border-stone-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-stone-900">Tu carrito</h2>
                <p className="text-xs text-stone-500">
                  {totalItems} {totalItems === 1 ? 'producto' : 'productos'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900"
              >
                Cerrar
              </button>
            </div>

            {/* Lista con scroll real */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <p className="text-sm font-medium text-stone-700">
                    Tu carrito está vacío.
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Agrega accesorios del catálogo para armar tu pedido.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-stone-200 bg-white p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-amber-700">
                            {item.categoria || 'Bisutería'}
                          </p>
                          <h3 className="truncate text-sm font-semibold text-stone-900">
                            {item.nombre}
                          </h3>
                          <p className="text-xs text-stone-500">
                            {formatearPrecio(item.precio)} c/u
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="shrink-0 text-xs font-medium text-red-600 hover:text-red-800"
                        >
                          Quitar
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-stone-100 pt-2.5">
                        <div className="inline-flex items-center rounded-lg border border-stone-200">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.cantidad - 1)
                            }
                            className="px-2.5 py-1 text-sm font-semibold text-stone-700 hover:bg-stone-100"
                          >
                            −
                          </button>
                          <span className="px-3 text-sm font-semibold text-stone-900">
                            {item.cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.cantidad + 1)
                            }
                            disabled={item.cantidad >= item.stock}
                            className="px-2.5 py-1 text-sm font-semibold text-stone-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:text-stone-300"
                          >
                            +
                          </button>
                        </div>

                        <span className="text-sm font-bold text-stone-900">
                          {formatearPrecio(Number(item.precio) * item.cantidad)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Pie fijo */}
            {items.length > 0 && (
              <div className="shrink-0 border-t border-stone-200 bg-stone-50 px-5 py-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-stone-600">
                    Total estimado
                  </span>
                  <span className="text-xl font-bold text-stone-900">
                    {formatearPrecio(totalPrice)}
                  </span>
                </div>

                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-emerald-700"
                >
                  Confirmar pedido por WhatsApp
                </a>

                <button
                  type="button"
                  onClick={clearCart}
                  className="mt-2 w-full rounded-xl px-4 py-1.5 text-xs font-medium text-stone-500 hover:bg-stone-200/70 hover:text-stone-800"
                >
                  Vaciar carrito
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}