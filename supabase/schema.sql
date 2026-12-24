create table if not exists public.configuracion_tienda (
  id integer primary key default 1 check (id = 1),
  nombre_marca text not null default 'Bisuterías Mirei',
  barra_anuncio text not null default 'Envíos a todo el país · Atención directa por WhatsApp',
  hero_etiqueta text not null default 'Colección Actual',
  hero_titulo text not null default 'Accesorios delicados para brillar cada día',
  hero_subtitulo text not null default 'Explora nuestra selección con disponibilidad actualizada en tiempo real y realiza tu pedido fácil desde el carrito.',
  whatsapp_numero text not null default '593999999999',
  color_primario text not null default '#161616',
  color_acento text not null default '#D4B98A',
  color_fondo text not null default '#FAF9F6',
  texto_footer text not null default '© 2026 Bisuterías Mirei. Todos los derechos reservados.',
  updated_at timestamptz not null default now()
);

insert into public.configuracion_tienda (id)
values (1)
on conflict (id) do nothing;

alter table public.configuracion_tienda enable row level security;

create policy "Lectura publica configuracion_tienda"
  on public.configuracion_tienda
  for select
  using (true);

create policy "Escritura autenticada configuracion_tienda"
  on public.configuracion_tienda
  for all
  to authenticated
  using (true)
  with check (true);