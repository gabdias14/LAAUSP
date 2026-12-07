-- Conferência de e-Card no servidor.
--
-- Hoje restrito.html baixa a base inteira de filiados e decide no navegador
-- se o atleta pode jogar. Esta função faz a mesma conferência no banco: a
-- mesa manda só o que leu, recebe só o veredito e os dados mínimos para
-- conferir o rosto, e a leitura fica registrada com o operador que a fez.
--
-- A equipe da partida chega como lista de siglas porque jogos e equipes ainda
-- não estão no banco (vêm de data/liga.json). Equipe combinada tem até três
-- atléticas (Art. 6 §2).

create function public.conferir_ecard(
  p_codigo    text,
  p_nusp      text   default null,
  p_formato   text   default null,
  p_jogo      text   default null,
  p_atleticas text[] default null,
  p_temporada text   default null
)
returns table (resultado text, nome text, atletica text, situacao text)
language plpgsql security definer set search_path = ''
as $$
declare
  v_temporada text := coalesce(p_temporada, extract(year from now())::text);
  v_codigo    text := nullif(regexp_replace(coalesce(p_codigo, ''), '\D', '', 'g'), '');
  v_nusp      text := nullif(regexp_replace(coalesce(p_nusp, ''), '\D', '', 'g'), '');
  v_filiado   public.filiados;
  v_resultado text;
begin
  if not public.eh_operador() then
    raise exception 'só mesa ou diretoria conferem e-Card';
  end if;

  -- Prefere a linha da atlética da partida: a mesma pessoa pode estar filiada
  -- a mais de uma atlética (dupla graduação, por exemplo).
  select f.* into v_filiado
    from public.filiados f
   where f.temporada = v_temporada
     and ((v_codigo is not null and f.codigo_ecard = v_codigo)
       or (v_nusp   is not null and f.nusp = v_nusp)
       or (v_codigo is not null and f.nusp = v_codigo))
   order by (f.atletica = any (coalesce(p_atleticas, '{}'))) desc,
            (upper(f.situacao) = 'REGULAR') desc
   limit 1;

  -- Irregular vem antes de outra atlética: é o impedimento que não se resolve
  -- na mesa, e é o que a pessoa precisa ouvir primeiro. PENDENTE conta como
  -- irregular — só REGULAR joga (Art. 7). Sem partida escolhida, a mesa só
  -- fica sabendo se a filiação está regular.
  if v_filiado.id is null then
    v_resultado := 'nao_encontrado';
  elsif upper(v_filiado.situacao) <> 'REGULAR' then
    v_resultado := 'irregular';
  elsif p_atleticas is not null and not (v_filiado.atletica = any (p_atleticas)) then
    v_resultado := 'outra_atletica';
  else
    v_resultado := 'apto';
  end if;

  insert into public.leituras (jogo, codigo_lido, formato, filiado_id, resultado, operador)
  values (p_jogo, coalesce(v_codigo, v_nusp, coalesce(p_codigo, '')), p_formato,
          v_filiado.id, v_resultado, auth.uid());

  return query select v_resultado, v_filiado.nome, v_filiado.atletica, v_filiado.situacao;
end;
$$;

revoke execute on function public.conferir_ecard(text, text, text, text, text[], text) from public, anon;
grant  execute on function public.conferir_ecard(text, text, text, text, text[], text) to authenticated;
