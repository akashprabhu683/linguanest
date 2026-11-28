-- Expand lesson exercises with learner-visible hints and selectable options.
alter table public.lesson_exercises
  add column if not exists hint text;

update public.lesson_exercises e
set hint = case l.category_code
  when 'vocabulary' then 'Think about the situation and the time of day. Which expression is normally used here?'
  when 'grammar' then 'Look at the subject and the grammar pattern explained in this lesson.'
  when 'sentence-formation' then 'Build the sentence in the same order as the example in the lesson.'
  when 'pronunciation' then 'Listen for the key sound and compare the expression with the examples.'
  when 'reading-comprehension' then 'Find the matching detail in the reading passage. Look for the name, place, or action.'
  when 'everyday-conversations' then 'Think about what a speaker would naturally say in this real-life situation.'
  else 'Review the lesson examples and try again.'
end
from public.lessons l
where l.id = e.lesson_id and (e.hint is null or btrim(e.hint) = '');

update public.lesson_exercises
set options = case
  when prompt like 'Complete the sentence: Je %' then '["suis","es","est","sommes"]'::jsonb
  when prompt like 'Complete the sentence: Yo %' then '["soy","eres","es","somos"]'::jsonb
  when prompt like 'Complete the sentence: Ich %' then '["bin","bist","ist","sind"]'::jsonb
  when prompt like 'Complete the sentence: わたし %' then '["は","を","に","で"]'::jsonb
  when prompt like 'Complete the sentence: 저는 학생%' then '["입니다","이에요","있어요","하세요"]'::jsonb
  when prompt like 'Complete the polite order: Je %' then '["voudrais","suis","vais","parle"]'::jsonb
  when prompt like 'Complete the polite order: Quisiera%' then '["favor","gracias","hola","adiós"]'::jsonb
  when prompt like 'Complete the order: Ich hätte%' then '["Brötchen","Wasser","Buch","Fenster"]'::jsonb
  when prompt like 'Complete the request: コーヒー%' then '["ください","あります","でした","します"]'::jsonb
  when prompt like 'Complete the request: 커피%' then '["주세요","입니다","감사합니다","안녕하세요"]'::jsonb
  else options
end
where jsonb_array_length(options) = 0;

update public.lesson_exercises e
set hint = case
  when l.category_code = 'grammar' then 'Check the verb form or particle that matches the subject in this sentence.'
  when l.category_code = 'everyday-conversations' then 'Use the polite expression introduced in the café or bakery example.'
  else e.hint
end
from public.lessons l
where l.id = e.lesson_id and e.exercise_type = 'fill_blank';

alter table public.lesson_exercises
  alter column hint set default 'Review the lesson examples and try again.';
