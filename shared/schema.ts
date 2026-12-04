import { z } from "zod";

export * from "./models/notifications";
export * from "./models/analytics";
export * from "./models/deck-readers";
export * from "./models/sadhana";

export const tithiNames = [
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami",
  "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami",
  "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi", "Purnima", "Amavasya"
] as const;

export const tithiNamesTelugu = [
  "పాడ్యమి", "విదియ", "తదియ", "చవితి", "పంచమి",
  "షష్ఠి", "సప్తమి", "అష్టమి", "నవమి", "దశమి",
  "ఏకాదశి", "ద్వాదశి", "త్రయోదశి", "చతుర్దశి", "పూర్ణిమ", "అమావాస్య"
] as const;

export const nakshatraNames = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu",
  "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta",
  "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
  "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
  "Uttara Bhadrapada", "Revati"
] as const;

export const nakshatraNamesTelugu = [
  "అశ్విని", "భరణి", "కృత్తిక", "రోహిణి", "మృగశిర", "ఆర్ద్ర", "పునర్వసు",
  "పుష్యమి", "ఆశ్లేష", "మఖ", "పుబ్బ", "ఉత్తర", "హస్త",
  "చిత్త", "స్వాతి", "విశాఖ", "అనురాధ", "జ్యేష్ఠ", "మూల", "పూర్వాషాఢ",
  "ఉత్తరాషాఢ", "శ్రావణం", "ధనిష్ఠ", "శతభిషం", "పూర్వాభాద్ర",
  "ఉత్తరాభాద్ర", "రేవతి"
] as const;

export const teluguMonths = [
  "చైత్రం", "వైశాఖం", "జ్యేష్ఠం", "ఆషాఢం", "శ్రావణం", "భాద్రపదం",
  "ఆశ్వయుజం", "కార్తీకం", "మార్గశిరం", "పుష్యం", "మాఘం", "ఫాల్గుణం"
] as const;

export const teluguMonthsEnglish = [
  "Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada",
  "Ashwayuja", "Kartika", "Margashira", "Pushya", "Magha", "Phalguna"
] as const;

export const pakshas = ["Shukla", "Krishna"] as const;
export const pakshasTelugu = ["శుక్ల పక్షం", "కృష్ణ పక్షం"] as const;

// 27 yogas (sum of the sidereal Sun and Moon longitudes, 13°20′ each)
export const yogaNames = [
  "Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda",
  "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva", "Vyaghata",
  "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyan", "Parigha", "Shiva",
  "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti",
] as const;

export const yogaNamesTelugu = [
  "విష్కంభ", "ప్రీతి", "ఆయుష్మాన్", "సౌభాగ్య", "శోభన", "అతిగండ",
  "సుకర్మ", "ధృతి", "శూల", "గండ", "వృద్ధి", "ధ్రువ", "వ్యాఘాత",
  "హర్షణ", "వజ్ర", "సిద్ధి", "వ్యతీపాత", "వరీయాన్", "పరిఘ", "శివ",
  "సిద్ధ", "సాధ్య", "శుభ", "శుక్ల", "బ్రహ్మ", "ఇంద్ర", "వైధృతి",
] as const;

// 11 karanas: 7 movable (cycling through halves 1-56 of the lunar month)
// + 4 fixed (Kimstughna at half 0; Shakuni, Chatushpada, Naga at halves 57-59).
export const karanaNames = [
  "Bava", "Balava", "Kaulava", "Taitila", "Garaja", "Vanija", "Vishti",
  "Shakuni", "Chatushpada", "Naga", "Kimstughna",
] as const;

export const karanaNamesTelugu = [
  "బవ", "బాలవ", "కౌలవ", "తైతిల", "గరజ", "వణిజ", "విష్టి",
  "శకుని", "చతుష్పాద", "నాగ", "కింస్తుఘ్న",
] as const;

// 60-year Telugu Samvatsara (Prabhavadi) cycle
export const samvatsaras = [
  "Prabhava", "Vibhava", "Shukla", "Pramoda", "Prajapati", "Angirasa",
  "Shrimukha", "Bhava", "Yuva", "Dhata", "Ishvara", "Bahudhanya",
  "Pramadhi", "Vikrama", "Vrisha", "Chitrabhanu", "Subhanu", "Tarana",
  "Parthiva", "Vyaya", "Sarvajit", "Sarvadhari", "Virodhi", "Vikriti",
  "Khara", "Nandana", "Vijaya", "Jaya", "Manmatha", "Durmukha",
  "Hevilambi", "Vilambi", "Vikari", "Sharvari", "Plava", "Shubhakrit",
  "Shobhakrit", "Krodhi", "Vishvavasu", "Parabhava", "Plavanga", "Kilaka",
  "Saumya", "Sadharana", "Virodhakrit", "Paridhavi", "Pramadi", "Ananda",
  "Rakshasa", "Nala", "Pingala", "Kalayukta", "Siddharthi", "Raudri",
  "Durmati", "Dundubhi", "Rudhirodgari", "Raktakshi", "Krodhana", "Akshaya"
] as const;

export const samvatsarasTelugu = [
  "ప్రభవ", "విభవ", "శుక్ల", "ప్రమోద", "ప్రజాపతి", "అంగీరస",
  "శ్రీముఖ", "భావ", "యువ", "ధాత", "ఈశ్వర", "బహుధాన్య",
  "ప్రమాది", "విక్రమ", "వృష", "చిత్రభాను", "సుభాను", "తారణ",
  "పార్థివ", "వ్యయ", "సర్వజిత్", "సర్వధారి", "విరోధి", "వికృతి",
  "ఖర", "నందన", "విజయ", "జయ", "మన్మథ", "దుర్ముఖి",
  "హేవిళంబి", "విళంబి", "వికారి", "శార్వరి", "ప్లవ", "శుభకృత్",
  "శోభకృత్", "క్రోధి", "విశ్వావసు", "పరాభవ", "ప్లవంగ", "కీలక",
  "సౌమ్య", "సాధారణ", "విరోధకృత్", "పరిధావి", "ప్రమాది", "ఆనంద",
  "రాక్షస", "నల", "పింగళ", "కాళయుక్త", "సిద్ధార్థి", "రౌద్రి",
  "దుర్మతి", "దుందుభి", "రుధిరోద్గారి", "రక్తాక్షి", "క్రోధన", "అక్షయ"
] as const;

export interface PanchangData {
  date: string;
  teluguDate: number;
  teluguMonth: string;
  teluguMonthEnglish: string;
  isAdhikaMasa: boolean;
  teluguYear: number;
  samvatsaraName: string;
  samvatsaraNameTelugu: string;
  tithi: string;
  tithiTelugu: string;
  tithiNumber: number;
  tithiStartTime: string;
  tithiEndTime: string;
  nextTithi?: string;
  nextTithiTelugu?: string;
  paksha: string;
  pakshaTelugu: string;
  nakshatra: string;
  nakshatraTelugu: string;
  nakshatraStartTime: string;
  nakshatraEndTime: string;
  nextNakshatra?: string;
  nextNakshatraTelugu?: string;
  yoga: string;
  yogaTelugu: string;
  karana: string;
  karanaTelugu: string;
  sunrise: string;
  sunset: string;
  timezone: string;
  moonPhase: number;
  /** Sankashti Chaturthi: Krishna Chaturthi prevailing at moonrise. */
  isSankashti?: boolean;
  isSpecialDay: boolean;
  specialDayInfo?: string;
  specialDayInfoTelugu?: string;
  /** Daily auspicious/inauspicious windows ("HH:MM" 24h local). Optional so
   *  cached/mocked payloads without it stay valid. */
  periods?: {
    rahuKalam: { start: string; end: string };
    yamagandam: { start: string; end: string };
    gulikaKalam: { start: string; end: string };
    /** null on Wednesdays, when Abhijit is traditionally not observed. */
    abhijitMuhurtam: { start: string; end: string } | null;
    brahmaMuhurtam: { start: string; end: string };
  };
}

export interface Festival {
  id: string;
  name: string;
  nameTelugu: string;
  date: string;
  description: string;
  descriptionTelugu: string;
  type: "major" | "minor" | "regional";
  relatedTithi?: string;
}

export interface TempleEvent {
  id: string;
  templeName: string;
  templeNameTelugu: string;
  location: string;
  locationTelugu: string;
  eventName: string;
  eventNameTelugu: string;
  description: string;
  descriptionTelugu: string;
  startDate: string;
  endDate?: string;
  imageUrl?: string;
}

export interface NotificationPreference {
  id: string;
  enabled: boolean;
  notifyEkadashi: boolean;
  notifyChaturthi: boolean;
  notifyShashthi: boolean;
  notifyAshtami: boolean;
  notifyPurnima: boolean;
  notifyAmavasya: boolean;
  notifyTempleEvents: boolean;
  notifyTime: string;
}

export const notificationPreferenceSchema = z.object({
  enabled: z.boolean(),
  notifyEkadashi: z.boolean(),
  notifyChaturthi: z.boolean(),
  notifyShashthi: z.boolean(),
  notifyAshtami: z.boolean(),
  notifyPurnima: z.boolean(),
  notifyAmavasya: z.boolean(),
  notifyTempleEvents: z.boolean(),
  notifyTime: z.string(),
});

export type InsertNotificationPreference = z.infer<typeof notificationPreferenceSchema>;

export interface CalendarDayEclipse {
  type: "solar" | "lunar";
  kind: string; // total | annular | partial | penumbral
  peakLocal: string;
  nakshatra: string;
  nakshatraTelugu: string;
}

export interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  panchang?: PanchangData;
  festivals: Festival[];
  templeEvents: TempleEvent[];
  eclipses?: CalendarDayEclipse[];
}

