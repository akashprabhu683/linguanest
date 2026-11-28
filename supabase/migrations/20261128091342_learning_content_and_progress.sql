-- LinguaNest Phase 8: published lessons, protected exercise answers, and learner progress.
create table public.learning_categories (
  code text primary key,
  name text not null unique,
  description text not null,
  sort_order smallint not null unique check (sort_order > 0)
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  language_code text not null references public.languages(code) on update cascade on delete restrict,
  category_code text not null references public.learning_categories(code) on update cascade on delete restrict,
  slug text not null,
  level text not null default 'beginner' check (level in ('beginner', 'elementary', 'intermediate', 'advanced')),
  title text not null,
  summary text not null,
  estimated_minutes smallint not null default 5 check (estimated_minutes between 1 and 180),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  sort_order smallint not null default 1 check (sort_order > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (language_code, slug),
  unique (language_code, category_code, sort_order)
);
create index lessons_language_category_idx on public.lessons(language_code, category_code, sort_order) where is_published;

create table public.lesson_exercises (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  exercise_type text not null check (exercise_type in ('multiple_choice', 'fill_blank', 'listening')),
  prompt text not null,
  options jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array'),
  position smallint not null default 1 check (position > 0),
  created_at timestamptz not null default now(),
  unique (lesson_id, position)
);
create index lesson_exercises_lesson_idx on public.lesson_exercises(lesson_id, position);

create table private.lesson_exercise_answers (
  exercise_id uuid primary key references public.lesson_exercises(id) on delete cascade,
  expected_answer jsonb not null,
  explanation text not null
);
alter table private.lesson_exercise_answers enable row level security;
revoke all on private.lesson_exercise_answers from public, anon, authenticated;

create table public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  correct_exercises integer not null default 0 check (correct_exercises >= 0),
  started_at timestamptz not null default now(),
  last_accessed_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, lesson_id),
  check ((status = 'completed' and completed_at is not null) or status = 'in_progress')
);
create index lesson_progress_user_recent_idx on public.lesson_progress(user_id, last_accessed_at desc);

create table public.lesson_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id uuid not null references public.lesson_exercises(id) on delete cascade,
  submitted_answer jsonb not null,
  is_correct boolean not null,
  attempted_at timestamptz not null default now()
);
create index lesson_attempts_user_recent_idx on public.lesson_attempts(user_id, attempted_at desc);

insert into public.learning_categories (code, name, description, sort_order) values
('vocabulary','Vocabulary','Learn useful words and expressions for everyday situations.',1),
('grammar','Grammar','Understand the patterns that help you form clear sentences.',2),
('sentence-formation','Sentence formation','Build complete sentences from words and phrases.',3),
('pronunciation','Pronunciation','Practise recognising and saying words clearly.',4),
('reading-comprehension','Reading comprehension','Read short passages and understand their meaning.',5),
('everyday-conversations','Everyday conversations','Use practical language in common real-life situations.',6);

insert into public.lessons
(language_code,category_code,slug,title,summary,estimated_minutes,sort_order,is_published,content) values
('fr','vocabulary','greetings-and-goodbyes','Greetings and goodbyes','Learn the essential French greetings used throughout the day.',6,1,true,
'{"sections":[{"heading":"Start with a greeting","body":"French greetings change slightly depending on the time of day and the situation."},{"heading":"Useful expressions","body":"Bonjour means hello or good morning. Bonsoir means good evening. Salut is an informal hello or goodbye. Au revoir means goodbye.","examples":[{"target":"Bonjour !","translation":"Hello! / Good morning!"},{"target":"Bonsoir !","translation":"Good evening!"},{"target":"Salut !","translation":"Hi! / Bye! (informal)"},{"target":"Au revoir !","translation":"Goodbye!"}]}]}'::jsonb),
('fr','grammar','introducing-etre','Introducing the verb être','Use être to say who you are and describe yourself.',7,1,true,
'{"sections":[{"heading":"What does être mean?","body":"Être means to be. It is one of the most common French verbs."},{"heading":"A useful form","body":"Use je suis with je to say I am. The verb form changes with the subject.","examples":[{"target":"Je suis étudiant.","translation":"I am a student."},{"target":"Je suis débutant.","translation":"I am a beginner."}]}]}'::jsonb),
('fr','sentence-formation','say-your-name','Say your name','Build a simple introduction using Je m’appelle.',6,1,true,
'{"sections":[{"heading":"A simple introduction","body":"Use Je m’appelle followed by your name to introduce yourself."},{"heading":"Build the sentence","body":"Je means I, m’appelle is the form used in this expression, and the name completes the introduction.","examples":[{"target":"Je m’appelle Alex.","translation":"My name is Alex."},{"target":"Je m’appelle Marie.","translation":"My name is Marie."}]}]}'::jsonb),
('fr','pronunciation','pronounce-bonjour','Pronouncing bonjour','Notice the French nasal sound in the word bonjour.',5,1,true,
'{"sections":[{"heading":"Listen to the word","body":"Bonjour is pronounced approximately bohn-zhoor. The n is not pronounced as a separate English n; it helps create a nasal vowel."},{"heading":"Practise slowly","body":"Say bon and then jour. Join the two parts smoothly: bon-jour.","examples":[{"target":"Bonjour","translation":"Hello"}]}]}'::jsonb),
('fr','reading-comprehension','a-short-introduction','A short introduction','Read a short French introduction and identify its meaning.',7,1,true,
'{"sections":[{"heading":"Read the passage","body":"Bonjour ! Je m’appelle Lina. Je suis étudiante. J’habite à Lyon. Enchantée !"},{"heading":"Understand the meaning","body":"Hello! My name is Lina. I am a student. I live in Lyon. Nice to meet you!","examples":[{"target":"J’habite à Lyon.","translation":"I live in Lyon."},{"target":"Enchantée !","translation":"Nice to meet you! (said by a woman)"}]}]}'::jsonb),
('fr','everyday-conversations','at-the-cafe','At the café','Practise a polite phrase for ordering a drink.',6,1,true,
'{"sections":[{"heading":"A useful café phrase","body":"Use Je voudrais… to politely say I would like…"},{"heading":"Try a simple order","body":"Add the item you want after Je voudrais.","examples":[{"target":"Je voudrais un café, s’il vous plaît.","translation":"I would like a coffee, please."},{"target":"Merci !","translation":"Thank you!"}]}]}'::jsonb);

with exercise_seed(slug,exercise_type,prompt,options,expected_answer,explanation) as (
values
('greetings-and-goodbyes','multiple_choice','Which French expression means “Good evening”?','["Bonjour","Bonsoir","Salut","Au revoir"]'::jsonb,'"Bonsoir"'::jsonb,'Bonsoir is the greeting used for good evening.'),
('introducing-etre','fill_blank','Complete the sentence: Je ___ étudiant. (I am a student.)','[]'::jsonb,'"suis"'::jsonb,'The correct form is suis: Je suis étudiant.'),
('say-your-name','multiple_choice','How do you say “My name is Alex” in French?','["Je suis Alex.","Je m’appelle Alex.","Bonjour Alex.","Merci Alex."]'::jsonb,'"Je m’appelle Alex."'::jsonb,'Je m’appelle is the standard expression for introducing your name.'),
('pronounce-bonjour','listening','Play the word and choose what you heard.','["Bonjour","Bonsoir","Au revoir"]'::jsonb,'"Bonjour"'::jsonb,'The word is bonjour, a common French greeting.'),
('a-short-introduction','multiple_choice','In the passage, where does Lina live?','["Paris","Lyon","Nice","Marseille"]'::jsonb,'"Lyon"'::jsonb,'The passage says: J’habite à Lyon.'),
('at-the-cafe','fill_blank','Complete the polite order: Je ___ un café, s’il vous plaît.','[]'::jsonb,'"voudrais"'::jsonb,'Je voudrais means I would like.')
)
insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position)
select l.id,s.exercise_type,s.prompt,s.options,1 from exercise_seed s
join public.lessons l on l.slug=s.slug and l.language_code='fr';

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
join (values
('greetings-and-goodbyes','"Bonsoir"'::jsonb,'Bonsoir is the greeting used for good evening.'),
('introducing-etre','"suis"'::jsonb,'The correct form is suis: Je suis étudiant.'),
('say-your-name','"Je m’appelle Alex."'::jsonb,'Je m’appelle is the standard expression for introducing your name.'),
('pronounce-bonjour','"Bonjour"'::jsonb,'The word is bonjour, a common French greeting.'),
('a-short-introduction','"Lyon"'::jsonb,'The passage says: J’habite à Lyon.'),
('at-the-cafe','"voudrais"'::jsonb,'Je voudrais means I would like.')
) as s(slug,expected_answer,explanation) on s.slug=l.slug;

alter table public.learning_categories enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_exercises enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.lesson_attempts enable row level security;

create policy "learning_categories_read_authenticated" on public.learning_categories
for select to authenticated using (true);
create policy "published_lessons_read_authenticated" on public.lessons
for select to authenticated using (is_published=true);
create policy "published_exercises_read_authenticated" on public.lesson_exercises
for select to authenticated using (exists (
  select 1 from public.lessons l where l.id=lesson_id and l.is_published=true
));
create policy "lesson_progress_read_own" on public.lesson_progress
for select to authenticated using ((select auth.uid())=user_id);
create policy "lesson_attempts_read_own" on public.lesson_attempts
for select to authenticated using ((select auth.uid())=user_id);

grant usage on schema public to authenticated;
grant select on public.learning_categories,public.lessons,public.lesson_exercises to authenticated;
grant select on public.lesson_progress,public.lesson_attempts to authenticated;

create or replace function public.start_lesson(p_lesson_id uuid)
returns public.lesson_progress language plpgsql security definer set search_path=''
as $$
declare
  v_user_id uuid := auth.uid();
  v_language_code text;
  v_progress public.lesson_progress;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select l.language_code into v_language_code from public.lessons l
  where l.id=p_lesson_id and l.is_published=true;
  if not found then raise exception 'Lesson is unavailable' using errcode='22023'; end if;
  if not exists(select 1 from public.user_languages ul where ul.user_id=v_user_id and ul.language_code=v_language_code and ul.is_active=true) then
    raise exception 'Select this lesson language before starting' using errcode='42501';
  end if;
  insert into public.lesson_progress(user_id,lesson_id) values(v_user_id,p_lesson_id)
  on conflict(user_id,lesson_id) do update set last_accessed_at=now()
  returning * into v_progress;
  return v_progress;
end;
$$;
revoke all on function public.start_lesson(uuid) from public,anon,authenticated;
grant execute on function public.start_lesson(uuid) to authenticated;

create or replace function public.submit_lesson_exercise(p_exercise_id uuid,p_answer jsonb)
returns table(is_correct boolean,explanation text,completed_exercises integer,total_exercises integer,lesson_completed boolean)
language plpgsql security definer set search_path=''
as $$
declare
  v_user_id uuid := auth.uid();
  v_lesson_id uuid;
  v_language_code text;
  v_expected jsonb;
  v_explanation text;
  v_is_correct boolean;
  v_completed integer;
  v_total integer;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select e.lesson_id,l.language_code,a.expected_answer,a.explanation
  into v_lesson_id,v_language_code,v_expected,v_explanation
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  join private.lesson_exercise_answers a on a.exercise_id=e.id
  where e.id=p_exercise_id and l.is_published=true;
  if not found then raise exception 'Exercise is unavailable' using errcode='22023'; end if;
  if not exists(select 1 from public.user_languages ul where ul.user_id=v_user_id and ul.language_code=v_language_code and ul.is_active=true) then
    raise exception 'Select this lesson language before submitting an answer' using errcode='42501';
  end if;
  if jsonb_typeof(v_expected)='string' then
    v_is_correct := lower(btrim(v_expected #>> '{}'))=lower(btrim(coalesce(p_answer #>> '{}','')));
  else
    v_is_correct := v_expected=p_answer;
  end if;
  insert into public.lesson_attempts(user_id,exercise_id,submitted_answer,is_correct)
  values(v_user_id,p_exercise_id,coalesce(p_answer,'null'::jsonb),v_is_correct);
  select count(*) into v_total from public.lesson_exercises e where e.lesson_id=v_lesson_id;
  select count(distinct a.exercise_id)::integer into v_completed
  from public.lesson_attempts a join public.lesson_exercises e on e.id=a.exercise_id
  where a.user_id=v_user_id and a.is_correct=true and e.lesson_id=v_lesson_id;
  insert into public.lesson_progress(user_id,lesson_id,status,attempt_count,correct_exercises,completed_at,last_accessed_at)
  values(v_user_id,v_lesson_id,case when v_completed>=v_total then 'completed' else 'in_progress' end,1,v_completed,
    case when v_completed>=v_total then now() else null end,now())
  on conflict(user_id,lesson_id) do update set
    attempt_count=public.lesson_progress.attempt_count+1,
    correct_exercises=v_completed,
    status=case when v_completed>=v_total then 'completed' else 'in_progress' end,
    completed_at=case when v_completed>=v_total then coalesce(public.lesson_progress.completed_at,now()) else null end,
    last_accessed_at=now();
  return query select v_is_correct,v_explanation,v_completed,v_total,(v_completed>=v_total);
end;
$$;
revoke all on function public.submit_lesson_exercise(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.submit_lesson_exercise(uuid,jsonb) to authenticated;
