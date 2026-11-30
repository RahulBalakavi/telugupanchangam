import { Bilingual, CATALOG, CatalogItem, Lang, MALA, NewActivity, estimateMinutes } from "./core";

export type DeityId =
  | "shiva" | "vishnu" | "venkateswara" | "rama" | "krishna" | "narasimha" | "hanuman"
  | "ganesha" | "subrahmanya" | "devi" | "lakshmi" | "saraswati" | "surya" | "sai";

export type GoalId = "anger" | "stress" | "joy" | "focus" | "courage" | "health" | "prosperity" | "devotion";

export interface Deity {
  id: DeityId;
  name: Bilingual;
  japa: string;
  stotra: string;
  long?: string;
  text?: string;
  weekday?: number;
}

export interface Goal {
  id: GoalId;
  name: Bilingual;
  practice: string;
  why: Bilingual;
}

export interface Festival {
  id: string;
  name: Bilingual;
  deity?: DeityId;
}

export interface Profile {
  kula?: DeityId | DeityId[];
  ishta?: DeityId | DeityId[];
  gotra?: string;
  temple?: DeityId | DeityId[];
  festival?: string | string[];
  minutes?: number;
  goal?: GoalId | GoalId[];
}

export interface RegimenItem extends NewActivity {
  activityId?: string;
}

type Source = "ishta" | "kula" | "temple" | "festival";

export const DEFAULT_MINUTES = 15;
export const MAX_CHOICES = 3;
export const TIME_OPTIONS = [5, 15, 30, 60];

export const DEITIES: Deity[] = [
  { id: "shiva", name: { en: "Shiva", te: "శివుడు" }, japa: "om-namah-shivaya", stotra: "lingashtakam", weekday: 1 },
  { id: "vishnu", name: { en: "Vishnu", te: "విష్ణువు" }, japa: "om-namo-narayanaya", stotra: "govinda-namalu", long: "vishnu-sahasranamam", weekday: 4 },
  { id: "venkateswara", name: { en: "Venkateswara", te: "వేంకటేశ్వరుడు" }, japa: "om-namo-venkatesaya", stotra: "govinda-namalu", long: "vishnu-sahasranamam", weekday: 6 },
  { id: "rama", name: { en: "Rama", te: "రాముడు" }, japa: "rama-nama", stotra: "rama-raksha", text: "sundara-kanda" },
  { id: "krishna", name: { en: "Krishna", te: "కృష్ణుడు" }, japa: "hare-krishna", stotra: "madhurashtakam", text: "bhagavad-gita" },
  { id: "narasimha", name: { en: "Narasimha", te: "నరసింహుడు" }, japa: "om-namo-narasimhaya", stotra: "narasimha-karavalamba" },
  { id: "hanuman", name: { en: "Hanuman", te: "హనుమంతుడు" }, japa: "om-hanumate-namaha", stotra: "hanuman-chalisa", text: "sundara-kanda", weekday: 2 },
  { id: "ganesha", name: { en: "Ganesha", te: "గణపతి" }, japa: "om-ganeshaya-namaha", stotra: "sankata-nashana", weekday: 3 },
  { id: "subrahmanya", name: { en: "Subrahmanya", te: "సుబ్రహ్మణ్యుడు" }, japa: "om-saravanabhavaya", stotra: "subrahmanya-ashtakam", weekday: 2 },
  { id: "devi", name: { en: "Durga / Lalitha", te: "అమ్మవారు" }, japa: "om-sri-matre-namaha", stotra: "mahishasura-mardini", long: "lalitha-sahasranamam", text: "devi-mahatmyam", weekday: 5 },
  { id: "lakshmi", name: { en: "Lakshmi", te: "లక్ష్మీదేవి" }, japa: "om-mahalakshmyai-namaha", stotra: "mahalakshmi-ashtakam", weekday: 5 },
  { id: "saraswati", name: { en: "Saraswati", te: "సరస్వతీదేవి" }, japa: "om-saraswatyai-namaha", stotra: "saraswati-stotram" },
  { id: "surya", name: { en: "Surya", te: "సూర్యుడు" }, japa: "om-suryaya-namaha", stotra: "aditya-hridayam", weekday: 0 },
  { id: "sai", name: { en: "Sai Baba", te: "సాయిబాబా" }, japa: "om-sai-ram", stotra: "sai-aarti", weekday: 4 },
];

export const GOALS: Goal[] = [
  { id: "anger", name: { en: "Less anger", te: "కోపం తగ్గాలి" }, practice: "pranayama", why: { en: "Slow breathing, traditionally practised to cool the mind", te: "మనసును చల్లబరచడానికి సంప్రదాయంగా చేసే శ్వాస సాధన" } },
  { id: "stress", name: { en: "Less stress", te: "ఒత్తిడి తగ్గాలి" }, practice: "dhyana", why: { en: "Silent sitting, traditionally practised to settle the mind", te: "మనసు నిలకడ కోసం సంప్రదాయంగా చేసే మౌన ధ్యానం" } },
  { id: "joy", name: { en: "More joy", te: "ఆనందం పెరగాలి" }, practice: "nama-sankeertana", why: { en: "Singing the divine names, traditionally a practice of joy", te: "నామ సంకీర్తన: సంప్రదాయంగా ఆనందాన్నిచ్చే సాధన" } },
  { id: "focus", name: { en: "Better focus", te: "ఏకాగ్రత పెరగాలి" }, practice: "saraswati-stotram", why: { en: "Traditionally recited for learning and concentration", te: "విద్య, ఏకాగ్రత కోసం సంప్రదాయంగా పఠించేది" } },
  { id: "courage", name: { en: "Courage", te: "ధైర్యం కావాలి" }, practice: "hanuman-chalisa", why: { en: "Traditionally recited for courage and freedom from fear", te: "ధైర్యం, భయ నివారణ కోసం సంప్రదాయంగా పఠించేది" } },
  { id: "health", name: { en: "Good health", te: "ఆరోగ్యం" }, practice: "aditya-hridayam", why: { en: "Traditionally recited for health and vitality", te: "ఆరోగ్యం, శక్తి కోసం సంప్రదాయంగా పఠించేది" } },
  { id: "prosperity", name: { en: "Prosperity", te: "ఐశ్వర్యం" }, practice: "kanakadhara", why: { en: "Traditionally recited for prosperity", te: "ఐశ్వర్యం కోసం సంప్రదాయంగా పఠించేది" } },
  { id: "devotion", name: { en: "Deeper devotion", te: "భక్తి పెరగాలి" }, practice: "bhagavad-gita", why: { en: "A chapter a day, a traditional way to deepen understanding", te: "రోజుకో అధ్యాయం: అవగాహన పెంచే సంప్రదాయ మార్గం" } },
];

export const FESTIVALS: Festival[] = [
  { id: "ugadi", name: { en: "Ugadi", te: "ఉగాది" } },
  { id: "sankranti", name: { en: "Sankranti", te: "సంక్రాంతి" }, deity: "surya" },
  { id: "shivaratri", name: { en: "Maha Shivaratri", te: "మహా శివరాత్రి" }, deity: "shiva" },
  { id: "rama-navami", name: { en: "Sri Rama Navami", te: "శ్రీరామ నవమి" }, deity: "rama" },
  { id: "hanuman-jayanti", name: { en: "Hanuman Jayanti", te: "హనుమాన్ జయంతి" }, deity: "hanuman" },
  { id: "varalakshmi", name: { en: "Varalakshmi Vratam", te: "వరలక్ష్మీ వ్రతం" }, deity: "lakshmi" },
  { id: "janmashtami", name: { en: "Krishna Janmashtami", te: "కృష్ణాష్టమి" }, deity: "krishna" },
  { id: "vinayaka-chavithi", name: { en: "Vinayaka Chavithi", te: "వినాయక చవితి" }, deity: "ganesha" },
  { id: "dasara", name: { en: "Dasara", te: "దసరా" }, deity: "devi" },
  { id: "deepavali", name: { en: "Deepavali", te: "దీపావళి" }, deity: "lakshmi" },
  { id: "karthika", name: { en: "Karthika Pournami", te: "కార్తీక పౌర్ణమి" }, deity: "shiva" },
  { id: "vaikuntha-ekadashi", name: { en: "Vaikuntha Ekadashi", te: "వైకుంఠ ఏకాదశి" }, deity: "vishnu" },
  { id: "subrahmanya-shashti", name: { en: "Subrahmanya Shashti", te: "సుబ్రహ్మణ్య షష్ఠి" }, deity: "subrahmanya" },
];

export const GOTRAS: Bilingual[] = [
  { en: "Bharadwaja", te: "భారద్వాజ" },
  { en: "Kashyapa", te: "కాశ్యప" },
  { en: "Vasishta", te: "వసిష్ఠ" },
  { en: "Kaundinya", te: "కౌండిన్య" },
  { en: "Atreya", te: "ఆత్రేయ" },
  { en: "Gautama", te: "గౌతమ" },
  { en: "Srivatsa", te: "శ్రీవత్స" },
  { en: "Harita", te: "హరిత" },
  { en: "Kaushika", te: "కౌశిక" },
  { en: "Agastya", te: "అగస్త్య" },
  { en: "Jamadagni", te: "జామదగ్ని" },
  { en: "Sandilya", te: "శాండిల్య" },
  { en: "Parasara", te: "పరాశర" },
  { en: "Mudgala", te: "మౌద్గల్య" },
  { en: "Angirasa", te: "ఆంగీరస" },
];

const ALTERNATE_DAYS = [[0, 2, 4, 6], [1, 3, 5]];

const SOURCE_WEIGHT: Record<Source, number> = { ishta: 4, kula: 3, temple: 2, festival: 1 };

const SOURCE_WHY: Record<Source | "both", Bilingual> = {
  both: { en: "For {d}, your ishta and kula devata", te: "మీ ఇష్టదైవం, కులదైవం: {d}" },
  ishta: { en: "For your ishta devata, {d}", te: "మీ ఇష్టదైవం: {d}" },
  kula: { en: "For your kula devata, {d}", te: "మీ కులదైవం: {d}" },
  temple: { en: "For {d}, whose temple you grew up visiting", te: "చిన్ననాటి ఆలయ దైవం: {d}" },
  festival: { en: "For {d}, honoured at your favourite festival", te: "ఇష్టమైన పండుగ దైవం: {d}" },
};

const WHY_START: Bilingual = { en: "A simple way to begin each day", te: "ప్రతి రోజును ప్రారంభించే సులభమైన మార్గం" };
const WHY_STILL: Bilingual = { en: "A few quiet minutes to settle the mind", te: "మనసు నిలకడ కోసం కొన్ని నిశ్శబ్ద నిమిషాలు" };
const WHY_READ: Bilingual = { en: "A text to read through, a little each day", te: "రోజూ కొంచెం చదివే పారాయణ గ్రంథం" };

/**
 * Returns an answer as a list in the order chosen, whether one value, several or none were given.
 */
export function many<T>(value: T | T[] | undefined): T[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

/**
 * Looks up a deity by id.
 */
export function getDeity(id?: string): Deity | undefined {
  return DEITIES.find(d => d.id === id);
}

/**
 * Looks up a catalog practice by id.
 */
function practice(id: string): CatalogItem {
  const item = CATALOG.find(c => c.id === id);
  if (!item) throw new Error(`Unknown practice ${id}`);
  return item;
}

/**
 * Ranks the deities named in the answers, strongest tie first, with the answers that named each.
 */
function rankDeities(profile: Profile): { deity: Deity; sources: Source[] }[] {
  const named: [Source, string | undefined][] = [
    ...many(profile.ishta).map((id): [Source, string] => ["ishta", id]),
    ...many(profile.kula).map((id): [Source, string] => ["kula", id]),
    ...many(profile.temple).map((id): [Source, string] => ["temple", id]),
    ...many(profile.festival).map((id): [Source, string | undefined] => ["festival", FESTIVALS.find(f => f.id === id)?.deity]),
  ];
  const ranked: { deity: Deity; sources: Source[]; score: number }[] = [];
  for (const [source, id] of named) {
    const deity = getDeity(id);
    if (!deity) continue;
    const existing = ranked.find(r => r.deity.id === deity.id);
    if (existing) {
      if (existing.sources.includes(source)) continue;
      existing.sources.push(source);
      existing.score += SOURCE_WEIGHT[source];
    } else {
      ranked.push({ deity, sources: [source], score: SOURCE_WEIGHT[source] });
    }
  }
  return ranked.sort((a, b) => b.score - a.score);
}

/**
 * Words the reason a deity's practice was suggested, from the answers that named the deity.
 */
function deityWhy(deity: Deity, sources: Source[]): Bilingual {
  const key = sources.includes("ishta") && sources.includes("kula") ? "both" : sources[0];
  return {
    en: SOURCE_WHY[key].en.replace("{d}", deity.name.en),
    te: SOURCE_WHY[key].te.replace("{d}", deity.name.te),
  };
}

/**
 * Suggests a regimen from questionnaire answers, fitted to the minutes available each day.
 *
 * The strongest deity gets a japa and the first stated goal its practice: both daily when they fit together, and on
 * alternate days when they do not. Further goals and deities add practices while time remains, and a deity's
 * practice that does not fit daily moves to that deity's weekday.
 */
export function buildRegimen(profile: Profile): RegimenItem[] {
  const budget = profile.minutes || DEFAULT_MINUTES;
  const items: RegimenItem[] = [];
  let used = 0;

  /**
   * Adds a catalog practice daily when it fits, else on the given weekday when one is known.
   */
  const add = (id: string, why: Bilingual, options: { weekday?: number; weeklyOnly?: boolean; dailyTarget?: number } = {}) => {
    if (items.some(item => item.catalogId === id)) return;
    const { id: catalogId, ...rest } = practice(id);
    const item: RegimenItem = { ...rest, catalogId, why, dailyTarget: options.dailyTarget || rest.dailyTarget };
    const minutes = estimateMinutes(item);
    if (!options.weeklyOnly && (items.length === 0 || used + minutes <= budget * 1.15)) {
      items.push(item);
      used += minutes;
    } else if (options.weekday !== undefined && used + minutes <= budget * 2 + 5) {
      items.push({ ...item, days: [options.weekday] });
    }
  };

  const ranked = rankDeities(profile);
  const [goal, ...moreGoals] = many(profile.goal).map(id => GOALS.find(g => g.id === id)).filter((g): g is Goal => !!g);
  const [primary, ...others] = ranked;

  if (primary) {
    const perMala = practice(primary.deity.japa).minutes;
    const malas = Math.min(3, Math.max(1, Math.floor((budget * 0.4) / perMala)));
    const why = deityWhy(primary.deity, primary.sources);
    add(primary.deity.japa, why, { dailyTarget: malas * MALA });
    if (goal && !items.some(item => item.catalogId === goal.practice)) {
      const { id: catalogId, ...rest } = practice(goal.practice);
      const minutes = estimateMinutes(rest);
      if (used + minutes <= budget * 1.15) {
        add(goal.practice, goal.why);
      } else {
        const goalDays = ALTERNATE_DAYS.find(days => !days.includes(primary.deity.weekday ?? 0)) || ALTERNATE_DAYS[1];
        items[0].days = ALTERNATE_DAYS.find(days => days !== goalDays);
        items.push({ ...rest, catalogId, why: goal.why, days: goalDays });
        used = Math.max(used, minutes);
      }
    }
    add(primary.deity.stotra, why, { weekday: primary.deity.weekday });
    for (const extra of moreGoals) add(extra.practice, extra.why);
    for (const other of others) add(other.deity.stotra, deityWhy(other.deity, other.sources), { weekday: other.deity.weekday });
    if (budget >= 30) add(primary.deity.text || "bhagavad-gita", WHY_READ);
    if (budget >= 60 && primary.deity.long) add(primary.deity.long, why, { weekday: primary.deity.weekday, weeklyOnly: primary.deity.weekday !== undefined });
  } else {
    if (goal) add(goal.practice, goal.why);
    for (const extra of moreGoals) add(extra.practice, extra.why);
    add("deeparadhana", WHY_START);
    add("dhyana", WHY_STILL);
    if (budget >= 30) add("bhagavad-gita", WHY_READ);
  }
  return items;
}

/**
 * Sums the minutes of the practices done every day, and the extra a single weekday can add on top.
 */
export function regimenMinutes(items: Pick<RegimenItem, "kind" | "dailyTarget" | "minutes" | "days">[]): { daily: number; extra: number } {
  const perDay = [0, 1, 2, 3, 4, 5, 6].map(weekday =>
    items
      .filter(item => !item.days || item.days.length === 0 || item.days.includes(weekday))
      .reduce((sum, item) => sum + estimateMinutes(item), 0),
  );
  const daily = Math.min(...perDay);
  return { daily, extra: Math.max(...perDay) - daily };
}

/**
 * Returns the gotra as it appears in a sankalpa line, or an empty string when none was given.
 */
export function gotraLine(profile: Profile | undefined, lang: Lang): string {
  const gotra = profile?.gotra?.trim();
  if (!gotra) return "";
  const known = GOTRAS.find(g => g.en === gotra || g.te === gotra);
  return lang === "te" ? `${known ? known.te : gotra} గోత్రం` : `${known ? known.en : gotra} gotra`;
}
