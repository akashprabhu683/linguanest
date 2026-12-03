with target_lessons as (
 select l.id,l.language_code,
        coalesce(l.content #>> '{sections,0,body}',
                 l.content #>> '{sections,0,examples,0,target}',
                 l.content #>> '{sections,0,examples,0}') as target_text
 from public.lessons l where l.language_code='hi'
 and l.slug in (
 'a2-narrate-past-experience','a2-concession-and-condition','a2-compare-service-terms','a2-write-evidence-based-request',
 'a2-condition-and-consequence','a2-indirect-polite-requests','a2-read-policy-exceptions','b1-evaluate-professional-claims',
 'b1-manage-scope-change','b1-report-risk-mitigation','c1-qualify-evidence-claims','c1-justify-strategic-tradeoffs',
 'b1-facilitate-cross-functional-review','b1-resolve-conflicting-feedback','c1-synthesize-conflicting-evidence','c1-adapt-register-to-audience',
 'b1-communicate-during-incident','b1-coach-with-constructive-feedback','c1-interpret-implication-and-certainty','c1-write-nuanced-executive-summary',
 'b1-chair-decision-meeting','b1-present-project-retrospective','c1-build-persuasive-proposal','c1-use-nuanced-hedging',
 'a2-passive-process-description','a2-report-instructions-and-purpose','b1-interpret-comparative-report','b1-synthesize-opposing-viewpoints'
 )
),
parts as (
 select t.id, array_agg(trim(x.part) order by x.ord) as correct_order
 from target_lessons t
 cross join lateral regexp_split_to_table(t.target_text, '[।!?]+\s*') with ordinality x(part,ord)
 where nullif(trim(x.part),'') is not null
 group by t.id having count(*)>=2
),
upd as (
 update public.lesson_exercises e
 set options=to_jsonb(array(select v from unnest(p.correct_order) with ordinality a(v,n) order by n desc)),
     prompt='Arrange the sentence parts in the correct order.',
     hint='Find the opening idea, then use the connectors to restore the sequence.'
 from parts p
 where e.lesson_id=p.id and e.position=5 and e.exercise_type='sentence_order'
 returning e.id,p.correct_order
)
update private.lesson_exercise_answers a
set expected_answer=to_jsonb(u.correct_order),
    explanation='The parts form a coherent sequence. Follow the opening idea and the logical connectors.'
from upd u where a.exercise_id=u.id;