// DHIKR card (.144, Siza's Home only: tile {title:'Dhikr', only:'me'} under PRAYER in app.js; #azkarPage and #tasbihSheet in index.html).
// Left half = AZKAR (morning from Fajr to Asr, evening from Asr to Fajr; texts and counts from Hisn al-Muslim, Saeed al-Qahtani; Siza checks the wording),
// tap = the Azkar page, where each card counts down by tap.
// Right half = the TASBIH counter: one big invisible tap zone with a ring in it. Under the whole card one row, buttons on the right (.149, compact): − (one back) · reset (HOLD 1 s, a quick tap only says so) · list (the tasabih sheet). The ring is lime, orange from 65 % of the target, then
// orange → red from 80 %, red from the target on; hitting the target flashes lime with ✓ DONE. It never resets by itself: only the held reset does.
// Nothing new in the database: all in settings (so Export / Import / Reset carry it):
//   tasbihCount  number           tasbihList  [{id, text, target}] (the user's own list; built-in ones can be deleted too; 'free' = Free count, always there)
//   tasbihPick   id               azkarLog    {date:'YYYY-MM-DD', m:[left per card], e:[left per card], c:{id: left}} (a new day starts fresh)
//   azkarLog.b   (.161) left per card of BBT (before bed, AZ_B); the texts of all three lists carry full tashkeel (.161)
//   azkarMine    [{id, x, n}]     (.159) his OWN azkar: the third segment CUSTOM on the Azkar page; he types them, each counts down like morning / evening
const Dhikr = (() => {
  const AZ_M = [
    { t: 'Ayat al-Kursi', n: 1, x: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ. اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ، لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ، لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ، مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ، يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ، وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ، وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ، وَلَا يَؤُودُهُ حِفْظُهُمَا، وَهُوَ الْعَلِيُّ الْعَظِيمُ' },
    { t: 'Al-Ikhlas', n: 3, x: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ. قُلْ هُوَ اللَّهُ أَحَدٌ، اللَّهُ الصَّمَدُ، لَمْ يَلِدْ وَلَمْ يُولَدْ، وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ' },
    { t: 'Al-Falaq', n: 3, x: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ. قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ، مِنْ شَرِّ مَا خَلَقَ، وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ، وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ، وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ' },
    { t: 'An-Nas', n: 3, x: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ. قُلْ أَعُوذُ بِرَبِّ النَّاسِ، مَلِكِ النَّاسِ، إِلَهِ النَّاسِ، مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ، الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ، مِنَ الْجِنَّةِ وَالنَّاسِ' },
    { t: '', n: 1, x: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ' },
    { t: '', n: 1, x: 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ' },
    { t: 'Sayyid al-Istighfar', n: 1, x: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ' },
    { t: '', n: 4, x: 'اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ' },
    { t: '', n: 1, x: 'اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ' },
    { t: '', n: 3, x: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ' },
    { t: '', n: 7, x: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ' },
    { t: '', n: 1, x: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي، وَعَنْ يَمِينِي وَعَنْ شِمَالِي، وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي' },
    { t: '', n: 1, x: 'اللَّهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ، فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي، وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ، وَأَنْ أَقْتَرِفَ عَلَى نَفْسِي سُوءًا أَوْ أَجُرَّهُ إِلَى مُسْلِمٍ' },
    { t: '', n: 3, x: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ' },
    { t: '', n: 3, x: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا' },
    { t: '', n: 1, x: 'يَا حَيُّ يَا قَيُّومُ، بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ' },
    { t: '', n: 1, x: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ رَبِّ الْعَالَمِينَ، اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذَا الْيَوْمِ: فَتْحَهُ، وَنَصْرَهُ، وَنُورَهُ، وَبَرَكَتَهُ، وَهُدَاهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِيهِ وَشَرِّ مَا بَعْدَهُ' },
    { t: '', n: 1, x: 'أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ' },
    { t: '', n: 100, x: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ' },
    { t: '', n: 10, x: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ' },
    { t: 'Once a day, morning', n: 100, x: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ' },
    { t: '', n: 3, x: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ' },
    { t: '', n: 1, x: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا' },
    { t: '', n: 100, x: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ' },
    { t: '', n: 10, x: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ' }
  ];
  const AZ_E = [
    AZ_M[0], AZ_M[1], AZ_M[2], AZ_M[3],
    { t: '', n: 1, x: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ' },
    { t: '', n: 1, x: 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ' },
    AZ_M[6],
    { t: '', n: 4, x: 'اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ' },
    { t: '', n: 1, x: 'اللَّهُمَّ مَا أَمْسَى بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ' },
    AZ_M[9], AZ_M[10], AZ_M[11], AZ_M[12], AZ_M[13], AZ_M[14], AZ_M[15],
    { t: '', n: 1, x: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ رَبِّ الْعَالَمِينَ، اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذِهِ اللَّيْلَةِ: فَتْحَهَا، وَنَصْرَهَا، وَنُورَهَا، وَبَرَكَتَهَا، وَهُدَاهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِيهَا وَشَرِّ مَا بَعْدَهَا' },
    { t: '', n: 1, x: 'أَمْسَيْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ' },
    AZ_M[18], AZ_M[19],
    { t: '', n: 3, x: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ' },
    AZ_M[24]
  ];
  // .161 BBT = before bed (Siza's screenshot of أذكار قبل النوم): the three duas, tasbih 33/33/34, then Ayat al-Kursi, the last two ayat of Al-Baqarah and the three Quls
  const AZ_B = [
    { t: '', n: 1, x: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ' },
    { t: '', n: 3, x: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ' },
    { t: '', n: 1, x: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا' },
    { t: '', n: 33, x: 'سُبْحَانَ اللَّهِ' },
    { t: '', n: 33, x: 'الْحَمْدُ لِلَّهِ' },
    { t: '', n: 34, x: 'اللَّهُ أَكْبَرُ' },
    AZ_M[0],
    { t: 'Al-Baqarah 285–286', n: 1, x: 'آمَنَ الرَّسُولُ بِمَا أُنْزِلَ إِلَيْهِ مِنْ رَبِّهِ وَالْمُؤْمِنُونَ، كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ، لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِنْ رُسُلِهِ، وَقَالُوا سَمِعْنَا وَأَطَعْنَا، غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ. لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا، لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ، رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا، رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِنْ قَبْلِنَا، رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ، وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا، أَنْتَ مَوْلَانَا فَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ' },
    AZ_M[1], AZ_M[2], AZ_M[3]
  ];
  const FREE = { id: 'free', text: 'Free count', target: 100 };
  const DEF_LIST = [
    { id: 't1', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', target: 100 },
    { id: 't2', text: 'أَسْتَغْفِرُ اللَّهَ', target: 100 },
    { id: 't3', text: 'لَا إِلَهَ إِلَّا اللَّهُ', target: 100 },
    { id: 't4', text: 'سُبْحَانَ اللَّهِ', target: 33 },
    { id: 't5', text: 'الْحَمْدُ لِلَّهِ', target: 33 },
    { id: 't6', text: 'اللَّهُ أَكْبَرُ', target: 34 }
  ];
  // .163 a list saved before the tashkeel keeps the built-in ones as plain text: those six (same id, same untouched text) are shown with tashkeel
  const OLD_PLAIN = { t1: 'سبحان الله وبحمده', t2: 'أستغفر الله', t3: 'لا إله إلا الله', t4: 'سبحان الله', t5: 'الحمد لله', t6: 'الله أكبر' };
  const withMarks = x => (OLD_PLAIN[x.id] && x.text === OLD_PLAIN[x.id]) ? { ...x, text: DEF_LIST.find(d => d.id === x.id).text } : x;
  const C = 2 * Math.PI * 56;                                  // the ring's length (r 56 in a 128 box)
  const ICON = {
    sun: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',
    moon: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    reset: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
    list: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
    pen: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/></svg>',
    bin: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
  };
  const set = (k, v) => { S.settings[k] = v; return RisenDB.setSetting(k, v).catch(e => toast('Could not save: ' + e.message)); };
  const saveCount = debounce(() => set('tasbihCount', count()), 350);
  const saveLog = debounce(() => set('azkarLog', S.settings.azkarLog), 350);
  const flush = () => { saveCount.flush(); saveLog.flush(); saveMine.flush(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);

  // ---- tasbih ----
  const count = () => Math.max(0, Number(S.settings.tasbihCount) || 0);
  const list = () => Array.isArray(S.settings.tasbihList) ? S.settings.tasbihList.map(withMarks) : DEF_LIST;
  const pick = () => { const id = S.settings.tasbihPick; return (!id || id === 'free') ? FREE : (list().find(x => x.id === id) || FREE); };   // .156 nothing picked = Free count (no name under the ring)
  const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const rgbOf = hex => { const h = hex.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  let pulse = false, pulseT = null;
  function look(n, target) {                                   // ring colour + glow for this count (named colours from styles.css)
    const lime = rgbOf(cssVar('--volt') || '#CCFF00'), orange = rgbOf(cssVar('--tasbih-orange') || '#FF9F1C'), red = rgbOf(cssVar('--tasbih-red') || '#FF3B30');
    const f = n / Math.max(1, target);
    let c = lime, a = 0.22;
    if (pulse) { c = lime; a = 0.55; }
    else if (f >= 0.8) { const k = Math.min(1, (f - 0.8) / 0.2); c = orange.map((v, i) => Math.round(v + (red[i] - v) * k)); a = 0.24 + 0.16 * k; }
    else if (f >= 0.65) c = orange;
    return { stroke: `rgb(${c.join(',')})`, glow: `0 0 28px rgba(${c.join(',')},${a})` };
  }
  function ringHtml() {
    const n = count(), p = pick(), lk = look(n, p.target), off = C - C * Math.min(n, p.target) / p.target;
    return `<span class="dkring" style="box-shadow:${lk.glow}"><svg viewBox="0 0 128 128" aria-hidden="true"><circle class="dktrack" cx="64" cy="64" r="56"/><circle class="dkarc" cx="64" cy="64" r="56" style="stroke:${lk.stroke};stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg>`
      + `<span class="dknum"><b>${n}</b>${pulse ? '<em>✓ DONE</em>' : `<small>/${p.target}</small>`}</span></span>`;
  }
  function paint() {                                           // redraw only the ring (fast: a tap never redraws the whole card)
    const z = document.querySelector('#tiles .dktap'); if (!z) return;
    z.querySelector('.dkring').outerHTML = ringHtml();
    const m = document.querySelector('#tiles .dktools [data-dhikr="undo"]'); if (m) m.disabled = count() === 0;
  }
  function tap() {
    const n = count() + 1, t = pick().target; S.settings.tasbihCount = n; saveCount();
    if (n === t) { pulse = true; clearTimeout(pulseT); pulseT = setTimeout(() => { pulse = false; paint(); }, 1200); }
    paint();
  }
  function undo() { if (!count()) return; pulse = false; S.settings.tasbihCount = count() - 1; saveCount(); paint(); }
  // HOLD to reset: 1 s on the button (its edge turns red while held); a quick tap only says how
  let holdT = null, held = false;
  function holdStart(b) { held = false; b.classList.add('holding'); clearTimeout(holdT); holdT = setTimeout(() => { held = true; b.classList.remove('holding'); pulse = false; S.settings.tasbihCount = 0; saveCount(); saveCount.flush(); paint(); Motion.pop(b); }, 1000); }
  function holdEnd(b, quick) { clearTimeout(holdT); b.classList.remove('holding'); if (quick && !held) toast('Hold to reset'); held = false; }

  // ---- azkar ----
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function part() {                                            // 'm' from Fajr to Asr, else 'e' (the phone's own prayer times; a fallback by the clock)
    const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
    try { const t = Prayer.times(now, prayerPlace(), prayerOffs()); return m >= t.fajr && m < t.asr ? 'm' : 'e'; } catch (_) { return m >= 240 && m < 900 ? 'm' : 'e'; }
  }
  const mine = () => Array.isArray(S.settings.azkarMine) ? S.settings.azkarMine : [];
  const items = p => p === 'm' ? AZ_M : p === 'e' ? AZ_E : p === 'b' ? AZ_B : mine().map(a => ({ t: '', n: a.n, x: a.x, id: a.id }));
  function log() {
    let l = S.settings.azkarLog;
    if (!l || l.date !== todayKey() || !Array.isArray(l.m) || l.m.length !== AZ_M.length || !Array.isArray(l.e) || l.e.length !== AZ_E.length)
      l = S.settings.azkarLog = { date: todayKey(), m: AZ_M.map(a => a.n), e: AZ_E.map(a => a.n), b: AZ_B.map(a => a.n), c: {} };
    if (!Array.isArray(l.b) || l.b.length !== AZ_B.length) l.b = AZ_B.map(a => a.n);   // .161 a log from before BBT gets its own fresh list (morning / evening untouched)
    if (!l.c || typeof l.c !== 'object' || Array.isArray(l.c)) l.c = {};
    return l;
  }
  // what is left per card of a part, as a list in card order (custom ones are kept by id, so adding / deleting never shifts the others)
  const leftOf = p => { const l = log(); return p === 'c' ? mine().map(a => (Number.isFinite(l.c[a.id]) ? l.c[a.id] : a.n)) : l[p]; };
  const doneOf = p => leftOf(p).filter(v => v === 0).length;

  // ---- the card ----
  function tileHtml() {
    const p = part(), az = items(p), d = doneOf(p), n = count(), tp = pick();
    return `<div class="dk"><div class="dkl">
        <button type="button" class="dkaz" data-dhikr="azkar" aria-label="Open ${p === 'm' ? 'morning' : 'evening'} azkar">
          <span class="dkpart">${p === 'm' ? ICON.sun : ICON.moon}${p === 'm' ? 'Morning' : 'Evening'}</span>
          <span class="dkar" dir="rtl">${p === 'm' ? 'أذكار الصباح' : 'أذكار المساء'}</span><span class="dkgap"></span>
          <span class="dkrow"><span class="dkn">${d}<small>/${az.length}</small></span><span class="dkopen">Open ›</span></span>
          <span class="dkbar"><i style="width:${Math.round(d / az.length * 100)}%"></i></span>
        </button>
</div>
      <button type="button" class="dktap" data-dhikr="count" aria-label="Count one">${ringHtml()}${tp.id === 'free' ? '' : `<span class="dkname" dir="auto">${esc(tp.text)}</span>`}</button>
        <div class="dktools">
          <button type="button" class="wminus" data-dhikr="undo" aria-label="Take one back"${n ? '' : ' disabled'}>&minus;</button>
          <button type="button" class="dkbtn" data-dhikr="reset" aria-label="Hold to reset the counter">${ICON.reset}</button>
          <button type="button" class="dkbtn" data-dhikr="list" aria-label="Tasabih list">${ICON.list}</button></div></div>`;
  }
  const peek = () => { const p = part(); return `${count()}/${pick().target} · Azkar ${doneOf(p)}/${items(p).length}`; };
  function click(b) {                                          // a tap on one of the card's controls (app.js passes [data-dhikr] here)
    const a = b.dataset.dhikr;
    if (a === 'count') tap(); else if (a === 'undo') undo(); else if (a === 'list') openList(); else if (a === 'azkar') openAzkar(part());
  }
  // the reset button is pressed and HELD (pointer events on the Home tiles)
  const tiles = document.getElementById('tiles');
  if (tiles) {
    tiles.addEventListener('pointerdown', e => { const b = e.target.closest('[data-dhikr="reset"]'); if (b) holdStart(b); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => tiles.addEventListener(ev, e => { const b = document.querySelector('#tiles [data-dhikr="reset"].holding'); if (b && (ev !== 'pointerleave' || e.target.closest('[data-dhikr="reset"]'))) holdEnd(b, ev === 'pointerup'); }, true));
    tiles.addEventListener('contextmenu', e => { if (e.target.closest('[data-dhikr]')) e.preventDefault(); });
  }

  // ---- the Azkar page (sub-page #azkarPage) ----
  let shownPart = 'm';
  function drawAzkar() {
    const az = items(shownPart), left = leftOf(shownPart), d = left.filter(v => v === 0).length, c = shownPart === 'c';
    paintCount(d, az.length);
    document.querySelectorAll('#azkarSeg button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.part === shownPart)));
    $('azkarNote').hidden = c;
    $('azkarAdd').hidden = !c;
    if (c) { $('zaForm').hidden = az.length > 0 && !addOpen; $('zaOpen').hidden = !$('zaForm').hidden;
      $('zaSubmit').textContent = editId ? 'SAVE' : '+ ADD'; $('zaCancel').hidden = !editId; }
    const card = (a, i) => {
      const done = left[i] === 0;
      return `<button type="button" class="zcard${done ? ' done' : ''}" data-z="${i}">
        <span class="zhead"><span>${String(i + 1).padStart(2, '0')}</span><span>${esc(a.t)}</span></span>
        <span class="ztext" dir="${c ? 'auto' : 'rtl'}">${esc(a.x)}</span>
        <span class="zfoot"><span>${c ? '' : (a.n === 1 ? 'Once' : a.n + ' times')}</span><span class="zpill">${done ? '✓' : left[i]}</span></span></button>`;
    };
    $('azkarList').innerHTML = (c
      ? az.map((a, i) => `<div class="zwrap" data-zid="${esc(a.id)}">${card(a, i)}<button type="button" class="zbin zedit" data-zedit="${esc(a.id)}" aria-label="Edit">${ICON.pen}</button><button type="button" class="zbin" data-zdel="${esc(a.id)}" aria-label="Delete">${ICON.bin}</button>`
        + `<span class="ztimes"><button type="button" class="wminus" data-zstep="-1" aria-label="One time less">&minus;</button><span class="zn">${timesText(a.n)}</span><button type="button" class="wminus" data-zstep="1" aria-label="One time more">+</button></span></div>`).join('')
      : az.map(card).join(''))
      + (az.length ? `<button type="button" class="textbtn zagain" id="azkarAgain">Start ${PART_NAME[shownPart]} again</button>` : '');
  }
  const PART_NAME = { m: 'morning', e: 'evening', b: 'before bed', c: 'custom' };
  const timesText = n => n === 1 ? 'Once' : n + ' times';
  // .160 − / + on a custom card changes how many times (1–9999; holding repeats). What is left moves by the same step, never above the new count.
  const saveMine = debounce(() => set('azkarMine', S.settings.azkarMine), 400);
  function stepTimes(b) {
    const w = b.closest('.zwrap'), id = w && w.dataset.zid, arr = mine(), a = arr.find(x => x.id === id); if (!a) return;
    const n = Math.max(1, Math.min(9999, a.n + Number(b.dataset.zstep))); if (n === a.n) return;
    const l = log(), was = Number.isFinite(l.c[id]) ? l.c[id] : a.n;
    l.c[id] = Math.max(0, Math.min(n, was + (n - a.n))); a.n = n; S.settings.azkarMine = arr.slice(); saveMine(); saveLog();
    w.querySelector('.zn').textContent = timesText(n);
    const v = l.c[id], card = w.querySelector('.zcard'); card.classList.toggle('done', v === 0); w.querySelector('.zpill').textContent = v === 0 ? '✓' : v;
    paintCount(doneOf('c'), mine().length);
  }
  let addOpen = false, editId = null;          // .163 editId = the custom dhikr being edited in the form (null = the form adds a new one)
  function paintCount(d, n) { $('azkarCount').innerHTML = n ? `${d}<small>/${n}</small>` : ''; $('azkarBar').style.width = (n ? Math.round(d / n * 100) : 0) + '%'; }
  function openAzkar(p) { shownPart = p; addOpen = false; editId = null; drawAzkar(); Pages.open('azkarPage'); }
  function closeAzkar() { saveLog.flush(); saveMine.flush(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); Pages.close('azkarPage'); if (typeof renderHome === 'function') renderHome(); }
  const page = document.getElementById('azkarPage');
  if (page) {
    $('azkarBack').onclick = closeAzkar;
    $('azkarSeg').onclick = e => { const b = e.target.closest('[data-part]'); if (b) { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); shownPart = b.dataset.part; addOpen = false; editId = null; drawAzkar(); } };
    { let t1 = null, t2 = null; const L = $('azkarList'); let held = false;               // .160 hold − / + = repeat
      const stop = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
      L.addEventListener('pointerdown', e => { const b = e.target.closest('[data-zstep]'); if (!b) return; held = false; stop();
        t1 = setTimeout(() => { held = true; stepTimes(b); t2 = setInterval(() => stepTimes(b), 110); }, 450); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) L.addEventListener(ev, e => { if (ev === 'pointerleave' && !e.target.closest('[data-zstep]')) return; stop(); });
      L.addEventListener('click', e => { const b = e.target.closest('[data-zstep]'); if (!b) return; e.stopImmediatePropagation(); if (held) { held = false; return; } stepTimes(b); }, true);
      L.addEventListener('contextmenu', e => { if (e.target.closest('[data-zstep]')) e.preventDefault(); });
    }
    $('azkarList').onclick = async e => {
      if (e.target.closest('#azkarAgain')) {
        if (!(await ask({ title: 'Start again?', text: 'Every card of the ' + PART_NAME[shownPart] + ' goes back to its full count.', ok: 'START AGAIN' }))) return;
        const l = log(); if (shownPart === 'c') l.c = {}; else l[shownPart] = items(shownPart).map(a => a.n); saveLog(); drawAzkar(); return;
      }
      const ed = e.target.closest('[data-zedit]');
      if (ed) {                                                  // .163 pencil: the form at the top fills with this dhikr, SAVE writes it back
        const a = mine().find(x => x.id === ed.dataset.zedit); if (!a) return;
        editId = a.id; addOpen = true; drawAzkar(); $('zaText').value = a.x; $('zaTimes').value = String(a.n);
        $('zaText').focus(); $('zaText').scrollIntoView({ block: 'center', behavior: 'smooth' }); return;
      }
      const del = e.target.closest('[data-zdel]');
      if (del) {                                                 // .159 delete one of his own azkar (asks first)
        if (!(await ask({ title: 'Delete this dhikr?', text: 'It leaves your custom azkar.', ok: 'DELETE', danger: true }))) return;
        const id = del.dataset.zdel, l = log(); delete l.c[id]; saveLog(); if (editId === id) { editId = null; addOpen = false; $('zaText').value = ''; $('zaTimes').value = ''; }
        await set('azkarMine', mine().filter(a => a.id !== id)); drawAzkar(); return;
      }
      const c = e.target.closest('[data-z]'); if (!c) return;
      const i = +c.dataset.z, l = log();
      if (shownPart === 'c') { const a = mine()[i]; if (!a) return; const now = leftOf('c')[i]; if (!(now > 0)) return; l.c[a.id] = now - 1; }
      else { if (!(l[shownPart][i] > 0)) return; l[shownPart][i] -= 1; }
      saveLog();
      const v = leftOf(shownPart)[i], pill = c.querySelector('.zpill');
      if (v === 0) { c.classList.add('done'); pill.textContent = '✓'; Motion.pop(pill); paintCount(doneOf(shownPart), items(shownPart).length); }
      else pill.textContent = v;
    };
    // .159 + ADD: his own dhikr (text + how many times), added at the end of CUSTOM
    $('zaOpen').onclick = () => { addOpen = true; drawAzkar(); $('zaText').focus(); };
    $('zaForm').onsubmit = async e => {
      e.preventDefault(); const x = $('zaText').value.trim(), n = Math.max(1, Math.min(9999, Math.round(Number($('zaTimes').value) || 1)));
      if (!x) { toast('Write the dhikr first'); return; }
      document.activeElement.blur();
      if (editId) {                                              // .163 save the edit: the text changes, today's count keeps its progress (moves by the change in times, never above the new count)
        const arr = mine().map(a => ({ ...a })), a = arr.find(z => z.id === editId);
        if (a) { const l = log(), was = Number.isFinite(l.c[a.id]) ? l.c[a.id] : a.n; l.c[a.id] = Math.max(0, Math.min(n, was + (n - a.n))); a.x = x; a.n = n; saveLog(); await set('azkarMine', arr); }
        editId = null; $('zaText').value = ''; $('zaTimes').value = ''; addOpen = false; drawAzkar(); toast('Saved'); return;
      }
      await set('azkarMine', [...mine(), { id: 'z' + Date.now().toString(36), x, n }]);
      $('zaText').value = ''; $('zaTimes').value = ''; addOpen = false; drawAzkar(); toast('Added');
    };
    $('zaCancel').onclick = () => { editId = null; $('zaText').value = ''; $('zaTimes').value = ''; addOpen = false; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); drawAzkar(); };
  }

  // ---- the tasabih list (sheet #tasbihSheet): pick the one the counter shows, add your own, delete ----
  function drawList() {
    const cur = pick().id, rows = [FREE, ...list()];
    $('tsList').innerHTML = rows.map(x => `<div class="tsrow${x.id === cur ? ' on' : ''}"><button type="button" class="tspick" data-ts="${esc(x.id)}"><span class="tstext" dir="auto">${esc(x.text)}</span><span class="tstarget">${x.target}</span></button>`
      + (x.id === 'free' ? '<span class="tsbinph"></span>' : `<button type="button" class="tsbin" data-tsdel="${esc(x.id)}" aria-label="Delete">${ICON.bin}</button>`) + '</div>').join('');
  }
  function openList() { drawList(); $('tsText').value = ''; $('tsTarget').value = '100'; $('tasbihSheet').hidden = false; }
  function closeList() { $('tasbihSheet').hidden = true; if (typeof renderHome === 'function') renderHome(); }
  if (document.getElementById('tasbihSheet')) {
    $('tsDone').onclick = closeList;
    $('tasbihSheet').addEventListener('click', e => { if (e.target === $('tasbihSheet')) closeList(); });
    $('tsList').onclick = async e => {
      const del = e.target.closest('[data-tsdel]');
      if (del) { if (!(await ask({ title: 'Delete this dhikr?', ok: 'DELETE', danger: true }))) return;
        const id = del.dataset.tsdel; await set('tasbihList', list().filter(x => x.id !== id)); if (S.settings.tasbihPick === id) await set('tasbihPick', 'free'); drawList(); return; }
      const p = e.target.closest('[data-ts]'); if (p) { await set('tasbihPick', p.dataset.ts); drawList(); savedFlash('tsSaved'); }
    };
    // swipe RIGHT on the sheet closes it (it follows the finger; past 40 % of the width or a quick flick = close, else it springs back)
    (() => {
      const card = $('tsCard'); let st = null;
      card.addEventListener('touchstart', e => {
        if (e.touches.length !== 1 || e.target.closest('input,textarea,select') || document.activeElement.matches('input')) return;
        const t = e.touches[0]; st = { x: t.clientX, y: t.clientY, t: e.timeStamp, dx: 0, lock: null };
      }, { passive: true });
      card.addEventListener('touchmove', e => {
        if (!st) return; const t = e.touches[0], dx = t.clientX - st.x, dy = t.clientY - st.y;
        if (st.lock === null) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; st.lock = dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.2; if (st.lock) card.classList.add('dragging'); }
        if (!st.lock) { st = null; return; }
        if (e.cancelable) e.preventDefault();
        st.dx = Math.max(0, dx); card.style.transform = `translate3d(${st.dx}px,0,0)`; card.style.opacity = String(1 - Math.min(.6, st.dx / innerWidth));
      }, { passive: false });
      const end = e => {
        if (!st) return; const s2 = st; st = null; if (!s2.lock) return;
        card.classList.remove('dragging'); card.style.transition = 'transform .25s cubic-bezier(.32,.72,0,1),opacity .25s ease';
        const v = s2.dx / Math.max(1, e.timeStamp - s2.t), go = e.type === 'touchend' && (s2.dx > innerWidth * 0.4 || (s2.dx > innerWidth * 0.2 && v > 0.3));
        if (go) { card.style.transform = 'translate3d(100%,0,0)'; card.style.opacity = '0'; setTimeout(() => { closeList(); card.style.transition = card.style.transform = card.style.opacity = ''; }, 240); }
        else { card.style.transform = ''; card.style.opacity = ''; setTimeout(() => { card.style.transition = ''; }, 260); }
      };
      card.addEventListener('touchend', end, { passive: true }); card.addEventListener('touchcancel', end, { passive: true });
    })();
    $('tsForm').onsubmit = async e => {
      e.preventDefault(); const text = $('tsText').value.trim(), target = Math.max(1, Math.min(9999, Math.round(Number($('tsTarget').value) || 100)));
      if (!text) { toast('Write the dhikr first'); return; }
      const item = { id: 'u' + Date.now().toString(36), text, target };
      document.activeElement.blur();
      await set('tasbihList', [...list(), item]); await set('tasbihPick', item.id); $('tsText').value = ''; drawList(); savedFlash('tsSaved');
    };
  }
  return { tileHtml, peek, click, flush };
})();
