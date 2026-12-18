'use client';

import { useState } from 'react';
import { useCart } from './CartContext';

type Props = {
  producto: {
    id: number | string;
    nombre: string;
    precio: number;
    stock: number;
    categoria: string | null;
  };
};

export function AddToCartButton({ producto }: Props) {
  const { items, addItem } = useCart();
  const [feedback, setFeedback] = useState(false);

  const enCarrito = items.find((item) => item.id === producto.id)?.cantidad ?? 0;
  const agotado = producto.stock <= 0;
  const alLimite = enCarrito >= producto.stock;

  function handleAdd() {
    if (agotado || alLimite) return;
    addItem(producto);
    setFeedback(true);
    setTimeout(() => setFeedback(false), 1200);
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={agotado || alLimite}
      className={`mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
        agotado || alLimite
          ? 'cursor-not-allowed bg-stone-100 text-stone-400'
          : feedback
            ? 'bg-emerald-600 text-white'
            : 'bg-stone-900 text-white hover:bg-amber-700 active:scale-[0.99]'
      }`}
    >
      {agotado
        ? 'Agotado'
        : alLimite
          ? `Límite en carrito (${enCarrito})`
          : feedback
            ? 'Agregado al carrito'
            : enCarrito > 0
              ? `Agregar otro (${enCarrito} en carrito)`
              : 'Agregar al carrito'}
    </button>
  );
}