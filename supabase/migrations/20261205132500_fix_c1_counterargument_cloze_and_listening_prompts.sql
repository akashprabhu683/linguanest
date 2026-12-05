-- Make the cloze genuinely blank the contrast marker and include the spoken passage in the listening prompt.
update public.lesson_exercises e
set prompt = case
 when e.exercise_type='fill_blank' then
  'Complete the passage by supplying the missing contrast marker: ' ||
  replace(l.content #>> '{sections,0,body}',
    case l.language_code
      when 'fr' then 'toutefois' when 'de' then 'jedoch' when 'es' then 'Sin embargo'
      when 'ja' then 'しかし' when 'ko' then '그러나' when 'ta' then 'ஆனால்'
      when 'hi' then 'हालांकि' when 'zh' then '然而' when 'ar' then 'غير أن'
    end,'____')
 when e.exercise_type='listening' then
  'Listen to: “' || (l.content #>> '{sections,0,body}') || '” and select its central conclusion.'
 else e.prompt end
from public.lessons l
where e.lesson_id=l.id
  and l.slug='c1-synthesize-counterarguments'
  and e.exercise_type in ('fill_blank','listening');
