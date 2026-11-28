-- Phase 13: multilingual vocabulary library and learner review progress.
create table public.vocabulary_items (
  id uuid primary key default gen_random_uuid(),
  language_code text not null references public.languages(code) on update cascade on delete restrict,
  category_code text not null references public.learning_categories(code) on update cascade on delete restrict,
  level text not null default 'beginner' check (level in ('beginner','elementary','intermediate','advanced')),
  term text not null check (length(btrim(term)) between 1 and 120),
  translation text not null check (length(btrim(translation)) between 1 and 200),
  pronunciation text,
  part_of_speech text,
  example_target text not null,
  example_translation text not null,
  sort_order integer not null default 1 check (sort_order > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(language_code, level, term)
);
create index vocabulary_items_catalog_idx on public.vocabulary_items(language_code, level, category_code, sort_order) where is_published;

create table public.vocabulary_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  vocabulary_item_id uuid not null references public.vocabulary_items(id) on delete cascade,
  status text not null default 'learning' check (status in ('learning','known')),
  review_count integer not null default 0 check (review_count >= 0),
  known_count integer not null default 0 check (known_count >= 0),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(user_id, vocabulary_item_id)
);
create index vocabulary_progress_user_status_idx on public.vocabulary_progress(user_id, status);

alter table public.vocabulary_items enable row level security;
alter table public.vocabulary_progress enable row level security;
revoke all on public.vocabulary_items, public.vocabulary_progress from anon, authenticated;
grant select on public.vocabulary_items, public.vocabulary_progress to authenticated;

create policy "Learners read published vocabulary in their active language"
on public.vocabulary_items for select to authenticated
using (
  is_published = true and exists (
    select 1 from public.user_languages ul
    where ul.user_id = (select auth.uid())
      and ul.language_code = vocabulary_items.language_code
      and ul.is_active = true
  )
);
create policy "Learners read their own vocabulary progress"
on public.vocabulary_progress for select to authenticated
using ((select auth.uid()) = user_id);

create or replace function public.review_vocabulary_item(p_vocabulary_item_id uuid, p_mark_known boolean)
returns public.vocabulary_progress
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_language_code text;
  v_progress public.vocabulary_progress;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select vi.language_code into v_language_code
  from public.vocabulary_items vi
  where vi.id = p_vocabulary_item_id and vi.is_published = true;
  if not found then raise exception 'Vocabulary item is unavailable' using errcode='22023'; end if;
  if not exists (
    select 1 from public.user_languages ul
    where ul.user_id = v_user_id and ul.language_code = v_language_code and ul.is_active = true
  ) then raise exception 'Select this vocabulary language before reviewing' using errcode='42501'; end if;

  insert into public.vocabulary_progress(user_id, vocabulary_item_id, status, review_count, known_count, last_reviewed_at, updated_at)
  values(v_user_id, p_vocabulary_item_id, case when p_mark_known then 'known' else 'learning' end, 1,
    case when p_mark_known then 1 else 0 end, now(), now())
  on conflict(user_id, vocabulary_item_id) do update set
    status = case when p_mark_known then 'known' else 'learning' end,
    review_count = public.vocabulary_progress.review_count + 1,
    known_count = public.vocabulary_progress.known_count + case when p_mark_known then 1 else 0 end,
    last_reviewed_at = now(),
    updated_at = now()
  returning * into v_progress;
  return v_progress;
end;
$$;
revoke all on function public.review_vocabulary_item(uuid, boolean) from public, anon, authenticated;
grant execute on function public.review_vocabulary_item(uuid, boolean) to authenticated;

create or replace function public.admin_list_vocabulary()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_result jsonb;
begin
  if auth.uid() is null or not exists (
    select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin'
  ) then raise exception 'Administrator access required' using errcode='42501'; end if;
  select coalesce(jsonb_agg(to_jsonb(vi) order by lang.sort_order, vi.level, cat.sort_order, vi.sort_order), '[]'::jsonb)
  into v_result
  from public.vocabulary_items vi
  join public.languages lang on lang.code = vi.language_code
  join public.learning_categories cat on cat.code = vi.category_code;
  return v_result;
end;
$$;

create or replace function public.admin_save_vocabulary(p_payload jsonb)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_item_id uuid;
begin
  if v_user_id is null or not exists (
    select 1 from public.user_roles ur where ur.user_id = v_user_id and ur.role = 'admin'
  ) then raise exception 'Administrator access required' using errcode='42501'; end if;
  if jsonb_typeof(p_payload) <> 'object'
    or nullif(btrim(p_payload->>'language_code'),'') is null
    or nullif(btrim(p_payload->>'category_code'),'') is null
    or nullif(btrim(p_payload->>'term'),'') is null
    or nullif(btrim(p_payload->>'translation'),'') is null
    or nullif(btrim(p_payload->>'example_target'),'') is null
    or nullif(btrim(p_payload->>'example_translation'),'') is null
  then raise exception 'Complete the vocabulary word, meaning, and example fields.' using errcode='22023'; end if;
  if length(p_payload->>'term') > 120 or length(p_payload->>'translation') > 200
    or length(p_payload->>'example_target') > 500 or length(p_payload->>'example_translation') > 500
    or length(coalesce(p_payload->>'pronunciation','')) > 160
    or length(coalesce(p_payload->>'part_of_speech','')) > 60
  then raise exception 'One or more vocabulary fields are too long.' using errcode='22023'; end if;

  if nullif(p_payload->>'id','') is not null then
    v_item_id := (p_payload->>'id')::uuid;
    update public.vocabulary_items set
      language_code = p_payload->>'language_code',
      category_code = p_payload->>'category_code',
      level = coalesce(nullif(p_payload->>'level',''),'beginner'),
      term = btrim(p_payload->>'term'),
      translation = btrim(p_payload->>'translation'),
      pronunciation = nullif(btrim(p_payload->>'pronunciation'),''),
      part_of_speech = nullif(btrim(p_payload->>'part_of_speech'),''),
      example_target = btrim(p_payload->>'example_target'),
      example_translation = btrim(p_payload->>'example_translation'),
      sort_order = coalesce((p_payload->>'sort_order')::integer,1),
      is_published = coalesce((p_payload->>'is_published')::boolean,false),
      updated_at = now()
    where id = v_item_id;
    if not found then raise exception 'Vocabulary item not found.' using errcode='22023'; end if;
  else
    insert into public.vocabulary_items(language_code,category_code,level,term,translation,pronunciation,part_of_speech,example_target,example_translation,sort_order,is_published)
    values(p_payload->>'language_code',p_payload->>'category_code',coalesce(nullif(p_payload->>'level',''),'beginner'),
      btrim(p_payload->>'term'),btrim(p_payload->>'translation'),nullif(btrim(p_payload->>'pronunciation'),''),
      nullif(btrim(p_payload->>'part_of_speech'),''),btrim(p_payload->>'example_target'),btrim(p_payload->>'example_translation'),
      coalesce((p_payload->>'sort_order')::integer,1),coalesce((p_payload->>'is_published')::boolean,false))
    returning id into v_item_id;
  end if;
  return v_item_id;
end;
$$;

create or replace function public.admin_delete_vocabulary(p_vocabulary_item_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = 'admin'
  ) then raise exception 'Administrator access required' using errcode='42501'; end if;
  if exists(select 1 from public.vocabulary_progress vp where vp.vocabulary_item_id = p_vocabulary_item_id) then
    raise exception 'This word already has learner progress. Unpublish it instead to preserve learning history.' using errcode='22023';
  end if;
  delete from public.vocabulary_items where id = p_vocabulary_item_id;
  if not found then raise exception 'Vocabulary item not found.' using errcode='22023'; end if;
end;
$$;

revoke all on function public.admin_list_vocabulary() from public, anon, authenticated;
revoke all on function public.admin_save_vocabulary(jsonb) from public, anon, authenticated;
revoke all on function public.admin_delete_vocabulary(uuid) from public, anon, authenticated;
grant execute on function public.admin_list_vocabulary() to authenticated;
grant execute on function public.admin_save_vocabulary(jsonb) to authenticated;
grant execute on function public.admin_delete_vocabulary(uuid) to authenticated;

insert into public.vocabulary_items(language_code,category_code,level,term,translation,pronunciation,part_of_speech,example_target,example_translation,sort_order,is_published) values
-- French
('fr','vocabulary','beginner','Bonjour','Hello / good morning','bohn-zhoor','greeting','Bonjour, Marie !','Hello, Marie!',1,true),
('fr','everyday-conversations','beginner','Merci','Thank you','mehr-see','expression','Merci beaucoup.','Thank you very much.',2,true),
('fr','everyday-conversations','beginner','S’il vous plaît','Please','seel voo pleh','expression','Un café, s’il vous plaît.','A coffee, please.',3,true),
('fr','vocabulary','beginner','Eau','Water','oh','noun','Je bois de l’eau.','I drink water.',4,true),
('fr','vocabulary','beginner','Pain','Bread','pan','noun','Je mange du pain.','I eat bread.',5,true),
('fr','reading-comprehension','beginner','Livre','Book','leevr','noun','Voici mon livre.','Here is my book.',6,true),
('fr','vocabulary','elementary','Aujourd’hui','Today','oh-zhoor-dwee','adverb','Aujourd’hui, je travaille.','Today, I am working.',7,true),
('fr','vocabulary','elementary','Demain','Tomorrow','duh-man','adverb','À demain !','See you tomorrow!',8,true),
('fr','everyday-conversations','elementary','Voyage','Trip / journey','vwa-yazh','noun','Bon voyage !','Have a good trip!',9,true),
('fr','vocabulary','elementary','Famille','Family','fa-mee-yuh','noun','Ma famille est grande.','My family is big.',10,true),
('fr','grammar','elementary','Comprendre','To understand','kom-prondr','verb','Je comprends la question.','I understand the question.',11,true),
('fr','everyday-conversations','elementary','Aide','Help','ed','noun','J’ai besoin d’aide.','I need help.',12,true),
-- German
('de','vocabulary','beginner','Hallo','Hello','hah-loh','greeting','Hallo, Anna!','Hello, Anna!',1,true),
('de','everyday-conversations','beginner','Danke','Thank you','dahn-kuh','expression','Danke schön.','Thank you very much.',2,true),
('de','everyday-conversations','beginner','Bitte','Please / you’re welcome','bit-tuh','expression','Ein Wasser, bitte.','A water, please.',3,true),
('de','vocabulary','beginner','Wasser','Water','vah-ser','noun','Ich trinke Wasser.','I drink water.',4,true),
('de','vocabulary','beginner','Brot','Bread','broht','noun','Ich esse Brot.','I eat bread.',5,true),
('de','reading-comprehension','beginner','Buch','Book','bookh','noun','Das ist mein Buch.','That is my book.',6,true),
('de','vocabulary','elementary','Heute','Today','hoy-tuh','adverb','Heute lerne ich Deutsch.','Today I am learning German.',7,true),
('de','vocabulary','elementary','Morgen','Tomorrow','mor-gen','adverb','Bis morgen!','See you tomorrow!',8,true),
('de','everyday-conversations','elementary','Reise','Trip / journey','ry-zuh','noun','Gute Reise!','Have a good trip!',9,true),
('de','vocabulary','elementary','Familie','Family','fa-mee-lee-uh','noun','Meine Familie ist hier.','My family is here.',10,true),
('de','grammar','elementary','Verstehen','To understand','fer-shtay-en','verb','Ich verstehe die Frage.','I understand the question.',11,true),
('de','everyday-conversations','elementary','Hilfe','Help','hil-fuh','noun','Ich brauche Hilfe.','I need help.',12,true),
-- Spanish
('es','vocabulary','beginner','Hola','Hello','oh-lah','greeting','¡Hola, Ana!','Hello, Ana!',1,true),
('es','everyday-conversations','beginner','Gracias','Thank you','grah-see-ahs','expression','Muchas gracias.','Thank you very much.',2,true),
('es','everyday-conversations','beginner','Por favor','Please','por fah-vor','expression','Un café, por favor.','A coffee, please.',3,true),
('es','vocabulary','beginner','Agua','Water','ah-gwah','noun','Bebo agua.','I drink water.',4,true),
('es','vocabulary','beginner','Pan','Bread','pahn','noun','Como pan.','I eat bread.',5,true),
('es','reading-comprehension','beginner','Libro','Book','lee-broh','noun','Este es mi libro.','This is my book.',6,true),
('es','vocabulary','elementary','Hoy','Today','oy','adverb','Hoy estudio español.','Today I study Spanish.',7,true),
('es','vocabulary','elementary','Mañana','Tomorrow','mah-nyah-nah','adverb','Hasta mañana.','See you tomorrow.',8,true),
('es','everyday-conversations','elementary','Viaje','Trip / journey','vee-ah-heh','noun','Buen viaje.','Have a good trip.',9,true),
('es','vocabulary','elementary','Familia','Family','fah-mee-lee-ah','noun','Mi familia vive aquí.','My family lives here.',10,true),
('es','grammar','elementary','Entender','To understand','en-ten-der','verb','Entiendo la pregunta.','I understand the question.',11,true),
('es','everyday-conversations','elementary','Ayuda','Help','ah-yoo-dah','noun','Necesito ayuda.','I need help.',12,true),
-- Japanese
('ja','vocabulary','beginner','こんにちは','Hello','konnichiwa','greeting','こんにちは、あきらさん。','Hello, Akira.',1,true),
('ja','everyday-conversations','beginner','ありがとう','Thank you','arigatou','expression','ありがとうございます。','Thank you very much.',2,true),
('ja','everyday-conversations','beginner','お願いします','Please','onegaishimasu','expression','水をお願いします。','Water, please.',3,true),
('ja','vocabulary','beginner','水','Water','mizu','noun','水を飲みます。','I drink water.',4,true),
('ja','vocabulary','beginner','パン','Bread','pan','noun','パンを食べます。','I eat bread.',5,true),
('ja','reading-comprehension','beginner','本','Book','hon','noun','これは私の本です。','This is my book.',6,true),
('ja','vocabulary','elementary','今日','Today','kyou','noun','今日は日本語を勉強します。','Today I study Japanese.',7,true),
('ja','vocabulary','elementary','明日','Tomorrow','ashita','noun','また明日。','See you tomorrow.',8,true),
('ja','everyday-conversations','elementary','旅行','Trip / travel','ryokou','noun','旅行が好きです。','I like travelling.',9,true),
('ja','vocabulary','elementary','家族','Family','kazoku','noun','家族は四人です。','There are four people in my family.',10,true),
('ja','grammar','elementary','分かる','To understand','wakaru','verb','質問が分かります。','I understand the question.',11,true),
('ja','everyday-conversations','elementary','助け','Help','tasuke','noun','助けてください。','Please help me.',12,true),
-- Korean
('ko','vocabulary','beginner','안녕하세요','Hello','annyeonghaseyo','greeting','안녕하세요, 민수 씨.','Hello, Minsu.',1,true),
('ko','everyday-conversations','beginner','감사합니다','Thank you','gamsahamnida','expression','정말 감사합니다.','Thank you very much.',2,true),
('ko','everyday-conversations','beginner','주세요','Please / give me','juseyo','expression','물 주세요.','Water, please.',3,true),
('ko','vocabulary','beginner','물','Water','mul','noun','물을 마셔요.','I drink water.',4,true),
('ko','vocabulary','beginner','빵','Bread','ppang','noun','빵을 먹어요.','I eat bread.',5,true),
('ko','reading-comprehension','beginner','책','Book','chaek','noun','이것은 제 책이에요.','This is my book.',6,true),
('ko','vocabulary','elementary','오늘','Today','oneul','noun','오늘 한국어를 공부해요.','Today I study Korean.',7,true),
('ko','vocabulary','elementary','내일','Tomorrow','naeil','noun','내일 만나요.','See you tomorrow.',8,true),
('ko','everyday-conversations','elementary','여행','Trip / travel','yeohaeng','noun','여행을 좋아해요.','I like travelling.',9,true),
('ko','vocabulary','elementary','가족','Family','gajok','noun','우리 가족은 네 명이에요.','There are four people in my family.',10,true),
('ko','grammar','elementary','이해하다','To understand','ihaehada','verb','질문을 이해해요.','I understand the question.',11,true),
('ko','everyday-conversations','elementary','도움','Help','doum','noun','도움이 필요해요.','I need help.',12,true),
-- Tamil
('ta','vocabulary','beginner','வணக்கம்','Hello','vaṇakkam','greeting','வணக்கம், மீனா!','Hello, Meena!',1,true),
('ta','everyday-conversations','beginner','நன்றி','Thank you','naṉṟi','expression','மிக்க நன்றி.','Thank you very much.',2,true),
('ta','everyday-conversations','beginner','தயவுசெய்து','Please','tayavuceytu','expression','தண்ணீர் தரவும், தயவுசெய்து.','Water, please.',3,true),
('ta','vocabulary','beginner','தண்ணீர்','Water','taṇṇīr','noun','நான் தண்ணீர் குடிக்கிறேன்.','I drink water.',4,true),
('ta','vocabulary','beginner','ரொட்டி','Bread','roṭṭi','noun','நான் ரொட்டி சாப்பிடுகிறேன்.','I eat bread.',5,true),
('ta','reading-comprehension','beginner','புத்தகம்','Book','puttakam','noun','இது என் புத்தகம்.','This is my book.',6,true),
('ta','vocabulary','elementary','இன்று','Today','iṉṟu','adverb','இன்று நான் தமிழ் படிக்கிறேன்.','Today I study Tamil.',7,true),
('ta','vocabulary','elementary','நாளை','Tomorrow','nāḷai','adverb','நாளை சந்திப்போம்.','See you tomorrow.',8,true),
('ta','everyday-conversations','elementary','பயணம்','Journey','payaṇam','noun','எனக்கு பயணம் பிடிக்கும்.','I like travelling.',9,true),
('ta','vocabulary','elementary','குடும்பம்','Family','kuṭumpam','noun','என் குடும்பம் இங்கே உள்ளது.','My family is here.',10,true),
('ta','grammar','elementary','புரிந்துகொள்','To understand','purintukoḷ','verb','எனக்கு கேள்வி புரிகிறது.','I understand the question.',11,true),
('ta','everyday-conversations','elementary','உதவி','Help','utavi','noun','எனக்கு உதவி வேண்டும்.','I need help.',12,true),
-- Hindi
('hi','vocabulary','beginner','नमस्ते','Hello','namaste','greeting','नमस्ते, रीना!','Hello, Reena!',1,true),
('hi','everyday-conversations','beginner','धन्यवाद','Thank you','dhanyavaad','expression','बहुत धन्यवाद।','Thank you very much.',2,true),
('hi','everyday-conversations','beginner','कृपया','Please','kripaya','expression','कृपया पानी दीजिए।','Water, please.',3,true),
('hi','vocabulary','beginner','पानी','Water','paani','noun','मैं पानी पीता हूँ।','I drink water.',4,true),
('hi','vocabulary','beginner','रोटी','Bread / flatbread','roti','noun','मैं रोटी खाता हूँ।','I eat roti.',5,true),
('hi','reading-comprehension','beginner','किताब','Book','kitaab','noun','यह मेरी किताब है।','This is my book.',6,true),
('hi','vocabulary','elementary','आज','Today','aaj','adverb','आज मैं हिंदी सीखता हूँ।','Today I learn Hindi.',7,true),
('hi','vocabulary','elementary','कल','Tomorrow','kal','adverb','कल मिलते हैं।','See you tomorrow.',8,true),
('hi','everyday-conversations','elementary','यात्रा','Journey','yaatraa','noun','आपकी यात्रा शुभ हो।','Have a good journey.',9,true),
('hi','vocabulary','elementary','परिवार','Family','parivaar','noun','मेरा परिवार यहाँ है।','My family is here.',10,true),
('hi','grammar','elementary','समझना','To understand','samajhna','verb','मैं सवाल समझता हूँ।','I understand the question.',11,true),
('hi','everyday-conversations','elementary','मदद','Help','madad','noun','मुझे मदद चाहिए।','I need help.',12,true),
-- Simplified Chinese
('zh','vocabulary','beginner','你好','Hello','nǐ hǎo','greeting','你好！你好吗？','Hello! How are you?',1,true),
('zh','everyday-conversations','beginner','谢谢','Thank you','xiè xie','expression','非常谢谢你。','Thank you very much.',2,true),
('zh','everyday-conversations','beginner','请','Please','qǐng','expression','请给我水。','Water, please.',3,true),
('zh','vocabulary','beginner','水','Water','shuǐ','noun','我喝水。','I drink water.',4,true),
('zh','vocabulary','beginner','面包','Bread','miàn bāo','noun','我吃面包。','I eat bread.',5,true),
('zh','reading-comprehension','beginner','书','Book','shū','noun','这是我的书。','This is my book.',6,true),
('zh','vocabulary','elementary','今天','Today','jīn tiān','noun','今天我学习中文。','Today I study Chinese.',7,true),
('zh','vocabulary','elementary','明天','Tomorrow','míng tiān','noun','明天见。','See you tomorrow.',8,true),
('zh','everyday-conversations','elementary','旅行','Trip / travel','lǚ xíng','noun','我喜欢旅行。','I like travelling.',9,true),
('zh','vocabulary','elementary','家庭','Family','jiā tíng','noun','我的家庭在这里。','My family is here.',10,true),
('zh','grammar','elementary','理解','To understand','lǐ jiě','verb','我理解这个问题。','I understand this question.',11,true),
('zh','everyday-conversations','elementary','帮助','Help','bāng zhù','noun','我需要帮助。','I need help.',12,true),
-- Arabic
('ar','vocabulary','beginner','مرحبًا','Hello','marhaban','greeting','مرحبًا يا ليلى.','Hello, Layla.',1,true),
('ar','everyday-conversations','beginner','شكرًا','Thank you','shukran','expression','شكرًا جزيلًا.','Thank you very much.',2,true),
('ar','everyday-conversations','beginner','من فضلك','Please','min faḍlik','expression','ماء من فضلك.','Water, please.',3,true),
('ar','vocabulary','beginner','ماء','Water','māʾ','noun','أنا أشرب الماء.','I drink water.',4,true),
('ar','vocabulary','beginner','خبز','Bread','khubz','noun','أنا آكل الخبز.','I eat bread.',5,true),
('ar','reading-comprehension','beginner','كتاب','Book','kitāb','noun','هذا كتابي.','This is my book.',6,true),
('ar','vocabulary','elementary','اليوم','Today','al-yawm','adverb','أدرس العربية اليوم.','I study Arabic today.',7,true),
('ar','vocabulary','elementary','غدًا','Tomorrow','ghadan','adverb','إلى الغد.','See you tomorrow.',8,true),
('ar','everyday-conversations','elementary','رحلة','Trip / journey','riḥla','noun','أتمنى لك رحلة سعيدة.','I wish you a pleasant trip.',9,true),
('ar','vocabulary','elementary','عائلة','Family','ʿāʾila','noun','عائلتي هنا.','My family is here.',10,true),
('ar','grammar','elementary','يفهم','To understand','yafham','verb','أفهم السؤال.','I understand the question.',11,true),
('ar','everyday-conversations','elementary','مساعدة','Help','musāʿada','noun','أحتاج إلى مساعدة.','I need help.',12,true);
