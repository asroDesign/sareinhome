/**
 * Provinces and capital cities of Iran (31 provinces).
 * Each province maps to its capital city plus a few major cities where applicable.
 * Coordinates are approximate (city center) — used for random property lat/lng seeding.
 */

export type ProvinceSeed = {
  slug: string;
  name: string;
  cities: Array<{ slug: string; name: string; lat: number; lng: number }>;
};

export const IRAN_PROVINCES: ProvinceSeed[] = [
  { slug: "tehran", name: "تهران", cities: [
    { slug: "tehran-city", name: "تهران", lat: 35.6892, lng: 51.389 },
    { slug: "karaj", name: "کرج", lat: 35.8327, lng: 50.9915 },
    { slug: "pardis", name: "پردیس", lat: 35.7362, lng: 51.7683 },
    { slug: "eslamshahr", name: "اسلامشهر", lat: 35.5522, lng: 51.235 },
  ]},
  { slug: "alborz", name: "البرز", cities: [
    { slug: "karaj-alborz", name: "کرج (البرز)", lat: 35.832, lng: 50.9915 },
  ]},
  { slug: "esfahan", name: "اصفهان", cities: [
    { slug: "esfahan-city", name: "اصفهان", lat: 32.6546, lng: 51.668 },
    { slug: "kashan", name: "کاشان", lat: 33.986, lng: 51.435 },
    { slug: "najafabad", name: "نجف‌آباد", lat: 32.6339, lng: 51.3665 },
  ]},
  { slug: "khorasan-razavi", name: "خراسان رضوی", cities: [
    { slug: "mashhad", name: "مشهد", lat: 36.2605, lng: 59.6168 },
    { slug: "neyshabur", name: "نیشابور", lat: 36.213, lng: 58.7959 },
    { slug: "sabzevar", name: "سبزوار", lat: 36.2126, lng: 57.6819 },
  ]},
  { slug: "fars", name: "فارس", cities: [
    { slug: "shiraz", name: "شیراز", lat: 29.5918, lng: 52.5837 },
    { slug: "marvdasht", name: "مرودشت", lat: 29.8742, lng: 52.802 },
  ]},
  { slug: "azarbaijan-e-sharghi", name: "آذربایجان شرقی", cities: [
    { slug: "tabriz", name: "تبریز", lat: 38.0803, lng: 46.2919 },
    { slug: "maragheh", name: "مراغه", lat: 37.3906, lng: 46.2384 },
  ]},
  { slug: "azarbaijan-e-gharbi", name: "آذربایجان غربی", cities: [
    { slug: "orumiyeh", name: "ارومیه", lat: 37.5527, lng: 45.076 },
    { slug: "khoy", name: "خوی", lat: 38.5503, lng: 44.9521 },
  ]},
  { slug: "ardabil", name: "اردبیل", cities: [
    { slug: "ardabil-city", name: "اردبیل", lat: 38.2498, lng: 48.2933 },
    { slug: "sarein", name: "سرعین", lat: 38.147, lng: 48.0693 },
  ]},
  { slug: "bushehr", name: "بوشهر", cities: [
    { slug: "bushehr-city", name: "بوشهر", lat: 28.9234, lng: 50.8203 },
    { slug: "kish-town", name: "بندر کنگان", lat: 27.837, lng: 52.062 },
  ]},
  { slug: "chaharmahal", name: "چهارمحال و بختیاری", cities: [
    { slug: "shahrekord", name: "شهرکرد", lat: 32.3256, lng: 50.8644 },
  ]},
  { slug: "gilan", name: "گیلان", cities: [
    { slug: "rasht", name: "رشت", lat: 37.2809, lng: 49.5832 },
    { slug: "anzali", name: "بندر انزلی", lat: 37.4711, lng: 49.4623 },
    { slug: "lahijan", name: "لاهیجان", lat: 37.2, lng: 50.0037 },
  ]},
  { slug: "golestan", name: "گلستان", cities: [
    { slug: "gorgan", name: "گرگان", lat: 36.8388, lng: 54.4342 },
    { slug: "gonbad-kavus", name: "گنبد کاووس", lat: 37.2497, lng: 55.1672 },
  ]},
  { slug: "hamedan", name: "همدان", cities: [
    { slug: "hamedan-city", name: "همدان", lat: 34.7982, lng: 48.5147 },
    { slug: "malayer", name: "ملایر", lat: 34.298, lng: 48.8237 },
  ]},
  { slug: "hormozgan", name: "هرمزگان", cities: [
    { slug: "bandar-abbas", name: "بندرعباس", lat: 27.1832, lng: 56.2666 },
    { slug: "kish", name: "کیش", lat: 26.5581, lng: 53.9822 },
    { slug: "qeshm", name: "قشم", lat: 26.9581, lng: 56.2717 },
  ]},
  { slug: "ilam", name: "ایلام", cities: [
    { slug: "ilam-city", name: "ایلام", lat: 33.6374, lng: 46.4227 },
  ]},
  { slug: "kerman", name: "کرمان", cities: [
    { slug: "kerman-city", name: "کرمان", lat: 30.2839, lng: 57.0834 },
    { slug: "rafsanjan", name: "رفسنجان", lat: 30.4067, lng: 55.9939 },
  ]},
  { slug: "kermanshah", name: "کرمانشاه", cities: [
    { slug: "kermanshah-city", name: "کرمانشاه", lat: 34.3277, lng: 47.0778 },
    { slug: "eslamabad", name: "اسلام‌آباد غرب", lat: 34.108, lng: 46.5275 },
  ]},
  { slug: "khorasan-shomali", name: "خراسان شمالی", cities: [
    { slug: "bojnurd", name: "بجنورد", lat: 37.4747, lng: 57.329 },
  ]},
  { slug: "khorasan-jonubi", name: "خراسان جنوبی", cities: [
    { slug: "birjand", name: "بیرجند", lat: 32.8649, lng: 59.2262 },
  ]},
  { slug: "khuzestan", name: "خوزستان", cities: [
    { slug: "ahvaz", name: "اهواز", lat: 31.3183, lng: 48.6706 },
    { slug: "abadan", name: "آبادان", lat: 30.3392, lng: 48.3043 },
    { slug: "dezful", name: "دزفول", lat: 32.3831, lng: 48.4055 },
  ]},
  { slug: "kohgiluyeh", name: "کهگیلویه و بویراحمد", cities: [
    { slug: "yasuj", name: "یاسوج", lat: 30.6682, lng: 51.588 },
  ]},
  { slug: "kordestan", name: "کردستان", cities: [
    { slug: "sanandaj", name: "سنندج", lat: 35.3115, lng: 46.9948 },
    { slug: "marivan", name: "مریوان", lat: 35.5187, lng: 46.181 },
  ]},
  { slug: "lorestan", name: "لرستان", cities: [
    { slug: "khorramabad", name: "خرم‌آباد", lat: 33.4878, lng: 48.3558 },
    { slug: "borujerd", name: "بروجرد", lat: 33.8969, lng: 48.7534 },
  ]},
  { slug: "markazi", name: "مرکزی", cities: [
    { slug: "arak", name: "اراک", lat: 34.0954, lng: 49.7013 },
  ]},
  { slug: "mazandaran", name: "مازندران", cities: [
    { slug: "sari", name: "ساری", lat: 36.5633, lng: 53.0601 },
    { slug: "ramsar", name: "رامسر", lat: 36.9052, lng: 50.6584 },
    { slug: "chalus", name: "چالوس", lat: 36.6558, lng: 51.4278 },
    { slug: "babolsar", name: "بابلسر", lat: 36.7025, lng: 52.658 },
    { slug: "mahmoudabad", name: "محمودآباد", lat: 36.6274, lng: 52.2597 },
  ]},
  { slug: "qazvin", name: "قزوین", cities: [
    { slug: "qazvin-city", name: "قزوین", lat: 36.269, lng: 50.0041 },
  ]},
  { slug: "qom", name: "قم", cities: [
    { slug: "qom-city", name: "قم", lat: 34.6416, lng: 50.8746 },
  ]},
  { slug: "semnan", name: "سمنان", cities: [
    { slug: "semnan-city", name: "سمنان", lat: 35.5769, lng: 53.393 },
    { slug: "shahrud", name: "شاهرود", lat: 36.4181, lng: 54.9762 },
  ]},
  { slug: "sistan", name: "سیستان و بلوچستان", cities: [
    { slug: "zahedan", name: "زاهدان", lat: 29.4963, lng: 60.8629 },
    { slug: "chabahar", name: "چابهار", lat: 25.2919, lng: 60.6431 },
  ]},
  { slug: "yazd", name: "یزد", cities: [
    { slug: "yazd-city", name: "یزد", lat: 31.8974, lng: 54.3569 },
  ]},
  { slug: "zanjan", name: "زنجان", cities: [
    { slug: "zanjan-city", name: "زنجان", lat: 36.6736, lng: 48.4787 },
  ]},
];

/**
 * A small list of neighborhoods for major cities (used to give the seed real depth).
 * Other cities will get a synthetic "مرکز شهر" neighborhood.
 */
export const CITY_NEIGHBORHOODS: Record<string, string[]> = {
  "tehran-city": [
    "ولنجک", "زعفرانیه", "الهیه", "پاسداران", "نیاوران", "سعادت‌آباد", "ونک", "پونک",
    "شهرک غرب", "میرداماد", "قیطریه", "دربند", "جردن", "تجریش", "اقدسیه",
  ],
  "karaj": ["مهرشهر", "گوهردشت", "عظیمیه", "جهانشهر"],
  "esfahan-city": ["مرداویج", "چهارباغ", "ناژوان", "خوراسگان"],
  "mashhad": ["احمدآباد", "سجاد", "الهیه", "هاشمیه", "ملک‌آباد"],
  "shiraz": ["معالی‌آباد", "قصرالدشت", "چمران", "زرگری"],
  "tabriz": ["ولیعصر", "الهیه", "بارنج", "زعفرانیه"],
  "ramsar": ["خط دریا", "جنگل چالدره", "کتالم"],
  "kish": ["مرجان", "صدف", "شهرک بازرگانان"],
  "qeshm": ["درگهان", "سوزا"],
  "rasht": ["گلسار", "بلوار انزلی", "معلم"],
  "yazd-city": ["صفاییه", "آزادشهر", "امام‌شهر"],
  "kerman-city": ["شهرک باهنر", "آزادگان"],
  "ahvaz": ["کیانپارس", "کوروش", "زیتون کارمندی"],
  "orumiyeh": ["ولیعصر", "دانشکده"],
  "hamedan-city": ["بلوار مدنی", "خیابان اکباتان"],
  "qom-city": ["پردیسان", "شهرک قدس"],
  "sanandaj": ["فرح‌آباد", "چهارباغ"],
  "ardabil-city": ["شهرک کارشناسان", "میدان جهاد"],
  "sari": ["بلوار خزر", "میدان معلم"],
  "gorgan": ["ناهارخوران", "گرگان‌پارس"],
  "bandar-abbas": ["گلشهر", "چهارصد دستگاه"],
  "bushehr-city": ["ریشهر", "بهمنی"],
  "kermanshah-city": ["الهیه", "شهرک متخصصین"],
  "arak": ["شهرک قدس", "خیابان امام"],
  "chalus": ["نمک‌آبرود", "مرکز شهر"],
  "babolsar": ["بلوار دانشگاه", "خزر شهر"],
  "anzali": ["غازیان", "شهرک بهشتی"],
  "lahijan": ["دیلمان", "بازار قدیم"],
};
