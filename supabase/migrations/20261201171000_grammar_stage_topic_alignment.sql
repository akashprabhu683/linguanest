-- Keep only grammar and sentence-formation Elementary lessons in the Grammar & Sentences stage.
-- Vocabulary, pronunciation, reading, and conversation lessons are reserved for their matching later stages.
begin;
delete from public.curriculum_module_lessons cml
using public.curriculum_modules cm
where cml.module_id=cm.id
  and cm.stage_code='grammar-sentences'
  and cm.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
  and cm.module_code not like 'a1a2-grammar-%'
  and cm.module_code not like 'a1a2-sentence-formation-%';
delete from public.curriculum_modules
where stage_code='grammar-sentences'
  and language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
  and module_code not like 'a1a2-grammar-%'
  and module_code not like 'a1a2-sentence-formation-%';
commit;