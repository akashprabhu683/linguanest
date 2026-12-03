with target_lessons as (
  select l.id as lesson_id, l.language_code, l.slug,
         coalesce(l.content #>> '{sections,0,body}',
                  l.content #>> '{sections,0,examples,0,target}',
                  l.content #>> '{sections,0,examples,0}') as target_text
  from public.lessons l
  where l.slug in (
    'a2-narrate-past-experience','a2-concession-and-condition','a2-compare-service-terms','a2-write-evidence-based-request',
    'a2-condition-and-consequence','a2-indirect-polite-requests','a2-read-policy-exceptions','b1-evaluate-professional-claims',
    'b1-manage-scope-change','b1-report-risk-mitigation','c1-qualify-evidence-claims','c1-justify-strategic-tradeoffs',
    'b1-facilitate-cross-functional-review','b1-resolve-conflicting-feedback','c1-synthesize-conflicting-evidence','c1-adapt-register-to-audience',
    'b1-communicate-during-incident','b1-coach-with-constructive-feedback','c1-interpret-implication-and-certainty','c1-write-nuanced-executive-summary',
    'b1-chair-decision-meeting','b1-present-project-retrospective','c1-build-persuasive-proposal','c1-use-nuanced-hedging',
    'a2-passive-process-description','a2-report-instructions-and-purpose','b1-interpret-comparative-report','b1-synthesize-opposing-viewpoints'
  )
),
cloze as (
  select t.*, split_part(t.target_text,' ',3) as raw_token
  from target_lessons t
  where t.target_text is not null and array_length(regexp_split_to_array(trim(t.target_text),'\s+'),1) >= 4
),
cloze_clean as (
  select *, regexp_replace(raw_token, '[[:punct:]]+$', '') as answer_token
  from cloze
),
updated_fill as (
  update public.lesson_exercises e
  set prompt = 'Complete the sentence with the missing word: ' ||
      regexp_replace(c.target_text, c.answer_token, '____', 'i'),
      options = '[]'::jsonb,
      hint = 'Read the whole sentence and use the surrounding words to identify the missing word.'
  from cloze_clean c
  where e.lesson_id=c.lesson_id and e.position=2 and e.exercise_type='fill_blank'
    and length(c.answer_token) >= 2
  returning e.id, c.language_code
),
updated_answers as (
  update private.lesson_exercise_answers a
  set expected_answer = to_jsonb(c.answer_token),
      explanation = 'The missing word is “' || c.answer_token || '”. Read the complete sentence to see how it fits the meaning.'
  from cloze_clean c
  join public.lesson_exercises e on e.lesson_id=c.lesson_id and e.position=2 and e.exercise_type='fill_blank'
  where a.exercise_id=e.id and length(c.answer_token)>=2
  returning a.exercise_id
),
chunks as (
  select t.lesson_id,t.language_code,
         array_agg(trim(piece) order by ord desc) as shuffled,
         array_agg(trim(piece) order by ord) as correct_order
  from target_lessons t
  cross join lateral regexp_split_to_table(t.target_text, '(?<=[.!?。！？])\s*') with ordinality as s(piece,ord)
  where t.target_text is not null
  group by t.lesson_id,t.language_code
  having count(*) >= 2
),
updated_order as (
  update public.lesson_exercises e
  set prompt='Arrange the sentence parts in the correct order.',
      options=to_jsonb(c.shuffled),
      hint='Look for the opening idea first, then follow the connectors and punctuation.'
  from chunks c
  where e.lesson_id=c.lesson_id and e.position=5 and e.exercise_type='sentence_order'
  returning e.id,c.correct_order
)
update private.lesson_exercise_answers a
set expected_answer=to_jsonb(u.correct_order),
    explanation='The parts form a coherent sequence. Pay attention to the opening clause, connectors, and punctuation.'
from updated_order u
where a.exercise_id=u.id;