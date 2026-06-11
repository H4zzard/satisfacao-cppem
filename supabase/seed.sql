-- =====================================================================
-- CPPEM — Central de Satisfação | SEED (demonstração)
-- Rode DEPOIS de schema.sql e views.sql.
-- Cria as 2 unidades, produtos, 2 pesquisas de exemplo e respostas fake.
-- Pode apagar tudo depois com: truncate ... (ver final do arquivo).
-- =====================================================================

-- ---------- UNIDADES DE NEGÓCIO ---------------------------------------
insert into public.business_units (name, slug, brand_type, logo_url, primary_color, secondary_color)
values
  ('CPPEM Concursos', 'cppem-concursos', 'concursos',
   'https://raw.githubusercontent.com/marketing942/fotos-dos-bots/main/LOGO%20CPPEM.png',
   '#00E63C', '#C9A84C'),
  ('Colégio CPPEM', 'colegio-cppem', 'colegio',
   'https://raw.githubusercontent.com/marketing942/fotos-dos-bots/main/LOGO%20COLE%CC%81GIO.png',
   '#0D1B3E', '#C9A227')
on conflict (slug) do nothing;

-- ---------- PRODUTOS ---------------------------------------------------
insert into public.products (business_unit_id, name, slug, description)
select bu.id, p.name, p.slug, p.description
from public.business_units bu
join (values
  ('cppem-concursos','Turma Presencial CPPEM','turma-presencial','Aulas presenciais em Caruaru'),
  ('cppem-concursos','Mentoria CPPEM','mentoria','Acompanhamento individual'),
  ('cppem-concursos','Cursos Online CPPEM','cursos-online','Plataforma EAD'),
  ('cppem-concursos','Aulões e Eventos','auloes-eventos','Eventos presenciais e online'),
  ('colegio-cppem','Pesquisa Alunos','alunos','Satisfação dos alunos'),
  ('colegio-cppem','Pesquisa Pais/Responsáveis','pais','Satisfação das famílias'),
  ('colegio-cppem','Estrutura e Atendimento','estrutura','Infraestrutura e secretaria')
) as p(bu_slug, name, slug, description) on p.bu_slug = bu.slug
on conflict (business_unit_id, slug) do nothing;

-- ---------- PESQUISA 1: NPS Turma Presencial (Concursos) --------------
insert into public.surveys (business_unit_id, product_id, name, slug, description, survey_type, audience, is_active)
select bu.id, pr.id,
  'NPS — Turma Presencial 2026', 'nps-turma-presencial-2026',
  'Sua opinião nos ajuda a melhorar sua preparação rumo à aprovação.',
  'mista', 'aluno de concurso', true
from public.business_units bu
join public.products pr on pr.business_unit_id = bu.id and pr.slug = 'turma-presencial'
where bu.slug = 'cppem-concursos'
on conflict (slug) do nothing;

insert into public.survey_questions (survey_id, question_text, question_type, scale_min, scale_max, is_required, order_index)
select s.id, q.qt, q.tp::question_type, q.mn, q.mx, q.req, q.ord
from public.surveys s
join (values
  ('De 0 a 10, o quanto você indicaria o CPPEM para um amigo?','nps_0_10',0,10,true,1),
  ('Como você avalia a qualidade das aulas?','stars_1_5',1,5,true,2),
  ('O que podemos melhorar? Deixe seu comentário.','text',null,null,false,3)
) as q(qt,tp,mn,mx,req,ord) on true
where s.slug = 'nps-turma-presencial-2026'
on conflict do nothing;

-- ---------- PESQUISA 2: CSAT Pais (Colégio) ---------------------------
insert into public.surveys (business_unit_id, product_id, name, slug, description, survey_type, audience, is_active)
select bu.id, pr.id,
  'Satisfação dos Pais — 1º Bimestre', 'satisfacao-pais-1bim',
  'Queremos garantir o sucesso do seu filho. Conte como está sua experiência.',
  'mista', 'pai/responsável', true
from public.business_units bu
join public.products pr on pr.business_unit_id = bu.id and pr.slug = 'pais'
where bu.slug = 'colegio-cppem'
on conflict (slug) do nothing;

insert into public.survey_questions (survey_id, question_text, question_type, scale_min, scale_max, is_required, order_index)
select s.id, q.qt, q.tp::question_type, q.mn, q.mx, q.req, q.ord
from public.surveys s
join (values
  ('Qual seu nível de satisfação com o colégio?','csat_1_5',1,5,true,1),
  ('De 0 a 10, o quanto indicaria o Colégio CPPEM a outros pais?','nps_0_10',0,10,true,2),
  ('Deixe sua sugestão ou elogio.','text',null,null,false,3)
) as q(qt,tp,mn,mx,req,ord) on true
where s.slug = 'satisfacao-pais-1bim'
on conflict do nothing;

-- ---------- RESPOSTAS DE DEMONSTRAÇÃO ---------------------------------
-- Gera ~40 respostas distribuídas em meses, com notas variadas.
do $$
declare
  s record;
  q_nps uuid; q_star uuid; q_csat uuid; q_text uuid;
  resp_id uuid;
  i int;
  nps_val int; star_val int; csat_val int;
  meses int;
  comentarios text[] := array[
    'Excelente! Professores muito atenciosos.',
    'Gostei bastante do material, mas a plataforma trava às vezes.',
    'Atendimento da secretaria precisa melhorar, demoram a responder.',
    'Melhor decisão que tomei, recomendo muito!',
    'Estrutura boa, porém o ar-condicionado de uma sala não funciona.',
    'Estou pensando em cancelar, senti falta de acompanhamento.',
    'Aulas dinâmicas, professor Everton é excelente.',
    'Valor justo pelo que entrega. Satisfeito.',
    'Poderia ter mais simulados.',
    'Muito feliz com a evolução do meu filho.'
  ];
begin
  for s in select id, business_unit_id, product_id from public.surveys loop
    select id into q_nps  from public.survey_questions where survey_id=s.id and question_type='nps_0_10' limit 1;
    select id into q_star from public.survey_questions where survey_id=s.id and question_type='stars_1_5' limit 1;
    select id into q_csat from public.survey_questions where survey_id=s.id and question_type='csat_1_5' limit 1;
    select id into q_text from public.survey_questions where survey_id=s.id and question_type='text' limit 1;

    for i in 1..20 loop
      meses := (i % 4);  -- espalha nos últimos 4 meses
      insert into public.survey_responses (survey_id, business_unit_id, product_id, submitted_at, source, respondent_type)
      values (s.id, s.business_unit_id, s.product_id,
              now() - (meses || ' months')::interval - (i || ' days')::interval,
              'seed', 'demo')
      returning id into resp_id;

      -- nota NPS pendendo para positivo, com alguns detratores
      nps_val := case when i % 5 = 0 then (3 + (i % 4)) else (7 + (i % 4)) end;
      if nps_val > 10 then nps_val := 10; end if;
      star_val := case when i % 6 = 0 then 2 else 4 + (i % 2) end;
      csat_val := case when i % 7 = 0 then 2 else 4 + (i % 2) end;

      if q_nps is not null then
        insert into public.survey_answers (response_id, question_id, numeric_value)
        values (resp_id, q_nps, nps_val);
      end if;
      if q_star is not null then
        insert into public.survey_answers (response_id, question_id, numeric_value)
        values (resp_id, q_star, star_val);
      end if;
      if q_csat is not null then
        insert into public.survey_answers (response_id, question_id, numeric_value)
        values (resp_id, q_csat, csat_val);
      end if;
      if q_text is not null and i % 2 = 0 then
        insert into public.survey_answers (response_id, question_id, text_value)
        values (resp_id, q_text, comentarios[1 + (i % array_length(comentarios,1))]);
      end if;
    end loop;
  end loop;
end $$;

-- Para limpar os dados de demonstração depois, rode:
-- delete from public.survey_responses where source = 'seed';
