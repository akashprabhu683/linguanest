with target_lessons as (
 select l.id as lesson_id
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
matching_pairs as (
 select e.id,
        jsonb_agg(to_jsonb(trim(litem.value) || '::' || trim(ritem.value)) order by litem.ord) as flat_options
 from public.lesson_exercises e
 join target_lessons t on t.lesson_id=e.lesson_id
 cross join lateral (
   select item->'items' as items from jsonb_array_elements(e.options) item where item->>'kind'='left'
 ) lgroup
 cross join lateral jsonb_array_elements_text(lgroup.items) with ordinality litem(value,ord)
 cross join lateral (
   select item->'items' as items from jsonb_array_elements(e.options) item where item->>'kind'='right'
 ) rgroup
 cross join lateral jsonb_array_elements_text(rgroup.items) with ordinality ritem(value,ord)
 where e.exercise_type='matching' and litem.ord=ritem.ord
 group by e.id
)
update public.lesson_exercises e
set options=m.flat_options
from matching_pairs m
where e.id=m.id;