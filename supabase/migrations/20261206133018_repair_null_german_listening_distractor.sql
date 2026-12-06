update public.lesson_exercises e
set options = jsonb_set(e.options, '{2}', to_jsonb('We have to go now.'::text), false),
    hint = coalesce(nullif(e.hint,''),'Listen for the modal verb können, which expresses ability.')
from public.lessons l
where e.lesson_id=l.id
  and l.language_code='de'
  and l.slug='modal-verbs-koennen-und-muessen'
  and e.exercise_type='listening'
  and e.options->2 = 'null'::jsonb;
