import {
  Baby,
  Banknote,
  Briefcase,
  Car,
  Coffee,
  CreditCard,
  Dumbbell,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  HandHeart,
  HeartPulse,
  House,
  Laptop,
  PawPrint,
  PiggyBank,
  Plane,
  Receipt,
  Repeat,
  Scissors,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Tag,
  Ticket,
  TrendingUp,
  Utensils,
  Wrench,
  type LucideIcon
} from "lucide-react";

/** Icon keys stored on a category (`categories.icon`). */
const ICONS_BY_KEY: Record<string, LucideIcon> = {
  briefcase: Briefcase,
  home: House,
  utensils: Utensils,
  car: Car,
  receipt: Receipt,
  ticket: Ticket,
  "piggy-bank": PiggyBank
};

/**
 * Categories people create themselves are stored with a generic key ("tag" or
 * the column default "circle"), so the icon is read off the name instead.
 * First match wins: keep the more specific patterns above the broader ones.
 */
const ICONS_BY_NAME: [RegExp, LucideIcon][] = [
  [/grocer|supermarket|market\b|ဈေး/, ShoppingCart],
  [/coffee|cafe|café|tea\b|ကော်ဖီ|လက်ဖက်ရည်/, Coffee],
  [/food|dining|restaurant|meal|\beat|lunch|dinner|breakfast|snack|အစား|စားသောက်/, Utensils],
  [/shop|cloth|fashion|apparel|ဈေးဝယ်|အဝတ်/, ShoppingBag],
  [/shirt|laundry/, Shirt],
  [/\brent|hous|home|mortgage|အိမ်/, House],
  [/travel|\btrip|flight|vacation|holiday|hotel|ခရီး/, Plane],
  [/transport|car\b|taxi|grab|\bbus\b|train|fuel|gas|petrol|commut|parking|သယ်ယူ|ကား/, Car],
  [/phone|mobile|internet|wifi|data|ဖုန်း/, Smartphone],
  [/bill|utilit|electric|water|ဘီလ်|မီတာ/, Receipt],
  [/subscri|membership/, Repeat],
  [/health|medical|medicine|doctor|hospital|pharma|clinic|dental|ကျန်းမာ|ဆေး/, HeartPulse],
  [/gym|fitness|sport|exercise|အားကစား/, Dumbbell],
  [/game|gaming/, Gamepad2],
  [/entertain|movie|cinema|\bfun\b|concert|party|ဖျော်ဖြေ/, Ticket],
  [/educat|school|tuition|course|book|study|class|ပညာ|ကျောင်း/, GraduationCap],
  [/gift|present|လက်ဆောင်/, Gift],
  [/donat|charit|အလှူ/, HandHeart],
  [/\bpets?\b|dog|cat\b|vet/, PawPrint],
  [/baby|kid|child|ကလေး/, Baby],
  [/beauty|hair|salon|\bspa\b|cosmetic|personal care|အလှ/, Scissors],
  [/insur|အာမခံ/, ShieldCheck],
  [/invest|stock|crypto|dividend|ရင်းနှီး/, TrendingUp],
  [/saving|စုဆောင်း|စုငွေ/, PiggyBank],
  [/debt|loan|credit|အကြွေး|ချေးငွေ/, CreditCard],
  [/salary|wage|payroll|paycheck|လစာ/, Briefcase],
  [/freelanc|\bside|business|client|လုပ်ငန်း/, Laptop],
  [/bonus|refund|cashback|allowance|pocket|interest|income|ဝင်ငွေ/, HandCoins],
  [/repair|maintenance|fix|service|ပြင်/, Wrench],
  [/cash|transfer|withdraw|ငွေ/, Banknote]
];

export function resolveCategoryIcon(name?: string, icon?: string): LucideIcon {
  const stored = icon ? ICONS_BY_KEY[icon] : undefined;
  if (stored) return stored;

  const normalized = (name ?? "").trim().toLowerCase();
  if (normalized) {
    for (const [pattern, match] of ICONS_BY_NAME) {
      if (pattern.test(normalized)) return match;
    }
  }

  return Tag;
}

// Small, flat illustrations share the same lookup as stored and inferred icons.
// The simple silhouettes stay readable in transaction rows as well as reports.
const artwork = new Map<LucideIcon, React.ReactNode>([
  [Utensils, <>
    <path d="m20 16 6-12m-2 13 7-10" stroke="#b85e2b" strokeWidth="3.5" strokeLinecap="round" />
    <path fill="#fff0d1" d="M3 18a4 4 0 0 1 4-5 4 4 0 0 1 6-2 5 5 0 0 1 9 1q6-1 6 6Z" />
    <rect x="10" y="26" width="12" height="5" rx="2" fill="#bf5808" />
    <path fill="#ff9115" d="M3 16h26q2 0 2 2a15 13 0 0 1-30 0q0-2 2-2" />
  </>],
  [House, <>
    <rect x="5" y="13" width="22" height="18" rx="3" fill="#ba7bee" />
    <path fill="#8d3cbd" d="M1 14 14 2q2-2 4 0l13 12q2 6-4 4L16 9 5 18q-6 2-4-4M5 28h22q0 3-3 3H8q-3 0-3-3" />
    <path fill="#ffcb36" d="M12 29v-6a4 4 0 0 1 8 0v6Z" />
  </>],
  [Car, <>
    <path stroke="#874038" strokeWidth="6" strokeLinecap="round" d="M7 24v4m18-4v4" />
    <rect x="3" y="13" width="26" height="14" rx="5" fill="#cf5046" />
    <path fill="#ff7461" d="M3 18q-6-5 1-5L7 6q1-3 5-3h8q4 0 5 3l3 7q7 0 1 5v3q0 4-4 4H7q-4 0-4-4Z" />
    <path fill="#9ddaff" d="m8 12 2-5q1-1 3-1h6q2 0 3 1l2 5q0 1-1 1H9q-1 0-1-1" />
    <g fill="#fff1d5"><circle cx="9" cy="20" r="3" /><circle cx="23" cy="20" r="3" /></g>
  </>],
  [Receipt, <g key="Receipt" transform="rotate(-7 16 16)">
    <path fill="#8de69c" d="M5 5q0-3 3-3h16q3 0 3 3v24q0 2-2 1l-3-3-3 3-3-3-3 3-3-3-3 3q-2 1-2-1Z" />
    <path fill="#167a3a" d="m19 6-10 11h6l-2 8 10-12h-6Z" />
  </g>],
  [Coffee, <>
    <circle cx="24" cy="19" r="5.5" fill="none" stroke="#53b7fb" strokeWidth="4" />
    <rect x="5" y="25" width="15" height="6" rx="3" fill="#1681bd" />
    <path fill="#53b7fb" d="M4 11h17q2 0 2 2v9q0 7-7 7H9q-7 0-7-7v-9q0-2 2-2" />
    <path fill="#fff0d1" d="M11 10C4 4 15 5 13 0c8 6-3 5-2 10" />
  </>],
  [ShoppingCart, <>
    <path fill="#78ba28" d="M4 16Q0 9 5 8q0-6 6-4 5-8 8 4l3 6Zm17-7q-5-11 2-7 3-5 4 1 7-1 1 4Z" />
    <path fill="#ff8e24" d="M15 18q3-16 10-11 6 5-10 11" />
    <path fill="#efbc78" d="m4 12 4 2 4-2 4 2 4-2 4 2 4-2 2 15q0 4-4 4H6q-4 0-4-4Z" />
    <path fill="#c88b41" d="M2 27h28q0 4-4 4H6q-4 0-4-4" />
  </>],
  [ShoppingBag, <>
    <path stroke="#b51d58" strokeWidth="4" strokeLinecap="round" fill="none" d="M10 13V9a6 6 0 1 1 12 0v4" />
    <path fill="#ff7ca7" d="M5 12q0-2 3-2h16q3 0 3 2l3 15q0 4-4 4H6q-4 0-4-4Z" />
    <path fill="#c83267" d="M2 27h28q0 4-4 4H6q-4 0-4-4" />
  </>],
  [Ticket, <g key="Ticket" transform="rotate(-16 16 16)">
    <path fill="#35aafa" d="M1 9q0-3 3-3h24q3 0 3 3v4a3 3 0 0 0 0 6v4q0 3-3 3H4q-3 0-3-3v-4a3 3 0 0 0 0-6Z" />
    <path fill="#157bc2" d="M1 23h30q0 3-3 3H4q-3 0-3-3" />
    <path fill="#fff5df" d="m16 9 2 4 5 1-4 3 1 5-4-2-4 2 1-5-4-3 5-1Z" />
  </g>],
  [HeartPulse, <>
    <rect x="10" y="3" width="12" height="9" rx="4" fill="none" stroke="#f65357" strokeWidth="4" />
    <rect x="1" y="9" width="30" height="22" rx="6" fill="#b83343" />
    <rect x="1" y="8" width="30" height="20" rx="5" fill="#f65357" />
    <path stroke="#fff0d1" strokeWidth="5" strokeLinecap="round" d="M16 13v10m-5-5h10" />
  </>],
  [Plane, <g key="Plane" transform="rotate(45 16 16)">
    <path fill="#359ff1" d="M14 10 2 17q-3 4 1 4l12-3h2l12 3q4 0 1-4l-12-7Z" />
    <path fill="#66c5ff" d="M12.5 10Q13-6 19 4l.5 6-1 14q10 8-2.5 5Q3 32 13.5 24Z" />
  </g>],
  [GraduationCap, <>
    <path fill="#fff0d1" d="M7 6h21v9H7zm-2 12h21v9H5z" />
    <path fill="#32aaff" d="M29 3H12a7 7 0 0 0 0 14h17v-4H15a3 3 0 0 1 0-6h14q3-2 0-4" />
    <path fill="#9b56ec" d="M26 16H9a7 7 0 0 0 0 14h17v-4H12a3 3 0 0 1 0-6h14q3-2 0-4" />
  </>],
  [Gift, <>
    <path stroke="#ff7061" strokeWidth="3.5" fill="none" d="M16 11C-6 5 14-5 16 11c22-6 2-16 0 0" />
    <rect x="4" y="13" width="24" height="18" rx="3" fill="#7dcc8a" />
    <rect x="4" y="18" width="24" height="10" rx="1" fill="#a1efa6" />
    <rect x="1" y="10" width="30" height="7" rx="2" fill="#a1efa6" />
    <path fill="#ff7061" d="M13 10h6v21h-6z" />
  </>],
  [PiggyBank, <>
    <circle cx="17" cy="5" r="4" fill="#ffcd24" />
    <path stroke="#cf497a" strokeLinecap="round" strokeWidth="4" d="M11 26v3m11-3v3m5-13h3" />
    <path fill="#ff93b6" d="M5 16q0-4 4-5V7l5 3h5a9 9 0 1 1 0 18h-5q-7 0-9-5H2q-3-7 3-7" />
    <path stroke="#ac385c" strokeLinecap="round" strokeWidth="2" d="M9 16v2m6-5h5" />
  </>],
  [Briefcase, <>
    <rect x="10" y="3" width="12" height="10" rx="3" fill="none" stroke="#ed780e" strokeWidth="4" />
    <rect x="1" y="8" width="30" height="22" rx="5" fill="#d4610c" />
    <path fill="#ff921d" d="M1 17v-4q0-5 5-5h20q5 0 5 5v4q-15 5-30 0" />
    <rect x="12" y="16" width="8" height="6" rx="2" fill="#ffd137" />
  </>],
  [PawPrint, <g key="PawPrint" fill="#ffa627">
    <ellipse cx="5" cy="13" rx="3.5" ry="4.5" /><ellipse cx="27" cy="13" rx="3.5" ry="4.5" />
    <ellipse cx="12" cy="7" rx="3.5" ry="5" /><ellipse cx="20" cy="7" rx="3.5" ry="5" />
    <path d="M6 23q10-20 20 0 5 10-10 6Q1 33 6 23" />
  </g>],
  [Gamepad2, <>
    <path fill="#ba8bff" d="M9 5q7 2 14 0 7-2 8 16 1 12-9 3H10Q0 33 1 21 2 3 9 5" />
    <path stroke="#55278c" strokeLinecap="round" strokeWidth="3" d="M9 12v7m-3.5-3.5h7" />
    <g fill="#55278c"><circle cx="20" cy="17" r="2.3" /><circle cx="25" cy="13" r="2.3" /></g>
  </>]
]);

const accents = new Map<LucideIcon, string>([
  [Utensils, "amber"], [House, "violet"], [Car, "coral"], [Receipt, "moss"],
  [Ticket, "river"], [Coffee, "river"], [ShoppingCart, "amber"], [ShoppingBag, "pink"],
  [HeartPulse, "coral"], [Plane, "river"], [GraduationCap, "violet"], [Gift, "moss"],
  [PiggyBank, "pink"], [Briefcase, "amber"], [PawPrint, "amber"], [Gamepad2, "violet"]
]);

export function categoryAccent(name?: string, icon?: string, color?: string) {
  const accent = accents.get(resolveCategoryIcon(name, icon));
  return accent ? `rgb(var(--${accent}))` : color;
}

const TILE_SIZES = {
  sm: { tile: "size-5", icon: 12 },
  md: { tile: "size-7", icon: 15 },
  lg: { tile: "size-8 sm:size-9", icon: 20 }
};

/** Illustrations for common categories, with a color-keyed fallback for custom ones. */
export function CategoryIcon({
  name,
  icon,
  color,
  size = "sm",
  bare = false
}: {
  name?: string;
  icon?: string;
  /** Falls back to a neutral tile for uncategorised rows. */
  color?: string;
  size?: keyof typeof TILE_SIZES;
  /** Just the glyph in the current text colour, for use on an already-coloured surface. */
  bare?: boolean;
}) {
  const Icon = resolveCategoryIcon(name, icon);
  const { tile, icon: iconSize } = TILE_SIZES[size];
  const art = artwork.get(Icon);
  if (art) return <svg viewBox="0 0 32 32" className={`category-art shrink-0 ${bare ? (size === "md" ? "size-6" : "size-4") : tile}`} aria-hidden="true">{art}</svg>;

  if (bare) {
    return <Icon size={iconSize + 2} className="shrink-0" aria-hidden />;
  }

  return (
    <span className={`grid shrink-0 place-items-center text-white ${tile} ${size === "sm" ? "rounded-md" : "rounded-lg"}`} style={{ background: color ?? "#64748b" }} aria-hidden>
      <Icon size={iconSize} strokeWidth={2.25} />
    </span>
  );
}
