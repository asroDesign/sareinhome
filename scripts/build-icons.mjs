/**
 * Builds src/components/icon-data.json — the offline icon set of the app.
 *
 * Icons come from the exact collections used by the Minimals template
 * (https://free.minimals.cc): Solar (primary), Eva (arrows / search / more)
 * and MingCute (add / close). Only the icons listed here are bundled.
 *
 * Run after adding an icon:  npm run icons
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const load = (set) => JSON.parse(readFileSync(require.resolve(`@iconify-json/${set}/icons.json`), "utf8"));
const sets = { solar: load("solar"), eva: load("eva"), mingcute: load("mingcute") };

const duo = (name) => `solar:${name}-bold-duotone`;
const bold = (name) => `solar:${name}-bold`;

/** App icon name → icon id in the Minimals icon collections. */
const MAP = {
  Activity: duo("pulse-2"), Add: "mingcute:add-line", AddSquare: bold("add-circle"),
  AlignRight: bold("align-right"), ArrowDown2: "eva:arrow-ios-downward-fill",
  ArrowLeft2: "eva:arrow-ios-back-fill", ArrowLeftRight: bold("transfer-horizontal"),
  ArrowRight2: "eva:arrow-ios-forward-fill", ArrowUp2: "eva:arrow-ios-upward-fill",
  ArrowUp: "eva:arrow-upward-fill", ArrowDown: "eva:arrow-downward-fill",
  ArrowUpLeft: "solar:arrow-left-up-linear", ArrowDownRight: "solar:arrow-right-down-linear",
  BadgeCheck: bold("verified-check"), Bath: duo("bath"), BedDouble: duo("bed"),
  Bookmark2: duo("bookmark"), Box1: duo("box"), Brodcast: duo("radio-minimalistic"),
  Building2: duo("buildings"), Buildings2: duo("buildings-2"), Calculator: duo("calculator"),
  Calendar: duo("calendar"), Calendar1: duo("calendar-mark"), Call: duo("phone-calling"),
  Car: duo("car"), Card: duo("card"), Category: duo("widget-5"),
  Category2: duo("widget-add"), Chart: duo("chart-2"), ChartSquare: duo("chart-square"),
  ClipboardText: duo("clipboard-text"), Clock: duo("clock-circle"), CloseCircle: bold("close-circle"),
  CloseSquare: "mingcute:close-line", Code: bold("code"), Compass: duo("compass"),
  Copy: bold("copy"), Crown1: duo("crown"), Dislike: bold("dislike"), Dollar: bold("dollar-minimalistic"),
  Document: duo("document"), DocumentText: duo("document-text"), DocumentText1: duo("notes"),
  Edit2: bold("pen"), Element3: duo("home-add-angle"), EmptyWallet: duo("wallet-money"),
  Eye: bold("eye"), EyeSlash: bold("eye-closed"), FileCheck2: duo("file-check"),
  Filter: bold("filter"), Flag: duo("flag"), Folder2: duo("folder-with-files"), Gallery: duo("gallery-wide"),
  Gift: duo("gift"), Global: duo("global"), Grid9: duo("widget-4"),
  HambergerMenu: duo("hamburger-menu"), Heart: bold("heart"), Home2: duo("home-angle"),
  House2: duo("home-smile"), Image: duo("gallery"), Inbox: duo("inbox"),
  InfoCircle: bold("info-circle"), LandPlot: duo("mountains"), Layout: duo("slider-vertical"),
  Lightbulb: duo("lightbulb-bolt"), Like1: bold("like"), LikeShapes: duo("like"),
  Lock1: duo("lock-password"), LogoutCurve: duo("logout-2"), Map1: duo("map"),
  MapPin: duo("map-point"), MessageEdit: duo("chat-line"), MessageQuestion: duo("chat-round-question-mark"),
  Messages2: duo("chat-round-dots"), Minus: "eva:minus-fill", MoneyRecive: duo("hand-money"),
  MoneySend: duo("card-send"), Moon: duo("moon"), More: "eva:more-horizontal-fill",
  MoreVertical: "eva:more-vertical-fill", Notification: duo("bell"), NotificationBing: duo("bell-bing"),
  Palette: duo("palette"), PanelsTopLeft: duo("panels-top-left"), People: duo("users-group-rounded"),
  Play: bold("play"), Pointer: duo("cursor-square"), PresentationChart: duo("presentation-graph"),
  Printer: duo("printer-minimalistic"), Ranking: duo("ranking"), Refresh: bold("restart"),
  Ruler: duo("ruler-angular"), SearchNormal1: "eva:search-fill", SearchZoomIn: bold("magnifier-zoom-in"),
  SearchZoomOut: bold("magnifier-zoom-out"), Send2: bold("plain-2"), Setting2: duo("settings"),
  Shield: duo("shield-keyhole"), Sms: duo("letter"), SmsNotification: duo("letter-unread"),
  Sparkles: duo("magic-stick-3"), Square: duo("maximize-square"), Star: bold("star"), Star1: duo("star"),
  Sun: duo("sun-2"), Text: bold("text"), TickCircle: bold("check-circle"),
  Ticket: duo("ticker-star"), TicketDiscount: duo("ticket-sale"), Telegram: bold("plain"), Instagram: bold("camera-square"), CloseLine: "mingcute:close-line", Trash: bold("trash-bin-trash"),
  ShieldTick: duo("shield-check"), Headphone: duo("headphones-round"),
  Desktop: duo("monitor"), Tablet: duo("tablet"), Smartphone: duo("smartphone"), Fullscreen: bold("full-screen"),
  Undo: bold("undo-left-round"), Redo: bold("undo-right-round"), Move: "eva:move-fill",
  TrendDown: "eva:trending-down-fill", TrendUp: "eva:trending-up-fill",
  User: duo("user-rounded"), Wallet2: duo("wallet"), Warning2: duo("danger-triangle"),
};

// Custom `socials:*` marks shipped with minimals.cc (MIT); not in any Iconify set.
const CUSTOM = {
  Linkedin: { id: "socials:linkedin", size: 24, body: `<path fill="currentColor" d="M5.14678 2.52608C5.85835 2.65326 6.45746 3.09997 6.77593 3.74217C6.88945 3.97025 6.95882 4.20149 6.99245 4.46426C7.01558 4.64609 7.00822 4.94775 6.97669 5.12433C6.82323 5.99567 6.18418 6.68832 5.33071 6.9122C5.1699 6.95424 5.03326 6.97316 4.84722 6.98157C3.96327 7.01731 3.14449 6.52856 2.75034 5.72869C2.44342 5.10646 2.44342 4.37597 2.74928 3.75268C3.08983 3.06003 3.73729 2.60281 4.51613 2.50822C4.64962 2.4914 5.00909 2.50191 5.14678 2.52608ZM17.2025 8.64541C17.768 8.70007 18.324 8.84932 18.7844 9.0711C19.1407 9.24242 19.5464 9.50414 19.9154 9.80264C20.3274 10.1358 20.6175 10.5436 20.9549 11.2626C21.2281 11.8449 21.3784 12.341 21.4562 12.9128C21.473 13.0347 21.4741 13.3626 21.4772 17.2715L21.4804 21.5H19.5622H17.644V17.9442C17.644 15.5436 17.6408 14.3538 17.6335 14.2791C17.5452 13.3899 17.1374 12.753 16.4437 12.4188C16.2797 12.3399 16.1704 12.3 15.998 12.2558C15.3159 12.0803 14.5097 12.1791 13.9095 12.5102C13.3514 12.8182 12.931 13.4499 12.7733 14.2161C12.7113 14.5188 12.7145 14.3096 12.7145 18.0598V21.5H10.8015H8.88858V15.1778V8.85563H10.6912H12.4938V9.76585V10.675L12.5715 10.571C12.7344 10.3513 13.0351 10.037 13.2579 9.85204C14.1187 9.13626 15.2244 8.69271 16.2944 8.6349C16.4952 8.62439 17.0491 8.6307 17.2025 8.64541ZM6.72338 15.1778V21.5H4.76313H2.80289V15.1778V8.85563H4.76313H6.72338V15.1778Z" />` },
  Twitter: { id: "socials:twitter", size: 24, body: `<path fill="currentColor" d="M17.7242 3H20.779L14.1069 10.624L21.956 21H15.8117L10.9959 14.7087L5.49201 21H2.43288L9.56798 12.8438L2.04346 3H8.34346L12.692 8.75048L17.7242 3ZM16.6511 19.174H18.343L7.42182 4.73077H5.60451L16.6511 19.174Z" />` },
};

const out = { ...CUSTOM };
const missing = [];
for (const [name, id] of Object.entries(MAP)) {
  const [prefix, key] = id.split(":");
  const set = sets[prefix];
  const icon = set.icons[key] ?? set.icons[set.aliases?.[key]?.parent];
  if (!icon) { missing.push(`${name} → ${id}`); continue; }
  out[name] = { id, size: icon.width ?? set.width ?? 24, body: icon.body };
}
if (missing.length) { console.error("Missing icons:\n" + missing.join("\n")); process.exit(1); }
writeFileSync(new URL("../src/components/icon-data.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
console.log(`${Object.keys(out).length} icons written`);
