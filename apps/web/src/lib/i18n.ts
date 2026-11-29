import { PhotoReviewItem } from "@/types/lokafy";

export type Locale = "uz" | "en" | "ru";

export const LOCALE_OPTIONS: Array<{
  code: Locale;
  shortLabel: string;
  nativeLabel: string;
}> = [
  { code: "uz", shortLabel: "UZ", nativeLabel: "Oʻzbekcha" },
  { code: "en", shortLabel: "EN", nativeLabel: "English" },
  { code: "ru", shortLabel: "RU", nativeLabel: "Русский" },
];

export const TRANSLATIONS = {
  uz: {
    nav: {
      bookTour: "Sayr buyurtma qilish",
      pricing: "Narxlar",
      cities: "Shaharlar",
      reviews: "Sharhlar",
      lokafyers: "Mezbonlar",
      signIn: "Kirish",
      signUp: "Roʻyxatdan oʻtish",
      asTraveler: "Sayyoh sifatida",
      becomeLokafyer: "Mezbon boʻlish",
      dashboardPrefix: "Kabinet",
      myToursPrefix: "Sayrlarim",
      notifications: "Bildirishnomalar",
      allLink: "Barchasi",
      noNotifications: "Hozircha yangi xabarlar yoʻq",
      signOut: "CHIQISH",
      menuLabel: "Menyu",
      mobilePricing: "Narxlar",
      mobileCities: "Shaharlar",
      mobileReviews: "Sharhlar",
      mobileLokafyers: "Mezbonlar",
      mobileSignIn: "Kirish",
      mobileRegisterGuest: "Roʻyxatdan oʻtish (Sayyoh)",
      mobileBecomeHost: "Mezbon boʻlish",
      mobileSignOut: "Chiqish",
      languageLabel: "Til",
    },
    footer: {
      tagline:
        "Oʻzbekiston shaharlarini xuddi shu yerda yashovchi yaqin doʻstingiz bilan aylangandek kashf eting. Yodlangan matnlarsiz, samimiy va sizning qiziqishlaringiz asosida.",
      citiesHeading: "Shaharlar",
      companyHeading: "Kompaniya va Hamkorlik",
      becomeLokafyer: "Mezbon boʻlish",
      pricing: "Narxlar",
      reviews: "Sharhlar",
      howItWorks: "Qanday ishlaydi",
      weAcceptHeading: "Toʻlov usullari",
      escrowNote: "Xavfsiz Escrow himoyasi orqali",
      allCities: "Barcha shaharlar",
      languageHeading: "Til",
    },
    common: {
      all: "Barchasi",
      uzbekistan: "Oʻzbekiston",
      hourUnit: "soat",
      personUnit: "kishi",
      perHour: "/ soat",
      choose: "Tanlash",
      moreDetails: "Batafsil",
      languagesLabel: "Tillar",
      interestsLabel: "Qiziqishlar",
      loading: "Yuklanmoqda...",
      verified: "Tasdiqlangan mezbon",
      selfEmployed: "Oʻzini oʻzi band qilgan",
      close: "Yopish",
    },
    hero: {
      imgAlt: "Oʻzbekiston shaharlari boʻylab shaxsiy sayr",
      title: "Shahardagi vaqtingizni unutilmas oʻtkazing",
      subtitle:
        "Jadvalingiz va qiziqishlaringizga moslashtirilgan, mahalliy aholi bilan shaxsiy sayrlar",
      searchPlaceholder: "Qaysi shaharga bormoqchisiz?",
      searchAria: "Shahar tanlash",
      cta: "Sayr buyurtma qilish",
    },
    home: {
      title: "Shaharni unda yashaydigan odam bilan koʻring",
      lead: "Mahalliy mezbon sizni oʻz shahri boʻylab, siz tanlagan vaqtda va qiziqishlaringizga qarab sayr qildiradi.",
      cityLegend: "Qaysi shahar?",
      find: "Mezbon soʻrash",
      welcome: "Marhamat, ichkariga.",
      welcomeNote: "Shohi Zinda, Samarqand",
      orWord: "yoki",
      waysHeading: "Ichkariga ikki qadam",
      wayDirectTitle: "Mezbonlar bilan tanishing",
      wayDirectBody:
        "Profillarni koʻring: qaysi tillarda gapiradi, nimani yaxshi koʻradi, reytingi qanday. Soʻrov yuborganingizda shu odamlar ariza beradi.",
      wayDirectLink: "Mezbonlarni koʻrish",
      wayOpenTitle: "Shaharni ayting, mezbonlar oʻzi keladi",
      wayOpenBody:
        "Shahar, til va nima qilmoqchi ekaningizni yozing. Shu shahar mezbonlariga xabar boradi, vaqti toʻgʻri kelganlar ariza beradi. Profilini oʻqib, yoqqanini tanlaysiz.",
      wayOpenLink: "Soʻrov yuborish",
      peopleHeading: "Darvoza ortidagi odamlar",
      lanesHeading: "Shaharlar",
      lanesLink: "Hammasi",
      hostHeading: "Darvozangizni oching",
      hostBody:
        "Shahringizni sayyohlarga oʻzingiz bilgandek koʻrsating va boʻsh vaqtingizda daromad qiling.",
      perHourShort: "soat",
      manifesto:
        "Biz sizni gid bilan emas, shu shaharda yashaydigan odam bilan tanishtiramiz. U sizni oʻzi yuradigan koʻchalardan, oʻzi choy ichadigan joylarga olib boradi.",
      guestbookHeading: "Mehmonlar daftari",
      heroWord: "Sayr",
      heroLead:
        "Shaharni unda yashaydigan odam bilan koʻring. Siz tanlagan vaqtda, qiziqishlaringizga qarab.",
      statementA: "Shaharni gid emas,",
      statementB: "qoʻshni koʻrsatadi.",
      statCities: "shahar va hudud",
      statHosts: "mezbon",
      statLangs: "til",
      howHeading: "Bu qanday ishlaydi",
      howSteps: [
        { title: "Shahar va istakni yozing", body: "Qaysi shaharga borishingiz, qaysi tilda gaplashishingiz va nima qilmoqchi ekaningizni yozing." },
        { title: "Mezbonlar ariza beradi", body: "Shu shahar mezbonlariga xabar boradi. Vaqti to'g'ri kelganlari sizga mezbonlik qilishni taklif qiladi." },
        { title: "Yoqqanini tanlang", body: "Profillari, tillari va reytingini ko'rib, bittasini tanlaysiz. Shunda kontaktlar ochiladi." },
        { title: "Sayr qiling", body: "Kelishilgan joyda uchrashasiz. Pul mezbonni tanlaganingizda yechiladi, mezbon esa uni tur tugagach oladi." },
      ],
      wayDirectTag: "Tanishuv",
      wayOpenTag: "Ochiq soʻrov",
      peopleA: "Mahalliy",
      peopleB: "odamlar",
      lanesA: "Qaysi",
      lanesB: "shahar?",
      hostA: "Shahringizni",
      hostB: "oʻzingiz koʻrsating.",
    },
    howItWorks: {
      heading: "Qanday ishlaydi",
      step1Title: "Soʻrov yuboring",
      step1Body:
        "Oʻzbekistonning istalgan shahri uchun bron soʻrovini yuboring: barcha mos mezbonlarga xabar boradi yoki oʻzingizga yoqqanini bevosita tanlaysiz.",
      step2Title: "Biz siz bilan bogʻlanamiz",
      step2Body:
        "Birinchi boʻlib qabul qilgan mahalliy mezbon bilan ichki chat ochiladi. Sayohat hamrohlaringiz va qiziqishlaringizga mos ideal sayrni kelishib olasiz.",
      step3Title: "Shahringizni oʻzingizdek koʻring",
      step3Body:
        "Mezbon sizga shaharning mashhur va yashirin goʻshalarini koʻrsatadi, jamoat transporti hamda mahalliy taomlar boʻyicha samimiy tavsiyalar beradi.",
    },
    featuredCities: {
      heading: "Mashhur shaharlar",
      subheading:
        "Oʻzbekiston shaharlari bilan mahalliy doʻstingiz hamrohligida tanishing",
      viewAll: "Barcha shaharlarni koʻrish",
    },
    reviewsSection: {
      heading: "Sayyohlar qayerlarda boʻlishdi",
      prevAria: "Oldingi sharhlar",
      nextAria: "Keyingi sharhlar",
      allReviewsLink: "Barcha sayyohlar sharhlarini oʻqish",
    },
    lokafyersSection: {
      heading: "Mezbonlar bilan tanishing",
      subtitlePrefix: "Oʻzingizga maʼqul mahalliy doʻstni shaxsan tanlang yoki",
      subtitleLink: "barcha mos mezbonlarga ochiq soʻrov yuboring",
      responseFast: "Javob",
      minsUnit: "daq",
      companionTitle: "Tezkor moslashuv (Broadcast)",
      companionDesc:
        "Barcha tasdiqlangan mezbonlarga bir vaqtning oʻzida soʻrov yuboring — boʻsh boʻlgan eng munosib mahalliy doʻst birinchi boʻlib javob beradi.",
      companionBtn: "Ochiq soʻrov yuborish",
      modalLanguages: "Biladigan tillari",
      modalInterests: "Yoʻnalishlar va qiziqishlar",
      modalBioHeading: "Mezbon haqida",
      modalReviewsSuffix: "ta tasdiqlangan sayr sharhi",
      modalBookDirect: "Shu mezbonni tanlash",
      modalOrBroadcast: "Ochiq soʻrov yuborish",
      emptyTitle: "Tanlangan shahar boʻyicha bevosita host topilmadi",
      emptyBody:
        "Ushbu shahar uchun barcha mahalliy hamkorlarimizga ochiq soʻrov (Broadcast) yuborishingiz mumkin.",
    },
    stats: {
      heading: "Biz sayrlar oʻtkazdik...",
      travelersConnected: "Sayyohlar ulandi",
      citiesAndRegions: "Shaharlar va hududlar",
      lokafyers: "Mezbonlar",
      avgRating: "Oʻrtacha baho",
    },
    press: {
      heading: "Biz haqimizda yozishmoqda...",
    },
    hostCta: {
      heading: "Shahringizni dunyo sayyohlariga koʻrsatishni xohlaysizmi?",
      subheading:
        "Mezbonlar safiga qoʻshiling va boʻsh vaqtingizda qoʻshimcha daromad oling.",
      button: "Mezbon boʻlish",
    },
    pricing: {
      title: "Shaffof guruh narxlari",
      subtitle:
        "Narxlar kishi boshiga emas, sizning shaxsiy guruhingiz uchun belgilanadi. Yashirin komissiya yoki majburiy choychaqalar yoʻq.",
      durationLabel: "Sayr davomiyligi:",
      groupSizeLabel: "Guruhdagi odamlar soni:",
      baseRuleBefore: "1–4 kishi uchun bazaviy narx: $16/soat.",
      baseRuleAfter: "5+ kishi boʻlsa soatiga atigi +$3 qoʻshiladi.",
      estimateHeading: "Taxminiy guruh narxi",
      somUnit: "soʻm",
      escrowNote: "Payme, Click va Visa/Mastercard Escrow himoyasi",
      bookBtn: "Sayr buyurtma qilish",
      mostPopular: "Eng koʻp tanlanadigan",
      perGroup: "/ guruh uchun",
      orderBtn: "Buyurtma berish",
      tiers: [
        {
          title: "2 soatlik tanishuv",
          price: "$32",
          desc: "Shahar markazi bilan tez tanishib olish, metro va eng yaxshi tamaddixonalarni bilib olish uchun.",
        },
        {
          title: "3 soatlik toʻliq sayr",
          price: "$48",
          featured: true,
          desc: "Eng ommabop tanlov: tarixiy maskanlar, mahallalar va choyxonada bemalol suhbatlashish uchun yetarli vaqt.",
        },
        {
          title: "4+ soatlik chuqur sayohat",
          price: "$64+",
          desc: "Ham shahar markazi, ham Soʻqoq oʻrmoni yoki Sitorai Mohi-Xosa kabi chekka maskanlar uchun.",
        },
      ],
      faqTitle: "Koʻp beriladigan savollar",
      faqs: [
        {
          q: "Narx kishi boshiga hisoblanadimi yoki butun guruh uchunmi?",
          a: "Butun guruh uchun! 1–4 kishilik guruh uchun bazaviy soatlik narx bir xil ($15–$17/soat atrofida). Faqat 5 va undan koʻp kishilik guruhlarda soatiga +$3 qoʻshiladi.",
        },
        {
          q: "3 yoshgacha va 12 yoshgacha bolalar uchun narx qanday?",
          a: "3 yoshgacha boʻlgan bolalar bepul qoʻshiladi. 3–12 yoshdagi bolalar soni hisoblanayotganda chegirmali tartib qoʻllanadi.",
        },
        {
          q: "Payme, Click va Visa/Mastercard orqali toʻlov qilsa boʻladimi?",
          a: "Ha! Sayyohlar xalqaro Visa/Mastercard hamda mahalliy Payme va Click tizimlari orqali xavfsiz Escrow hisobiga toʻlashlari mumkin.",
        },
        {
          q: "Toʻlov qachon mezbonga oʻtkaziladi?",
          a: "Toʻlov sayr tasdiqlanganda Escrow hisobida muzlatiladi va faqat uchrashuv muvaffaqiyatli yakunlangach 80% ulush sifatida mezbon hamyoniga oʻtadi.",
        },
      ],
    },
    citiesPage: {
      title: "Barcha shaharlar",
      subtitle:
        "Oʻzbekistonning istalgan hududida mahalliy mezbon bilan shaxsiy sayrga chiqing. Roʻyxatda yoʻq shahar uchun ham bemalol ochiq soʻrov yuborishingiz mumkin.",
      otherTitle: "Boshqa shaharga bormoqchimisiz?",
      otherBody:
        "Shahar nomini koʻrsatib ochiq soʻrov qoldiring — biz tarmogʻimizdagi eng yaqin mahalliy mezbonlarni topib beramiz.",
      otherBtn: "Ochiq soʻrov yuborish",
    },
    cityDetail: {
      backToAll: "Barcha shaharlar",
      heroSubtitle: "Mahalliy aholi bilan shaxsiy, sizga moslashtirilgan sayr",
      ctaPrimary: "Sayr buyurtma qilish",
      experiencePrefix: "Mahalliy tajriba —",
      experienceBody:
        "Oʻzbekistonning boshqa shaharlaridan farqli ravishda, har bir sayr oldindan yodlangan ssenariysiz oʻtadi. Mahalliy doʻstingiz sizni oʻzi sevadigan mahallalarga olib kiradi, piyoda aylantiradi, jamoat transporti va mahalliy ovqatlanish joylari sirlarini oʻrtoqlashadi.",
      aboutPrefix: "haqida",
      everythingTitle: "Bilishingiz kerak boʻlgan hamma narsa",
      includedTitle: "Narx ichiga kiradi",
      includedItems: [
        "Shaxsiy mahalliy mezbon hamrohligi",
        "Qiziqishlaringizga mos shaxsiy marshrut",
        "Yashirin kafelar, bozor va transport maslahatlari",
        "100% moslashuvchan boshlanish vaqti va joyi",
      ],
      notIncludedTitle: "Narxga kirmaydi",
      notIncludedItems: [
        "Muzey va obidalarga kirish chiptalari",
        "Taomlar, ichimliklar va xaridlar",
        "Metro, avtobus yoki taksi xarajatlari",
      ],
      usefulTitle: "Foydali maʼlumot",
      usefulItems: [
        "Minimal sayr davomiyligi: 2 soat",
        "3 yoshgacha bolalar bepul, 3–12 yosh 50% chegirma",
        "Toʻlov Escrow tizimi bilan himoyalangan",
      ],
      highlightsSuffix: "dagi mashhur maskanlar",
      bookPlaceBtn: "Shu joyga sayr buyurtma qilish",
      lokafyersSuffix: "dagi mezbonlar",
      lokafyersSub:
        "Mahalliy hamrohni shaxsan tanlang yoki barcha mos hostlarga ochiq soʻrov yuboring",
      broadcastBtn: "Ochiq soʻrov yuborish (Broadcast)",
      emptyCityHosts:
        "Ushbu shaharda yangi mezbonlar soʻrov asosida biriktiriladi. Yuqoridagi «Ochiq soʻrov yuborish» tugmasi orqali buyurtma bering.",
      otherCitiesTitle: "Oʻzbekistonning boshqa shaharlari",
    },
    reviewsPage: {
      title: "Sayyohlarimiz eng yaxshi bahoni beradi",
      subtitle:
        "Oʻzbekiston shaharlarini mahalliy mezbonlar bilan aylangan sayyohlarning haqiqiy taassurotlari va suratlari",
      allTab: "Barchasi",
      ctaBtn: "Oʻz sayringizni buyurtma qiling",
      lokafyerPrefix: "Mezbon:",
    },
    login: {
      title: "Hisobingizga kiring",
      signInWith: "Orqali kirish",
      googleAria: "Google orqali kirish",
      facebookAria: "Facebook orqali kirish",
      orText: "Yoki",
      emailLabel: "Email manzilingiz",
      emailPlaceholder: "Emailingizni kiriting...",
      passwordLabel: "Parol",
      passwordPlaceholder: "Parolni kiriting...",
      forgotTitle: "Demo parollar: lokafy123",
      forgotLink: "Parolni unutdingizmi?",
      submitBtn: "Kirish",
      submittingBtn: "Kirilmoqda...",
      noAccount: "Hisobingiz yoʻqmi?",
      createTraveler: "Sayyoh hisobini yaratish",
      orInline: "yoki",
      becomeHost: "Mezbon boʻlish",
      hideDemo: "Demo kirish hisoblarini yopish",
      showDemo: "Demo hisoblar bilan bir bosishda kirish",
      demoGuest: "Sayyoh (Traveler)",
      demoHost: "Mezbon",
      welcomeTitle: "Xush kelibsiz!",
      welcomeBodySuffix: "sifatida tizimga kirdingiz.",
      socialSuccessTitle: "Muvaffaqiyatli",
      socialSuccessBody: "Hisobingizga kirdingiz",
      loginFailed: "Email yoki parol notoʻgʻri",
      networkError: "Tarmoq xatosi yuz berdi",
    },
    register: {
      titleGuest: "Sayyoh sifatida roʻyxatdan oʻtish",
      titleHost: "Mezbon (mahalliy doʻst) boʻlish",
      orSignInWith: "Orqali roʻyxatdan oʻtish",
      orText: "Yoki",
      tabGuest: "Sayyoh sifatida",
      tabHost: "Mezbon sifatida",
      firstName: "Ism",
      lastName: "Familiya",
      email: "Email",
      password: "Parol (kamida 6 ta belgi)",
      confirmPassword: "Parolni tasdiqlang",
      hearAboutLabel: "Biz haqimizda qayerdan eshitdingiz?",
      hearPlaceholder: "Tanlang (ixtiyoriy)",
      hearOptions: [
        "Google qidiruv",
        "Instagram / TikTok",
        "Telegram kanali",
        "Doʻstlar tavsiyasi",
        "Uzbekistan.travel / OAV",
      ],
      hostSectionTitle: "Mahalliy doʻst profili maʼlumotlari",
      cityLabel: "Shahringiz",
      hourlyRateLabel: "Soatlik narxingiz (USD)",
      taglineLabel: "Qisqa sarlavha",
      taglinePlaceholder: "Masalan: Registon, eski mahalla va samarqandcha non",
      bioLabel: "Oʻzingiz haqingizda",
      bioPlaceholder:
        "Nimalarga qiziqasiz, sayyohlar bilan qaysi joylarni aylanishni yoqtirasiz?",
      languagesLabel: "Biladigan tillaringiz",
      categoriesLabel: "Yoʻnalishlar (Kategoriyalar)",
      termsPrefix: "Men",
      termsLink: "Foydalanish shartlari va Maxfiylik siyosati",
      termsSuffix: "bilan roziman",
      submitGuest: "Roʻyxatdan oʻtish",
      submitHost: "Mezbon profilini yaratish",
      submitting: "Yaratilmoqda...",
      alreadyHave: "Allaqachon hisobingiz bormi?",
      signInLink: "Kirish",
      errMismatch: "Parollar bir-biriga mos emas",
      errTerms: "Davom etish uchun shartlarga rozilik bering",
      errGeneric: "Xatolik yuz berdi",
      successGuestTitle: "Tabriklaymiz!",
      successGuestBody: "Hisobingiz muvaffaqiyatli yaratildi.",
      successHostTitle: "Mezbon profili tayyor!",
      successHostBody:
        "Endi kabinetingizda shahringizdagi ochiq soʻrovlarni qabul qilishingiz mumkin.",
    },
    booking: {
      title: "Shaxsiy sayr buyurtma qilish",
      subtitle:
        "Oʻzbekistondagi mahalliy doʻstingiz bilan sayrni rejalashtiring. Ikkala tanlov usulidan birini tanlang.",
      variantLabel: "1. Tanlash usuli",
      broadcastBadge: "1-VARIANT · TEZKOR",
      broadcastTitle: "Ochiq soʻrov (Barcha mos mezbonlarga)",
      broadcastDesc:
        "Tanlangan shahar, til va qiziqishlarga mos barcha tasdiqlangan hostlarga bir vaqtda bildirishnoma yuboriladi. Birinchi qabul qilgan host sayrni oladi.",
      directBadge: "2-VARIANT · SHAXSIY",
      directTitle: "Aniq mezbonni tanlash",
      directDesc:
        "Profili va baholariga qarab oʻzingiz istagan mahalliy hostni bevosita tanlaysiz va shaxsiy soʻrov yuborasiz.",
      detailsLabel: "2. Sayr tafsilotlari",
      cityLabel: "Shahar",
      selectHostLabel: "Mahalliy mezbonni tanlang",
      noHostsInCity:
        "Bu shaharda hozircha toʻgʻridan-toʻgʻri tanlash uchun host yoʻq — Ochiq soʻrovdan foydalaning.",
      useBroadcastBtn: "Ochiq soʻrovga oʻtish",
      dateLabel: "Sana",
      timeLabel: "Boshlanish vaqti",
      durationLabel: "Davomiyligi",
      groupLabel: "Guruh soni",
      languageLabel: "Muloqot tili",
      categoriesLabel: "Qiziqishlar (Kategoriyalar)",
      notesLabel: "Maxsus istaklar va izoh",
      notesPlaceholder:
        "Masalan: Eski shahar, non yopish jarayoni, fotosessiya joylari qiziqtiradi...",
      travelerHeading: "3. Sayyoh maʼlumotlari",
      firstName: "Ism",
      lastName: "Familiya",
      email: "Email",
      loggedInPrefix: "Siz tizimga kirdingiz:",
      switchAccount: "Boshqa hisob",
      hostRoleWarning:
        "Siz hozir Mezbon hisobidasiz. Buyurtma berish uchun Sayyoh hisobidan kiring.",
      signOutToOrder: "Chiqish va sayyoh boʻlib buyurtma berish",
      existingAccountHint: "Hisobingiz allaqachon mavjud. Kirish sahifasiga oʻting:",
      goToLogin: "Kirish sahifasi",
      errRequiredGuest: "Iltimos, ism, familiya va emailni kiriting",
      errSelectHost: "Iltimos, hostni tanlang yoki Ochiq soʻrovga oʻting",
      errAccountExists:
        "Bu email bilan hisob mavjud. Iltimos avval tizimga kiring.",
      submitBroadcast: "Ochiq soʻrovni barcha mos hostlarga yuborish",
      submitDirect: "Tanlangan mezbonga soʻrov yuborish",
      submitting: "Yuborilmoqda...",
      summaryTitle: "Buyurtma xulosasi",
      summaryMethod: "Usul:",
      summaryBroadcastVal: "Ochiq soʻrov (Broadcast)",
      summaryDirectVal: "Shaxsiy tanlov (Direct)",
      summaryHost: "Mezbon:",
      summaryFirstResponder: "Birinchi qabul qilgan mos host",
      summaryCity: "Shahar:",
      summaryDate: "Sana:",
      summaryDuration: "Davomiylik:",
      summaryGroup: "Guruh:",
      summaryTotal: "Jami narx (Escrow):",
      summaryEscrow:
        "Host qabul qilgach, Payme / Click / Visa orqali toʻlaysiz. Uchrashuv yakunlangach 80% mablagʻ mezbonga oʻtadi.",
      toastTitleBroadcast: "Ochiq soʻrov yuborildi!",
      toastTitleDirect: "Shaxsiy soʻrov yuborildi!",
      toastBroadcastBody: "ta mos mezbonga bildirishnoma yuborildi.",
      toastDirectBody: "Tanlangan mezbonga xabar yuborildi.",
    },
    dashboard: {
      guestTitle: "Sayyoh kabineti",
      hostTitle: "Mezbon kabineti",
      guestSub: "Buyurtmalaringiz, chat va Escrow toʻlovlarini boshqaring",
      hostSub:
        "Shahringizdagi ochiq soʻrovlarni birinchi boʻlib qabul qiling va suhbatlashing",
      tabOpenFeed: "Ochiq soʻrovlar",
      tabMyTours: "Buyurtmalarim",
      newBookingBtn: "Yangi sayr buyurtma qilish",
      feedEmptyTitle: "Hozircha yangi ochiq soʻrovlar yoʻq",
      feedEmptyBody:
        "Sayyoh sizning shahringizda ochiq soʻrov yuborganda, bu yerda darhol koʻrinadi.",
      toursEmptyTitle: "Hozircha buyurtmalar yoʻq",
      toursEmptyBody: "Oʻzbekiston shaharlaridan birida ilk sayringizni rejalashtiring.",
      broadcastBadge: "Ochiq soʻrov (Race-free)",
      directBadge: "Shaxsiy soʻrov",
      netPayout: "Sof daromad:",
      totalLabel: "Jami:",
      acceptBroadcastBtn: "Qabul qilish (Birinchi boʻlib olish)",
      acceptDirectBtn: "Qabul qilish",
      rejectDirectBtn: "Rad etish",
      detailPlaceholderTitle: "Sayrni tanlang",
      detailPlaceholderBody:
        "Chat, toʻlov va tafsilotlarni koʻrish uchun chap tomondan buyurtmani bosing.",
      payBoxTitle: "Toʻlov kutilmoqda (Escrow himoyasi)",
      payBoxDesc:
        "Host tayinlandi. Mablagʻ sayr yakunlangunicha xavfsiz hisobda saqlanadi.",
      payBtnPrefix: "Hozir toʻlash",
      completeBoxTitle: "Sayr yakunlandimi?",
      completeBoxDesc:
        "Uchrashuv muvaffaqiyatli tugaganini tasdiqlang va mezbonga baho bering.",
      commentPlaceholder: "Taassurotingizni yozing...",
      completeBtn: "Sayrni yakunlash va toʻlovni chiqarish",
      chatHeading: "Ichki chat",
      chatLocked:
        "Chat host buyurtmani qabul qilgandan soʻng avtomatik ochiladi.",
      chatEmpty: "Xabarlar yoʻq — salomlashib sayr tafsilotlarini kelishib oling.",
      chatPlaceholder: "Xabar yozing...",
      sendBtn: "Yuborish",
      acceptedToastTitle: "Qabul qilindi!",
      acceptedToastBody: "Sayr sizga biriktirildi. Ichki chat ochildi.",
      rejectedToastTitle: "Soʻrov rad etildi",
      rejectedToastBody: "Sayyohga xabar yuborildi.",
      paidToastTitle: "Escrow toʻlovi qabul qilindi",
      paidToastBody: "Sayr tasdiqlandi!",
      completedToastTitle: "Sayr yakunlandi!",
      completedToastBody: "Bahoingiz uchun rahmat, mablagʻ hostga oʻtkazildi.",
      status: {
        OPEN: "Mezbon qidirilmoqda",
        PENDING_HOST: "Javob kutilmoqda",
        ASSIGNED: "Qabul qilindi · Toʻlov kutilmoqda",
        CONFIRMED: "Tasdiqlangan (Escrow)",
        COMPLETED: "Yakunlangan",
        CANCELLED: "Bekor qilingan",
      },
      escrow: {
        HELD_ESCROW: "Escrowda saqlanmoqda",
        RELEASED: "Hostga oʻtkazildi",
        UNPAID: "Toʻlanmagan",
      },
    },
  },
  en: {
    nav: {
      bookTour: "Book a tour",
      pricing: "Pricing",
      cities: "Cities",
      reviews: "Reviews",
      lokafyers: "Hosts",
      signIn: "Sign in",
      signUp: "Sign up",
      asTraveler: "As a traveler",
      becomeLokafyer: "Become a host",
      dashboardPrefix: "Dashboard",
      myToursPrefix: "My Tours",
      notifications: "Notifications",
      allLink: "View all",
      noNotifications: "No notifications yet",
      signOut: "SIGN OUT",
      menuLabel: "Menu",
      mobilePricing: "Pricing",
      mobileCities: "Cities",
      mobileReviews: "Reviews",
      mobileLokafyers: "Hosts",
      mobileSignIn: "Sign in",
      mobileRegisterGuest: "Sign up (Traveler)",
      mobileBecomeHost: "Become a host",
      mobileSignOut: "Sign out",
      languageLabel: "Language",
    },
    footer: {
      tagline:
        "Discover cities across Uzbekistan like visiting a close local friend. No memorized scripts, just warm hospitality tailored to your interests.",
      citiesHeading: "Cities",
      companyHeading: "Company & Join Us",
      becomeLokafyer: "Become a host",
      pricing: "Pricing",
      reviews: "Reviews",
      howItWorks: "How it works",
      weAcceptHeading: "We accept",
      escrowNote: "Protected by Escrow",
      allCities: "All cities",
      languageHeading: "Language",
    },
    common: {
      all: "All",
      uzbekistan: "Uzbekistan",
      hourUnit: "hrs",
      personUnit: "guests",
      perHour: "/ hour",
      choose: "Select",
      moreDetails: "Details",
      languagesLabel: "Languages",
      interestsLabel: "Interests",
      loading: "Loading...",
      verified: "Verified host",
      selfEmployed: "Verified self-employed host",
      close: "Close",
    },
    hero: {
      imgAlt: "Private walking tours with locals across Uzbekistan",
      title: "Make the most of your time in the city",
      subtitle:
        "Private walking tours with locals, tailored to your schedule and interests",
      searchPlaceholder: "Where are you going?",
      searchAria: "Choose a city",
      cta: "Book a tour",
    },
    home: {
      title: "See the city with someone who lives there",
      lead: "A local host walks you through their own city, at the time you choose and around what you care about.",
      cityLegend: "Which city?",
      find: "Request a host",
      welcome: "Come on in.",
      welcomeNote: "Shah-i-Zinda, Samarkand",
      orWord: "or",
      waysHeading: "Two steps inside",
      wayDirectTitle: "Meet the hosts",
      wayDirectBody:
        "Browse profiles: the languages they speak, what they love, their rating. When you post a request, these are the people who apply.",
      wayDirectLink: "Browse hosts",
      wayOpenTitle: "Name the city, hosts come to you",
      wayOpenBody:
        "Write the city, your language and what you'd like to do. Hosts in that city are notified, those who are free apply. Read their profiles and choose the one you like.",
      wayOpenLink: "Send a request",
      peopleHeading: "The people behind the gates",
      lanesHeading: "Cities",
      lanesLink: "All cities",
      hostHeading: "Open your gate",
      hostBody:
        "Show travelers your city the way you know it, and earn in your free time.",
      perHourShort: "hr",
      manifesto:
        "We don’t pair you with a guide. We introduce you to someone who lives in the city, and they take you down the streets they walk to the places where they drink their tea.",
      guestbookHeading: "Guestbook",
      heroWord: "Walk",
      heroLead:
        "See the city with someone who lives there. At the time you choose, around what you care about.",
      statementA: "Not a guide.",
      statementB: "A neighbour shows you the city.",
      statCities: "cities and regions",
      statHosts: "hosts",
      statLangs: "languages",
      howHeading: "How it works",
      howSteps: [
        { title: "Write the city and your wish", body: "Tell us which city you're visiting, the language you speak and what you'd like to do." },
        { title: "Hosts apply", body: "Hosts in that city are notified. Those who are free offer to host you." },
        { title: "Choose the one you like", body: "Read their profiles, languages and ratings, then pick one. Contacts open right away." },
        { title: "Go for the walk", body: "Meet at the agreed spot. You pay when you choose a host; the host is paid after the tour." },
      ],
      wayDirectTag: "Get to know",
      wayOpenTag: "Open request",
      peopleA: "Local",
      peopleB: "people",
      lanesA: "Which",
      lanesB: "city?",
      hostA: "Show people",
      hostB: "your own city.",
    },
    howItWorks: {
      heading: "How it works",
      step1Title: "Request a tour",
      step1Body:
        "Submit a request for any city in Uzbekistan: all matching hosts are notified instantly, or you can handpick your favorite local host.",
      step2Title: "We connect you",
      step2Body:
        "The first matching local host to accept opens an in-app chat with you so you can plan an ideal itinerary around your group.",
      step3Title: "See the city like a local",
      step3Body:
        "Your host introduces iconic sights and hidden gems, sharing practical tips on public transit and authentic local dining.",
    },
    featuredCities: {
      heading: "Featured cities",
      subheading: "Explore Uzbekistan cities alongside a friendly local host",
      viewAll: "View all cities",
    },
    reviewsSection: {
      heading: "Where travelers have been",
      prevAria: "Previous reviews",
      nextAria: "Next reviews",
      allReviewsLink: "Read all traveler reviews",
    },
    lokafyersSection: {
      heading: "Meet our hosts",
      subtitlePrefix: "Handpick your favorite local friend directly or",
      subtitleLink: "send an open broadcast to all matching hosts",
      responseFast: "Replies",
      minsUnit: "min",
      companionTitle: "Instant Match (Broadcast)",
      companionDesc:
        "Send your request to every matching host at once — the best available local friend claims it in minutes.",
      companionBtn: "Send open request",
      modalLanguages: "Languages spoken",
      modalInterests: "Focus & Interests",
      modalBioHeading: "About this host",
      modalReviewsSuffix: "verified tour reviews",
      modalBookDirect: "Select this host",
      modalOrBroadcast: "Send broadcast instead",
      emptyTitle: "No listed direct host in this city yet",
      emptyBody:
        "Send an open Broadcast request for this destination and nearby local hosts will respond.",
    },
    stats: {
      heading: "We've done tours in...",
      travelersConnected: "Travelers connected",
      citiesAndRegions: "Cities & regions",
      lokafyers: "Hosts",
      avgRating: "Average rating",
    },
    press: {
      heading: "They're talking about us...",
    },
    hostCta: {
      heading: "Want to show visitors the real soul of your city?",
      subheading:
        "Join hosts across Uzbekistan and earn extra income on your own schedule.",
      button: "Become a host",
    },
    pricing: {
      title: "Transparent group pricing",
      subtitle:
        "Rates are set for your private group, not per person. No hidden fees or mandatory tipping.",
      durationLabel: "Tour duration:",
      groupSizeLabel: "Group size:",
      baseRuleBefore: "Base rate for 1–4 travelers: $16/hour.",
      baseRuleAfter: "Groups of 5+ add just $3/hour total.",
      estimateHeading: "Estimated group price",
      somUnit: "UZS",
      escrowNote: "Payme, Click & Visa/Mastercard Escrow protection",
      bookBtn: "Book a tour",
      mostPopular: "Most popular",
      perGroup: "/ per group",
      orderBtn: "Book now",
      tiers: [
        {
          title: "2-hour city intro",
          price: "$32",
          desc: "Perfect for getting your bearings quickly, mastering the metro, and finding the best local eateries.",
        },
        {
          title: "3-hour signature walk",
          price: "$48",
          featured: true,
          desc: "Our most popular option: plenty of time for historic quarters, backstreets, and relaxed teahouse conversation.",
        },
        {
          title: "4+ hour deep dive",
          price: "$64+",
          desc: "Ideal for combining city centers with outskirts such as Soqoq pine forest or Sitorai Mohi-Khosa palace.",
        },
      ],
      faqTitle: "Frequently asked questions",
      faqs: [
        {
          q: "Is pricing per person or per private group?",
          a: "Per group! The base hourly rate (~$15–$17/hr) covers 1 to 4 guests together. Only groups of 5 or more add a small +$3/hr supplement.",
        },
        {
          q: "How are children counted in group size?",
          a: "Children under 3 join free of charge, and children aged 3–12 receive a 50% discount.",
        },
        {
          q: "Can I pay via Payme, Click, or Visa/Mastercard?",
          a: "Yes. Both international cards (Visa/Mastercard) and local Uzbekistan wallets (Payme/Click) are supported through Escrow.",
        },
        {
          q: "When is payment released to the host?",
          a: "Your payment stays safely held in Escrow after host confirmation and is released (80% host payout) only after your walk completes.",
        },
      ],
    },
    citiesPage: {
      title: "All cities",
      subtitle:
        "Book a private walk with a friendly local across Uzbekistan. Going off the beaten path? You can request any destination with an open Broadcast.",
      otherTitle: "Visiting another town?",
      otherBody:
        "Send an open request mentioning your city — we'll notify the closest verified hosts in our network.",
      otherBtn: "Send open request",
    },
    cityDetail: {
      backToAll: "All cities",
      heroSubtitle: "Private, customizable walking tour with a local friend",
      ctaPrimary: "Book a tour",
      experiencePrefix: "Local experience —",
      experienceBody:
        "Unlike scripted group excursions, every walk adapts around your curiosity. Your local friend takes you through living neighborhoods, shares transit tips, and points out authentic kitchens.",
      aboutPrefix: "About",
      everythingTitle: "Everything you need to know",
      includedTitle: "Included",
      includedItems: [
        "Private companion walk with a local host",
        "Custom route shaped around your interests",
        "Insider cafes, bazaars, and public transit guidance",
        "100% flexible start time and meeting spot",
      ],
      notIncludedTitle: "Not included",
      notIncludedItems: [
        "Museum and monument admission tickets",
        "Meals, drinks, and personal shopping",
        "Metro, bus, or taxi fares during the walk",
      ],
      usefulTitle: "Good to know",
      usefulItems: [
        "Minimum tour duration: 2 hours",
        "Children under 3 free; ages 3–12 50% off",
        "Payments protected by Escrow until completion",
      ],
      highlightsSuffix: "highlights",
      bookPlaceBtn: "Book a walk here",
      lokafyersSuffix: "Hosts",
      lokafyersSub:
        "Select a local companion directly or send an open Broadcast to all matching hosts",
      broadcastBtn: "Open request (Broadcast)",
      emptyCityHosts:
        "New hosts in this city are matched on demand. Submit an open request above to connect quickly.",
      otherCitiesTitle: "Other cities in Uzbekistan",
    },
    reviewsPage: {
      title: "Our travelers rate us the highest",
      subtitle:
        "Real stories and moments from guests exploring Uzbekistan alongside local hosts",
      allTab: "All",
      ctaBtn: "Book your own walk",
      lokafyerPrefix: "Host:",
    },
    login: {
      title: "Sign in to your account",
      signInWith: "Sign in with",
      googleAria: "Sign in with Google",
      facebookAria: "Sign in with Facebook",
      orText: "Or",
      emailLabel: "Your email",
      emailPlaceholder: "Enter your email...",
      passwordLabel: "Password",
      passwordPlaceholder: "Enter password...",
      forgotTitle: "Demo password: lokafy123",
      forgotLink: "Forgot password?",
      submitBtn: "Sign in",
      submittingBtn: "Signing in...",
      noAccount: "Don't have an account?",
      createTraveler: "Create a traveler account",
      orInline: "or",
      becomeHost: "Become a host",
      hideDemo: "Hide demo accounts",
      showDemo: "One-click demo sign-in accounts",
      demoGuest: "Traveler",
      demoHost: "Host",
      welcomeTitle: "Welcome back!",
      welcomeBodySuffix: "signed in successfully.",
      socialSuccessTitle: "Signed in",
      socialSuccessBody: "Welcome to your account",
      loginFailed: "Incorrect email or password",
      networkError: "Network error occurred",
    },
    register: {
      titleGuest: "Sign up as a traveler",
      titleHost: "Become a host (local friend)",
      orSignInWith: "Continue with",
      orText: "Or",
      tabGuest: "Traveler",
      tabHost: "Host",
      firstName: "First name",
      lastName: "Last name",
      email: "Email",
      password: "Password (min 6 characters)",
      confirmPassword: "Confirm password",
      hearAboutLabel: "How did you hear about us?",
      hearPlaceholder: "Select (optional)",
      hearOptions: [
        "Google Search",
        "Instagram / TikTok",
        "Telegram Channel",
        "Friend Recommendation",
        "Uzbekistan.travel / Press",
      ],
      hostSectionTitle: "Local host profile details",
      cityLabel: "Your city",
      hourlyRateLabel: "Hourly rate (USD)",
      taglineLabel: "Short headline",
      taglinePlaceholder: "e.g., Registan, hidden mahallas & local tandir bread",
      bioLabel: "About yourself",
      bioPlaceholder:
        "Share your interests and the neighborhoods you love showing guests.",
      languagesLabel: "Languages you speak",
      categoriesLabel: "Interests & Themes",
      termsPrefix: "I agree to the",
      termsLink: "Terms of Service & Privacy Policy",
      termsSuffix: "",
      submitGuest: "Create traveler account",
      submitHost: "Create host profile",
      submitting: "Creating...",
      alreadyHave: "Already have an account?",
      signInLink: "Sign in",
      errMismatch: "Passwords do not match",
      errTerms: "Please accept the terms to continue",
      errGeneric: "Registration error",
      successGuestTitle: "Welcome!",
      successGuestBody: "Your traveler account is ready.",
      successHostTitle: "Host profile created!",
      successHostBody:
        "You can now accept open tour requests in your city dashboard.",
    },
    booking: {
      title: "Book a private tour",
      subtitle:
        "Plan your personalized walk across Uzbekistan. Choose either instant open broadcast or direct host selection.",
      variantLabel: "1. Matching mode",
      broadcastBadge: "OPTION 1 · FASTEST",
      broadcastTitle: "Open Broadcast (All matching hosts)",
      broadcastDesc:
        "Instant push notification goes to every verified host matching your city, language, and interests. First host to accept locks in the walk.",
      directBadge: "OPTION 2 · PERSONAL",
      directTitle: "Direct host Selection",
      directDesc:
        "Browse profiles and ratings to invite a specific local friend directly.",
      detailsLabel: "2. Tour details",
      cityLabel: "City",
      selectHostLabel: "Select a local host",
      noHostsInCity:
        "No hosts available for direct selection in this city — try Open Broadcast.",
      useBroadcastBtn: "Switch to Open Broadcast",
      dateLabel: "Date",
      timeLabel: "Start time",
      durationLabel: "Duration",
      groupLabel: "Group size",
      languageLabel: "Preferred language",
      categoriesLabel: "Interests (Categories)",
      notesLabel: "Special notes & interests",
      notesPlaceholder:
        "e.g., historic old town, street food, photo spots, slow pace...",
      travelerHeading: "3. Traveler details",
      firstName: "First name",
      lastName: "Last name",
      email: "Email",
      loggedInPrefix: "Signed in as:",
      switchAccount: "Switch account",
      hostRoleWarning:
        "You are currently signed in as a Host. Please sign in as a Traveler to place a booking.",
      signOutToOrder: "Sign out & book as traveler",
      existingAccountHint: "Account already exists. Please sign in:",
      goToLogin: "Go to Sign in",
      errRequiredGuest: "Please fill in first name, last name, and email",
      errSelectHost: "Please select a host or switch to Open Broadcast",
      errAccountExists:
        "An account with this email already exists. Please sign in first.",
      submitBroadcast: "Send open request to matching hosts",
      submitDirect: "Send personal request to selected host",
      submitting: "Submitting...",
      summaryTitle: "Booking summary",
      summaryMethod: "Mode:",
      summaryBroadcastVal: "Open Broadcast",
      summaryDirectVal: "Direct Selection",
      summaryHost: "Host:",
      summaryFirstResponder: "First matching host to accept",
      summaryCity: "City:",
      summaryDate: "Date:",
      summaryDuration: "Duration:",
      summaryGroup: "Group:",
      summaryTotal: "Total (Escrow):",
      summaryEscrow:
        "After a host accepts, complete Escrow checkout via Payme / Click / Visa. 80% is paid out after the walk finishes.",
      toastTitleBroadcast: "Broadcast sent!",
      toastTitleDirect: "Direct request sent!",
      toastBroadcastBody: "matching hosts were notified.",
      toastDirectBody: "Your chosen host was notified.",
    },
    dashboard: {
      guestTitle: "Traveler dashboard",
      hostTitle: "Host dashboard",
      guestSub: "Track bookings, in-app chat, and Escrow payments",
      hostSub:
        "Claim open requests in your city first and coordinate directly with guests",
      tabOpenFeed: "Open Requests",
      tabMyTours: "My Bookings",
      newBookingBtn: "Book a new walk",
      feedEmptyTitle: "No open requests right now",
      feedEmptyBody:
        "When a traveler broadcasts in your city, it appears here immediately.",
      toursEmptyTitle: "No bookings yet",
      toursEmptyBody: "Book your first personalized walk in any Uzbekistan city.",
      broadcastBadge: "Open Broadcast (Atomic)",
      directBadge: "Direct Request",
      netPayout: "Your payout:",
      totalLabel: "Total:",
      acceptBroadcastBtn: "Accept (Claim first)",
      acceptDirectBtn: "Accept request",
      rejectDirectBtn: "Decline",
      detailPlaceholderTitle: "Select a booking",
      detailPlaceholderBody:
        "Choose a request on the left to view chat, Escrow payment, and details.",
      payBoxTitle: "Payment pending (Escrow protection)",
      payBoxDesc:
        "Your host is assigned. Funds remain safely in Escrow until the tour completes.",
      payBtnPrefix: "Pay now",
      completeBoxTitle: "Did your walk finish?",
      completeBoxDesc:
        "Confirm completion to release funds and rate your local host.",
      commentPlaceholder: "Share your feedback...",
      completeBtn: "Complete tour & release Escrow",
      chatHeading: "In-app chat",
      chatLocked:
        "Chat opens automatically once a host accepts your request.",
      chatEmpty: "No messages yet — say hello and coordinate your meetup!",
      chatPlaceholder: "Type a message...",
      sendBtn: "Send",
      acceptedToastTitle: "Request accepted!",
      acceptedToastBody: "This tour is now assigned to you and chat is open.",
      rejectedToastTitle: "Request declined",
      rejectedToastBody: "The traveler has been notified.",
      paidToastTitle: "Escrow payment confirmed",
      paidToastBody: "Tour status is now CONFIRMED!",
      completedToastTitle: "Tour completed!",
      completedToastBody: "Thank you for rating — Escrow released to host.",
      status: {
        OPEN: "Searching for host",
        PENDING_HOST: "Awaiting host reply",
        ASSIGNED: "Accepted · Payment due",
        CONFIRMED: "Confirmed (Escrow)",
        COMPLETED: "Completed",
        CANCELLED: "Cancelled",
      },
      escrow: {
        HELD_ESCROW: "Held in Escrow",
        RELEASED: "Released to host",
        UNPAID: "Unpaid",
      },
    },
  },
  ru: {
    nav: {
      bookTour: "Заказать тур",
      pricing: "Цены",
      cities: "Города",
      reviews: "Отзывы",
      lokafyers: "Хозяева",
      signIn: "Войти",
      signUp: "Регистрация",
      asTraveler: "Как турист",
      becomeLokafyer: "Стать хозяином",
      dashboardPrefix: "Кабинет",
      myToursPrefix: "Мои туры",
      notifications: "Уведомления",
      allLink: "Все",
      noNotifications: "Пока нет новых уведомлений",
      signOut: "ВЫЙТИ",
      menuLabel: "Меню",
      mobilePricing: "Цены",
      mobileCities: "Города",
      mobileReviews: "Отзывы",
      mobileLokafyers: "Хозяева",
      mobileSignIn: "Войти",
      mobileRegisterGuest: "Регистрация (Турист)",
      mobileBecomeHost: "Стать хозяином",
      mobileSignOut: "Выйти",
      languageLabel: "Язык",
    },
    footer: {
      tagline:
        "Открывайте города Узбекистана так, будто гуляете с близким другом-местным жителем: без заученных текстов и строго по вашим интересам.",
      citiesHeading: "Города",
      companyHeading: "Компания и Сотрудничество",
      becomeLokafyer: "Стать хозяином",
      pricing: "Цены",
      reviews: "Отзывы",
      howItWorks: "Как это работает",
      weAcceptHeading: "Способы оплаты",
      escrowNote: "Под защитой Escrow",
      allCities: "Все города",
      languageHeading: "Язык",
    },
    common: {
      all: "Все",
      uzbekistan: "Узбекистан",
      hourUnit: "ч.",
      personUnit: "чел.",
      perHour: "/ час",
      choose: "Выбрать",
      moreDetails: "Подробнее",
      languagesLabel: "Языки",
      interestsLabel: "Интересы",
      loading: "Загрузка...",
      verified: "Проверенный хозяин",
      selfEmployed: "Самозанятый партнёр",
      close: "Закрыть",
    },
    hero: {
      imgAlt: "Индивидуальные прогулки с местными по Узбекистану",
      title: "Проведите время в городе незабываемо",
      subtitle:
        "Личные пешие прогулки с местными жителями по вашему расписанию и интересам",
      searchPlaceholder: "Куда вы собираетесь?",
      searchAria: "Выбор города",
      cta: "Заказать тур",
    },
    home: {
      title: "Смотрите город с тем, кто в нём живёт",
      lead: "Местный хозяин проведёт вас по своему городу в удобное вам время и с учётом ваших интересов.",
      cityLegend: "Какой город?",
      find: "Найти хозяина",
      welcome: "Проходите, гостем будете.",
      welcomeNote: "Шахи Зинда, Самарканд",
      orWord: "или",
      waysHeading: "Два шага внутрь",
      wayDirectTitle: "Познакомьтесь с хозяевами",
      wayDirectBody:
        "Смотрите профили: на каких языках говорят, что любят, какой рейтинг. Когда вы отправите запрос, откликнутся именно они.",
      wayDirectLink: "Смотреть хозяев",
      wayOpenTitle: "Назовите город, хозяева откликнутся сами",
      wayOpenBody:
        "Напишите город, язык и чем хотите заняться. Хозяева города получат уведомление, свободные откликнутся. Прочитайте профили и выберите понравившегося.",
      wayOpenLink: "Отправить запрос",
      peopleHeading: "Люди за воротами",
      lanesHeading: "Города",
      lanesLink: "Все города",
      hostHeading: "Откройте свои ворота",
      hostBody:
        "Покажите путешественникам свой город таким, каким его знаете вы, и зарабатывайте в свободное время.",
      perHourShort: "час",
      manifesto:
        "Мы знакомим вас не с гидом, а с человеком, который живёт в этом городе. Он проведёт вас по своим улицам туда, где сам пьёт чай.",
      guestbookHeading: "Книга гостей",
      heroWord: "Прогулка",
      heroLead:
        "Смотрите город с тем, кто в нём живёт. В удобное вам время, с учётом ваших интересов.",
      statementA: "Город покажет",
      statementB: "не гид, а сосед.",
      statCities: "городов и регионов",
      statHosts: "хозяев",
      statLangs: "языков",
      howHeading: "Как это работает",
      howSteps: [
        { title: "Напишите город и пожелания", body: "Укажите, в какой город едете, на каком языке говорите и чем хотите заняться." },
        { title: "Хозяева откликаются", body: "Хозяева этого города получают уведомление. Свободные предлагают вас принять." },
        { title: "Выберите понравившегося", body: "Посмотрите профили, языки и рейтинг, выберите одного. Контакты откроются сразу." },
        { title: "Гуляйте", body: "Встречаетесь в условленном месте. Оплата списывается при выборе хозяина, хозяин получает её после тура." },
      ],
      wayDirectTag: "Знакомство",
      wayOpenTag: "Открытый запрос",
      peopleA: "Местные",
      peopleB: "люди",
      lanesA: "Какой",
      lanesB: "город?",
      hostA: "Покажите",
      hostB: "свой город сами.",
    },
    howItWorks: {
      heading: "Как это работает",
      step1Title: "Отправьте заявку",
      step1Body:
        "Оставьте запрос для любого города Узбекистана: уведомление придёт всем подходящим хозяевам или выберите конкретного гида-друга сами.",
      step2Title: "Мы свяжем вас",
      step2Body:
        "Первый откликнувшийся хозяин откроет с вами внутренний чат, чтобы согласовать удобный маршрут под вашу компанию.",
      step3Title: "Увидьте город глазами местных",
      step3Body:
        "Хозяин покажет знаковые и скрытые уголки города, подскажет удобный транспорт и лучшие местные кафе.",
    },
    featuredCities: {
      heading: "Популярные города",
      subheading: "Знакомьтесь с городами Узбекистана в компании местного друга",
      viewAll: "Посмотреть все города",
    },
    reviewsSection: {
      heading: "Где уже побывали туристы",
      prevAria: "Предыдущие отзывы",
      nextAria: "Следующие отзывы",
      allReviewsLink: "Читать все отзывы путешественников",
    },
    lokafyersSection: {
      heading: "Познакомьтесь с хозяевами",
      subtitlePrefix: "Выберите понравившегося местного друга лично или",
      subtitleLink: "отправьте открытый запрос всем подходящим хозяевам",
      responseFast: "Ответ",
      minsUnit: "мин",
      companionTitle: "Быстрый подбор (Broadcast)",
      companionDesc:
        "Отправьте одну заявку всем подходящим хозяевам сразу — свободный и лучший местный друг откликнется первым.",
      companionBtn: "Открытый запрос",
      modalLanguages: "Языки общения",
      modalInterests: "Направления и интересы",
      modalBioHeading: "О хозяине",
      modalReviewsSuffix: "подтверждённых отзывов",
      modalBookDirect: "Выбрать этого хозяина",
      modalOrBroadcast: "Отправить открытый запрос",
      emptyTitle: "В этом городе пока нет доступных прямых анкет",
      emptyBody:
        "Отправьте открытый запрос (Broadcast) — ближайшие проверенные хозяева получат уведомление.",
    },
    stats: {
      heading: "Мы уже провели туры...",
      travelersConnected: "Туристов подключено",
      citiesAndRegions: "Городов и регионов",
      lokafyers: "Хозяев",
      avgRating: "Средняя оценка",
    },
    press: {
      heading: "О нас пишут...",
    },
    hostCta: {
      heading: "Хотите показывать свой город путешественникам со всего мира?",
      subheading:
        "Присоединяйтесь к хозяевам и получайте дополнительный доход в удобное время.",
      button: "Стать хозяином",
    },
    pricing: {
      title: "Прозрачные цены для группы",
      subtitle:
        "Цена фиксируется за всю вашу личную группу, а не за каждого человека. Никаких скрытых сборов или обязательных чаевых.",
      durationLabel: "Длительность прогулки:",
      groupSizeLabel: "Размер группы:",
      baseRuleBefore: "Базовый тариф для 1–4 гостей: $16/час.",
      baseRuleAfter: "Для 5+ человек доплата всего +$3/час за группу.",
      estimateHeading: "Ориентировочная стоимость группы",
      somUnit: "сум",
      escrowNote: "Защита Escrow через Payme, Click и Visa/Mastercard",
      bookBtn: "Заказать тур",
      mostPopular: "Самый популярный",
      perGroup: "/ за группу",
      orderBtn: "Оформить заявку",
      tiers: [
        {
          title: "2-часовое знакомство",
          price: "$32",
          desc: "Быстро сориентироваться в центре города, разобраться в транспорте и узнать лучшие локальные места.",
        },
        {
          title: "3-часовая полная прогулка",
          price: "$48",
          featured: true,
          desc: "Оптимальный выбор: исторические кварталы, махалли и спокойное общение в настоящей чайхане.",
        },
        {
          title: "4+ часа глубокого погружения",
          price: "$64+",
          desc: "Совместите центр города и загородные маршруты вроде леса Сукок или дворца Ситораи Мохи-Хоса.",
        },
      ],
      faqTitle: "Частые вопросы",
      faqs: [
        {
          q: "Цена указывается за человека или за всю группу?",
          a: "За всю группу! Базовая почасовая ставка (~$15–$17/час) одинакова для компании от 1 до 4 человек. Только при группе от 5 человек добавляется +$3/час.",
        },
        {
          q: "Как учитываются дети в группе?",
          a: "Дети до 3 лет участвуют бесплатно, для детей 3–12 лет действует скидка 50%.",
        },
        {
          q: "Можно ли оплатить через Payme, Click и Visa/Mastercard?",
          a: "Да, поддерживаются как международные карты Visa/Mastercard, так и локальные платёжные системы Payme и Click через Escrow.",
        },
        {
          q: "Когда деньги перечисляются хозяину?",
          a: "Оплата замораживается на Escrow-счёте после подтверждения и переводится хосту (80%) только после завершения прогулки.",
        },
      ],
    },
    citiesPage: {
      title: "Все города",
      subtitle:
        "Прогуляйтесь с местным жителем в любом регионе Узбекистана. Нужен другой город? Просто отправьте открытый запрос с названием места.",
      otherTitle: "Едете в другой город?",
      otherBody:
        "Укажите нужный город в открытом запросе — мы подберём ближайших проверенных хозяев.",
      otherBtn: "Отправить открытый запрос",
    },
    cityDetail: {
      backToAll: "Все города",
      heroSubtitle: "Личная прогулка с местным другом по вашим интересам",
      ctaPrimary: "Заказать тур",
      experiencePrefix: "Местный опыт —",
      experienceBody:
        "В отличие от шаблонных экскурсий, каждая прогулка проходит без заученного текста. Ваш локальный друг покажет живые кварталы, подскажет маршруты транспорта и настоящие местные кухни.",
      aboutPrefix: "О городе:",
      everythingTitle: "Всё, что важно знать",
      includedTitle: "Включено",
      includedItems: [
        "Личное сопровождение местного хозяина",
        "Индивидуальный маршрут под ваши интересы",
        "Советы по скрытым кафе, базарам и транспорту",
        "100% гибкое время и точка встречи",
      ],
      notIncludedTitle: "Не включено",
      notIncludedItems: [
        "Билеты в музеи и исторические комплексы",
        "Еда, напитки и личные покупки",
        "Проезд на метро, автобусе или такси",
      ],
      usefulTitle: "Полезная информация",
      usefulItems: [
        "Минимальная длительность: 2 часа",
        "Дети до 3 лет бесплатно, 3–12 лет — скидка 50%",
        "Оплата надёжно защищена системой Escrow",
      ],
      highlightsSuffix: "— главные локации",
      bookPlaceBtn: "Заказать прогулку сюда",
      lokafyersSuffix: "— хозяева",
      lokafyersSub:
        "Выберите местного друга вручную или отправьте открытый запрос всем подходящим хостам",
      broadcastBtn: "Открытый запрос (Broadcast)",
      emptyCityHosts:
        "Новые хозяева по этому городу подбираются по заявке. Нажмите кнопку открытого запроса выше.",
      otherCitiesTitle: "Другие города Узбекистана",
    },
    reviewsPage: {
      title: "Путешественники оценивают нас выше всего",
      subtitle:
        "Настоящие впечатления и фотографии туристов, гулявших по городам Узбекистана с местными хозяевами",
      allTab: "Все",
      ctaBtn: "Заказать свою прогулку",
      lokafyerPrefix: "Хозяин:",
    },
    login: {
      title: "Вход в аккаунт",
      signInWith: "Войти через",
      googleAria: "Войти через Google",
      facebookAria: "Войти через Facebook",
      orText: "Или",
      emailLabel: "Ваш email",
      emailPlaceholder: "Введите email...",
      passwordLabel: "Пароль",
      passwordPlaceholder: "Введите пароль...",
      forgotTitle: "Демо-пароль: lokafy123",
      forgotLink: "Забыли пароль?",
      submitBtn: "Войти",
      submittingBtn: "Выполняется вход...",
      noAccount: "Нет аккаунта?",
      createTraveler: "Создать аккаунт туриста",
      orInline: "или",
      becomeHost: "Стать хозяином",
      hideDemo: "Скрыть демо-аккаунты",
      showDemo: "Быстрый вход в демо-аккаунты",
      demoGuest: "Турист (Traveler)",
      demoHost: "Хозяин",
      welcomeTitle: "Добро пожаловать!",
      welcomeBodySuffix: "— вы вошли в систему.",
      socialSuccessTitle: "Успешно",
      socialSuccessBody: "Вы вошли в аккаунт",
      loginFailed: "Неверный email или пароль",
      networkError: "Ошибка сети",
    },
    register: {
      titleGuest: "Регистрация туриста",
      titleHost: "Стать хозяином (местным другом)",
      orSignInWith: "Продолжить через",
      orText: "Или",
      tabGuest: "Как турист",
      tabHost: "Как Хозяин",
      firstName: "Имя",
      lastName: "Фамилия",
      email: "Email",
      password: "Пароль (минимум 6 символов)",
      confirmPassword: "Подтвердите пароль",
      hearAboutLabel: "Откуда вы узнали о нас?",
      hearPlaceholder: "Выберите (необязательно)",
      hearOptions: [
        "Поиск Google",
        "Instagram / TikTok",
        "Telegram-канал",
        "Рекомендация друзей",
        "Uzbekistan.travel / СМИ",
      ],
      hostSectionTitle: "Профиль местного гида-друга",
      cityLabel: "Ваш город",
      hourlyRateLabel: "Ставка в час (USD)",
      taglineLabel: "Короткий заголовок",
      taglinePlaceholder: "Напр.: Регистан, старые махалли и самаркандская лепёшка",
      bioLabel: "О себе",
      bioPlaceholder:
        "Расскажите о своих увлечениях и любимых маршрутах для прогулок с гостями.",
      languagesLabel: "Языки общения",
      categoriesLabel: "Направления (Категории)",
      termsPrefix: "Я соглашаюсь с",
      termsLink: "Условиями использования и Политикой конфиденциальности",
      termsSuffix: "",
      submitGuest: "Создать аккаунт туриста",
      submitHost: "Создать профиль хозяина",
      submitting: "Создание...",
      alreadyHave: "Уже есть аккаунт?",
      signInLink: "Войти",
      errMismatch: "Пароли не совпадают",
      errTerms: "Примите условия для продолжения",
      errGeneric: "Ошибка регистрации",
      successGuestTitle: "Поздравляем!",
      successGuestBody: "Аккаунт туриста успешно создан.",
      successHostTitle: "Профиль хозяина готов!",
      successHostBody:
        "Теперь вы можете принимать открытые заявки туристов в своём кабинете.",
    },
    booking: {
      title: "Заказать личную прогулку",
      subtitle:
        "Спланируйте прогулку по Узбекистану с местным другом. Выберите быстрый открытый запрос или конкретного хозяина.",
      variantLabel: "1. Способ подбора",
      broadcastBadge: "ВАРИАНТ 1 · БЫСТРЫЙ",
      broadcastTitle: "Открытый запрос (Всем подходящим хостам)",
      broadcastDesc:
        "Мгновенное уведомление уйдёт всем проверенным хозяевам по городу, языку и интересам. Первый откликнувшийся хост закрепит заявку.",
      directBadge: "ВАРИАНТ 2 · ЛИЧНЫЙ",
      directTitle: "Выбор конкретного хозяина",
      directDesc:
        "Выберите понравившегося местного жителя по анкете и отзывам и отправьте ему персональный запрос.",
      detailsLabel: "2. Детали прогулки",
      cityLabel: "Город",
      selectHostLabel: "Выберите местного хозяина",
      noHostsInCity:
        "В этом городе пока нет хостов для прямого выбора — переключитесь на Открытый запрос.",
      useBroadcastBtn: "Переключить на Открытый запрос",
      dateLabel: "Дата",
      timeLabel: "Время начала",
      durationLabel: "Длительность",
      groupLabel: "Размер группы",
      languageLabel: "Язык общения",
      categoriesLabel: "Интересы (Категории)",
      notesLabel: "Особые пожелания",
      notesPlaceholder:
        "Напр.: старый город, уличная еда, фотолокации, спокойный темп...",
      travelerHeading: "3. Данные туриста",
      firstName: "Имя",
      lastName: "Фамилия",
      email: "Email",
      loggedInPrefix: "Вы вошли как:",
      switchAccount: "Сменить аккаунт",
      hostRoleWarning:
        "Вы вошли как Хозяин. Для оформления заказа войдите под аккаунтом туриста.",
      signOutToOrder: "Выйти и заказать как турист",
      existingAccountHint: "Аккаунт уже существует. Пожалуйста, войдите:",
      goToLogin: "Перейти ко входу",
      errRequiredGuest: "Введите имя, фамилию и email",
      errSelectHost: "Выберите хозяина или используйте Открытый запрос",
      errAccountExists:
        "Аккаунт с этим email уже существует. Пожалуйста, войдите.",
      submitBroadcast: "Отправить открытый запрос всем подходящим",
      submitDirect: "Отправить запрос выбранному хозяину",
      submitting: "Отправка...",
      summaryTitle: "Сводка заказа",
      summaryMethod: "Способ:",
      summaryBroadcastVal: "Открытый запрос (Broadcast)",
      summaryDirectVal: "Личный выбор (Direct)",
      summaryHost: "Хозяин:",
      summaryFirstResponder: "Первый откликнувшийся хост",
      summaryCity: "Город:",
      summaryDate: "Дата:",
      summaryDuration: "Длительность:",
      summaryGroup: "Группа:",
      summaryTotal: "Итого (Escrow):",
      summaryEscrow:
        "После подтверждения хостом оплатите через Payme / Click / Visa. 80% перечисляются хозяину после прогулки.",
      toastTitleBroadcast: "Открытый запрос отправлен!",
      toastTitleDirect: "Персональный запрос отправлен!",
      toastBroadcastBody: "подходящих хозяев получили уведомление.",
      toastDirectBody: "Выбранному хозяину отправлено уведомление.",
    },
    dashboard: {
      guestTitle: "Кабинет туриста",
      hostTitle: "Кабинет хозяина",
      guestSub: "Управляйте заказами, чатом и защищёнными платежами Escrow",
      hostSub:
        "Принимайте открытые запросы в вашем городе первым и общайтесь с гостями",
      tabOpenFeed: "Открытые запросы",
      tabMyTours: "Мои заказы",
      newBookingBtn: "Заказать новую прогулку",
      feedEmptyTitle: "Открытых заявок пока нет",
      feedEmptyBody:
        "Как только турист создаст заявку в вашем городе, она сразу появится здесь.",
      toursEmptyTitle: "Заказов пока нет",
      toursEmptyBody: "Забронируйте первую прогулку по одному из городов Узбекистана.",
      broadcastBadge: "Открытый запрос (Атомарный)",
      directBadge: "Личный запрос",
      netPayout: "Ваш доход:",
      totalLabel: "Итого:",
      acceptBroadcastBtn: "Принять (Забрать первым)",
      acceptDirectBtn: "Принять",
      rejectDirectBtn: "Отклонить",
      detailPlaceholderTitle: "Выберите заявку",
      detailPlaceholderBody:
        "Нажмите на заказ слева, чтобы открыть чат, оплату Escrow и детали.",
      payBoxTitle: "Ожидается оплата (Защита Escrow)",
      payBoxDesc:
        "Хозяин назначен. Средства безопасно удерживаются на Escrow до завершения прогулки.",
      payBtnPrefix: "Оплатить сейчас",
      completeBoxTitle: "Прогулка состоялась?",
      completeBoxDesc:
        "Подтвердите завершение встречи и оставьте оценку вашему хозяину.",
      commentPlaceholder: "Напишите отзыв о прогулке...",
      completeBtn: "Завершить и перевести оплату",
      chatHeading: "Внутренний чат",
      chatLocked:
        "Чат откроется автоматически после принятия заявки хостом.",
      chatEmpty: "Сообщений пока нет — поздоровайтесь и обсудите детали встречи.",
      chatPlaceholder: "Написать сообщение...",
      sendBtn: "Отправить",
      acceptedToastTitle: "Заявка принята!",
      acceptedToastBody: "Прогулка закреплена за вами, внутренний чат открыт.",
      rejectedToastTitle: "Заявка отклонена",
      rejectedToastBody: "Турист получил уведомление.",
      paidToastTitle: "Оплата Escrow подтверждена",
      paidToastBody: "Статус заказа обновлён на Подтверждён!",
      completedToastTitle: "Прогулка завершена!",
      completedToastBody: "Спасибо за отзыв — средства переведены хозяину.",
      status: {
        OPEN: "Поиск хозяина",
        PENDING_HOST: "Ожидает ответа",
        ASSIGNED: "Принята · Ожидает оплаты",
        CONFIRMED: "Подтверждена (Escrow)",
        COMPLETED: "Завершена",
        CANCELLED: "Отменена",
      },
      escrow: {
        HELD_ESCROW: "Удерживается в Escrow",
        RELEASED: "Выплачено хосту",
        UNPAID: "Не оплачено",
      },
    },
  },
} as const;

export type TranslationDictionary = (typeof TRANSLATIONS)["uz"];

const CITY_NAME_MAP: Record<string, Record<Locale, string>> = {
  Toshkent: { uz: "Toshkent", en: "Tashkent", ru: "Ташкент" },
  Samarqand: { uz: "Samarqand", en: "Samarkand", ru: "Самарканд" },
  Buxoro: { uz: "Buxoro", en: "Bukhara", ru: "Бухара" },
  "Nukus va Moʻynoq": {
    uz: "Nukus va Moʻynoq",
    en: "Nukus & Moynaq",
    ru: "Нукус и Муйнак",
  },
  Namangan: { uz: "Namangan", en: "Namangan", ru: "Наманган" },
  "Toshkent togʻlari": {
    uz: "Toshkent togʻlari",
    en: "Tashkent Mountains",
    ru: "Горы Ташкента",
  },
};

export function localizeCityName(city: string, locale: Locale): string {
  return CITY_NAME_MAP[city]?.[locale] ?? city;
}

const REGION_MAP: Record<string, Record<Locale, string>> = {
  "Markaziy Oʻzbekiston": {
    uz: "Markaziy Oʻzbekiston",
    en: "Central Uzbekistan",
    ru: "Центральный Узбекистан",
  },
  "Ipak Yoʻli durdonasi": {
    uz: "Ipak Yoʻli durdonasi",
    en: "Silk Road Heart",
    ru: "Сердце Шёлкового пути",
  },
  "Gʻarbiy Oʻzbekiston": {
    uz: "Gʻarbiy Oʻzbekiston",
    en: "Western Uzbekistan",
    ru: "Западный Узбекистан",
  },
  "Fargʻona vodiysi": {
    uz: "Fargʻona vodiysi",
    en: "Fergana Valley",
    ru: "Ферганская долина",
  },
};

export function localizeRegionName(region: string, locale: Locale): string {
  return REGION_MAP[region]?.[locale] ?? region;
}

const CATEGORY_RU_MAP: Record<string, string> = {
  architecture: "История и архитектура",
  parks: "Природа и парки",
  museums: "Искусство и музеи",
  food: "Гастрономия и базары",
  mosques: "Святыни и мечети",
  suburb: "Загородные маршруты",
};

export function localizeCategoryName(
  cat: { slug: string; nameUz: string; nameEn: string },
  locale: Locale
): string {
  if (locale === "uz") return cat.nameUz;
  if (locale === "en") return cat.nameEn;
  return CATEGORY_RU_MAP[cat.slug] ?? cat.nameEn;
}

const CITY_CATALOG_TRANSLATIONS: Record<
  string,
  Partial<
    Record<
      Locale,
      {
        shortDesc: string;
        about: string;
        highlights: Array<{ title: string; brief: string }>;
      }
    >
  >
> = {
  toshkent: {
    en: {
      shortDesc:
        "Modernist architecture, Tashkent Metro art stations, and evening Seoul Mun promenades.",
      about:
        "Alongside a local Tashkent host, explore subterranean metro mosaics, historic Abdulkasym Madrasah artisans, quiet mahallas, and vibrant evening riverside dining.",
      highlights: [
        {
          title: "Hotel Uzbekistan",
          brief: "Monumental Soviet modernism icon facing Amir Temur Square",
        },
        {
          title: "Tashkent Metro Stations",
          brief: "Marble galleries, space murals, and chandeliers under the capital",
        },
        {
          title: "Abdulkasym Madrasah",
          brief: "19th-century courtyard preserved as an artisans craft hub",
        },
        {
          title: "Seoul Mun Waterfront",
          brief: "Evening cafes, lights, and local hangout along the Ankhor canal",
        },
      ],
    },
    ru: {
      shortDesc:
        "Архитектура модернизма, уникальные станции метро и вечерняя набережная Seoul Mun.",
      about:
        "С местным жителем Ташкента вы откроете художественные станции метро, ремесленное медресе Абдулкасыма, тихие махалли и популярную набережную Анхора.",
      highlights: [
        {
          title: "Гостиница «Узбекистан»",
          brief: "Символ советского модернизма у сквера Амира Темура",
        },
        {
          title: "Станции Ташкентского метро",
          brief: "Подземные залы с панно, майоликой и мрамором",
        },
        {
          title: "Медресе Абдулкасыма",
          brief: "Памятник XIX века и мастерские ремесленников",
        },
        {
          title: "Набережная Seoul Mun",
          brief: "Современная прогулочная зона, кафе и вечерние огни",
        },
      ],
    },
  },
  samarqand: {
    en: {
      shortDesc:
        "Registan Square, Shah-i-Zinda mausoleums, Eternal City & Silk Road crafts.",
      about:
        "Explore the turquoise domes of Samarkand beyond standard lecture scripts: neighborhood bakeries, Chorsu market, Shah-i-Zinda, and evening lights of the Eternal City.",
      highlights: [
        {
          title: "Registan Square",
          brief: "Three grand madrasahs forming the heart of Samarkand",
        },
        {
          title: "Shah-i-Zinda Ensemble",
          brief: "Sacred alley of glazed mosaic mausoleums",
        },
        {
          title: "Eternal City Complex",
          brief: "Living craft streets, concerts, and regional teahouses",
        },
        {
          title: "Gur-e-Amir Mausoleum",
          brief: "Iconic ribbed azure dome and Timurid dynasty heritage",
        },
      ],
    },
    ru: {
      shortDesc:
        "Площадь Регистан, Шахи-Зинда, «Вечный город» и живые махалли Шёлкового пути.",
      about:
        "Откройте бирюзовые купола Самарканда без сухих дат: старые пекарни в махаллях, ансамбль Шахи-Зинда, базар и огни «Вечного города».",
      highlights: [
        {
          title: "Площадь Регистан",
          brief: "Три величественных медресе — сердце Самарканда",
        },
        {
          title: "Ансамбль Шахи-Зинда",
          brief: "Аллея мавзолеев с тончайшей лазурной майоликой",
        },
        {
          title: "Комплекс «Вечный город»",
          brief: "Мастерские ремесленников, гастрономия и вечерняя атмосфера",
        },
        {
          title: "Мавзолей Гур-Эмир",
          brief: "Усыпальница Тимуридов с ребристым бирюзовым куполом",
        },
      ],
    },
  },
  buxoro: {
    en: {
      shortDesc:
        "Ark Fortress, Sitorai Mohi-Khosa summer palace, trading domes & cozy teahouses.",
      about:
        "Step into Bukhara's slow timeless rhythm with a local resident — ancient trading domes, Lyabi-Hauz courtyard tea, Shukhov tower views, and palace gardens.",
      highlights: [
        {
          title: "Ark Citadel of Bukhara",
          brief: "2,000-year royal citadel rising over the old city",
        },
        {
          title: "Shukhov Water Tower",
          brief: "Hyperboloid observation tower opposite the Ark gates",
        },
        {
          title: "Sitorai Mohi-Khosa Palace",
          brief: "Ornate summer residence of Bukhara's last Emir",
        },
      ],
    },
    ru: {
      shortDesc:
        "Крепость Арк, дворец Ситораи Мохи-Хоса, торговые купола и уютные чайханы.",
      about:
        "Почувствуйте неспешный ритм древней Бухары с местным другом: древние торговые купола, Ляби-Хауз, башня Шухова и загородная резиденция эмира.",
      highlights: [
        {
          title: "Крепость Арк",
          brief: "Древняя цитадель правителей в центре Бухары",
        },
        {
          title: "Башня Шухова",
          brief: "Ажурная гиперболоидная обзорная вышка напротив Арка",
        },
        {
          title: "Дворец Ситораи Мохи-Хоса",
          brief: "Изящная летняя резиденция последнего бухарского эмира",
        },
      ],
    },
  },
  "nukus-moynoq": {
    en: {
      shortDesc:
        "Savitsky avant-garde museum, Moynaq ship graveyard & Karakalpak spirit.",
      about:
        "One of the world's most extraordinary cultural journeys: hidden avant-garde art treasures at the Savitsky Museum paired with the haunting Moynaq ship cemetery.",
      highlights: [
        {
          title: "I.V. Savitsky Art Museum",
          brief: "Second-largest collection of Russian & Uzbek avant-garde art",
        },
        {
          title: "Moynaq Ship Graveyard",
          brief: "Surreal desert horizon honoring the Aral Sea's history",
        },
      ],
    },
    ru: {
      shortDesc:
        "Музей авангарда Савицкого, кладбище кораблей в Муйнаке и дух Каракалпакстана.",
      about:
        "Одно из самых необычных направлений мира: бесценная коллекция авангарда в музее Савицкого в Нукусе и легендарные корабли Муйнака.",
      highlights: [
        {
          title: "Музей им. И. В. Савицкого",
          brief: "Уникальное собрание мирового и центральноазиатского авангарда",
        },
        {
          title: "Кладбище кораблей в Муйнаке",
          brief: "Впечатляющий исторический памятник Аральского моря",
        },
      ],
    },
  },
  namangan: {
    en: {
      shortDesc:
        "City of Flowers gardens, Valley of Legends & genuine Fergana Valley warmth.",
      about:
        "Explore fertile Fergana Valley culture in Namangan — lush parks, Valley of Legends, artisan streets, and authentic valley-style plov and fruit markets.",
      highlights: [
        {
          title: "Afsonalar Vodiysi Park",
          brief: "Modern green recreation park and lakeside promenades",
        },
      ],
    },
    ru: {
      shortDesc:
        "Сады города цветов, парк «Долина легенд» и гостеприимство Ферганской долины.",
      about:
        "Откройте колорит Ферганской долины в Намангане: цветущие парки, «Долина легенд», ремесленные улочки и настоящий ферганский плов.",
      highlights: [
        {
          title: "Парк «Долина легенд»",
          brief: "Современный зелёный комплекс для прогулок и отдыха",
        },
      ],
    },
  },
  "toshkent-toglari": {
    en: {
      shortDesc:
        "Soqoq pine forests, Parkent mountains & the monumental Institute of the Sun.",
      about:
        "Escape city traffic just an hour from Tashkent to breathe cool mountain air in Soqoq pine forests and visit the surreal heliocomplex perched in Parkent hills.",
      highlights: [
        {
          title: "Soqoq Mountain Forest",
          brief: "Conifer trails, spring water, and mountain picnic spots",
        },
        {
          title: "Institute of the Sun",
          brief: "Giant solar furnace & mid-century scientific landmark in Parkent",
        },
      ],
    },
    ru: {
      shortDesc:
        "Хвойный лес Сукок, горы Паркента и знаменитый Институт Солнца.",
      about:
        "Всего час от столицы — сосновый воздух горного Сукока, зелёные тропы и монументальная Большая солнечная печь в горах Паркента.",
      highlights: [
        {
          title: "Лес Сукок",
          brief: "Хвойная горная долина, родники и чистый воздух",
        },
        {
          title: "«Институт Солнца»",
          brief: "Уникальный научный гелиокомплекс в горах Паркента",
        },
      ],
    },
  },
};

export function localizeCityContent(
  city: {
    slug: string;
    name: string;
    region: string;
    shortDesc: string;
    about: string;
    highlights: Array<{ title: string; brief: string; image: string }>;
  },
  locale: Locale
) {
  const tr = CITY_CATALOG_TRANSLATIONS[city.slug]?.[locale];
  return {
    name: localizeCityName(city.name, locale),
    region: localizeRegionName(city.region, locale),
    shortDesc: tr?.shortDesc ?? city.shortDesc,
    about: tr?.about ?? city.about,
    highlights: city.highlights.map((h, i) => ({
      ...h,
      title: tr?.highlights[i]?.title ?? h.title,
      brief: tr?.highlights[i]?.brief ?? h.brief,
    })),
  };
}

const PHOTO_REVIEW_TRANSLATIONS: Record<
  string,
  Partial<Record<Locale, { date: string; quoteTitle: string; body: string }>>
> = {
  "rev-1": {
    en: {
      date: "Nov 22, 2026",
      quoteTitle: '"Sardor showed us a side of Samarkand tourists never see."',
      body: "Beyond Registan and Shah-i-Zinda, we stepped into a local family tandir bakery. No memorized lectures — just like walking with a close friend.",
    },
    ru: {
      date: "22 ноя 2026",
      quoteTitle: "«Сардор показал нам Самарканд, который не видят обычные туристы.»",
      body: "Помимо Регистана и Шахи-Зинда мы зашли в настоящую семейную пекарню тандырных лепёшек. Никаких сухих лекций — как прогулка с другом.",
    },
  },
  "rev-2": {
    en: {
      date: "Nov 19, 2026",
      quoteTitle: '"Our Tashkent metro and Seoul Mun walk felt so genuine!"',
      body: "Just 5 minutes after sending an open broadcast, Aziza replied. She shared metro mosaic stories and found the best dinner spot by the canal.",
    },
    ru: {
      date: "19 ноя 2026",
      quoteTitle: "«Прогулка по метро Ташкента и Seoul Mun была невероятно душевной!»",
      body: "Через 5 минут после открытой заявки откликнулась Азиза. Рассказала истории подземных станций и подсказала уютный ужин у канала.",
    },
  },
  "rev-3": {
    en: {
      date: "Nov 14, 2026",
      quoteTitle: '"An unforgettable day exploring Bukhara Ark & Old Town lanes."',
      body: "Madina led us up Shukhov Tower and introduced us to artisan families. Sunset tea on a quiet rooftop was the highlight of our Uzbekistan trip.",
    },
    ru: {
      date: "14 ноя 2026",
      quoteTitle: "«Незабываемый день у крепости Арк и в старых переулках Бухары.»",
      body: "Мадина поднялась с нами на башню Шухова и познакомила с мастерами. Закатный чай в тихой чайхане стал лучшим моментом поездки.",
    },
  },
  "rev-4": {
    en: {
      date: "Nov 10, 2026",
      quoteTitle: '"Experiencing Moynaq and Savitsky with a local changed everything."',
      body: "Berdaq told the living history of Karakalpakstan and the Aral Sea with such depth that every kilometer of the journey carried real meaning.",
    },
    ru: {
      date: "10 ноя 2026",
      quoteTitle: "«Муйнак и музей Савицкого глазами местного жителя — совсем другой уровень.»",
      body: "Бердак настолько живо рассказал историю Каракалпакстана и Аральского моря, что каждая остановка обрела глубокий смысл.",
    },
  },
  "rev-5": {
    en: {
      date: "Nov 05, 2026",
      quoteTitle: '"Evening walk through Eternal City and warm teahouse talks."',
      body: "Escaping tour buses, Sardor guided us through Eternal City after dusk. Samarkand's glowing lanterns and tea made the evening magical.",
    },
    ru: {
      date: "05 ноя 2026",
      quoteTitle: "«Вечерняя прогулка по «Вечному городу» и тёплая беседа в чайхане.»",
      body: "Мы отдохнули от суеты и погуляли с Сардором среди вечерних огней комплекса. Атмосфера вечернего Самарканда открылась по-новому.",
    },
  },
  "rev-6": {
    en: {
      date: "Nov 01, 2026",
      quoteTitle: '"Modernist architecture around Hotel Uzbekistan & bazaar flavors."',
      body: "Aziza brought Tashkent's modernist landmarks to life and took us tasting fresh samsa and seasonal fruit at the neighborhood market.",
    },
    ru: {
      date: "01 ноя 2026",
      quoteTitle: "«История модернизма у гостиницы «Узбекистан» и вкусы старого базара.»",
      body: "Азиза показала необычную архитектуру столицы и провела по местному рынку со свежей самсой и фруктами. Очень рекомендуем!",
    },
  },
};

export function localizePhotoReview(
  rev: PhotoReviewItem,
  locale: Locale
): PhotoReviewItem {
  const tr = PHOTO_REVIEW_TRANSLATIONS[rev.id]?.[locale];
  return {
    ...rev,
    city: localizeCityName(rev.city, locale),
    date: tr?.date ?? rev.date,
    quoteTitle: tr?.quoteTitle ?? rev.quoteTitle,
    body: tr?.body ?? rev.body,
  };
}
