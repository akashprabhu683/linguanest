-- Normalize the paired target-language and English examples in 18 advanced lessons.
-- The text already exists in the lesson content; this migration only pairs it in
-- the renderer's supported { target, translation } format so TTS reads the target
-- phrase and the English translation is displayed beside it.

do $$
declare
  v_target_count integer;
begin
  with targets(language_code, title) as (
    values
      ('ar', 'الرد على النقد بطريقة بنّاءة'),
      ('ar', 'تلخيص الملاحظات وتحديد الأولويات'),
      ('de', 'Konstruktiv auf Kritik reagieren'),
      ('de', 'Rückmeldungen zusammenfassen und Prioritäten setzen'),
      ('es', 'Responder a las críticas de forma constructiva'),
      ('es', 'Sintetizar comentarios y establecer prioridades'),
      ('fr', 'Répondre à une critique de façon constructive'),
      ('fr', 'Synthétiser les retours et définir les priorités'),
      ('hi', 'आलोचना का रचनात्मक जवाब देना'),
      ('hi', 'प्रतिक्रियाओं का सार लेकर प्राथमिकताएँ तय करना'),
      ('ja', '意見をまとめて優先順位を決める'),
      ('ja', '批判に建設的に対応する'),
      ('ko', '비판에 건설적으로 대응하기'),
      ('ko', '의견을 종합하고 우선순위 정하기'),
      ('ta', 'கருத்துகளைத் தொகுத்து முன்னுரிமைகளை நிர்ணயித்தல்'),
      ('ta', 'விமர்சனத்திற்குக் கட்டுமானமான பதிலளித்தல்'),
      ('zh', '建设性地回应批评'),
      ('zh', '综合反馈并确定优先事项')
  )
  select count(*)::integer into v_target_count
  from targets t
  join public.lessons l on l.language_code = t.language_code and l.title = t.title
  where l.is_published = true
    and jsonb_typeof(l.content->'sections') = 'array'
    and jsonb_array_length(l.content->'sections') = 2
    and jsonb_typeof(l.content #> '{sections,0,examples}') = 'array'
    and jsonb_array_length(l.content #> '{sections,0,examples}') = 1
    and jsonb_typeof(l.content #> '{sections,0,examples,0}') = 'string'
    and jsonb_typeof(l.content #> '{sections,1,examples}') = 'array'
    and jsonb_array_length(l.content #> '{sections,1,examples}') = 1
    and jsonb_typeof(l.content #> '{sections,1,examples,0}') = 'string'
    and l.content #>> '{sections,0,body}' = l.content #>> '{sections,0,examples,0}';

  if v_target_count <> 18 then
    raise exception 'Expected 18 bilingual lessons with the audited two-section shape; found %.', v_target_count;
  end if;
end;
$$;

with targets(language_code, title) as (
  values
    ('ar', 'الرد على النقد بطريقة بنّاءة'),
    ('ar', 'تلخيص الملاحظات وتحديد الأولويات'),
    ('de', 'Konstruktiv auf Kritik reagieren'),
    ('de', 'Rückmeldungen zusammenfassen und Prioritäten setzen'),
    ('es', 'Responder a las críticas de forma constructiva'),
    ('es', 'Sintetizar comentarios y establecer prioridades'),
    ('fr', 'Répondre à une critique de façon constructive'),
    ('fr', 'Synthétiser les retours et définir les priorités'),
    ('hi', 'आलोचना का रचनात्मक जवाब देना'),
    ('hi', 'प्रतिक्रियाओं का सार लेकर प्राथमिकताएँ तय करना'),
    ('ja', '意見をまとめて優先順位を決める'),
    ('ja', '批判に建設的に対応する'),
    ('ko', '비판에 건설적으로 대응하기'),
    ('ko', '의견을 종합하고 우선순위 정하기'),
    ('ta', 'கருத்துகளைத் தொகுத்து முன்னுரிமைகளை நிர்ணயித்தல்'),
    ('ta', 'விமர்சனத்திற்குக் கட்டுமானமான பதிலளித்தல்'),
    ('zh', '建设性地回应批评'),
    ('zh', '综合反馈并确定优先事项')
)
update public.lessons l
set content = jsonb_set(
  jsonb_set(
    l.content,
    '{sections,0,examples}',
    jsonb_build_array(
      jsonb_build_object(
        'target', l.content #>> '{sections,0,examples,0}',
        'translation', l.content #>> '{sections,1,examples,0}'
      )
    ),
    false
  ),
  '{sections,1,examples}',
  '[]'::jsonb,
  false
),
updated_at = now()
from targets t
where l.language_code = t.language_code
  and l.title = t.title
  and l.is_published = true;

do $$
declare
  v_normalized_count integer;
begin
  with targets(language_code, title) as (
    values
      ('ar', 'الرد على النقد بطريقة بنّاءة'),
      ('ar', 'تلخيص الملاحظات وتحديد الأولويات'),
      ('de', 'Konstruktiv auf Kritik reagieren'),
      ('de', 'Rückmeldungen zusammenfassen und Prioritäten setzen'),
      ('es', 'Responder a las críticas de forma constructiva'),
      ('es', 'Sintetizar comentarios y establecer prioridades'),
      ('fr', 'Répondre à une critique de façon constructive'),
      ('fr', 'Synthétiser les retours et définir les priorités'),
      ('hi', 'आलोचना का रचनात्मक जवाब देना'),
      ('hi', 'प्रतिक्रियाओं का सार लेकर प्राथमिकताएँ तय करना'),
      ('ja', '意見をまとめて優先順位を決める'),
      ('ja', '批判に建設的に対応する'),
      ('ko', '비판에 건설적으로 대응하기'),
      ('ko', '의견을 종합하고 우선순위 정하기'),
      ('ta', 'கருத்துகளைத் தொகுத்து முன்னுரிமைகளை நிர்ணயித்தல்'),
      ('ta', 'விமர்சனத்திற்குக் கட்டுமானமான பதிலளித்தல்'),
      ('zh', '建设性地回应批评'),
      ('zh', '综合反馈并确定优先事项')
  )
  select count(*)::integer into v_normalized_count
  from targets t
  join public.lessons l on l.language_code = t.language_code and l.title = t.title
  where l.is_published = true
    and jsonb_typeof(l.content #> '{sections,0,examples,0}') = 'object'
    and l.content #>> '{sections,0,examples,0,target}' is not null
    and l.content #>> '{sections,0,examples,0,translation}' is not null
    and jsonb_typeof(l.content #> '{sections,1,examples}') = 'array'
    and jsonb_array_length(l.content #> '{sections,1,examples}') = 0;

  if v_normalized_count <> 18 then
    raise exception 'Expected 18 normalized bilingual lessons; found %.', v_normalized_count;
  end if;
end;
$$;
