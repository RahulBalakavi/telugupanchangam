// Rich content for festival/event detail pages: a hero image, a longer
// background, and a link to the associated vratham (puja) when one exists.
// Images are served from the hosted deck sites (the user's own GitHub Pages).

const IMG = "https://rahulbalakavi.github.io/satyanarayana-vratam/img";

export interface FestivalContent {
  image: string;
  aboutEn: string[];
  aboutTe: string[];
  /** Slug of the vratham (puja) performed for this festival, if any. */
  vrathamSlug?: string;
  /** YouTube videos for the day: how to observe it, stotrams to recite. */
  videos?: FestivalVideo[];
  /** Hero carousel images; replaces the single hero image when present. */
  gallery?: GalleryImage[];
}

export interface GalleryImage {
  src: string;
  captionEn: string;
  captionTe: string;
  credit: string;
  license: string;
  sourceUrl: string;
}

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const BHAIRAVA_IMG = "/img/bhairava";

export interface FestivalVideo {
  youtubeId: string;
  headingEn: string;
  headingTe: string;
  title: string;
  channel: string;
  /** One-line note on what the video covers. */
  noteEn: string;
  noteTe: string;
}

/** Used when a festival has no specific entry below. */
export const FALLBACK_IMAGE = `${IMG}/lamp.jpg`;

// Keyed by the festival id with the trailing year removed (e.g. "deepavali").
const CONTENT: Record<string, FestivalContent> = {
  "varalakshmi-vratam": {
    image: `${IMG}/lotus.jpg`,
    aboutEn: [
      "Varalakshmi Vratam is one of the most important observances for married women, dedicated to Goddess Lakshmi — the giver of boons (vara) and the embodiment of wealth, health and prosperity.",
      "On this day a decorated kalasham is invoked as the Goddess and worshipped at home, and a sacred turmeric thread is tied on the wrist. Worshipping her is said to equal the worship of all eight Lakshmis.",
    ],
    aboutTe: [
      "వరలక్ష్మీ వ్రతం సుమంగళులు ఆచరించే ముఖ్యమైన పండుగ. వరాలను ప్రసాదించే, సంపద-ఆరోగ్య-సౌభాగ్యాల స్వరూపమైన లక్ష్మీ దేవికి అంకితం.",
      "ఈ రోజు అలంకరించిన కలశంలో అమ్మవారిని ఆవాహన చేసి పూజించి, చేతికి పసుపు తోరం కడతారు. ఈ పూజ అష్టలక్ష్ముల ఆరాధనతో సమానమని చెబుతారు.",
    ],
    vrathamSlug: "varalakshmi",
  },
  "vinayaka-chavithi": {
    image: `${IMG}/ganesha.jpg`,
    aboutEn: [
      "Vinayaka Chavithi celebrates the birth of Lord Ganesha, the remover of obstacles (Vighneshwara), worshipped first before any auspicious undertaking.",
      "A clay idol is installed and worshipped at home with 21 kinds of leaves and sweets like undrallu and kudumulu, and is immersed after the puja and the Vinayaka Vrata Katha.",
      "The puja is traditionally performed during madhyahna (midday), when the Chaturthi tithi prevails; the ekavimsati patra puja uses 21 sacred leaves, each offered with a different name of Ganesha. Listening to the Vinayaka Vrata Katha at the end is considered essential — it absolves the doshamu of seeing the moon on Chavithi night.",
      "In Telugu states the celebration runs from home pujas to grand community mandapams; Kanipakam Varasiddhi Vinayaka temple holds its famous Brahmotsavams during these days, and immersion (nimajjanam) processions close the festival on Anantha Chaturdashi.",
    ],
    aboutTe: [
      "వినాయక చవితి విఘ్నాలను తొలగించే విఘ్నేశ్వరుని జన్మదినం. ఏ శుభకార్యానికైనా ముందు మొదట పూజించే దేవుడు గణపతి.",
      "ఇంట్లో మట్టి విగ్రహాన్ని ప్రతిష్ఠించి 21 రకాల పత్రి, ఉండ్రాళ్ళు, కుడుములతో పూజించి, వ్రత కథ అనంతరం నిమజ్జనం చేస్తారు.",
      "పూజ మధ్యాహ్న సమయంలో, చవితి తిథి ఉన్నప్పుడు చేయడం సంప్రదాయం. ఏకవింశతి పత్ర పూజలో 21 పత్రాలు గణపతి నామాలతో సమర్పిస్తారు. చివర వినాయక వ్రత కథ వినడం తప్పనిసరి — చవితి రాత్రి చంద్రుని చూసిన దోషం తొలగుతుందని విశ్వాసం.",
      "తెలుగు రాష్ట్రాలలో ఇంటి పూజల నుండి పెద్ద మండపాల వరకు వేడుకలు జరుగుతాయి; కాణిపాకం వరసిద్ధి వినాయక ఆలయంలో బ్రహ్మోత్సవాలు ఈ రోజులలోనే జరుగుతాయి. అనంత చతుర్దశి నాడు నిమజ్జనంతో పండుగ ముగుస్తుంది.",
    ],
    vrathamSlug: "vinayaka",
  },
  "dussehra": {
    image: `${IMG}/gopuram.jpg`,
    aboutEn: [
      "Dussehra (Vijayadashami) marks the victory of good over evil — the triumph of Goddess Durga over Mahishasura and of Lord Rama over Ravana.",
      "It is celebrated as the most auspicious day to begin new ventures, learning and the worship of weapons and tools (Ayudha Puja).",
      "Vijayadashami concludes the nine nights of Devi Navaratri. In the Telugu states, Vijayawada's Kanaka Durga temple celebrates Navaratri on a grand scale, homes display bommala koluvu (arranged dolls), and on Dashami people perform Shami puja and exchange shami (jammi) leaves as 'gold', seeking victory in their endeavours.",
      "The aparahna (afternoon) period of Dashami is considered the vijaya muhurtam — traditionally the best time of the whole year to start education (aksharabhyasam), new business, or any important undertaking, no separate muhurtam needed.",
    ],
    aboutTe: [
      "దసరా (విజయదశమి) చెడుపై మంచి సాధించిన విజయానికి ప్రతీక — దుర్గాదేవి మహిషాసురునిపై, శ్రీరాముడు రావణునిపై సాధించిన విజయం.",
      "కొత్త పనులు, విద్యాభ్యాసం ప్రారంభించడానికి, ఆయుధ పూజకు అత్యంత శుభప్రదమైన రోజుగా జరుపుకుంటారు.",
      "దేవీ నవరాత్రుల ముగింపు రోజు విజయదశమి. విజయవాడ కనకదుర్గమ్మ ఆలయంలో నవరాత్రి ఉత్సవాలు వైభవంగా జరుగుతాయి; ఇళ్లలో బొమ్మల కొలువు పెడతారు. దశమి నాడు శమీ పూజ చేసి జమ్మి ఆకులను బంగారంగా పంచుకుంటారు.",
      "దశమి అపరాహ్ణ సమయం విజయ ముహూర్తం — అక్షరాభ్యాసం, కొత్త వ్యాపారం, ఏ ముఖ్యమైన పని ప్రారంభానికైనా ప్రత్యేక ముహూర్తం అవసరం లేని, సంవత్సరంలోనే అత్యుత్తమ సమయంగా భావిస్తారు.",
    ],
  },
  "deepavali": {
    image: `${IMG}/lamp.jpg`,
    aboutEn: [
      "Deepavali, the festival of lights, celebrates the victory of light over darkness and knowledge over ignorance.",
      "Homes are lit with rows of lamps, Goddess Lakshmi is worshipped for prosperity, and the day is filled with sweets, new clothes and fireworks.",
      "In the Telugu tradition the festival begins with Naraka Chaturdashi — an oil bath before sunrise recalling Satyabhama and Krishna's victory over Narakasura — followed by Deepavali Amavasya evening, when Lakshmi puja is performed during pradosha kalam and rows of deepams are lit at the doorstep.",
      "The days around Deepavali are also observed as Dhanteras (buying gold or new vessels), and the day after as Balipadyami, welcoming the generous king Bali. Kartika masam, the month of lamps, begins immediately after.",
    ],
    aboutTe: [
      "దీపావళి దీపాల పండుగ — చీకటిపై వెలుగు, అజ్ఞానంపై జ్ఞానం సాధించిన విజయానికి ప్రతీక.",
      "ఇళ్ళను దీపాల వరుసలతో అలంకరించి, సంపద కోసం లక్ష్మీ దేవిని పూజించి, తీపి-కొత్త బట్టలు-బాణసంచాతో జరుపుకుంటారు.",
      "తెలుగు సంప్రదాయంలో పండుగ నరక చతుర్దశితో మొదలవుతుంది — సత్యభామా సమేత శ్రీకృష్ణుడు నరకాసురుని వధించిన విజయానికి గుర్తుగా సూర్యోదయానికి ముందే తలంటు స్నానం. అమావాస్య సాయంత్రం ప్రదోష కాలంలో లక్ష్మీ పూజ చేసి గుమ్మం ముందు దీపాల వరుసలు వెలిగిస్తారు.",
      "దీపావళి ముందు ధన త్రయోదశి (బంగారం, కొత్త పాత్రల కొనుగోలు), మరుసటి రోజు బలి పాడ్యమి జరుపుకుంటారు. వెంటనే దీపాల మాసమైన కార్తీక మాసం ప్రారంభమవుతుంది.",
    ],
  },
  "ugadi": {
    image: `${IMG}/manuscript.jpg`,
    aboutEn: [
      "Ugadi marks the Telugu New Year — the beginning of a new samvatsara. The day starts with an oil bath, new clothes and the reading of the year's panchangam (panchanga sravanam).",
      "Ugadi pachadi, blending six tastes, is shared as a reminder that the coming year holds all the flavours of life.",
      "The six ingredients each carry a meaning: neem flowers (sorrow), jaggery (happiness), raw mango (surprise), tamarind (disgust), green chilli (anger) and salt (fear of the unknown) — accepted together as the year's blessings. Panchanga sravanam, the ceremonial reading of the new samvatsara's forecasts, is held at temples and homes in the evening.",
    ],
    aboutTe: [
      "ఉగాది తెలుగు సంవత్సరాది — కొత్త సంవత్సర ఆరంభం. తైలాభ్యంగన స్నానం, కొత్త బట్టలు, పంచాంగ శ్రవణంతో రోజు మొదలవుతుంది.",
      "ఆరు రుచుల కలయికైన ఉగాది పచ్చడి జీవితంలోని అన్ని అనుభవాలకు ప్రతీకగా పంచుకుంటారు.",
      "వేప పువ్వు (దుఃఖం), బెల్లం (సంతోషం), మామిడి (ఆశ్చర్యం), చింతపండు (అసహ్యం), పచ్చిమిర్చి (కోపం), ఉప్పు (భయం) — ఆరు రుచులు సంవత్సరంలోని అనుభవాలన్నింటినీ స్వీకరించడానికి ప్రతీక. సాయంత్రం ఆలయాలలో, ఇళ్లలో కొత్త సంవత్సర ఫలితాలు తెలిపే పంచాంగ శ్రవణం జరుగుతుంది.",
    ],
  },
  "makara-sankranti": {
    image: `${IMG}/prasadam.jpg`,
    aboutEn: [
      "Makara Sankranti is the harvest festival, marking the sun's transit into Capricorn (Makara) and the start of its northward journey (Uttarayana).",
      "Celebrated over three days — Bhogi, Sankranti and Kanuma — with bonfires, rangoli, sweets made of sesame and jaggery, and gratitude to cattle and the harvest.",
      "Bhogi begins before dawn with bonfires of old belongings; children are showered with regi pallu (jujube fruits) in the bhogi pallu ritual. On Sankranti day, homes glow with rangavalli muggulu and gobbemmalu, gangireddu bullocks and Haridasu singers go door to door, and families fly kites and share ariselu, chakinalu and nuvvula laddu.",
      "Kanuma honours cattle and the farm; the day after, Mukkanuma, closes the festival with family feasts. Uttarayana, beginning this day, is considered the auspicious half of the year for weddings and new beginnings.",
    ],
    aboutTe: [
      "మకర సంక్రాంతి పంట పండుగ — సూర్యుడు మకర రాశిలోకి ప్రవేశించి ఉత్తరాయణం ప్రారంభమయ్యే రోజు.",
      "భోగి, సంక్రాంతి, కనుమ — మూడు రోజులు భోగి మంటలు, ముగ్గులు, నువ్వులు-బెల్లం తీపి, పశువుల పూజతో జరుపుకుంటారు.",
      "భోగి నాడు తెల్లవారుజామున భోగి మంటలు వేసి, పిల్లలకు భోగి పళ్ళు (రేగి పళ్ళు) పోస్తారు. సంక్రాంతి రోజు రంగవల్లి ముగ్గులు, గొబ్బెమ్మలు, ఇంటింటికీ వచ్చే గంగిరెద్దులు, హరిదాసు కీర్తనలు; అరిసెలు, చకినాలు, నువ్వుల లడ్డూలతో పండుగ శోభిస్తుంది. గాలిపటాలు ఎగురవేస్తారు.",
      "కనుమ నాడు పశువులను పూజిస్తారు; ముక్కనుమతో పండుగ ముగుస్తుంది. ఈ రోజు నుండి ప్రారంభమయ్యే ఉత్తరాయణం వివాహాలు, శుభకార్యాలకు అనుకూలమైన పుణ్యకాలంగా భావిస్తారు.",
    ],
  },
  "maha-shivaratri": {
    image: `${IMG}/temple.jpg`,
    aboutEn: [
      "Maha Shivaratri, the great night of Lord Shiva, is observed with fasting, an all-night vigil (jagarana) and the chanting of Om Namah Shivaya.",
      "Devotees offer bilva leaves and perform abhishekam to the Shiva linga through the four quarters of the night.",
    ],
    aboutTe: [
      "మహా శివరాత్రి పరమశివుని మహా రాత్రి — ఉపవాసం, రాత్రి జాగరణ, ఓం నమః శివాయ జపంతో ఆచరిస్తారు.",
      "భక్తులు బిల్వ దళాలు సమర్పించి, నాలుగు యామాలలో శివలింగానికి అభిషేకం చేస్తారు.",
    ],
  },
  "sri-rama-navami": {
    image: `${IMG}/gopuram.jpg`,
    aboutEn: [
      "Sri Rama Navami celebrates the birth of Lord Rama, the seventh avatar of Vishnu and the embodiment of dharma.",
      "The day is marked by the Sita Rama Kalyanam (celestial wedding), recitation of the Ramayana and distribution of panakam and vada pappu.",
    ],
    aboutTe: [
      "శ్రీ రామ నవమి విష్ణువు ఏడవ అవతారం, ధర్మ స్వరూపుడైన శ్రీరాముని జన్మదినం.",
      "సీతారాముల కల్యాణం, రామాయణ పారాయణం, పానకం-వడపప్పు పంపిణీతో జరుపుకుంటారు.",
    ],
  },
  "hanuman-jayanti": {
    image: `${IMG}/temple.jpg`,
    aboutEn: [
      "Hanuman Jayanti celebrates the birth of Lord Hanuman, the devoted servant of Rama and the symbol of strength, courage and selfless devotion.",
    ],
    aboutTe: [
      "హనుమాన్ జయంతి శ్రీరాముని పరమ భక్తుడు, బలం-ధైర్యం-నిష్కామ భక్తికి ప్రతీక అయిన ఆంజనేయుని జన్మదినం.",
    ],
  },
  "ekadashi-special": {
    image: `${IMG}/vishnu.jpg`,
    aboutEn: [
      "Vaikunta Ekadashi is the most sacred of all Ekadashis, when the Vaikunta Dwaram (gateway to heaven) is believed to open.",
      "Devotees fast, stay awake through the night, and pass through the Uttara Dwaram at Vishnu temples such as Tirumala.",
    ],
    aboutTe: [
      "వైకుంఠ ఏకాదశి అన్ని ఏకాదశులలో అత్యంత పవిత్రమైనది — ఈ రోజు వైకుంఠ ద్వారం తెరుచుకుంటుందని నమ్ముతారు.",
      "భక్తులు ఉపవాసం, రాత్రి జాగరణ చేసి, తిరుమల వంటి విష్ణు ఆలయాలలో ఉత్తర ద్వారం గుండా దర్శనం చేసుకుంటారు.",
    ],
  },
  "kartika-purnima": {
    image: `${IMG}/lamp.jpg`,
    aboutEn: [
      "Kartika Purnima, the full moon of the sacred month of Kartika, is celebrated by lighting rows of lamps and floating them on rivers.",
      "It is especially auspicious for worship of Lord Shiva and Vishnu and for charity and holy baths.",
    ],
    aboutTe: [
      "కార్తీక పౌర్ణమి పవిత్ర కార్తీక మాసంలోని పూర్ణిమ — దీపాల వరుసలు వెలిగించి నదులలో దీపాలు వదులుతారు.",
      "శివ-కేశవుల ఆరాధనకు, దానధర్మాలకు, పుణ్యస్నానాలకు విశేషమైన రోజు.",
    ],
  },
  "vasant-panchami": {
    image: `${IMG}/lotus.jpg`,
    aboutEn: [
      "Vasant Panchami heralds the arrival of spring and is dedicated to Goddess Saraswati, the deity of knowledge, music and the arts.",
    ],
    aboutTe: [
      "వసంత పంచమి వసంత ఋతువు ఆగమనానికి, విద్య-సంగీత-కళల అధిదేవత సరస్వతీ దేవికి అంకితమైన పండుగ.",
    ],
  },
  holi: {
    image: `${IMG}/lotus.jpg`,
    aboutEn: [
      "Holi, the festival of colours, celebrates the arrival of spring and the triumph of devotion, recalling the story of Prahlada and Holika.",
    ],
    aboutTe: [
      "హోలీ రంగుల పండుగ — వసంత ఆగమనానికి, ప్రహ్లాద-హోలిక కథను స్మరిస్తూ భక్తి విజయానికి ప్రతీక.",
    ],
  },
  "akshaya-tritiya": {
    image: `${IMG}/lotus.jpg`,
    aboutEn: [
      "Akshaya Tritiya is considered one of the most auspicious days of the year, when any venture begun or charity given is believed to bring everlasting (akshaya) results.",
    ],
    aboutTe: [
      "అక్షయ తృతీయ సంవత్సరంలోని అత్యంత శుభప్రదమైన రోజులలో ఒకటి — ఈ రోజు ప్రారంభించిన పని, చేసిన దానం అక్షయ ఫలితాలనిస్తుందని నమ్ముతారు.",
    ],
  },
  "nagula-chavithi": {
    image: `${IMG}/temple.jpg`,
    aboutEn: [
      "Nagula Chavithi is observed to worship the serpent gods (Naga devatas) for the well-being and protection of one's children and family.",
      "Observed on Kartika Shukla Chaturthi, soon after Deepavali, women fast and visit a putta (anthill or snake shrine) to offer milk, eggs, chalimidi and turmeric-kumkuma to the Naga devata, praying for children's health and for relief from sarpa dosha. Many also worship Subrahmanya Swamy, the lord of serpents, on this day.",
    ],
    aboutTe: [
      "నాగుల చవితి సంతాన క్షేమం, కుటుంబ రక్షణ కోసం నాగ దేవతలను ఆరాధించే పండుగ.",
      "దీపావళి తర్వాత వచ్చే కార్తీక శుద్ధ చవితి నాడు స్త్రీలు ఉపవాసం ఉండి పుట్ట వద్దకు వెళ్లి పాలు, చలిమిడి, పసుపు-కుంకుమ సమర్పిస్తారు. పిల్లల ఆరోగ్యం, సర్ప దోష నివారణ కోసం ప్రార్థిస్తారు. చాలా మంది ఈ రోజు నాగరాజైన సుబ్రహ్మణ్యేశ్వర స్వామిని కూడా పూజిస్తారు.",
    ],
  },
  "kalabhairava-ashtami": {
    image: `https://mytelugupanchangam.space${BHAIRAVA_IMG}/kathmandu-kala-bhairava.jpg`,
    gallery: [
      { src: `${BHAIRAVA_IMG}/kathmandu-kala-bhairava.jpg`, captionEn: "Kala Bhairava, Kathmandu Durbar Square", captionTe: "కాలభైరవుడు, ఖాట్మండు దర్బార్ స్క్వేర్", credit: "Im sujit007", license: "CC BY-SA 4.0", sourceUrl: `${COMMONS}Nepal_-_Kathmandu_-_Durbar_Square_-_Kala_Bhairava.jpg` },
      { src: `${BHAIRAVA_IMG}/bhairava-painting.jpg`, captionEn: "Bhairava with his dog, traditional gouache painting", captionTe: "శునక వాహనంతో భైరవుడు, సంప్రదాయ చిత్రం", credit: "Unknown artist", license: "Public domain", sourceUrl: `${COMMONS}Bhairava_drawing.jpg` },
      { src: `${BHAIRAVA_IMG}/srisailam-kala-bhairava-temple.jpg`, captionEn: "Kala Bhairava temple, Srisailam", captionTe: "కాలభైరవ ఆలయం, శ్రీశైలం", credit: "Adityamadhav83", license: "CC BY 4.0", sourceUrl: `${COMMONS}Kala_Bhairava_Temple_view_in_Srisailam.jpg` },
      { src: `${BHAIRAVA_IMG}/asitanga-bhairava-ujjain.jpg`, captionEn: "Asitanga Bhairava, 10th-century sculpture from Ujjain", captionTe: "అసితాంగ భైరవుడు, ఉజ్జయినీ శిల్పం (10వ శతాబ్దం)", credit: "MANGAL", license: "CC BY-SA 4.0", sourceUrl: `${COMMONS}Bhairav_10AD.jpg` },
      { src: `${BHAIRAVA_IMG}/tirunedunkulam-kala-bhairava.jpg`, captionEn: "Kala Bhairava, Nedungalanathar Temple, Tirunedunkulam", captionTe: "కాలభైరవుడు, నెడుంగళనాథర్ ఆలయం, తిరునెడుంకుళం", credit: "K.Sreeram", license: "CC0", sourceUrl: `${COMMONS}Kala_Bhairava_At_Tirunedunkulam_Nedungalanathar_Temple.jpg` },
      { src: `${BHAIRAVA_IMG}/dancing-bhairava-indian-museum.jpg`, captionEn: "Dancing Bhairava, Indian Museum, Kolkata", captionTe: "నృత్య భైరవుడు, ఇండియన్ మ్యూజియం, కోల్‌కతా", credit: "Kritzolina", license: "CC BY-SA 4.0", sourceUrl: `${COMMONS}Dancing_Bhairava_in_the_Indian_Museum,_Kolkata_02.jpg` },
      { src: `${BHAIRAVA_IMG}/durbar-square-kala-bhairava.jpg`, captionEn: "Kala Bhairava stone relief, Kathmandu", captionTe: "కాలభైరవ శిలా విగ్రహం, ఖాట్మండు", credit: "Jorge Láscar", license: "CC BY 2.0", sourceUrl: `${COMMONS}Kala_Bhairava_crushing_the_demon_Vetalaat_-_Durbar_Square_(17827814631).jpg` },
      { src: `${BHAIRAVA_IMG}/lacma-bhairava-tamil-nadu.jpg`, captionEn: "Shiva as Bhairava, 13th-century Tamil Nadu (LACMA)", captionTe: "భైరవ రూపంలో శివుడు, తమిళనాడు, 13వ శతాబ్దం", credit: "Los Angeles County Museum of Art", license: "Public domain", sourceUrl: `${COMMONS}Shiva_as_Bhairava_LACMA_M.70.42.4_(1_of_7).jpg` },
    ],
    aboutEn: [
      "Kalabhairava Ashtami (Kalabhairava Jayanti) marks the appearance of Lord Kalabhairava, the fierce form of Shiva and the lord of time (kala). The Shiva Purana tells how Bhairava emerged from Shiva to humble Brahma's pride and severed his fifth head; the skull stayed fixed to his hand until he reached Kashi, where it finally fell. Ever since, Kalabhairava has been the kshetrapala — the guardian, or 'Kotwal' — of Kashi.",
      "In the Telugu (amanta) calendar it falls on Kartika Bahula Ashtami, the same day that north Indian (purnimanta) calendars call Margashirsha Krishna Ashtami. The Krishna Ashtami of every month is a Kalashtami, but this one, his jayanti, is the most important of the year.",
      "Bhairava is also worshipped as the Ashta Bhairavas, eight forms that guard the eight directions: Asitanga, Ruru, Chanda, Krodha, Unmatta, Kapala, Bhishana and Samhara Bhairava. Many devotees honour all eight on this day.",
      "Devotees fast through the day and worship Bhairava in the evening and at night, the time most sacred to him. Lamps are lit with sesame or mustard oil, and black sesame, urad dal vadas, flowers and bilva leaves are offered. Reciting Adi Shankaracharya's Kalabhairava Ashtakam is a central part of the worship. Dogs, Bhairava's vahana, are fed with care on this day.",
      "Worshipping Kalabhairava is believed to remove fear, protect from harm and ease the effects of Shani and Rahu. Bhairava stands as guardian in many Shiva temples, so devotees visit their local Shiva temple for darshan; and for pilgrims to Kashi, a visit to Kalabhairava is traditionally the first step, since a Kashi yatra is considered incomplete without his blessing.",
    ],
    aboutTe: [
      "కాలభైరవాష్టమి (కాలభైరవ జయంతి) శివుని ఉగ్ర రూపమైన, కాలానికి అధిపతి అయిన కాలభైరవుడు అవతరించిన రోజు. బ్రహ్మదేవుని అహంకారాన్ని అణచడానికి శివుని నుండి భైరవుడు ఉద్భవించి బ్రహ్మ ఐదవ శిరస్సును ఖండించాడని శివపురాణం చెబుతుంది. ఆ కపాలం ఆయన చేతికి అంటుకుని, కాశీ చేరాకే విడిపోయింది. అప్పటి నుండి కాలభైరవుడు కాశీ క్షేత్రపాలకుడు — 'కాశీ కొత్వాల్'.",
      "తెలుగు (అమాంత) పంచాంగం ప్రకారం ఇది కార్తీక బహుళ అష్టమి నాడు వస్తుంది; ఉత్తర భారత (పూర్ణిమాంత) పంచాంగాలలో ఇదే రోజును మార్గశిర కృష్ణ అష్టమి అంటారు. ప్రతి నెలా బహుళ అష్టమి కాలాష్టమి అయినా, ఆయన జయంతి అయిన ఈ అష్టమి సంవత్సరంలో అత్యంత ముఖ్యమైనది.",
      "అష్ట దిక్కులను కాపాడే ఎనిమిది రూపాలుగా — అసితాంగ, రురు, చండ, క్రోధ, ఉన్మత్త, కపాల, భీషణ, సంహార భైరవులుగా — భైరవుడు అష్టభైరవులుగా కూడా పూజలందుకుంటాడు. చాలా మంది భక్తులు ఈ రోజు ఎనిమిది రూపాలనూ స్మరిస్తారు.",
      "భక్తులు పగలంతా ఉపవాసం ఉండి, భైరవునికి ప్రీతికరమైన సాయంత్రం, రాత్రి వేళల్లో పూజిస్తారు. నువ్వుల నూనె లేదా ఆవ నూనెతో దీపాలు వెలిగించి, నల్ల నువ్వులు, మినప గారెలు, పూలు, బిల్వ పత్రాలు సమర్పిస్తారు. ఆదిశంకరాచార్యులు రచించిన కాలభైరవాష్టకం పఠించడం ఈ పూజలో ప్రధానం. భైరవుని వాహనమైన శునకాలకు ఈ రోజు ఆహారం పెడతారు.",
      "కాలభైరవుని ఆరాధన భయాన్ని తొలగించి, ఆపదల నుండి రక్షించి, శని, రాహు దోషాల ప్రభావాన్ని తగ్గిస్తుందని విశ్వాసం. అనేక శివాలయాలలో భైరవుడు క్షేత్రపాలకుడిగా ఉంటాడు, కాబట్టి భక్తులు తమ దగ్గరలోని శివాలయాన్ని దర్శిస్తారు. కాశీ యాత్రికులు మొదట కాలభైరవుని దర్శించుకోవడం సంప్రదాయం — ఆయన అనుగ్రహం లేనిదే కాశీ యాత్ర సంపూర్ణం కాదని నమ్మకం.",
    ],
    videos: [
      {
        youtubeId: "gFRpoyEaNWo",
        headingEn: "How to observe — video",
        headingTe: "ఎలా ఆచరించాలి — వీడియో",
      title: "Upcoming Kalabhairava Jayanti Sadhana | 2026",
      channel: "Rajarshi Nandy",
      noteEn: "Rajarshi Nandy explains how to observe Kalabhairava Jayanti 2026 — the sadhana, deepa daan and what to offer.",
      noteTe: "కాలభైరవ జయంతి 2026 ఎలా ఆచరించాలో — సాధన, దీపదానం, నైవేద్యాల గురించి రాజర్షి నంది వివరణ (ఆంగ్లంలో).",
      },
      {
        youtubeId: "15A9Fp09QzY",
        headingEn: "Kalabhairava Ashtakam",
        headingTe: "కాలభైరవాష్టకం",
        title: "Kalabhairavashtakam — Telugu lyrics and meaning",
        channel: "Raghava Reddy Videos",
        noteEn: "Adi Shankaracharya's Kalabhairava Ashtakam with Telugu lyrics and meaning — recite or listen along during the puja.",
        noteTe: "ఆదిశంకరాచార్య విరచిత కాలభైరవాష్టకం — తెలుగు సాహిత్యం, భావంతో. పూజ సమయంలో పఠించండి లేదా వింటూ పాడండి.",
      },
    ],
  },
};

export function festivalContent(id: string): FestivalContent | undefined {
  const key = id.replace(/-\d{4}$/, "");
  return CONTENT[key];
}

export function festivalImage(id: string): string {
  return festivalContent(id)?.image ?? FALLBACK_IMAGE;
}
