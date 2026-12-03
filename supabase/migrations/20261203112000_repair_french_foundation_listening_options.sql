-- Add a third, context-relevant distractor to two French foundation listening exercises.
update public.lesson_exercises e
set options = case
  when l.slug = 'introducing-etre' then e.options || jsonb_build_array('I am a teacher.')
  when l.slug = 'say-your-name' then e.options || jsonb_build_array('I am Alex.')
  else e.options
end
from public.lessons l
where e.lesson_id = l.id
  and e.exercise_type = 'listening'
  and l.language_code = 'fr'
  and l.slug in ('introducing-etre','say-your-name')
  and jsonb_typeof(e.options) = 'array'
  and jsonb_array_length(e.options) = 2;
