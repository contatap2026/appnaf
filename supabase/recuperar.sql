-- =========================================================
-- NAF Aprende — recuperar contraseña con pregunta secreta
-- Pega TODO este archivo en Supabase → SQL Editor → Run.
-- Requiere haber ejecutado antes esquema.sql. Se puede repetir.
-- La respuesta se guarda CIFRADA. Tras 5 fallos, bloqueo de 1 hora.
-- =========================================================
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

create table if not exists privado.preguntas (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  pregunta   text not null,
  respuesta  text not null,                 -- hash bcrypt
  fallidos   integer not null default 0,
  ultimo     timestamptz
);

-- Guarda o cambia la pregunta de quien tiene la sesión abierta
create or replace function public.guardar_pregunta(p_pregunta text, p_respuesta text)
returns void
language plpgsql
security definer set search_path = public, extensions
as $$
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión primero' using errcode = '42501';
  end if;
  if length(coalesce(p_pregunta, '')) not between 5 and 120 or length(coalesce(p_respuesta, '')) not between 3 and 60 then
    raise exception 'Pregunta o respuesta no válida';
  end if;
  insert into privado.preguntas (usuario_id, pregunta, respuesta)
  values (auth.uid(), p_pregunta, extensions.crypt(p_respuesta, extensions.gen_salt('bf')))
  on conflict (usuario_id) do update
    set pregunta = excluded.pregunta, respuesta = excluded.respuesta, fallidos = 0, ultimo = null;
end;
$$;

-- Devuelve la pregunta de un usuario (o nada si no la tiene)
create or replace function public.ver_pregunta(p_usuario text)
returns text
language sql
stable
security definer set search_path = public
as $$
  select q.pregunta from privado.preguntas q
  join auth.users u on u.id = q.usuario_id
  where split_part(u.email, '@', 1) = p_usuario
  limit 1;
$$;

-- Cambia la contraseña si la respuesta es correcta: 'ok', 'incorrecta' o 'bloqueada'
create or replace function public.recuperar_clave(p_usuario text, p_respuesta text, p_clave text)
returns text
language plpgsql
security definer set search_path = public, extensions
as $$
declare
  q privado.preguntas%rowtype;
  f integer;
begin
  if length(coalesce(p_clave, '')) not between 6 and 72 then
    raise exception 'La contraseña debe tener entre 6 y 72 caracteres';
  end if;
  select pr.* into q from privado.preguntas pr
  join auth.users u on u.id = pr.usuario_id
  where split_part(u.email, '@', 1) = p_usuario
  limit 1
  for update of pr;
  if not found then return 'incorrecta'; end if;

  f := q.fallidos;
  if q.ultimo < now() - interval '1 hour' then f := 0; end if;
  if f >= 5 then return 'bloqueada'; end if;

  if extensions.crypt(coalesce(p_respuesta, ''), q.respuesta) <> q.respuesta then
    update privado.preguntas set fallidos = f + 1, ultimo = now() where usuario_id = q.usuario_id;
    return 'incorrecta';
  end if;

  update auth.users
  set encrypted_password = extensions.crypt(p_clave, extensions.gen_salt('bf')), updated_at = now()
  where id = q.usuario_id;
  delete from auth.sessions where user_id = q.usuario_id;  -- cierra las sesiones anteriores
  update privado.preguntas set fallidos = 0, ultimo = null where usuario_id = q.usuario_id;
  return 'ok';
end;
$$;

revoke all on function public.guardar_pregunta(text, text) from public, anon;
revoke all on function public.ver_pregunta(text) from public;
revoke all on function public.recuperar_clave(text, text, text) from public;
grant execute on function public.guardar_pregunta(text, text) to authenticated;
grant execute on function public.ver_pregunta(text) to anon, authenticated;
grant execute on function public.recuperar_clave(text, text, text) to anon, authenticated;
