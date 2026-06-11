-- =====================================================================
-- CPPEM — Central de Satisfação | VIEWS DE CÁLCULO
-- Rode DEPOIS de schema.sql
-- =====================================================================

-- View base: junta cada resposta numérica à sua pesquisa/produto/unidade.
-- Classifica em promotor/neutro/detrator conforme o tipo de pergunta.
create or replace view public.v_scored_answers as
select
  r.id                as response_id,
  r.survey_id,
  r.business_unit_id,
  r.product_id,
  r.submitted_at,
  q.question_type,
  a.numeric_value     as score,
  -- Classificação NPS-like unificada (vale p/ nps, csat e stars)
  case
    when q.question_type = 'nps_0_10'  and a.numeric_value >= 9              then 'promoter'
    when q.question_type = 'nps_0_10'  and a.numeric_value between 7 and 8   then 'neutral'
    when q.question_type = 'nps_0_10'  and a.numeric_value <= 6              then 'detractor'
    when q.question_type = 'stars_1_5' and a.numeric_value = 5               then 'promoter'
    when q.question_type = 'stars_1_5' and a.numeric_value = 4               then 'neutral'
    when q.question_type = 'stars_1_5' and a.numeric_value <= 3              then 'detractor'
    when q.question_type = 'csat_1_5'  and a.numeric_value >= 4              then 'promoter'
    when q.question_type = 'csat_1_5'  and a.numeric_value = 3               then 'neutral'
    when q.question_type = 'csat_1_5'  and a.numeric_value <= 2              then 'detractor'
    else null
  end as classification
from public.survey_answers a
join public.survey_questions q on q.id = a.question_id
join public.survey_responses r on r.id = a.response_id
where a.numeric_value is not null
  and q.question_type in ('nps_0_10','stars_1_5','csat_1_5');

-- Resumo por pesquisa (NPS, CSAT, média de estrelas, contagens)
create or replace view public.v_survey_summary as
with base as (
  select * from public.v_scored_answers
)
select
  s.id                       as survey_id,
  s.name                     as survey_name,
  s.business_unit_id,
  s.product_id,
  s.survey_type,
  count(b.response_id)                                                          as total_scored,
  count(*) filter (where b.classification = 'promoter')                         as promoters_count,
  count(*) filter (where b.classification = 'neutral')                          as neutrals_count,
  count(*) filter (where b.classification = 'detractor')                        as detractors_count,
  round(100.0 * count(*) filter (where b.classification='promoter')
        / nullif(count(b.response_id),0), 1)                                    as promoters_pct,
  round(100.0 * count(*) filter (where b.classification='neutral')
        / nullif(count(b.response_id),0), 1)                                    as neutrals_pct,
  round(100.0 * count(*) filter (where b.classification='detractor')
        / nullif(count(b.response_id),0), 1)                                    as detractors_pct,
  -- NPS = %promotores - %detratores
  round(
    100.0 * count(*) filter (where b.classification='promoter') / nullif(count(b.response_id),0)
    - 100.0 * count(*) filter (where b.classification='detractor') / nullif(count(b.response_id),0)
  , 0)                                                                          as nps_score,
  -- CSAT = % de satisfeitos (notas 4 e 5) considerando perguntas csat
  round(
    100.0 * count(*) filter (where b.question_type='csat_1_5' and b.score >= 4)
    / nullif(count(*) filter (where b.question_type='csat_1_5'),0)
  , 0)                                                                          as csat_score,
  -- média de estrelas
  round(avg(b.score) filter (where b.question_type='stars_1_5'), 2)            as average_stars
from public.surveys s
left join base b on b.survey_id = s.id
group by s.id, s.name, s.business_unit_id, s.product_id, s.survey_type;

-- Resumo por unidade de negócio (cards do dashboard com filtro de unidade)
create or replace view public.v_business_unit_summary as
select
  bu.id                       as business_unit_id,
  bu.name                     as business_unit_name,
  count(b.response_id)                                                          as total_scored,
  count(*) filter (where b.classification='promoter')                          as promoters_count,
  count(*) filter (where b.classification='neutral')                           as neutrals_count,
  count(*) filter (where b.classification='detractor')                         as detractors_count,
  round(
    100.0 * count(*) filter (where b.classification='promoter') / nullif(count(b.response_id),0)
    - 100.0 * count(*) filter (where b.classification='detractor') / nullif(count(b.response_id),0)
  , 0)                                                                          as nps_score,
  round(
    100.0 * count(*) filter (where b.question_type='csat_1_5' and b.score >= 4)
    / nullif(count(*) filter (where b.question_type='csat_1_5'),0)
  , 0)                                                                          as csat_score,
  round(avg(b.score) filter (where b.question_type='stars_1_5'), 2)            as average_stars
from public.business_units bu
left join public.v_scored_answers b on b.business_unit_id = bu.id
group by bu.id, bu.name;

-- Evolução mensal (gráficos de linha NPS/CSAT por período)
create or replace view public.v_monthly_trend as
select
  business_unit_id,
  product_id,
  date_trunc('month', submitted_at)::date                                      as month,
  count(response_id)                                                            as total,
  round(
    100.0 * count(*) filter (where classification='promoter') / nullif(count(response_id),0)
    - 100.0 * count(*) filter (where classification='detractor') / nullif(count(response_id),0)
  , 0)                                                                          as nps_score,
  round(
    100.0 * count(*) filter (where question_type='csat_1_5' and score >= 4)
    / nullif(count(*) filter (where question_type='csat_1_5'),0)
  , 0)                                                                          as csat_score,
  round(avg(score) filter (where question_type='stars_1_5'), 2)               as average_stars
from public.v_scored_answers
group by business_unit_id, product_id, date_trunc('month', submitted_at);

-- Ranking de produtos por NPS (melhores e piores)
create or replace view public.v_product_ranking as
select
  p.id           as product_id,
  p.name         as product_name,
  p.business_unit_id,
  count(b.response_id)                                                          as total,
  round(
    100.0 * count(*) filter (where b.classification='promoter') / nullif(count(b.response_id),0)
    - 100.0 * count(*) filter (where b.classification='detractor') / nullif(count(b.response_id),0)
  , 0)                                                                          as nps_score,
  round(avg(b.score) filter (where b.question_type='stars_1_5'), 2)            as average_stars
from public.products p
left join public.v_scored_answers b on b.product_id = p.id
group by p.id, p.name, p.business_unit_id
having count(b.response_id) > 0;

-- Distribuição de notas (gráfico de barras 0-10 / 1-5)
create or replace view public.v_score_distribution as
select
  business_unit_id,
  product_id,
  question_type,
  score,
  count(*) as qtd
from public.v_scored_answers
group by business_unit_id, product_id, question_type, score;
