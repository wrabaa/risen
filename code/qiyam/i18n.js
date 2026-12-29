// NOOR .6 — English / Arabic. The language is a setting (`lang`: 'en' | 'ar'), kept in the database (so Backup carries it) AND in localStorage
// (`noor.lang`), so Arabic is on from the very first paint. Switching language reloads the app once.
// How it works: the card files stay in English (they are RISEN's files). In Arabic, every English text on the screen is swapped for its Arabic one:
// exact phrases from AR, then the patterns in PAT (texts with numbers). A watcher (MutationObserver) translates anything the app draws later.
// TO ADD A TEXT: put its exact English (as it shows, before CSS upper-casing) in AR. A text with numbers goes in PAT.
const AR = {
  // Home + cards
  'Qiyam': 'قيام', 'QIYAM': 'قيام', 'Ramadan': 'رمضان', 'Prayer': 'الصلاة', 'Dhikr': 'الذكر', 'Tasabih': 'التسابيح', 'Quran': 'القرآن', 'Azkar': 'الأذكار', 'Tasbih': 'التسبيح',
  'Days to Ramadan': 'يوماً على رمضان', 'DAYS': 'يوماً', 'DAY': 'يوم', 'LEFT': 'متبقّية', 'to go': 'يتبقّى', 'TO GO': 'يتبقّى',
  'Fajr': 'الفجر', 'Sunrise': 'الشروق', 'Dhuhr': 'الظهر', 'Asr': 'العصر', 'Maghrib': 'المغرب', 'Isha': 'العشاء',
  'Morning': 'الصباح', 'Evening': 'المساء', 'Open ›': '‹ افتح', 'Free count': 'عدّ حر', '✓ DONE': '✓ تمّ',
  'Page': 'صفحة', 'Juz': 'الجزء', 'of': 'من', 'Today': 'اليوم', 'page': 'صفحة', 'pages': 'صفحات', 'juz': 'جزء', 'day': 'يوم', 'days': 'أيام',
  'Finish in': 'الختمة خلال', 'Khatma': 'الختمة', '+1 PAGE': '+١ صفحة', '+1 JUZ': '+١ جزء', '+5 pages': '+٥ صفحات',
  'This phone cannot show the Islamic calendar.': 'هذا الهاتف لا يعرض التقويم الهجري.',
  // Azkar page
  'MORNING': 'الصباح', 'EVENING': 'المساء', 'BBT': 'قبل النوم', 'CUSTOM': 'أذكاري',
  'Tap a card each time you say it: it counts down and turns bronze when done. Source: Hisn al-Muslim (Saeed al-Qahtani).':
    'اضغط البطاقة كلّما قلت الذكر: يتناقص العدد وتتلوّن البطاقة عند الانتهاء. المصدر: حصن المسلم (سعيد القحطاني).',
  'Your own azkar. Tap a card each time you say it; they start full again every day. The pencil edits one, the bin deletes one.':
    'أذكارك الخاصة. اضغط البطاقة كلّما قلت الذكر، وتعود كاملة كل يوم. القلم للتعديل، والسلّة للحذف.',
  'Once': 'مرة واحدة', 'Once a day, morning': 'مرة في اليوم، صباحاً', 'Ayat al-Kursi': 'آية الكرسي', 'Al-Ikhlas': 'الإخلاص', 'Al-Falaq': 'الفلق',
  'An-Nas': 'الناس', 'Sayyid al-Istighfar': 'سيّد الاستغفار', 'Al-Baqarah 285–286': 'البقرة ٢٨٥–٢٨٦',
  'Start morning again': 'ابدأ أذكار الصباح من جديد', 'Start evening again': 'ابدأ أذكار المساء من جديد', 'Start before bed again': 'ابدأ أذكار النوم من جديد',
  'Start custom again': 'ابدأ أذكاري من جديد', 'Start again?': 'البدء من جديد؟', 'START AGAIN': 'ابدأ من جديد',
  'Every card of the morning goes back to its full count.': 'كل بطاقات الصباح تعود إلى عددها الكامل.',
  'Every card of the evening goes back to its full count.': 'كل بطاقات المساء تعود إلى عددها الكامل.',
  'Every card of the before bed goes back to its full count.': 'كل بطاقات أذكار النوم تعود إلى عددها الكامل.',
  'Every card of the custom goes back to its full count.': 'كل بطاقات أذكاري تعود إلى عددها الكامل.',
  '+ ADD DHIKR': '+ أضف ذكراً', '+ ADD': '+ أضف', 'SAVE': 'حفظ', 'DELETE': 'حذف', 'Cancel': 'إلغاء', 'OK': 'حسناً', 'DONE': 'تمّ',
  'Delete this dhikr?': 'حذف هذا الذكر؟', 'It leaves your custom azkar.': 'سيُحذف من أذكارك.', 'Write the dhikr first': 'اكتب الذكر أولاً',
  'Tap one to count it on Home. The number on the right is its target. Swipe right to close.': 'اختر ذكراً لتعدّه في الصفحة الرئيسية. الرقم بجانبه هو الهدف. اسحب لليمين للإغلاق.',
  'Hold to reset': 'اضغط مطوّلاً للتصفير',
  // Prayer sheet
  'Prayer times': 'مواقيت الصلاة', 'Tap − / + to move a time by one minute (hold to go faster). Everything saves by itself.':
    'اضغط − / + لتحريك الوقت دقيقة (اضغط مطوّلاً للإسراع). كل شيء يُحفظ تلقائياً.',
  'Islamic date': 'التاريخ الهجري', 'move it if your month starts a day off': 'حرّكه إن بدأ الشهر عندك بفارق يوم', 'Place': 'المكان', 'Qatar': 'قطر',
  'UAE': 'الإمارات',
  'Kuwait': 'الكويت',
  'Saudi Arabia': 'السعودية',
  'Yemen': 'اليمن',
  'Jordan': 'الأردن',
  'Egypt': 'مصر',
  'Sudan': 'السودان',
  'Libya': 'ليبيا',
  'Tunisia': 'تونس',
  'Morocco': 'المغرب',
  'Algeria': 'الجزائر',
  'Turkey': 'تركيا',
  'Iran': 'إيران',
  'Pakistan': 'باكستان',
  'Afghanistan': 'أفغانستان',
  'Bangladesh': 'بنغلادش',
  'India': 'الهند',
  'Malaysia / Indonesia / Singapore': 'ماليزيا / إندونيسيا / سنغافورة',
  'North America': 'أمريكا الشمالية',
  'Russia': 'روسيا',
  'Muslim World League': 'رابطة العالم الإسلامي',
  'North America (ISNA)': 'أمريكا الشمالية (ISNA)',
  'Egypt (General Authority)': 'الهيئة المصرية العامة للمساحة',
  'Umm al-Qura, Makkah': 'أم القرى، مكة',
  'Karachi (Islamic Sciences)': 'جامعة العلوم الإسلامية، كراتشي',
  'Turkey (Diyanet)': 'تركيا (ديانت)',
  'Tehran (Geophysics)': 'طهران (معهد الجيوفيزياء)',
  'Shia Ithna-Ashari (Qum)': 'الشيعة الإثنا عشرية (قم)',
  'UAE (Dubai)': 'الإمارات (دبي)',
  'SE Asia (MUIS / JAKIM / Kemenag)': 'جنوب شرق آسيا',
  'France (UOIF 12°)': 'فرنسا (١٢°)',
  'Prayer times updated for where you are': 'حُدّثت المواقيت لمكانك الحالي', 'Update location by itself': 'حدّث الموقع تلقائياً',
  'When you open the app somewhere new (more than 30 km away), the times, the Qibla and the method follow you.': 'عندما تفتح التطبيق في مكان جديد (أبعد من ٣٠ كم)، تتبعك المواقيت والقبلة وطريقة الحساب.',
  'Calculation method': 'طريقة الحساب', 'Automatic (by region)': 'تلقائي (حسب المنطقة)', 'AUTO': 'تلقائي', 'STANDARD': 'الجمهور', 'HANAFI': 'الحنفي', 'Drag the cards to change their order': 'اسحب البطاقات لتغيير ترتيبها', 'Home cards': 'بطاقات الرئيسية', 'ARRANGE CARDS': 'رتّب البطاقات',
  "Or hold any card's title for half a second.": 'أو اضغط مطوّلاً على عنوان أي بطاقة.', 'Week': 'الأسبوع', 'Prayers': 'الصلوات', 'Fast': 'الصيام', 'prayers': 'صلاة', 'azkar': 'أذكار', 'fasts': 'صيام', 'Asma al-Husna': 'أسماء الله الحسنى', 'ALL 99': 'الأسماء الـ٩٩', 'Previous name': 'الاسم السابق', 'Next name': 'الاسم التالي',
  'Source: Sunan al-Tirmidhi 3507': 'المصدر: سنن الترمذي ٣٥٠٧', 'Fasting': 'الصيام', 'Tomorrow': 'غداً', 'Coming up': 'القادم', 'No Sunnah fast': 'لا صيام سنّة', 'FASTED TODAY': 'صُمت اليوم',
  'This month': 'هذا الشهر', 'Monday': 'الاثنين', 'Thursday': 'الخميس', 'White Days': 'الأيام البيض', 'Day of Arafah': 'يوم عرفة',
  'First days of Dhul-Hijjah': 'أوائل ذي الحجة', "Tasu'a": 'تاسوعاء', 'Ashura': 'عاشوراء', 'Six of Shawwal': 'ست من شوال',
  'Ramadan (obligatory)': 'رمضان (فرض)', 'Eid al-Fitr: no fasting': 'عيد الفطر: لا صيام', 'Eid al-Adha: no fasting': 'عيد الأضحى: لا صيام',
  'Days of Tashreeq: no fasting': 'أيام التشريق: لا صيام', 'Source: Riyad as-Salihin, Book of Fasting': 'المصدر: رياض الصالحين، كتاب الصيام', 'Iftar': 'الإفطار', 'Imsak': 'الإمساك', 'FASTED': 'صُمت', 'TARAWEEH': 'التراويح', 'to Eid': 'على العيد', 'Eid tomorrow': 'العيد غداً',
  'PREVIEW': 'معاينة', 'Odd night tonight: seek Laylat al-Qadr': 'الليلة وتر: تحرَّ ليلة القدر', 'The last 10 nights': 'العشر الأواخر',
  'Preview Ramadan mode': 'معاينة وضع رمضان', 'OFF': 'إيقاف', 'ON': 'تشغيل', 'IFTAR': 'الإفطار', 'IMSAK': 'الإمساك',
  'Shows the Ramadan card as on day 23, to see it before Ramadan. Turn it off after.': 'يعرض بطاقة رمضان كأنه اليوم ٢٣، لتراها قبل رمضان. أوقفه بعدها.', 'AM': 'ص', 'PM': 'م', 'Qibla': 'القبلة', 'from North': 'من الشمال', 'START COMPASS': 'شغّل البوصلة', 'Hold the phone flat': 'أمسك الهاتف مسطّحاً',
  'Facing the Qibla ✓': 'أنت باتجاه القبلة ✓', 'This phone has no compass': 'هذا الهاتف بلا بوصلة', 'Compass permission was not given': 'لم يُسمح باستخدام البوصلة',
  'No compass reading on this device': 'لا قراءة للبوصلة على هذا الجهاز', 'km to Makkah': 'كم إلى مكة', 'Turn right': 'استدر يميناً', 'Turn left': 'استدر يساراً', 'Streak': 'متتالية', 'Not time yet': 'لم يحن الوقت بعد', '5/5 today ✓': '٥/٥ اليوم ✓', 'tomorrow': 'غداً',
  'USE MY LOCATION': 'استخدم موقعي', 'BAABDA': 'بعبدا', 'Your location': 'موقعي', 'Baabda, Lebanon': 'بعبدا، لبنان', '✓ Saved': '✓ حُفظ',
  'This phone cannot give a location': 'هذا الهاتف لا يعطي الموقع', 'Could not get the location (needs internet and permission)': 'تعذّر تحديد الموقع (يحتاج إنترنت وإذناً)',
  // Quran sheet
  'BY PAGE': 'بالصفحة', 'BY JUZ': 'بالجزء', 'Page (1–604, Madinah Mushaf)': 'الصفحة (١–٦٠٤، مصحف المدينة)', 'Juz (1–30)': 'الجزء (١–٣٠)',
  'Daily goal (pages, empty = none)': 'الورد اليومي (صفحات، فارغ = بلا ورد)', 'Daily goal (juz, empty = none)': 'الورد اليومي (أجزاء، فارغ = بلا ورد)',
  'Khatma complete': 'تمّت الختمة', 'You reached the end of the Quran. Start a new khatma from the beginning?': 'وصلت إلى آخر القرآن. أتبدأ ختمة جديدة من البداية؟',
  // Settings / backup
  'Settings': 'الإعدادات', 'Language': 'اللغة', 'Backup': 'النسخ الاحتياطي',
  'QIYAM keeps everything on this phone only. Save a backup file now and then (to Files / iCloud), and use it to restore on a new phone.':
    'يحفظ قيام كل شيء على هذا الهاتف فقط. احفظ نسخة احتياطية من وقت لآخر (في الملفات / iCloud)، واستعملها للاسترجاع على هاتف جديد.',
  'SAVE BACKUP FILE': 'حفظ نسخة احتياطية', 'RESTORE FROM FILE': 'استرجاع من ملف', 'Restore this backup?': 'استرجاع هذه النسخة؟',
  'Everything in QIYAM on this phone is replaced by the file.': 'كل ما في قيام على هذا الهاتف سيُستبدل بمحتوى الملف.', 'RESTORE': 'استرجاع',
  'Restored': 'تمّ الاسترجاع', 'This backup file is damaged. Nothing was changed.': 'ملف النسخة الاحتياطية تالف. لم يتغيّر شيء.', 'This is not a QIYAM backup file': 'هذا ليس ملف نسخة احتياطية لقيام',
  // buttons read by VoiceOver
  'Back': 'رجوع', 'Back one': 'خطوة للخلف', 'Change place': 'غيّر الموضع', 'Read one more': 'قرأت المزيد', 'Count one': 'عُدّ واحدة', 'Delete': 'حذف',
  'Hold to reset the counter': 'اضغط مطوّلاً لتصفير العدّاد', 'New dhikr': 'ذكر جديد', 'One day earlier': 'يوم قبل', 'One day later': 'يوم بعد',
  'Open morning azkar': 'افتح أذكار الصباح', 'Open evening azkar': 'افتح أذكار المساء', 'Prayer times settings': 'إعدادات المواقيت', 'Take one back': 'أنقص واحدة',
  'Tasabih list': 'قائمة التسابيح', 'Write your dhikr': 'اكتب ذكرك', 'How many times (e.g. 3)': 'كم مرة (مثلاً ٣)', 'Target (e.g. 100)': 'الهدف (مثلاً ١٠٠)', 'e.g. 5': 'مثلاً ٥',
  // `2026-12-11.4` MUSIC card + My songs sheet
  'Music': 'الصوتيات', 'Zikir': 'الذكر', 'Songs': 'الأغاني', 'No songs yet': 'لا أغاني بعد', 'No songs yet.': 'لا أغاني بعد.', 'Add your songs from the Files app': 'أضف أغانيك من تطبيق الملفات',
  '+ ADD SONGS': '+ أضف أغاني', 'Your songs': 'أغانيك', 'Loading…': 'جارٍ التحميل…', 'Shuffle': 'عشوائي', 'Repeat one': 'تكرار الأغنية', 'Save for offline': 'حفظ للاستماع دون إنترنت', 'Saved for offline': 'محفوظة دون إنترنت', 'Saving': 'جارٍ الحفظ', 'Saving for offline…': 'جارٍ الحفظ…', 'Could not save (no internet?)': 'تعذّر الحفظ (لا إنترنت؟)', 'Remove the offline copy?': 'حذف النسخة المحفوظة؟', 'REMOVE': 'حذف', 'Songs added here stay on this phone (not in the backup, up to 30 MB each). ☁ songs come from the music folder on GitHub: they play over the internet, ⬇ keeps one for offline.': 'الأغاني المضافة هنا تبقى على هذا الهاتف (ليست في النسخة الاحتياطية، حتى 30 ميغابايت). أغاني ☁ تأتي من مجلد الموسيقى على GitHub: تُشغَّل عبر الإنترنت، و⬇ يحفظها للاستماع دون إنترنت.', 'Previous song': 'السابقة', 'Next song': 'التالية',
  'Play': 'تشغيل', 'Pause': 'إيقاف مؤقت', 'My songs': 'أغانيّ', 'DELETE ALL SONGS': 'حذف كل الأغاني', 'DELETE ALL': 'حذف الكل', 'Delete this song?': 'حذف هذه الأغنية؟',
  'All songs deleted': 'حُذفت كل الأغاني', 'Your own audio, kept on this phone only (not in the backup). Audio files up to 30 MB.': 'ملفاتك الصوتية، محفوظة على هذا الهاتف فقط (ليست في النسخة الاحتياطية). حتى 30 ميغابايت للملف.',
  'Every song is deleted from this phone. Songs are not in the backup, so they cannot be restored from it.': 'تُحذف كل الأغاني من هذا الهاتف. الأغاني ليست في النسخة الاحتياطية، فلا يمكن استرجاعها منها.',
};
const AR_MONTH = { January: 'كانون الثاني', February: 'شباط', March: 'آذار', April: 'نيسان', May: 'أيار', June: 'حزيران', July: 'تموز', August: 'آب',
  September: 'أيلول', October: 'تشرين الأول', November: 'تشرين الثاني', December: 'كانون الأول',
  Jan: 'كانون الثاني', Feb: 'شباط', Mar: 'آذار', Apr: 'نيسان', Jun: 'حزيران', Jul: 'تموز', Aug: 'آب', Sep: 'أيلول', Sept: 'أيلول', Oct: 'تشرين الأول', Nov: 'تشرين الثاني', Dec: 'كانون الأول' };
const AR_WEEKDAY = { Monday: 'الاثنين', Tuesday: 'الثلاثاء', Wednesday: 'الأربعاء', Thursday: 'الخميس', Friday: 'الجمعة', Saturday: 'السبت', Sunday: 'الأحد',
  Mon: 'الاثنين', Tue: 'الثلاثاء', Wed: 'الأربعاء', Thu: 'الخميس', Fri: 'الجمعة', Sat: 'السبت', Sun: 'الأحد' };
const AR_HIJRI = [['Muharram', 'محرّم'], ['Safar', 'صفر'], ['Rabiʻ I', 'ربيع الأول'], ['Rabiʻ II', 'ربيع الآخر'], ['Rabi I', 'ربيع الأول'], ['Rabi II', 'ربيع الآخر'],
  ['Jumada I', 'جمادى الأولى'], ['Jumada II', 'جمادى الآخرة'], ['Rajab', 'رجب'], ['Shaʻban', 'شعبان'], ['Shaban', 'شعبان'], ['Ramadan', 'رمضان'],
  ['Shawwal', 'شوّال'], ['Dhuʻl-Qiʻdah', 'ذو القعدة'], ['Dhuʻl-Hijjah', 'ذو الحجة'], ['Dhu al-Qidah', 'ذو القعدة'], ['Dhu al-Hijjah', 'ذو الحجة']];
const arDate = s => s.replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b/g, m => AR_MONTH[m])
  .replace(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b,?/g, m => AR_WEEKDAY[m.replace(',', '')] + '،');
const PAT = [
  [/^(\d+) times$/, (_, n) => n === '2' ? 'مرتان' : n + ' مرات'],
  [/^(\d+)\s+(.+?)\s+(\d+) AH$/, (_, d, m, y) => { const h = AR_HIJRI.find(x => x[0] === m); return d + ' ' + (h ? h[1] : m) + ' ' + y + ' هـ'; }],
  [/^(\d+) AH$/, (_, y) => y + ' هـ'],
  [/^(\d+) songs? · Shuffle (on|off)$/, (_, n, o) => n + ' ' + (n === '1' ? 'أغنية' : 'أغاني') + ' · عشوائي ' + (o === 'on' ? 'مفعّل' : 'متوقف')],
  [/^✓ QIYAM updated · (.+)$/, (_, v) => '✓ تم تحديث قيام · ' + v],
  [/^☁ GitHub · ([\d.]+) MB( · Saved)?$/, (_, n, sv) => '☁ GitHub · ' + n + ' ميغابايت' + (sv ? ' · محفوظة' : '')],
  [/^⬇ SAVE ALL FOR OFFLINE \((\d+)\)$/, (_, n) => '⬇ حفظ الكل دون إنترنت (' + n + ')'],
  [/^(\d+) saved for offline$/, (_, n) => 'حُفظت ' + n + ' للاستماع دون إنترنت'],
  [/^(.+)\nIt stays on GitHub and still plays when there is internet\.$/, (_, n) => n + '\nتبقى على GitHub وتُشغَّل عند وجود إنترنت.'],
  [/^(\d+) songs?$/, (_, n) => n + ' ' + (n === '1' ? 'أغنية' : 'أغاني')],
  [/^([\d.]+) MB$/, (_, n) => n + ' ميغابايت'],
  [/^Adding (\d+) songs?…$/, (_, n) => 'جارٍ إضافة ' + n + '…'],
  [/^Delete all (\d+) songs\?$/, (_, n) => 'حذف كل الأغاني (' + n + ')؟'],
  [/^(\d+) added(.*)$/, (_, n, r) => 'أُضيف ' + n + (r ? ' · ' + (r.match(/(\d+) skipped/) ? r.match(/(\d+) skipped/)[1] + ' تم تخطيها (ملفات صوتية أقل من 30 ميغابايت فقط)' : '') : '')],
  [/^(\d+)\s+(.+)$/, (_, d, m) => { const h = AR_HIJRI.find(x => x[0] === m); return h ? d + ' ' + h[1] : _; }],
  [/^(Muharram|Rajab|Ramadan|Dhu.+)$/, (_, m) => { const h = AR_HIJRI.find(x => x[0] === m); return h ? h[1] : _; }],   // a sacred month on its own (red on the headline)
  [/^Expected (.+)$/, (_, d) => 'المتوقّع ' + arDate(d)],
  [/^Eid al-Fitr expected (.+)$/, (_, d) => 'عيد الفطر المتوقّع ' + arDate(d)],
  [/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday) (\d+) (\w+)$/, (_, w, d, m) => AR_WEEKDAY[w] + ' ' + d + ' ' + (AR_MONTH[m] || m)],
  [/^of (\d+) · Juz (\d+)$/, (_, a, b) => 'من ' + a + ' · الجزء ' + b],
  [/^of (\d+) · Page (\d+)$/, (_, a, b) => 'من ' + a + ' · صفحة ' + b],
  [/^Today (\d+) (pages?|juz)( ✓)?$/, (_, n, u, ok) => 'اليوم ' + n + ' ' + AR[u] + (ok || '')],
  [/^Today (\d+) \/ (\d+) (pages?|juz)( ✓)?$/, (_, n, g, u, ok) => 'اليوم ' + n + ' / ' + g + ' ' + AR[u] + (ok || '')],
  [/^Finish in (\d+) (days?)(?: · Khatma (\d+))?$/, (_, n, u, k) => 'الختمة خلال ' + n + ' ' + AR[u] + (k ? ' · الختمة ' + k : '')],
  [/^Khatma (\d+)$/, (_, k) => 'الختمة ' + k],
  [/^p\.(\d+) · (.+)$/, (_, n, s) => 'ص' + n + ' · ' + s],
  [/^Juz (\d+) · (.+)$/, (_, n, s) => 'الجزء ' + n + ' · ' + s],
  [/^(.+) · Juz (\d+)( · Page (\d+))?$/, (_, s, j, _p, p) => s + ' · الجزء ' + j + (p ? ' · صفحة ' + p : '')],
  [/^(\d+)\/(\d+) · Azkar (\d+)\/(\d+)$/, (_, a, b, c, d) => a + '/' + b + ' · الأذكار ' + c + '/' + d],
  [/^(Show|Minimize) (.+)$/, (_, a, t) => (a === 'Show' ? 'أظهر ' : 'صغّر ') + (AR[t] || t)],
  [/^Your location · (.+)$/, (_, c) => 'موقعي · \u2066' + c + '\u2069'], [/^Baabda, Lebanon · (.+)$/, (_, c) => 'بعبدا، لبنان · \u2066' + c + '\u2069'],
  [/^([+−-]?\d+) (min|days?)$/, (_, n, u) => n + ' ' + (u === 'min' ? 'د' : 'يوم')],
  [/^(\w+) one minute (earlier|later)$/, (_, p, w) => (AR[p] || p) + ' دقيقة ' + (w === 'earlier' ? 'قبل' : 'بعد')],
  [/^\/5 today$/, () => '/5 اليوم'],
  [/^([\d,]+) km to Makkah$/, (_, n) => n + ' كم إلى مكة'],
  [/^(Turn right|Turn left) (\d+)°$/, (_, t, n) => (t === 'Turn right' ? 'استدر يميناً ' : 'استدر يساراً ') + n + '°'],
  [/^(\d+)° · Qibla$/, (_, n) => n + '° · القبلة'],
  [/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d+) (\w+)$/, (_, w, d, m) => AR_WEEKDAY[w] + ' ' + d + ' ' + (AR_MONTH[m] || m)],
  [/^(Today|Tomorrow): (.+)$/, (_, a, b) => (a === 'Today' ? 'اليوم: ' : 'غداً: ') + b.split(' · ').map(x => AR[x] || x).join(' · ')],
  [/^(.+ · .+)$/, (_, s) => s.split(' · ').every(x => AR[x]) ? s.split(' · ').map(x => AR[x]).join(' · ') : s],
  [/^Today · (\d+) \/ 99$/, (_, n) => 'اليوم · ' + n + ' / 99'],
  [/^(\d+)\/35 prayers$/, (_, n) => n + '/35 صلاة'],
  [/^\/(\d+) (prayers|azkar)$/, (_, n, w) => '/' + n + ' ' + AR[w]],
  [/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/, (_, w) => ({ Mon: 'ن', Tue: 'ث', Wed: 'ر', Thu: 'خ', Fri: 'ج', Sat: 'س', Sun: 'ح' })[w]],
  [/^(Using: )?(.+?)( \((.+)\))? · Asr (Standard|Hanafi)$/, (_, u, m, _w, w, a) => (u ? 'المعتمد: ' : '') + (AR[m] || m) + (w ? ' (' + (AR[w] || w) + ')' : '') + ' · العصر ' + (a === 'Hanafi' ? 'الحنفي' : 'الجمهور')],
  [/^📍 (.+) · (.+)$/, (_, w, m) => '📍 ' + (AR[w] || (w === 'Your location' ? 'موقعي' : w)) + ' · ' + (AR[m] || m)],
  [/^📍 (.+?)( · (.+))?$/, (_, a, _b, c) => '📍 ' + (AR[a] || a) + (c ? ' · ' + (AR[c] || c) : '')],
  [/^of (\d+)$/, (_, n) => 'من ' + n],
  [/^(\d+) (days?) to Eid$/, (_, n, u) => n + ' ' + AR[u] + ' على العيد'],
  [/^Could not save: (.*)$/, (_, e) => 'تعذّر الحفظ: ' + e], [/^Storage is not available: (.*)$/, (_, e) => 'التخزين غير متاح: ' + e]
];
const I18N = (() => {
  let lang = 'en';
  try { lang = localStorage.getItem('noor.lang') === 'ar' ? 'ar' : 'en'; } catch (_) {}
  function tr(s) {
    if (lang !== 'ar' || !s) return s;
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], t = s.trim();
    if (!t || !/[A-Za-z]/.test(t)) return s;
    if (Object.prototype.hasOwnProperty.call(AR, t)) return lead + AR[t] + trail;
    for (const [re, fn] of PAT) { const m = t.match(re); if (m) { const v = fn(...m); if (v !== t) return lead + v + trail; } }   // a rule that changes nothing lets the next one try
    return s;
  }
  const ATTRS = ['aria-label', 'placeholder', 'title'];
  function node(n) {
    if (n.nodeType === 3) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; return; }
    if (n.nodeType !== 1 || n.closest('script,style')) return;
    for (const a of ATTRS) { const v = n.getAttribute(a); if (v) { const t = tr(v); if (t !== v) n.setAttribute(a, t); } }
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let x;
    while ((x = w.nextNode())) {
      if (x.nodeType === 3) { const v = tr(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v; }
      else for (const a of ATTRS) { const v = x.getAttribute(a); if (v) { const t = tr(v); if (t !== v) x.setAttribute(a, t); } }
    }
  }
  function start() {
    const h = document.documentElement;
    h.lang = lang; h.dir = lang === 'ar' ? 'rtl' : 'ltr'; h.classList.toggle('ar', lang === 'ar');
    document.title = lang === 'ar' ? 'قيام' : 'QIYAM';
    if (lang !== 'ar') return;
    node(document.body);
    new MutationObserver(ms => { for (const m of ms) {
      if (m.type === 'characterData') node(m.target);
      else if (m.type === 'attributes') node(m.target);
      else m.addedNodes.forEach(node);
    } }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  async function setLang(l) {                                  // from Settings: save, then reload once
    l = l === 'ar' ? 'ar' : 'en'; if (l === lang) return;
    try { localStorage.setItem('noor.lang', l); } catch (_) {}
    try { await RisenDB.setSetting('lang', l); } catch (_) {}
    location.reload();
  }
  function sync(saved) {                                       // after a Restore or on a phone where localStorage was cleared: the database wins
    const l = saved === 'ar' ? 'ar' : saved === 'en' ? 'en' : null;
    if (l && l !== lang) { try { localStorage.setItem('noor.lang', l); } catch (_) {} location.reload(); }
  }
  return { get lang() { return lang; }, tr, start, setLang, sync };
})();
const L = s => I18N.tr(s);
I18N.start();
