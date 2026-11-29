-- LinguaNest Curriculum 2.0: progression foundation.
-- This migration is additive. Existing lessons, vocabulary and learner progress remain unchanged.

create table public.curriculum_stages (
  stage_code text primary key,
  sort_order smallint not null unique check (sort_order between 1 and 20),
  title text not null,
  description text not null,
  proficiency_band text not null,
  learning_outcomes jsonb not null default '[]'::jsonb
    check (jsonb_typeof(learning_outcomes) = 'array'),
  prerequisite_stage_code text references public.curriculum_stages(stage_code)
    on update cascade on delete restrict,
  status text not null default 'planned'
    check (status in ('planned', 'in_development', 'available')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (prerequisite_stage_code is null or prerequisite_stage_code <> stage_code)
);

create table public.curriculum_language_profiles (
  language_code text primary key references public.languages(code)
    on update cascade on delete restrict,
  writing_system text not null,
  script_description text not null,
  reading_direction text not null default 'ltr'
    check (reading_direction in ('ltr', 'rtl', 'mixed')),
  foundation_sequence jsonb not null default '[]'::jsonb
    check (jsonb_typeof(foundation_sequence) = 'array'),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.curriculum_language_stages (
  language_code text not null references public.curriculum_language_profiles(language_code)
    on update cascade on delete cascade,
  stage_code text not null references public.curriculum_stages(stage_code)
    on update cascade on delete restrict,
  display_title text not null,
  description text not null,
  language_focus jsonb not null default '{}'::jsonb
    check (jsonb_typeof(language_focus) = 'object'),
  status text not null default 'planned'
    check (status in ('planned', 'in_development', 'available')),
  primary key (language_code, stage_code)
);

create table public.curriculum_modules (
  id uuid primary key default gen_random_uuid(),
  language_code text not null,
  stage_code text not null,
  module_code text not null,
  title text not null,
  description text not null,
  learning_outcomes jsonb not null default '[]'::jsonb
    check (jsonb_typeof(learning_outcomes) = 'array'),
  content_outline jsonb not null default '{}'::jsonb
    check (jsonb_typeof(content_outline) = 'object'),
  sort_order smallint not null check (sort_order > 0),
  status text not null default 'planned'
    check (status in ('planned', 'in_development', 'available')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (language_code, stage_code)
    references public.curriculum_language_stages(language_code, stage_code)
    on update cascade on delete restrict,
  unique (language_code, module_code),
  unique (language_code, stage_code, sort_order)
);

create table public.curriculum_module_lessons (
  module_id uuid not null references public.curriculum_modules(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  sort_order smallint not null default 1 check (sort_order > 0),
  is_required boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (module_id, lesson_id),
  unique (lesson_id)
);

create table public.learner_stage_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  language_code text not null,
  stage_code text not null,
  status text not null default 'locked'
    check (status in ('locked', 'in_progress', 'completed')),
  progress_percent numeric(5,2) not null default 0
    check (progress_percent between 0 and 100),
  started_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, language_code, stage_code),
  foreign key (language_code, stage_code)
    references public.curriculum_language_stages(language_code, stage_code)
    on update cascade on delete restrict,
  check (
    (status = 'locked' and started_at is null and completed_at is null and progress_percent = 0)
    or (status = 'in_progress' and started_at is not null and completed_at is null)
    or (status = 'completed' and started_at is not null and completed_at is not null and progress_percent = 100)
  )
);

create index curriculum_modules_stage_idx
  on public.curriculum_modules(language_code, stage_code, sort_order);
create index curriculum_module_lessons_lesson_idx
  on public.curriculum_module_lessons(lesson_id);
create index learner_stage_progress_user_idx
  on public.learner_stage_progress(user_id, language_code, status);

alter table public.curriculum_stages enable row level security;
alter table public.curriculum_language_profiles enable row level security;
alter table public.curriculum_language_stages enable row level security;
alter table public.curriculum_modules enable row level security;
alter table public.curriculum_module_lessons enable row level security;
alter table public.learner_stage_progress enable row level security;

create policy curriculum_stages_read_authenticated
  on public.curriculum_stages for select to authenticated using (true);
create policy curriculum_language_profiles_read_authenticated
  on public.curriculum_language_profiles for select to authenticated using (true);
create policy curriculum_language_stages_read_authenticated
  on public.curriculum_language_stages for select to authenticated using (true);
create policy curriculum_modules_read_authenticated
  on public.curriculum_modules for select to authenticated using (
    exists (
      select 1
      from public.curriculum_language_stages cls
      where cls.language_code = curriculum_modules.language_code
        and cls.stage_code = curriculum_modules.stage_code
        and cls.status = 'available'
    )
  );
create policy curriculum_module_lessons_read_authenticated
  on public.curriculum_module_lessons for select to authenticated using (
    exists (
      select 1
      from public.curriculum_modules cm
      join public.curriculum_language_stages cls
        on cls.language_code = cm.language_code
       and cls.stage_code = cm.stage_code
      where cm.id = curriculum_module_lessons.module_id
        and cm.status = 'available'
        and cls.status = 'available'
    )
  );
create policy learner_stage_progress_read_own
  on public.learner_stage_progress for select to authenticated
  using (auth.uid() = user_id);

grant select on public.curriculum_stages to authenticated;
grant select on public.curriculum_language_profiles to authenticated;
grant select on public.curriculum_language_stages to authenticated;
grant select on public.curriculum_modules to authenticated;
grant select on public.curriculum_module_lessons to authenticated;
grant select on public.learner_stage_progress to authenticated;

insert into public.curriculum_stages
  (stage_code, sort_order, title, description, proficiency_band, learning_outcomes, prerequisite_stage_code, status)
values
  ('foundations', 1, 'Foundations', 'Learn the writing system, letters or characters, sounds, syllables and essential reading basics.', 'Pre-A1',
   '["Recognise the language writing system","Connect written forms with sounds","Read and write basic units"]'::jsonb, null, 'in_development'),
  ('words', 2, 'Words and Vocabulary', 'Build useful vocabulary, spelling, word meanings, pronunciation and word families.', 'A1',
   '["Recognise and use common words","Understand basic word classes","Use vocabulary in simple contexts"]'::jsonb, 'foundations', 'planned'),
  ('grammar-sentences', 3, 'Grammar and Sentences', 'Understand grammar patterns and create clear statements, questions and negative sentences.', 'A1-A2',
   '["Recognise essential grammar patterns","Construct correct sentences","Ask and answer common questions"]'::jsonb, 'words', 'planned'),
  ('reading-writing', 4, 'Reading and Writing', 'Move from sentences to paragraphs, passages and practical written communication.', 'A2-B1',
   '["Understand short connected texts","Write coherent paragraphs","Create practical written messages"]'::jsonb, 'grammar-sentences', 'planned'),
  ('communication', 5, 'Communication', 'Develop listening, speaking, interaction and real-world communication skills.', 'B1-B2',
   '["Understand spoken language in context","Participate in conversations","Express ideas with increasing fluency"]'::jsonb, 'reading-writing', 'planned'),
  ('fluency-mastery', 6, 'Fluency and Mastery', 'Develop advanced comprehension, expression, vocabulary and professional or academic communication.', 'B2-C1+',
   '["Understand complex language","Communicate precisely across contexts","Use advanced vocabulary and structures"]'::jsonb, 'communication', 'planned');

insert into public.curriculum_language_profiles
  (language_code, writing_system, script_description, reading_direction, foundation_sequence, notes)
values
  ('en', 'Latin alphabet', 'Latin letters with English-specific spelling and sound patterns.', 'ltr',
   '["letter recognition","letter sounds","vowels and consonants","phonics and syllables","basic spelling"]'::jsonb, 'English spelling is not fully phonetic; teach common sound patterns and exceptions explicitly.'),
  ('fr', 'Latin alphabet', 'Latin letters with French accents, ligatures and language-specific sound patterns.', 'ltr',
   '["letter recognition","accent marks","vowel combinations","nasal vowels","syllables and spelling"]'::jsonb, 'Include accents and silent-letter patterns in beginner literacy.'),
  ('de', 'Latin alphabet', 'Latin letters including ä, ö, ü and ß.', 'ltr',
   '["letter recognition","umlauts and ß","letter-sound patterns","compound word reading","syllables"]'::jsonb, 'Teach capitalization of nouns as part of early literacy.'),
  ('es', 'Latin alphabet', 'Latin letters including ñ and accented vowels.', 'ltr',
   '["letter recognition","ñ and accent marks","vowel sounds","syllables","stress and spelling"]'::jsonb, 'Teach predictable vowel sounds and written accent rules progressively.'),
  ('ja', 'Japanese scripts', 'Hiragana, Katakana and Kanji, used together in modern Japanese writing.', 'ltr',
   '["Hiragana recognition and writing","Hiragana sound combinations","Katakana recognition","introductory Kanji","mixed-script reading"]'::jsonb, 'Introduce Hiragana and Katakana before a carefully sequenced set of high-frequency Kanji.'),
  ('ko', 'Hangul', 'Korean Hangul consonants and vowels combined into syllable blocks.', 'ltr',
   '["basic consonants","basic vowels","syllable block assembly","final consonants","sound changes"]'::jsonb, 'Teach block composition and common pronunciation changes after letter-sound foundations.'),
  ('zh', 'Chinese characters and Pinyin', 'Chinese characters supported by Hanyu Pinyin and tone marks for pronunciation learning.', 'ltr',
   '["Pinyin initials and finals","four tones and neutral tone","syllable blending","stroke order basics","high-frequency characters"]'::jsonb, 'Pinyin and tones are essential foundations; character learning should be sequenced by frequency and usefulness.'),
  ('ta', 'Tamil script', 'Tamil vowels, consonants, vowel markers and compound letter forms.', 'ltr',
   '["uyir எழுத்துகள்","மெய் எழுத்துகள்","உயிர்மெய் எழுத்துகள்","sound and letter practice","basic word reading"]'::jsonb, 'Use Tamil script labels and native-language examples throughout the foundation course.'),
  ('hi', 'Devanagari', 'Devanagari vowels, consonants, vowel signs and conjunct forms.', 'ltr',
   '["स्वर","व्यंजन","मात्राएँ","संयुक्त अक्षर","basic word reading"]'::jsonb, 'Teach the inherent vowel, vowel signs and conjunct forms in a gradual sequence.'),
  ('ar', 'Arabic script', 'Arabic letters with contextual letter forms, joining rules and short-vowel marks.', 'rtl',
   '["letter recognition","isolated and connected forms","joining behaviour","short-vowel marks","right-to-left reading"]'::jsonb, 'Teach right-to-left direction and context-dependent letter shapes from the beginning.');

insert into public.curriculum_language_stages
  (language_code, stage_code, display_title, description, language_focus, status)
select
  lp.language_code,
  s.stage_code,
  s.title,
  s.description,
  case
    when s.stage_code = 'foundations' then jsonb_build_object(
      'writing_system', lp.writing_system,
      'script_description', lp.script_description,
      'sequence', lp.foundation_sequence,
      'notes', lp.notes
    )
    else '{}'::jsonb
  end,
  case when s.stage_code = 'foundations' then 'in_development' else 'planned' end
from public.curriculum_language_profiles lp
cross join public.curriculum_stages s;
