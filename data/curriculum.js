// Complete Bulgarian Beginner Curriculum
// 30-letter Bulgarian Cyrillic alphabet + 6 structured beginner lessons

export const CYRILLIC_GROUPS = [
  {
    id: "true-friends",
    title: "1. True Friends",
    description: "Look and sound just like English letters. You already know these 6!",
    letters: [
      { upper: "А", lower: "а", sound: "ah (as in father)", exampleBg: "автобус", exampleTr: "avtobus", exampleEn: "bus" },
      { upper: "Е", lower: "е", sound: "eh (as in pet)", exampleBg: "езеро", exampleTr: "ezero", exampleEn: "lake" },
      { upper: "К", lower: "к", sound: "k (as in kite)", exampleBg: "кафе", exampleTr: "kafe", exampleEn: "coffee" },
      { upper: "М", lower: "м", sound: "m (as in map)", exampleBg: "мама", exampleTr: "mama", exampleEn: "mom" },
      { upper: "О", lower: "о", sound: "oh (as in more)", exampleBg: "око", exampleTr: "oko", exampleEn: "eye" },
      { upper: "Т", lower: "т", sound: "t (as in top)", exampleBg: "такси", exampleTr: "taksi", exampleEn: "taxi" }
    ]
  },
  {
    id: "false-friends",
    title: "2. False Friends (Watch Out!)",
    description: "These look like English letters, but make completely different sounds in Bulgarian.",
    letters: [
      { upper: "В", lower: "в", sound: "v (as in van)", exampleBg: "вода", exampleTr: "voda", exampleEn: "water" },
      { upper: "Н", lower: "н", sound: "n (as in no)", exampleBg: "нос", exampleTr: "nos", exampleEn: "nose" },
      { upper: "Р", lower: "р", sound: "r (rolled r)", exampleBg: "роза", exampleTr: "roza", exampleEn: "rose" },
      { upper: "С", lower: "с", sound: "s (as in sun)", exampleBg: "сутрин", exampleTr: "sutrin", exampleEn: "morning" },
      { upper: "У", lower: "у", sound: "oo (as in moon)", exampleBg: "утро", exampleTr: "utro", exampleEn: "morning" },
      { upper: "Х", lower: "х", sound: "h (as in hello)", exampleBg: "хляб", exampleTr: "hlyab", exampleEn: "bread" }
    ]
  },
  {
    id: "new-shapes",
    title: "3. New Shapes, Familiar Sounds",
    description: "Unfamiliar shapes, but everyday English sounds.",
    letters: [
      { upper: "Б", lower: "б", sound: "b (as in boy)", exampleBg: "български", exampleTr: "balgarski", exampleEn: "Bulgarian" },
      { upper: "Г", lower: "г", sound: "g (as in go)", exampleBg: "град", exampleTr: "grad", exampleEn: "city" },
      { upper: "Д", lower: "д", sound: "d (as in dog)", exampleBg: "ден", exampleTr: "den", exampleEn: "day" },
      { upper: "З", lower: "з", sound: "z (as in zoo)", exampleBg: "здравей", exampleTr: "zdravey", exampleEn: "hello" },
      { upper: "И", lower: "и", sound: "ee (as in see)", exampleBg: "име", exampleTr: "ime", exampleEn: "name" },
      { upper: "Й", lower: "й", sound: "y (as in boy)", exampleBg: "май", exampleTr: "may", exampleEn: "May" },
      { upper: "Л", lower: "л", sound: "l (as in lamp)", exampleBg: "лято", exampleTr: "lyato", exampleEn: "summer" },
      { upper: "П", lower: "п", sound: "p (as in pen)", exampleBg: "пица", exampleTr: "pitsa", exampleEn: "pizza" },
      { upper: "Ф", lower: "ф", sound: "f (as in fun)", exampleBg: "филм", exampleTr: "film", exampleEn: "movie" }
    ]
  },
  {
    id: "unique-sounds",
    title: "4. Unique Bulgarian Letters",
    description: "Expressive single letters for sounds English needs two or more letters to write.",
    letters: [
      { upper: "Ж", lower: "ж", sound: "zh (as in treasure)", exampleBg: "жена", exampleTr: "zhena", exampleEn: "woman" },
      { upper: "Ц", lower: "ц", sound: "ts (as in cats)", exampleBg: "център", exampleTr: "tsentar", exampleEn: "center" },
      { upper: "Ч", lower: "ч", sound: "ch (as in chair)", exampleBg: "чай", exampleTr: "chay", exampleEn: "tea" },
      { upper: "Ш", lower: "ш", sound: "sh (as in shoe)", exampleBg: "шоколад", exampleTr: "shokolad", exampleEn: "chocolate" },
      { upper: "Щ", lower: "щ", sound: "sht (sh + t together!)", exampleBg: "щастие", exampleTr: "shtastie", exampleEn: "happiness" },
      { upper: "Ъ", lower: "ъ", sound: "uh (as in turn/uh)", exampleBg: "българин", exampleTr: "balgarin", exampleEn: "Bulgarian person" },
      { upper: "Ь", lower: "ь", sound: "softens consonant before о", exampleBg: "актьор", exampleTr: "aktyor", exampleEn: "actor" },
      { upper: "Ю", lower: "ю", sound: "yu (as in you)", exampleBg: "юг", exampleTr: "yug", exampleEn: "south" },
      { upper: "Я", lower: "я", sound: "ya (as in yard)", exampleBg: "ябълка", exampleTr: "yabalka", exampleEn: "apple" }
    ]
  }
];

export const LESSONS = [
  {
    id: "greetings",
    title: "Greetings & Politeness",
    level: "Lesson 1",
    description: "Say hello, thank you, please, and goodbye like a local.",
    phrases: [
      {
        id: "g1",
        bg: "Здравей",
        tr: "Zdravey",
        syllables: "zdra-VEY",
        en: "Hello (informal)",
        note: "Use with friends, peers, or younger people. For formal situations or groups, say Здравейте (zdra-VEY-te)."
      },
      {
        id: "g2",
        bg: "Добро утро",
        tr: "Dobro utro",
        syllables: "dob-RO OO-tro",
        en: "Good morning",
        note: "Used until around 11 AM. Добър ден (Dobăr den) is 'Good afternoon'."
      },
      {
        id: "g3",
        bg: "Добър вечер",
        tr: "Dobar vecher",
        syllables: "DO-băr VE-cher",
        en: "Good evening",
        note: "Used in the evening when greeting someone."
      },
      {
        id: "g4",
        bg: "Благодаря",
        tr: "Blagodarya",
        syllables: "bla-go-da-RYA",
        en: "Thank you",
        note: "The standard polite 'thank you'. You will also hear Мерси (Mersi) casually!"
      },
      {
        id: "g5",
        bg: "Моля",
        tr: "Molya",
        syllables: "MO-lya",
        en: "Please / You're welcome",
        note: "A superpower word! Use it for 'please', 'you're welcome', and 'excuse me?'"
      },
      {
        id: "g6",
        bg: "Извинете",
        tr: "Izvinete",
        syllables: "iz-vi-NE-te",
        en: "Excuse me / Sorry (polite)",
        note: "Great for getting a waiter's attention or squeezing past someone."
      },
      {
        id: "g7",
        bg: "Довиждане",
        tr: "Dovizhdane",
        syllables: "do-VIZH-da-ne",
        en: "Goodbye",
        note: "Polite goodbye. With friends, you can also say Чао (Chao)."
      }
    ]
  },
  {
    id: "introductions",
    title: "Introducing Yourself",
    level: "Lesson 2",
    description: "Share your name, ask how someone is doing, and say you're learning.",
    phrases: [
      {
        id: "i1",
        bg: "Казвам се...",
        tr: "Kazvam se...",
        syllables: "KAZ-vam se",
        en: "My name is...",
        note: "Literally 'I call myself...'. Just add your name right after!"
      },
      {
        id: "i2",
        bg: "Как се казваш?",
        tr: "Kak se kazvash?",
        syllables: "KAK se KAZ-vash",
        en: "What is your name? (informal)",
        note: "Formal version: Как се казвате? (Kak se kazvate?)."
      },
      {
        id: "i3",
        bg: "Приятно ми е",
        tr: "Priyatno mi e",
        syllables: "pri-YAT-no mi e",
        en: "Nice to meet you",
        note: "Literally 'It is pleasant to me'."
      },
      {
        id: "i4",
        bg: "Как си?",
        tr: "Kak si?",
        syllables: "KAK si",
        en: "How are you?",
        note: "Answer with Добре съм (Dobre săm) — 'I am good'."
      },
      {
        id: "i5",
        bg: "Добре съм, благодаря",
        tr: "Dobre sam, blagodarya",
        syllables: "dob-RE săm, bla-go-da-RYA",
        en: "I'm good, thank you",
        note: "Remember ъ sounds like 'uh' in 'turn'."
      },
      {
        id: "i6",
        bg: "Уча български",
        tr: "Ucha balgarski",
        syllables: "OO-cha BĂL-gar-ski",
        en: "I am learning Bulgarian",
        note: "Locals love hearing this — it instantly brings out warm smiles!"
      }
    ]
  },
  {
    id: "essentials",
    title: "Yes, No & Numbers 1–5",
    level: "Lesson 3",
    description: "Essential everyday words and your first Bulgarian numbers.",
    phrases: [
      {
        id: "e1",
        bg: "Да",
        tr: "Da",
        syllables: "DA",
        en: "Yes",
        note: "Cultural tip: In Bulgaria, shaking your head side-to-side can mean YES and nodding up-and-down can mean NO! Always listen for Да / Не."
      },
      {
        id: "e2",
        bg: "Не",
        tr: "Ne",
        syllables: "NE",
        en: "No",
        note: "Short and clear: 'neh'."
      },
      {
        id: "e3",
        bg: "Едно",
        tr: "Edno",
        syllables: "ed-NO",
        en: "One (1)",
        note: "Used for counting and neuter nouns like кафе (coffee)."
      },
      {
        id: "e4",
        bg: "Две",
        tr: "Dve",
        syllables: "DVE",
        en: "Two (2)",
        note: "Easy to remember: 'dveh'."
      },
      {
        id: "e5",
        bg: "Три",
        tr: "Tri",
        syllables: "TRI",
        en: "Three (3)",
        note: "Roll the Р slightly if you can!"
      },
      {
        id: "e6",
        bg: "Четири",
        tr: "Chetiri",
        syllables: "CHE-ti-ri",
        en: "Four (4)",
        note: "Ч is always 'ch' as in 'chair'."
      },
      {
        id: "e7",
        bg: "Пет",
        tr: "Pet",
        syllables: "PET",
        en: "Five (5)",
        note: "Pronounced just like English 'pet'."
      }
    ]
  },
  {
    id: "cafe",
    title: "At the Café & Restaurant",
    level: "Lesson 4",
    description: "Order coffee, water, food, and ask for the bill with confidence.",
    phrases: [
      {
        id: "c1",
        bg: "Едно кафе, моля",
        tr: "Edno kafe, molya",
        syllables: "ed-NO ka-FE, MO-lya",
        en: "One coffee, please",
        note: "Simple, natural, and polite."
      },
      {
        id: "c2",
        bg: "Една вода, моля",
        tr: "Edna voda, molya",
        syllables: "ed-NA vo-DA, MO-lya",
        en: "One water, please",
        note: "Вода is feminine, so 'one' becomes една (edna)."
      },
      {
        id: "c3",
        bg: "Менюто, моля",
        tr: "Menyuto, molya",
        syllables: "me-NYU-to, MO-lya",
        en: "The menu, please",
        note: "In Bulgarian, 'the' is attached to the END of the word (-то here)."
      },
      {
        id: "c4",
        bg: "Много е вкусно",
        tr: "Mnogo e vkusno",
        syllables: "MNO-go e VKOOS-no",
        en: "It is very delicious",
        note: "Много means 'very' or 'a lot'."
      },
      {
        id: "c5",
        bg: "Сметката, моля",
        tr: "Smetkata, molya",
        syllables: "SMET-ka-ta, MO-lya",
        en: "The bill, please",
        note: "Notice -та at the end of сметка ('bill') means 'the bill'."
      },
      {
        id: "c6",
        bg: "Наздраве!",
        tr: "Nazdrave!",
        syllables: "naz-DRA-ve",
        en: "Cheers!",
        note: "Literally 'To health!' — also said when someone sneezes."
      }
    ]
  },
  {
    id: "directions",
    title: "Getting Around",
    level: "Lesson 5",
    description: "Ask where places are, understand directions, and ask prices.",
    phrases: [
      {
        id: "d1",
        bg: "Къде е...?",
        tr: "Kade e...?",
        syllables: "kă-DE e",
        en: "Where is...?",
        note: "Add any place: Къде е центърът? (Where is the center?)."
      },
      {
        id: "d2",
        bg: "Наляво",
        tr: "Nalyavo",
        syllables: "na-LYA-vo",
        en: "To the left",
        note: "Я sounds like 'ya'."
      },
      {
        id: "d3",
        bg: "Надясно",
        tr: "Nadyasno",
        syllables: "na-DYAS-no",
        en: "To the right",
        note: "Easy pair: наляво (left) / надясно (right)."
      },
      {
        id: "d4",
        bg: "Направо",
        tr: "Napravo",
        syllables: "na-PRA-vo",
        en: "Straight ahead",
        note: "Handy when following walking directions."
      },
      {
        id: "d5",
        bg: "Колко струва?",
        tr: "Kolko struva?",
        syllables: "KOL-ko STROO-va",
        en: "How much does it cost?",
        note: "Essential for markets, shops, and taxis."
      }
    ]
  },
  {
    id: "survival",
    title: "Survival & Conversation Helpers",
    level: "Lesson 6",
    description: "Keep conversations going when you don't understand something.",
    phrases: [
      {
        id: "s1",
        bg: "Не разбирам",
        tr: "Ne razbiram",
        syllables: "ne raz-BI-ram",
        en: "I don't understand",
        note: "Разбирам = I understand. Put Не in front to negate any verb!"
      },
      {
        id: "s2",
        bg: "Може ли по-бавно?",
        tr: "Mozhe li po-bavno?",
        syllables: "MO-zhe li po-BAV-no",
        en: "Could you speak more slowly?",
        note: "Бавно = slowly; по-бавно = more slowly."
      },
      {
        id: "s3",
        bg: "Говорите ли английски?",
        tr: "Govorite li angliyski?",
        syllables: "go-VO-ri-te li an-GLIY-ski",
        en: "Do you speak English?",
        note: "Ли is a question particle placed right after the verb."
      },
      {
        id: "s4",
        bg: "Всичко е наред",
        tr: "Vsichko e nared",
        syllables: "VSICH-ko e na-RED",
        en: "Everything is fine / all good",
        note: "A reassuring everyday expression."
      },
      {
        id: "s5",
        bg: "Помощ!",
        tr: "Pomosht!",
        syllables: "PO-mosht",
        en: "Help!",
        note: "Notice Щ at the end is pronounced 'sht'."
      }
    ]
  }
];

export function getAllPhrases() {
  return LESSONS.flatMap((lesson) =>
    lesson.phrases.map((p) => ({ ...p, lessonId: lesson.id, lessonTitle: lesson.title }))
  );
}
