update public.curriculum_language_stages
set status='available'
where language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
  and stage_code in ('grammar-sentences','reading-writing','communication','fluency-mastery')
  and status <> 'available';

update public.curriculum_modules
set status='available',updated_at=now()
where language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
  and stage_code in ('grammar-sentences','reading-writing','communication','fluency-mastery')
  and status <> 'available';