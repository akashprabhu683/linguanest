-- Repair the Phase 18A morning-routine lesson exercise seed.
-- The lesson itself was created successfully; add its four exercises and protected keys.
begin;

with exercise_seed(position,exercise_type,prompt,options,hint,expected_answer,explanation) as (
 values
 (1,'multiple_choice','Which sentence means “I speak French”?',
  '["Je parle français.","Je mange français.","Je suis français.","Je regarde français."]'::jsonb,
  'Look for the verb parler.',
  '"Je parle français."'::jsonb,
  'Je parle français means I speak French.'),
 (2,'fill_blank','Complete: Le matin, je ___ . (In the morning, I work.)',
  '[]'::jsonb,
  'The infinitive is travailler; with je, the ending is -e.',
  '"travaille"'::jsonb,
  'Je travaille is the first-person singular present form.'),
 (3,'listening','Listen and choose the phrase meaning “I eat at noon”.',
  '["Je mange à midi.","Je parle à midi.","Je regarde à midi."]'::jsonb,
  'Listen for manger, to eat.',
  '"Je mange à midi."'::jsonb,
  'Je mange à midi means I eat at noon.'),
 (4,'sentence_order','Arrange the words: “I watch a film.”',
  '["un film","Je","regarde","."]'::jsonb,
  'Start with the subject.',
  '"[\"Je\",\"regarde\",\"un film\",\".\"]"'::jsonb,
  'The correct sentence is Je regarde un film.')
), inserted as (
 insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,hint,position)
 select l.id,s.exercise_type,s.prompt,s.options,s.hint,s.position
 from exercise_seed s
 join public.lessons l on l.language_code='fr'
   and l.slug='describe-your-morning-routine'
   and l.level='beginner'
 returning id,position
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select i.id,s.expected_answer,s.explanation
from inserted i join exercise_seed s using(position);

commit;