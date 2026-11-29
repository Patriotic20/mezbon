export interface CategoryItem {
  id: string;
  slug: string;
  nameUz: string;
  nameEn: string;
  icon: string;
}

export interface HostLanguageItem {
  id: string;
  langCode: string;
  langName: string;
  level: string;
}

export interface UserItem {
  id: string;
  role: "GUEST" | "HOST" | "ADMIN";
  firstName?: string;
  lastName?: string;
  fullName: string;
  email: string;
  country?: string | null;
  avatarUrl?: string | null;
  avatarColor: string;
  preferredLang: string;
  hostProfile?: {
    id: string;
    city: string;
    hourlyRateUsd: number;
  } | null;
}

export interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  guest: UserItem;
}

export interface HostProfileItem {
  id: string;
  userId: string;
  city: string;
  tagline: string;
  bio: string;
  hourlyRateUsd: number;
  isVerified: boolean;
  kycStatus: string;
  selfEmployed: boolean;
  ratingAvg: number;
  reviewsCount: number;
  responseMins: number;
  telegramHandle?: string | null;
  user: UserItem;
  languages: HostLanguageItem[];
  categories: { category: CategoryItem }[];
  reviews?: ReviewItem[];
}

export interface MessageItem {
  id: string;
  bookingId: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender: UserItem;
}

export interface BookingItem {
  id: string;
  guestId: string;
  hostUserId?: string | null;
  type: "BROADCAST" | "DIRECT";
  city: string;
  startDate: string;
  startTime: string;
  durationHours: number;
  groupSize: number;
  languageCode: string;
  notes?: string | null;
  totalPriceUsd: number;
  platformFeeUsd: number;
  hostPayoutUsd: number;
  status:
    | "OPEN"
    | "PENDING_HOST"
    | "ASSIGNED"
    | "CONFIRMED"
    | "COMPLETED"
    | "CANCELLED";
  paymentMethod?: string | null;
  escrowStatus: "UNPAID" | "HELD_ESCROW" | "RELEASED" | "REFUNDED";
  createdAt: string;
  guest: UserItem;
  host?: (UserItem & { hostProfile?: HostProfileItem | null }) | null;
  categories: { category: CategoryItem }[];
  messages?: MessageItem[];
  review?: { rating: number; comment: string } | null;
}

export interface NotificationItem {
  id: string;
  userId: string;
  bookingId?: string | null;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export const UZ_CITIES = [
  "Toshkent",
  "Samarqand",
  "Buxoro",
  "Nukus va Moʻynoq",
  "Namangan",
  "Toshkent togʻlari",
] as const;

export interface CityCatalogItem {
  slug: string;
  name: string;
  region: string;
  heroImage: string;
  coverImage: string;
  shortDesc: string;
  about: string;
  highlights: { title: string; brief: string; image: string }[];
}

export const CITY_CATALOG: CityCatalogItem[] = [
  {
    slug: "toshkent",
    name: "Toshkent",
    region: "Markaziy Oʻzbekiston",
    heroImage: "/images/loca/tash-hotel-uz.webp",
    coverImage: "/images/loca/city-tashkent.webp",
    shortDesc:
      "Chorsu bozori, bezatilgan metro bekatlari, sovet modernizmi va zamonaviy qirgʻoqlar.",
    about:
      "Toshkent — qadimiy Sharq ruhiyati va zamonaviy megapolis hayoti uygʻunlashgan shahar. Mahalliy mezbon bilan poytaxtning mashhur metro bekatlaridan tortib, Shayx Abulqosimxon madrasasi, Knyaz Romanov saroyi va kechki Seoul Mun qirgʻogʻigacha hech qanday shablonsiz sayr qilasiz.",
    highlights: [
      {
        title: "Toshkent metropoliteni",
        brief: "Bekatlari hayratlanarli darajada bezatilgan transport tizimi",
        image: "/images/loca/tash-metro.webp",
      },
      {
        title: "«Oʻzbekiston» mehmonxonasi",
        brief: "Oʻzbekiston poytaxtining eng taniqli modernizm meʼmoriy ramzi",
        image: "/images/loca/tash-hotel-uz.webp",
      },
      {
        title: "Seoul Mun qirgʻogʻi",
        brief: "Musiqali favvoralarga ega zamonaviy gastronomik qirgʻoq",
        image: "/images/loca/tash-seoulmun.webp",
      },
      {
        title: "Shayx Abulqosimxon madrasasi",
        brief: "Toshkentning anʼanaviy hunarmandchilik markazlaridan biri",
        image: "/images/loca/tash-abulqosim.webp",
      },
      {
        title: "Knyaz Romanov saroyi",
        brief: "Shahar markazidagi tarixiy meʼmoriy qarorgoh",
        image: "/images/loca/tash-romanov.webp",
      },
      {
        title: "Xotira va qadrlash maydoni",
        brief: "Toshkent markazidagi sokin va tantanali xiyobon",
        image: "/images/loca/tash-xotira.webp",
      },
    ],
  },
  {
    slug: "samarqand",
    name: "Samarqand",
    region: "Tarixiy Ipak Yoʻli",
    heroImage: "/images/loca/sam-registan.webp",
    coverImage: "/images/loca/city-samarkand.webp",
    shortDesc:
      "Registon maydoni, Shohizinda ansambli, Siyob bozori va qadimiy mahallalar.",
    about:
      "Samarqandga kelgan har bir sayyoh Registonni koʻradi, ammo uning haqiqiy qalbi eski mahalla nonvoyxonalari va qadimiy guzarlarda yashaydi. Mahalliy doʻstingiz bilan Goʻri Amir, Bibi-Xonim, Shohizinda va «Boqiy shahar»ni jonli hikoyalar orqali kashf eting.",
    highlights: [
      {
        title: "Registon maydoni",
        brief: "Shaharning asosiy tarixiy-meʼmoriy yuragi",
        image: "/images/loca/sam-registan.webp",
      },
      {
        title: "Shohizinda maqbaralar ansambli",
        brief: "Samarqandning eng yorqin koʻk gumbazli majmuasi",
        image: "/images/loca/sam-shohizinda.webp",
      },
      {
        title: "Goʻri Amir maqbarasi",
        brief: "Amir Temur va temuriylar sulolasining maqbarasi",
        image: "/images/loca/sam-guriamir.webp",
      },
      {
        title: "Bibi-Xonim jome masjidi",
        brief: "Markaziy Osiyodagi eng ulugʻvor qadimiy masjidlardan biri",
        image: "/images/loca/sam-bibixonim.webp",
      },
      {
        title: "«Boqiy shahar» majmuasi",
        brief: "Hunarmandlar ustaxonalari va milliy taomlarga ega majmua",
        image: "/images/loca/sam-boqiy.webp",
      },
      {
        title: "Ulugʻbek rasadxonasi",
        brief: "XV asr astronomiya ilm-fanining noyob yodgorligi",
        image: "/images/loca/sam-ulugbek.webp",
      },
    ],
  },
  {
    slug: "buxoro",
    name: "Buxoro",
    region: "Tarixiy Ipak Yoʻli",
    heroImage: "/images/loca/bukh-ark.webp",
    coverImage: "/images/loca/city-bukhara.webp",
    shortDesc:
      "Ark qalʼasi, Eski Buxoro tor koʻchalari, hunarmandlar va Shuxov minorasi.",
    about:
      "Buxoroda vaqt sekinlashgandek tuyuladi. Shaharning tor loysuvoq koʻchalarini, qadimiy Ark qalʼasi va Sitorai Mohi-Xosa qarorgohini shu yerda ulgʻaygan buxorolik doʻstingiz hamrohligida piyoda aylaning.",
    highlights: [
      {
        title: "Buxorodagi Ark qalʼasi",
        brief: "Asrlar davomida hukmdorlar qarorgohi boʻlgan ulkan qalʼa",
        image: "/images/loca/bukh-ark.webp",
      },
      {
        title: "Buxorodagi Shuxov minorasi",
        brief: "Qadimiy Buxoro markazidagi gʻayrioddiy muhandislik inshooti",
        image: "/images/loca/bukh-shuxov.webp",
      },
      {
        title: "Sitorai Mohi-Xosa qarorgohi",
        brief: "Buxoro amirining nafis bezatilgan sobiq yozgi qarorgohi",
        image: "/images/loca/bukh-sitorai.webp",
      },
    ],
  },
  {
    slug: "nukus-moynoq",
    name: "Nukus va Moʻynoq",
    region: "Gʻarbiy Oʻzbekiston",
    heroImage: "/images/loca/muynak-ships.webp",
    coverImage: "/images/loca/city-nukus.webp",
    shortDesc:
      "Savitskiy sanʼat muzeyi, Moʻynoq kemalar qabristoni va Qoraqalpogʻiston ruhi.",
    about:
      "Dunyoning eng kutilmagan madaniy manzillaridan biri: Nukusdagi betakror I. V. Savitskiy nomidagi sanʼat muzeyi va Orol dengizining tarixiy guvohi boʻlgan Moʻynoq kemalar qabristoni.",
    highlights: [
      {
        title: "I. V. Savitskiy nomidagi muzey",
        brief: "Avangard sanʼat asarlarining nodir kolleksiyasi",
        image: "/images/loca/nukus-savitskiy.webp",
      },
      {
        title: "Moʻynoqdagi kemalar qabristoni",
        brief: "Oʻzbekistonning eng taʼsirli va gʻayrioddiy maskanlaridan biri",
        image: "/images/loca/muynak-ships.webp",
      },
    ],
  },
  {
    slug: "namangan",
    name: "Namangan",
    region: "Fargʻona vodiysi",
    heroImage: "/images/loca/namangan-valley.webp",
    coverImage: "/images/loca/city-namangan.webp",
    shortDesc:
      "Gullar shahri bogʻlari, Afsonalar vodiysi va Fargʻona vodiysi mehmondoʻstligi.",
    about:
      "Fargʻona vodiysining mehmondoʻstligi va yashil bogʻlari bilan mashhur Namanganda mahalliy doʻstingiz sizga «Afsonalar vodiysi», haqiqiy vodiy palovi va hunarmandchilik guzarlarini koʻrsatadi.",
    highlights: [
      {
        title: "«Afsonalar vodiysi» bogʻi",
        brief: "Zamonaviy dam olish maskani, attraksionlar va sayr xiyobonlari",
        image: "/images/loca/namangan-valley.webp",
      },
    ],
  },
  {
    slug: "toshkent-toglari",
    name: "Toshkent togʻlari",
    region: "Markaziy Oʻzbekiston",
    heroImage: "/images/loca/tash-soqoq.webp",
    coverImage: "/images/loca/tash-soqoq.webp",
    shortDesc:
      "Soʻqoq qaragʻay oʻrmonlari, Parkent togʻlari va noyob Quyosh instituti.",
    about:
      "Poytaxt shovqinidan bir soatlik masofada joylashgan Soʻqoq oʻrmoni, toza togʻ havosi, koʻklamzor soʻqmoqlar va Parkentdagi ulkan «Quyosh instituti» bilan tanishish uchun ideal kunlik sayr.",
    highlights: [
      {
        title: "Oʻzbekistondagi Soʻqoq oʻrmoni",
        brief: "Oʻrmon va togʻ tizmalari orasidagi katta sayr zonasi",
        image: "/images/loca/tash-soqoq.webp",
      },
      {
        title: "«Quyosh instituti»",
        brief: "Parkent togʻlaridagi gʻayrioddiy ilmiy-meʼmoriy inshoot",
        image: "/images/loca/tash-quyosh.webp",
      },
    ],
  },
];

export interface PhotoReviewItem {
  id: string;
  city: string;
  date: string;
  quoteTitle: string;
  body: string;
  author: string;
  lokafyerName: string;
  rating: number;
  image: string;
}

export const PHOTO_REVIEWS: PhotoReviewItem[] = [
  {
    id: "rev-1",
    city: "Samarqand",
    date: "22 Noy, 2026",
    quoteTitle:
      "\"Sardor bizga oddiy sayyohlar koʻrmaydigan Samarqandni koʻrsatdi.\"",
    body: "Shohizinda va Registon maydonidan tashqari mahalla ichidagi tandir nonvoyxonasiga kirdik. Hech qanday yodlangan maʼruza yoʻq, xuddi yaqin doʻstimiz bilan sayr qilgandek boʻldik.",
    author: "Claire & Thomas",
    lokafyerName: "Sardor Rahimov",
    rating: 5,
    image: "/images/loca/sam-shohizinda.webp",
  },
  {
    id: "rev-2",
    city: "Toshkent",
    date: "19 Noy, 2026",
    quoteTitle:
      "\"Toshkent metrosi va Seoul Mun sayri juda samimiy oʻtdi!\"",
    body: "Ochiq soʻrov yuborganimdan 5 daqiqa oʻtib Aziza javob berdi. Metro bekatlari tarixini soʻzlab berdi va kechqurun mazali milliy taomlar joyini topib berdi.",
    author: "Marcus Lindqvist",
    lokafyerName: "Aziza Karimova",
    rating: 5,
    image: "/images/loca/tash-metro.webp",
  },
  {
    id: "rev-3",
    city: "Buxoro",
    date: "14 Noy, 2026",
    quoteTitle:
      "\"Ark qalʼasi va Eski Buxoro koʻchalarida unutilmas kun.\"",
    body: "Madina bizni Shuxov minorasi va hunarmandlar oilasiga olib bordi. Mahalliy choyxonada quyosh botishini kuzatish sayohatimizning eng zoʻr qismi boʻldi.",
    author: "Hannah Weber",
    lokafyerName: "Madina Usmonova",
    rating: 5,
    image: "/images/loca/bukh-ark.webp",
  },
  {
    id: "rev-4",
    city: "Nukus va Moʻynoq",
    date: "10 Noy, 2026",
    quoteTitle:
      "\"Moʻynoq va Savitskiy muzeyini mahalliy inson bilan his qilish boshqacha.\"",
    body: "Berdaq Qoraqalpogʻiston tarixi va Orol dengizi haqida shunday jonli hikoya qilib berdiki, har bir joyning qadri yanada chuqurroq bilindi.",
    author: "David & Elena",
    lokafyerName: "Berdaq Qurbanov",
    rating: 5,
    image: "/images/loca/muynak-ships.webp",
  },
  {
    id: "rev-5",
    city: "Samarqand",
    date: "05 Noy, 2026",
    quoteTitle:
      "\"Boqiy shahar majmuasida kechki sayr va samimiy choyxona suhbati.\"",
    body: "Shahar shovqinidan charchab, Sardor bilan Boqiy shaharni aylandik. Kechki chiroqlar ostida Samarqand ruhi yanada chiroyli ochildi.",
    author: "Kenji Sato",
    lokafyerName: "Sardor Rahimov",
    rating: 5,
    image: "/images/loca/sam-boqiy.webp",
  },
  {
    id: "rev-6",
    city: "Toshkent",
    date: "01 Noy, 2026",
    quoteTitle:
      "\"Oʻzbekiston mehmonxonasi atrofi va Amir Temur xiyoboni tarixi.\"",
    body: "Aziza bilan poytaxtning modernizm binolarini koʻrib, mahalliy bozorlarda mazali taomlardan tatib koʻrdik. Tavsiya qilaman!",
    author: "Sophie Martin",
    lokafyerName: "Aziza Karimova",
    rating: 5,
    image: "/images/loca/tash-hotel-uz.webp",
  },
];

export const SUPPORTED_LANGUAGES = [
  { code: "uz", label: "O'zbek" },
  { code: "ru", label: "Русский (Rus)" },
  { code: "en", label: "English (Ingliz)" },
  { code: "fr", label: "Français (Fransuz)" },
  { code: "de", label: "Deutsch (Nemis)" },
  { code: "zh", label: "中文 (Xitoy)" },
  { code: "ko", label: "한국어 (Koreys)" },
  { code: "ja", label: "日本語 (Yapon)" },
  { code: "es", label: "Español (Ispan)" },
];

export function formatUzDate(isoDate: string): string {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}
