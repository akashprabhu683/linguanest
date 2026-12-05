
-- Add the five exercise types and protected answer keys for the C1 correlation/causation lesson.
with target as (
 select id from public.lessons where slug='c1-distinguish-correlation-causation'
),
ex as (
 insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
 select t.id,v.typ,v.prompt,v.opts::jsonb,v.pos,v.hint
 from target t cross join (values
 ('multiple_choice','Which conclusion is supported by the passage?','["Sales rose after the app launched, but the app’s independent effect is not established.","The app caused the entire increase in sales.","The advertising campaign had no effect."]',1,'Look for what the data isolate, not merely what happened at the same time.'),
 ('fill_blank','A relationship in which two events change together is a __________; it does not by itself prove causation.','["correlation"]',2,'The missing term names an observed relationship.'),
 ('listening','Listen to the passage. Which competing factor began during the same week?','["An advertising campaign","A change in the company name","A reduction in product quality"]',3,'Identify the additional event that could also influence sales.'),
 ('matching','Match each statement with its evidential role.','["Sales rose by 8%::Observed result","The app caused the increase::Causal interpretation","Seasonal demand also increased::Confounding factor"]',4,'Separate observation, interpretation, and alternative explanation.'),
 ('sentence_order','Arrange the reasoning from observation to a careful conclusion.','["Sales increased after the app launch","An advertising campaign and seasonal demand also changed","The data do not isolate the app’s contribution","The causal explanation requires further testing"]',5,'Move from the measured result to alternative explanations and then the limitation.')
 ) v(typ,prompt,opts,pos,hint)
 where not exists(select 1 from public.lesson_exercises e where e.lesson_id=t.id and e.position=v.pos)
 returning id,position
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,
 case e.position
 when 1 then to_jsonb('Sales rose after the app launched, but the app’s independent effect is not established.'::text)
 when 2 then to_jsonb('correlation'::text)
 when 3 then to_jsonb('An advertising campaign'::text)
 when 4 then to_jsonb('Sales rose by 8%::Observed result;The app caused the increase::Causal interpretation;Seasonal demand also increased::Confounding factor'::text)
 when 5 then to_jsonb('Sales increased after the app launch|An advertising campaign and seasonal demand also changed|The data do not isolate the app’s contribution|The causal explanation requires further testing'::text)
 end,
 case e.position
 when 1 then 'The passage confirms the increase but identifies other simultaneous changes, so it does not establish the app as the cause.'
 when 2 then 'Correlation describes events or variables that vary together; causal evidence must rule out plausible alternatives.'
 when 3 then 'The advertising campaign began in the same week and could have contributed to the increase.'
 when 4 then 'The percentage is an observation, the attribution is an interpretation, and seasonal demand is an alternative influencing factor.'
 when 5 then 'A sound evaluation states the result, considers competing factors, identifies the limitation, and qualifies the conclusion.'
 end
from ex e
on conflict (exercise_id) do update set expected_answer=excluded.expected_answer,explanation=excluded.explanation;
