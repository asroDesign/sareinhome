export const DEAL_LABELS: Record<string, string> = {
  sale: "فروش",
  rent: "اجاره",
  mortgage: "رهن کامل",
  daily: "رزرو روزانه",
  preSale: "پیش‌فروش",
};

export const FEATURE_LABELS: Record<string, string> = {
  // ─── Building services ─────────────────
  elevator: "آسانسور",
  parking: "پارکینگ",
  extraParking: "پارکینگ اضافی",
  storage: "انباری",
  balcony: "بالکن",
  terrace: "تراس",
  yard: "حیاط",
  garden: "باغچه",
  pool: "استخر",
  jacuzzi: "جکوزی",
  sauna: "سونا",
  gym: "باشگاه ورزشی",
  playRoom: "اتاق بازی",
  meetingRoom: "اتاق جلسات",
  lobbyman: "لابی‌من",
  // ─── Security ──────────────────────────
  security: "نگهبانی ۲۴ ساعته",
  cctv: "دوربین مدار بسته",
  packageDoor: "درب ضد سرقت",
  intercom: "آیفون تصویری",
  fireAlarm: "سیستم اعلام حریق",
  // ─── Interior ──────────────────────────
  masterRoom: "اتاق مستر",
  wc: "سرویس فرنگی",
  wcIranian: "سرویس ایرانی",
  kitchenIsland: "اپن آشپزخانه",
  builtInKitchen: "کابینت MDF",
  laundry: "لاندری",
  storeroom: "پستو / انبار داخلی",
  hardwoodFloor: "کف پارکت",
  ceramicFloor: "کف سرامیک",
  stoneFloor: "کف سنگ",
  furnished: "مبله",
  // ─── Systems ───────────────────────────
  gasHeating: "گرمایش پکیج / رادیاتور",
  underfloorHeating: "گرمایش از کف",
  centralHeating: "شوفاژ مرکزی",
  chiller: "چیلر",
  cooler: "کولر آبی",
  ac: "کولر گازی / اسپلیت",
  centralAc: "تهویه مرکزی",
  solarPanel: "پنل خورشیدی",
  // ─── Utilities ─────────────────────────
  wifi: "اینترنت پرسرعت",
  satellite: "ماهواره / آنتن مرکزی",
  water: "آب مستقل",
  gas: "گاز مستقل",
  electricity: "برق سه فاز",
  // ─── View ──────────────────────────────
  view: "ویو باز",
  seaView: "ویو دریا",
  mountainView: "ویو کوه",
  cityView: "ویو شهر",
  parkView: "ویو پارک",
  // ─── Commercial ────────────────────────
  showcase: "ویترین بزرگ",
  cornerShop: "دو نبش تجاری",
  loading: "بارانداز",
  officeCabin: "اتاق کار جداگانه",
  // ─── Extras ────────────────────────────
  tour: "تور مجازی ۳۶۰°",
  smartHome: "خانه هوشمند",
  petFriendly: "پذیرش حیوان خانگی",
  wheelchair: "دسترسی ویلچر",
  bbq: "باربیکیو",
};

export const FEATURE_GROUPS: Array<{ title: string; keys: string[] }> = [
  { title: "ساختمان", keys: ["elevator", "parking", "extraParking", "storage", "balcony", "terrace", "yard", "garden", "pool", "jacuzzi", "sauna", "gym", "playRoom", "meetingRoom", "lobbyman"] },
  { title: "امنیت", keys: ["security", "cctv", "packageDoor", "intercom", "fireAlarm"] },
  { title: "داخلی", keys: ["masterRoom", "wc", "wcIranian", "kitchenIsland", "builtInKitchen", "laundry", "storeroom", "hardwoodFloor", "ceramicFloor", "stoneFloor", "furnished"] },
  { title: "سیستم‌ها", keys: ["gasHeating", "underfloorHeating", "centralHeating", "chiller", "cooler", "ac", "centralAc", "solarPanel"] },
  { title: "امکانات رفاهی", keys: ["wifi", "satellite", "water", "gas", "electricity"] },
  { title: "ویو و منظره", keys: ["view", "seaView", "mountainView", "cityView", "parkView"] },
  { title: "تجاری / اداری", keys: ["showcase", "cornerShop", "loading", "officeCabin"] },
  { title: "ویژه", keys: ["tour", "smartHome", "petFriendly", "wheelchair", "bbq"] },
];

export const DOCUMENT_TYPES = ["تک برگ", "شش دانگ", "قولنامه‌ای", "وکالتی", "سرقفلی", "مشاع"];
export const DIRECTIONS = ["شمالی", "جنوبی", "شرقی", "غربی", "دو نبش"];

export const SORT_OPTIONS = [
  { key: "recent", label: "جدیدترین" },
  { key: "price_asc", label: "ارزان‌ترین" },
  { key: "price_desc", label: "گران‌ترین" },
  { key: "area_desc", label: "بزرگ‌ترین متراژ" },
  { key: "popular", label: "پربازدیدترین" },
];

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
