-- Teaching-first foundation pilot: enrich one existing foundation lesson per language.
-- Existing lesson IDs, exercises, progress, answer keys and curriculum links remain unchanged.
-- Updates are keyed by stable language_code + slug and only run against published lessons.

update public.lessons
set content = $content$
{"sections":[
 {"type":"text","heading":"How Arabic writing works","body":"Arabic is written from right to left. It has 28 basic letters, and most letters join to neighbouring letters. The written shape can change according to its position in a word. Modern Standard Arabic is the formal variety used in education and news; spoken varieties differ by region."},
 {"type":"table","heading":"Meet the first letters","columns":["Letter","Name","Learning cue"],"rows":[["ا","Alif","A vertical stroke; often carries a long ā sound with the appropriate context."],["ب","Bāʾ","One dot below; a b sound."],["ت","Tāʾ","Two dots above; a t sound."],["ث","Thāʾ","Three dots above; commonly th as in think."]]},
 {"type":"steps","heading":"Follow the reading direction","items":[{"title":"Begin at the right edge","description":"Start with the rightmost letter and move left."},{"title":"Keep connected letters together","description":"Read the joined shapes as one written word."},{"title":"Notice the dots","description":"Dots distinguish letters that otherwise share a similar base shape."}]},
 {"type":"mistake","heading":"Do not reverse the direction","body":"Do not read an Arabic line from left to right. Also, do not assume every letter joins to the next one; ا, د, ذ, ر, ز and و do not connect to the following letter."},
 {"type":"vocabulary","heading":"First recognition practice","body":"Identify the letter before trying to pronounce a whole word.","examples":[{"target":"ا","translation":"Alif"},{"target":"ب","translation":"Bāʾ"},{"target":"ت","translation":"Tāʾ"},{"target":"ث","translation":"Thāʾ"}]}
]}
$content$::jsonb,
updated_at = now()
where language_code='ar' and slug='ar-foundation-letters-lesson' and is_published=true;

update public.lessons
set content = $content$
{"sections":[
 {"type":"text","heading":"The German writing system","body":"German uses the 26-letter Latin alphabet plus ä, ö, ü and ß. The three umlaut letters are distinct in spelling. ß is called Eszett or scharfes S and represents an unvoiced s sound."},
 {"type":"table","heading":"Special German letters","columns":["Letter","Name / cue","Example"],"rows":[["ä","A-umlaut","Mädchen"],["ö","O-umlaut","schön"],["ü","U-umlaut","Tür"],["ß","Eszett; sharp s","Straße"]]},
 {"type":"rule","heading":"Capital letters matter","body":"All German nouns begin with a capital letter, including nouns in the middle of a sentence. This is a spelling rule, not optional emphasis.","examples":[{"target":"das Buch","translation":"the book"},{"target":"die Schule","translation":"the school"},{"target":"Guten Morgen","translation":"Good morning"}]},
 {"type":"callout","heading":"A pronunciation starting point","body":"Umlauts are not simply decorative marks. Practise ä with a fronted open vowel, ö with rounded lips and ü with rounded lips while keeping the tongue forward. These sounds do not have exact English equivalents."},
 {"type":"mistake","heading":"Do not treat ß as B","body":"The character ß is not the letter B. It represents a sharp s sound. In Swiss standard German, ss is generally used instead of ß."}
]}
$content$::jsonb,
updated_at = now()
where language_code='de' and slug='de-foundation-letters-lesson' and is_published=true;

update public.lessons
set content = $content$
{"sections":[
 {"type":"text","heading":"Spanish letters and spelling","body":"Spanish uses the Latin alphabet. Ñ is a separate letter, not an accented n. Written accent marks appear on vowels and help show stress or distinguish words. The letter h is silent in ordinary Spanish words."},
 {"type":"table","heading":"Letters to notice","columns":["Written form","What to remember","Example"],"rows":[["ñ","A separate letter; like the ny sound in canyon for many speakers","niño"],["á é í ó ú","A written accent marks the stressed syllable","teléfono"],["h","Normally silent","hola"],["ll","Pronunciation varies by region","llama"]]},
 {"type":"rule","heading":"The five vowel sounds","body":"Spanish has five stable vowel qualities: a, e, i, o and u. They are generally shorter and more consistent than English vowel sounds.","examples":[{"target":"casa","translation":"house"},{"target":"mesa","translation":"table"},{"target":"vino","translation":"wine"},{"target":"luna","translation":"moon"}]},
 {"type":"steps","heading":"Read a new Spanish word","items":[{"title":"Find the vowel letters","description":"Say each vowel clearly rather than turning it into an English diphthong."},{"title":"Look for an accent mark","description":"If present, it identifies the stressed syllable."},{"title":"Keep ñ distinct from n","description":"Compare año (year) with ano; the tilde changes the letter and meaning."}]},
 {"type":"mistake","heading":"Do not ignore the tilde","body":"N and Ñ are different letters. Removing the tilde can change a word's meaning. Regional pronunciation of some consonants varies, so avoid assuming one accent is universal."}
]}
$content$::jsonb,
updated_at = now()
where language_code='es' and slug='es-foundation-letters-lesson' and is_published=true;

update public.lessons
set content = $content$
{"sections":[
 {"type":"text","heading":"French letters and accents","body":"French uses the 26 basic Latin letters. Accent marks are part of correct spelling. They can guide pronunciation, distinguish words or preserve historical spelling. The cedilla under c makes it sound like s before a, o or u."},
 {"type":"table","heading":"Common French marks","columns":["Mark","Name","Example / cue"],"rows":[["é","accent aigu","été; a closed e sound"],["è","accent grave","père; an open e sound"],["ê","accent circonflexe","forêt; often marks historical spelling"],["ë","tréma","Noël; shows the vowel is pronounced separately"],["ç","cédille","garçon; c sounds like s"],["à / ù","accent grave","à and où; spelling and meaning distinction"]]},
 {"type":"rule","heading":"C changes sound with the next vowel","body":"C before e, i or y is usually pronounced like s. C before a, o or u is usually pronounced like k. A cedilla (ç) gives c the s sound before a, o or u.","examples":[{"target":"ce","translation":"c sounds like s"},{"target":"cinéma","translation":"c sounds like s"},{"target":"café","translation":"c sounds like k"},{"target":"garçon","translation":"ç sounds like s"}]},
 {"type":"callout","heading":"Pronunciation note","body":"French spelling does not map one-to-one to spoken sounds. Final consonants are often silent, but there are exceptions and linking patterns such as liaison. Learn spelling and pronunciation together through examples."},
 {"type":"mistake","heading":"Do not omit accents when writing","body":"Accent marks are not optional decoration. For example, ou means or while où means where. Keep the mark when copying or typing a word."}
]}
$content$::jsonb,
updated_at = now()
where language_code='fr' and slug='fr-foundation-accents-lesson' and is_published=true;

update public.lessons
set content = $content$
{"sections":[
 {"type":"text","heading":"Hindi and the Devanagari script","body":"Hindi is commonly written in Devanagari from left to right. The script is an abugida: consonant letters normally carry an inherent vowel, while vowel signs modify that vowel. Independent vowel letters are used when a vowel begins a syllable without a preceding consonant."},
 {"type":"table","heading":"Recognise independent vowels","columns":["Letter","Approximate sound","Note"],"rows":[["अ","a","short central vowel"],["आ","ā","long open a"],["इ","i","short i"],["ई","ī","long i"],["उ","u","short u"],["ऊ","ū","long u"],["ए","e","long e"],["ऐ","ai","diphthong"],["ओ","o","long o"],["औ","au","diphthong"]]},
 {"type":"rule","heading":"The headline (शिरोरेखा)","body":"Many Devanagari letters are joined visually by a horizontal headline at the top of a word. Individual letters can look different when joined. Read the complete word rather than treating the headline as a separate letter.","examples":[{"target":"अ","translation":"Independent vowel a"},{"target":"आ","translation":"Independent vowel ā"},{"target":"इ","translation":"Independent vowel i"}]},
 {"type":"steps","heading":"Practise reading a vowel","items":[{"title":"Identify the full letter shape","description":"Notice its body and any top line."},{"title":"Say the vowel clearly","description":"Keep short and long vowel contrasts distinct."},{"title":"Trace and repeat","description":"Write the letter while saying its sound."}]},
 {"type":"mistake","heading":"Do not confuse independent vowels with vowel signs","body":"अ and आ are independent letters. The corresponding vowel signs are used with consonants; for example, क + ा forms का. The sign ा is not used alone as a complete syllable."}
]}
$content$::jsonb,
updated_at = now()
where language_code='hi' and slug='hi-foundation-swar-lesson' and is_published=true;

update public.lessons
set content = $content$
{"sections":[
 {"type":"text","heading":"Japanese uses more than one script","body":"Japanese writing combines hiragana, katakana and kanji. Hiragana is used for grammatical endings, particles and many native words. Start by learning the five basic vowel kana. Japanese timing is based on morae, which are rhythm units; a long vowel takes extra time."},
 {"type":"table","heading":"The five hiragana vowels","columns":["Kana","Reading","Example"],"rows":[["あ","a","あさ (asa, morning)"],["い","i","いえ (ie, house)"],["う","u","うみ (umi, sea)"],["え","e","えき (eki, station)"],["お","o","おと (oto, sound)"]]},
 {"type":"rule","heading":"One kana represents a mora","body":"Each of these basic hiragana represents one mora. Pronounce the vowels clearly and evenly. Japanese vowels are generally pure rather than gliding as many English vowel sounds do."},
 {"type":"steps","heading":"Learn a kana reliably","items":[{"title":"Look at its shape","description":"Distinguish similar-looking characters before memorising the sound."},{"title":"Say the vowel","description":"Use a steady sound: a, i, u, e or o."},{"title":"Read it in a word","description":"Move from isolated kana to short familiar words."}]},
 {"type":"mistake","heading":"Do not use English vowel habits","body":"Avoid turning Japanese vowels into long English-style glides. Also, う is usually a close unrounded vowel, not exactly the English oo sound."}
]}
$content$::jsonb,
updated_at = now()
where language_code='ja' and slug='ja-foundation-hiragana-lesson' and is_published=true;

update public.lessons
set content = $content$
{"sections":[
 {"type":"text","heading":"Hangul: Korea's alphabet","body":"Hangul is the Korean writing system. Its letters are arranged into syllable blocks rather than written as a simple horizontal string. A basic block contains an initial consonant and a vowel, and may include a final consonant."},
 {"type":"table","heading":"A first set of consonants","columns":["Letter","Approximate cue","Example block"],"rows":[["ㄱ","g/k depending on position","가"],["ㄴ","n","나"],["ㄷ","d/t depending on position","다"],["ㄹ","r/l depending on position","라"],["ㅁ","m","마"],["ㅂ","b/p depending on position","바"],["ㅅ","s","사"],["ㅇ","silent initially; ng finally","아 / 강"]]},
 {"type":"rule","heading":"Consonants change with position","body":"A consonant's sound can vary depending on whether it begins or ends a syllable and on neighbouring sounds. The English letters in romanisation are only approximations; learn the Hangul form first."},
 {"type":"steps","heading":"Build a first syllable block","items":[{"title":"Choose an initial consonant","description":"For example, ㄱ."},{"title":"Add a vowel","description":"For example, ㅏ."},{"title":"Read the block as one syllable","description":"ㄱ + ㅏ forms 가 (ga)."}]},
 {"type":"mistake","heading":"Do not read each jamo as a separate spoken syllable","body":"The letters inside a block combine into one syllable. 가 is one syllable, not two separate sounds pronounced with a pause."}
]}
$content$::jsonb,
updated_at = now()
where language_code='ko' and slug='ko-foundation-hangul-consonants-lesson' and is_published=true;

update public.lessons
set content = $content$
{"sections":[
 {"type":"text","heading":"தமிழ் எழுத்துமுறை — Tamil writing","body":"Tamil is written from left to right. Its script distinguishes independent vowels (உயிரெழுத்துகள்), consonants (மெய்யெழுத்துகள்) and combined consonant-vowel letters (உயிர்மெய்யெழுத்துகள்). Vowel length is important and can change a word's meaning."},
 {"type":"table","heading":"பன்னிரண்டு உயிரெழுத்துகள் — The 12 vowels","columns":["Short vowel","Long vowel / form","Reading cue"],"rows":[["அ","ஆ","a / ā"],["இ","ஈ","i / ī"],["உ","ஊ","u / ū"],["எ","ஏ","e / ē"],["ஒ","ஓ","o / ō"],["ஐ","—","ai"],["ஔ","—","au"]]},
 {"type":"rule","heading":"உயிர் + மெய் = உயிர்மெய்","body":"A consonant with a pulli mark (்) has no inherent vowel. Add a vowel sign to form a combined letter. For example, க் + அ = க and க் + ஆ = கா.","examples":[{"target":"க்","translation":"Consonant க without a vowel"},{"target":"க","translation":"க் + அ"},{"target":"கா","translation":"க் + ஆ"}]},
 {"type":"steps","heading":"ஒரு எழுத்தைப் படிப்பது — Read a letter","items":[{"title":"Identify the base consonant","description":"Find the consonant shape."},{"title":"Look for the vowel marker","description":"Notice whether a marker appears before, after, above or below."},{"title":"Say the complete syllable","description":"Pronounce the combined உயிர்மெய் as one unit."}]},
 {"type":"mistake","heading":"குறில் மற்றும் நெடில் — Do not ignore vowel length","body":"Short and long vowels are not interchangeable. Keep அ and ஆ, இ and ஈ, உ and ஊ distinct when reading and speaking."}
]}
$content$::jsonb,
updated_at = now()
where language_code='ta' and slug='ta-foundation-vowels-lesson' and is_published=true;

update public.lessons
set content = $content$
{"sections":[
 {"type":"text","heading":"Mandarin pronunciation with Pinyin","body":"Mandarin Chinese is written with Chinese characters. Hanyu Pinyin is a romanisation system that helps learners pronounce those characters. A Mandarin syllable is commonly described as an initial plus a final, with a tone. Pinyin is a pronunciation guide, not a replacement for learning characters."},
 {"type":"table","heading":"Build simple Pinyin syllables","columns":["Initial","Final","Syllable","Reading cue"],"rows":[["m","a","ma","m + a"],["n","i","ni","n + i"],["h","ao","hao","h + ao"],["b","a","ba","b + a"]]},
 {"type":"rule","heading":"Tone is part of the syllable","body":"Mandarin has four main lexical tones and a neutral tone. The tone mark belongs above the vowel in Pinyin and must be learned with the syllable. The same segmental syllable can mean different things with different tones.","examples":[{"target":"mā","translation":"First tone: high and level"},{"target":"má","translation":"Second tone: rising"},{"target":"mǎ","translation":"Third tone: low, dipping in careful citation pronunciation"},{"target":"mà","translation":"Fourth tone: falling"}]},
 {"type":"steps","heading":"Read a Pinyin syllable","items":[{"title":"Find the initial","description":"Identify the consonant at the beginning, if present."},{"title":"Read the final","description":"Say the vowel or vowel combination."},{"title":"Apply the tone","description":"Use the tone mark; do not leave it until later."}]},
 {"type":"mistake","heading":"Do not read Pinyin like English spelling","body":"Pinyin letters often represent sounds differently from English. For example, q, x, zh and c have specific Mandarin values. Learn their sound values rather than guessing from English."}
]}
$content$::jsonb,
updated_at = now()
where language_code='zh' and slug='zh-foundation-pinyin-lesson' and is_published=true;

-- Preserve English foundation lesson as its existing richer alphabet teaching sequence.
