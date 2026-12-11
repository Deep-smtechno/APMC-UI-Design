import type { Lang } from "./i18n";

export type Commodity = {
  id: string;
  names: Record<Lang, string>;
  category: Record<Lang, string>;
  fav: boolean;
  active: boolean;
  min: number;
  max: number;
  modal: number;
  subOf?: string; // set when this is a named sub-type/variety of the parent commodity with this id
};

const veg = { en: "Vegetable", hi: "सब्ज़ी", gu: "શાકભાજી" };
const bulb = { en: "Bulb / Root", hi: "कंद", gu: "કંદ" };
const fruit = { en: "Fruit", hi: "फल", gu: "ફળ" };
const leafy = { en: "Leafy Greens", hi: "पत्तेदार भाजी", gu: "ભાજી" };
const spice = { en: "Spice", hi: "मसाला", gu: "મસાલા" };
const flower = { en: "Flowers", hi: "फूल", gu: "ફુલ" };

export const commodities: Commodity[] = [
  { id: "c1", names: { en: "Potato (Batata)", hi: "आलू (बटाटा)", gu: "બટાટા" }, category: bulb, fav: true, active: true, min: 14, max: 22, modal: 18 },
  { id: "c2", names: { en: "Onion (Kanda)", hi: "प्याज़ (कांदा)", gu: "કાંદા" }, category: bulb, fav: true, active: true, min: 20, max: 34, modal: 27 },
  { id: "c3", names: { en: "Garlic (Lasan)", hi: "लहसुन (लसण)", gu: "લસણ" }, category: bulb, fav: true, active: true, min: 90, max: 160, modal: 120 },
  { id: "c4", names: { en: "Tomato (Tameta)", hi: "टमाटर (टामेटा)", gu: "ટામેટા" }, category: veg, fav: true, active: true, min: 18, max: 40, modal: 28 },
  { id: "c5", names: { en: "Brinjal (Ringan)", hi: "बैंगन (रिंगण)", gu: "રીંગણ" }, category: veg, fav: false, active: true, min: 22, max: 38, modal: 30 },
  { id: "c6", names: { en: "Cabbage (Kobi)", hi: "पत्ता गोभी (कोबी)", gu: "કોબી" }, category: veg, fav: false, active: true, min: 12, max: 20, modal: 16 },
  { id: "c7", names: { en: "Chilli (Marcha)", hi: "मिर्च (मरचा)", gu: "મરચાં" }, category: veg, fav: true, active: true, min: 40, max: 80, modal: 60 },
  { id: "c8", names: { en: "Okra (Bhinda)", hi: "भिंडी (भिंडा)", gu: "ભીંડા" }, category: veg, fav: false, active: true, min: 30, max: 55, modal: 42 },
  { id: "c9", names: { en: "Bottle Gourd (Dudhi)", hi: "लौकी (दूधी)", gu: "દૂધી" }, category: veg, fav: false, active: true, min: 14, max: 26, modal: 20 },
  { id: "c10", names: { en: "Bitter Gourd (Karela)", hi: "करेला", gu: "કારેલા" }, category: veg, fav: false, active: true, min: 35, max: 60, modal: 48 },
  { id: "c11", names: { en: "Cluster Bean (Gavar)", hi: "ग्वार", gu: "ગવાર" }, category: veg, fav: false, active: true, min: 40, max: 70, modal: 55 },
  { id: "c12", names: { en: "Ridge Gourd (Turia)", hi: "तुरई (तुरिया)", gu: "તુરિયા" }, category: veg, fav: false, active: false, min: 28, max: 48, modal: 38 },

  // Sakbhaji list — ખેતીવાડી ઉત્પન્ન બજાર સમિતિ, સુરત (items already present above are not repeated)
  { id: "c13", names: { en: "Sweet Potato (Shakariya)", hi: "शकरकंद (शक्करिया)", gu: "શક્કરીયા" }, category: bulb, fav: false, active: true, min: 20, max: 35, modal: 28 },
  { id: "c14", names: { en: "Elephant Foot Yam (Suran)", hi: "सूरन (जिमीकंद)", gu: "સુરણ" }, category: bulb, fav: false, active: true, min: 25, max: 45, modal: 35 },
  { id: "c15", names: { en: "Purple Yam - Round (Ratalu)", hi: "रतालू - गोल", gu: "રતાળુ (ગોળ)" }, category: bulb, fav: false, active: true, min: 30, max: 50, modal: 40, subOf: "c95" },
  { id: "c16", names: { en: "Purple Yam - Long (Ratalu)", hi: "रतालू - लंबा", gu: "રતાળુ (લાંબો)" }, category: bulb, fav: false, active: true, min: 30, max: 50, modal: 40, subOf: "c95" },
  { id: "c17", names: { en: "White Desi Brinjal (Ringan)", hi: "सफेद देसी बैंगन", gu: "સફેદ દેશી રીંગણ" }, category: veg, fav: false, active: true, min: 20, max: 38, modal: 28, subOf: "c5" },
  { id: "c18", names: { en: "Pink Brinjal (Ringan)", hi: "गुलाबी बैंगन", gu: "ગુલાબી રીંગણ" }, category: veg, fav: false, active: true, min: 20, max: 38, modal: 28, subOf: "c5" },
  { id: "c19", names: { en: "Polyster Brinjal (Ringan)", hi: "पॉलिस्टर बैंगन", gu: "પોલિસ્ટર રીંગણ" }, category: veg, fav: false, active: true, min: 22, max: 40, modal: 30, subOf: "c5" },
  { id: "c20", names: { en: "Salli Brinjal (Ringan)", hi: "सल्ली बैंगन", gu: "સલ્લી રીંગણ" }, category: veg, fav: false, active: true, min: 22, max: 40, modal: 30, subOf: "c5" },
  { id: "c21", names: { en: "Bharta Brinjal (Ringan)", hi: "भरता बैंगन", gu: "ભરથા રીંગણ" }, category: veg, fav: false, active: true, min: 24, max: 42, modal: 32, subOf: "c5" },
  { id: "c22", names: { en: "Cauliflower (Flower)", hi: "फूलगोभी", gu: "ફ્લાવર" }, category: veg, fav: false, active: true, min: 18, max: 32, modal: 24 },
  { id: "c23", names: { en: "French Bean (Fansi)", hi: "फ्रेंच बीन (फणसी)", gu: "ફણસી" }, category: veg, fav: false, active: true, min: 35, max: 60, modal: 46 },
  { id: "c24", names: { en: "Cowpea (Choli)", hi: "लोबिया (चोली)", gu: "ચોળી" }, category: veg, fav: false, active: true, min: 30, max: 55, modal: 42 },
  { id: "c25", names: { en: "Vaal Beans (Valok)", hi: "वाल (वालोक)", gu: "વાલોક" }, category: veg, fav: false, active: true, min: 35, max: 60, modal: 46 },
  { id: "c26", names: { en: "Flat Bean (Papdi)", hi: "पापड़ी", gu: "પાપડી" }, category: veg, fav: false, active: true, min: 30, max: 55, modal: 42 },
  { id: "c27", names: { en: "Pigeon Pea Pods (Tuver Sing)", hi: "तुवर सिंग", gu: "તુવેરસીંગ" }, category: veg, fav: false, active: true, min: 25, max: 45, modal: 35 },
  { id: "c28", names: { en: "Ivy Gourd (Gilodha)", hi: "टिंडोरा (गिलोडा)", gu: "ગીલોડા" }, category: veg, fav: false, active: true, min: 30, max: 55, modal: 42 },
  { id: "c29", names: { en: "Kaju Bitter Gourd (Kaju Karela)", hi: "काजू करेला", gu: "કાજુ કારેલા" }, category: veg, fav: false, active: true, min: 38, max: 62, modal: 50 },
  { id: "c30", names: { en: "Drumstick (Saragva Sing)", hi: "सहजन (सरगवा सिंग)", gu: "સરગવાસીંગ" }, category: veg, fav: false, active: true, min: 35, max: 60, modal: 46 },
  { id: "c31", names: { en: "Pointed Gourd (Parwal)", hi: "परवल", gu: "પરવળ" }, category: veg, fav: false, active: true, min: 30, max: 50, modal: 40 },
  { id: "c32", names: { en: "Long Cucumber (Chibhada)", hi: "चिभड़ा", gu: "ચીભડા" }, category: veg, fav: false, active: true, min: 12, max: 22, modal: 16 },
  { id: "c33", names: { en: "Pumpkin (Kolu)", hi: "कद्दू (कोळू)", gu: "કોળુ" }, category: veg, fav: false, active: true, min: 10, max: 20, modal: 14 },
  { id: "c34", names: { en: "White Cucumber (Kankdi)", hi: "सफेद खीरा", gu: "સફેદ કાંકડી" }, category: veg, fav: false, active: true, min: 12, max: 22, modal: 16, subOf: "c97" },
  { id: "c35", names: { en: "Green Cucumber (Kankdi)", hi: "हरा खीरा", gu: "લીલી કાંકડી" }, category: veg, fav: false, active: true, min: 12, max: 22, modal: 16, subOf: "c97" },
  { id: "c36", names: { en: "Spine Gourd (Kantola)", hi: "ककोड़ा (कंटोला)", gu: "કંટોલા" }, category: veg, fav: false, active: true, min: 45, max: 75, modal: 58 },
  { id: "c37", names: { en: "Round Gourd (Tindas)", hi: "टिंडा", gu: "ટીંડશ" }, category: veg, fav: false, active: true, min: 25, max: 42, modal: 32 },
  { id: "c38", names: { en: "Carrot (Gajar)", hi: "गाजर", gu: "ગાજર" }, category: veg, fav: false, active: true, min: 18, max: 30, modal: 22 },
  { id: "c39", names: { en: "Radish Pods (Mogri)", hi: "मोगरी", gu: "મોગરી" }, category: veg, fav: false, active: true, min: 20, max: 36, modal: 26 },
  { id: "c40", names: { en: "Green Peas Pods (Vatana Sing)", hi: "मटर की फली (वटाणा सिंग)", gu: "વટાણાસીંગ" }, category: veg, fav: false, active: true, min: 40, max: 70, modal: 54 },
  { id: "c41", names: { en: "G-4 Green Chilli (Marcha)", hi: "जी-4 मिर्च", gu: "જી.ફોર મરચા" }, category: veg, fav: false, active: true, min: 35, max: 65, modal: 48, subOf: "c7" },
  { id: "c42", names: { en: "Sitara Green Chilli (Marcha)", hi: "सितारा मिर्च", gu: "સીતારા મરચા" }, category: veg, fav: false, active: true, min: 35, max: 65, modal: 48, subOf: "c7" },
  { id: "c43", names: { en: "Fafda Green Chilli (Marcha)", hi: "फाफड़ा मिर्च", gu: "ફાફડા મરચા" }, category: veg, fav: false, active: true, min: 38, max: 68, modal: 50, subOf: "c7" },
  { id: "c44", names: { en: "Picador Green Chilli (Marcha)", hi: "पिकाडोर मिर्च", gu: "પીકાડોર મરચા" }, category: veg, fav: false, active: true, min: 40, max: 70, modal: 55, subOf: "c7" },
  { id: "c45", names: { en: "Capsicum - Green (Simla)", hi: "शिमला मिर्च - हरी", gu: "સીમલા" }, category: veg, fav: false, active: true, min: 30, max: 55, modal: 40 },
  { id: "c46", names: { en: "Capsicum - Red/Yellow (Simla)", hi: "शिमला मिर्च - लाल-पीली", gu: "લાલ-પીળા સીમલા" }, category: veg, fav: false, active: true, min: 60, max: 100, modal: 78 },
  { id: "c47", names: { en: "Ginger (Adu)", hi: "अदरक", gu: "આદુ" }, category: spice, fav: false, active: true, min: 60, max: 110, modal: 80 },
  { id: "c48", names: { en: "Green Turmeric (Haldar)", hi: "हरी हल्दी", gu: "લીલી હળદર" }, category: spice, fav: false, active: true, min: 40, max: 70, modal: 52 },
  { id: "c49", names: { en: "Mango Ginger (Amba Haldar)", hi: "आम हल्दी", gu: "આંબા હળદર" }, category: spice, fav: false, active: true, min: 45, max: 75, modal: 58 },
  { id: "c50", names: { en: "Lemon (Limbu)", hi: "नींबू", gu: "લીંબુ" }, category: fruit, fav: false, active: true, min: 40, max: 80, modal: 55 },
  { id: "c51", names: { en: "Rajapuri Mango (Keri)", hi: "राजापुरी आम", gu: "રાજાપુરી" }, category: fruit, fav: false, active: true, min: 40, max: 70, modal: 52, subOf: "c94" },
  { id: "c52", names: { en: "Alphonso Mango (Hafus)", hi: "हाफुस (अल्फांसो) आम", gu: "હાફુસ" }, category: fruit, fav: false, active: true, min: 150, max: 280, modal: 200, subOf: "c94" },
  { id: "c53", names: { en: "Kesar Mango", hi: "केसर आम", gu: "કેસર" }, category: fruit, fav: false, active: true, min: 100, max: 200, modal: 140, subOf: "c94" },
  { id: "c54", names: { en: "Langra Mango (Langdo)", hi: "लंगड़ा आम", gu: "લંગડો" }, category: fruit, fav: false, active: true, min: 90, max: 160, modal: 120, subOf: "c94" },
  { id: "c55", names: { en: "Totapuri Mango", hi: "तोतापुरी आम", gu: "તોતાપુરી" }, category: fruit, fav: false, active: true, min: 40, max: 70, modal: 54, subOf: "c94" },
  { id: "c56", names: { en: "Desi Mango (Keri)", hi: "देसी आम", gu: "દેશી કેરી" }, category: fruit, fav: false, active: true, min: 30, max: 55, modal: 40, subOf: "c94" },
  { id: "c57", names: { en: "Neelam Mango (Keri)", hi: "नीलम आम", gu: "નીલમ કેરી" }, category: fruit, fav: false, active: true, min: 45, max: 80, modal: 58, subOf: "c94" },
  { id: "c58", names: { en: "Dasheri Mango (Keri)", hi: "दशहरी आम", gu: "દશેરી કેરી" }, category: fruit, fav: false, active: true, min: 60, max: 100, modal: 76, subOf: "c94" },
  { id: "c59", names: { en: "Pandola Mango", hi: "पंडोला आम", gu: "પંડોળા" }, category: fruit, fav: false, active: true, min: 35, max: 60, modal: 46, subOf: "c94" },
  { id: "c60", names: { en: "Sponge Gourd (Galka)", hi: "घीया तोरई (गलका)", gu: "ગલકા" }, category: veg, fav: false, active: true, min: 14, max: 24, modal: 18 },
  { id: "c61", names: { en: "Corn (Makai)", hi: "मक्का", gu: "મકાઈ" }, category: veg, fav: false, active: true, min: 15, max: 28, modal: 20 },
  { id: "c62", names: { en: "Groundnut (Magfali)", hi: "मूंगफली", gu: "મગફળી" }, category: veg, fav: false, active: true, min: 55, max: 90, modal: 70 },
  { id: "c63", names: { en: "Banana (Kela)", hi: "केला", gu: "કેળા" }, category: fruit, fav: false, active: true, min: 20, max: 35, modal: 26 },
  { id: "c64", names: { en: "Khasadiya Banana (Kela)", hi: "खासडिया केला", gu: "ખાસડિયા કેળા" }, category: fruit, fav: false, active: true, min: 22, max: 38, modal: 28 },
  { id: "c65", names: { en: "Papaya (Papaiya)", hi: "पपीता", gu: "પપૈયા" }, category: fruit, fav: false, active: true, min: 15, max: 28, modal: 20 },
  { id: "c66", names: { en: "Beetroot (Beet)", hi: "चुकंदर", gu: "બીટ" }, category: veg, fav: false, active: true, min: 16, max: 28, modal: 20 },
  { id: "c67", names: { en: "Colocasia (Arbi)", hi: "अरबी (कच्चा)", gu: "અરબી" }, category: bulb, fav: false, active: true, min: 25, max: 40, modal: 32 },
  { id: "c68", names: { en: "Indian Gooseberry (Amla)", hi: "आंवला", gu: "આમળા" }, category: fruit, fav: false, active: true, min: 25, max: 45, modal: 32 },
  { id: "c69", names: { en: "Red Cabbage (Kobij)", hi: "लाल पत्ता गोभी", gu: "લાલ કોબીજ" }, category: veg, fav: false, active: true, min: 30, max: 50, modal: 38 },
  { id: "c70", names: { en: "Broccoli (Brocali)", hi: "ब्रोकली", gu: "બ્રોકલી" }, category: veg, fav: false, active: true, min: 60, max: 100, modal: 78 },
  { id: "c71", names: { en: "Mushroom (Mashroom)", hi: "मशरूम", gu: "મશરૂમ" }, category: veg, fav: false, active: true, min: 90, max: 150, modal: 110 },
  { id: "c72", names: { en: "Baby Corn", hi: "बेबी कॉर्न", gu: "બેબી કોર્ન" }, category: veg, fav: false, active: true, min: 70, max: 120, modal: 90 },
  { id: "c73", names: { en: "Loose Flowers (Ful)", hi: "फूल", gu: "ફુલ" }, category: flower, fav: false, active: true, min: 40, max: 90, modal: 60 },
  { id: "c74", names: { en: "Spinach (Palak)", hi: "पालक", gu: "પાલક" }, category: leafy, fav: false, active: true, min: 12, max: 22, modal: 16 },
  { id: "c75", names: { en: "Mint (Fudino)", hi: "पुदीना", gu: "ફુદીનો" }, category: leafy, fav: false, active: true, min: 15, max: 25, modal: 18 },
  { id: "c76", names: { en: "Amaranth Leaves (Cholai Bhaji)", hi: "चौलाई भाजी", gu: "ચોળાઈ ભાજી" }, category: leafy, fav: false, active: true, min: 12, max: 20, modal: 15 },
  { id: "c77", names: { en: "Fenugreek - Bundled (Goti Methi)", hi: "मेथी (गोटी)", gu: "ગોટી મેથી" }, category: leafy, fav: false, active: true, min: 15, max: 25, modal: 18, subOf: "c96" },
  { id: "c78", names: { en: "Fenugreek - Small (Nani Methi)", hi: "मेथी (छोटी)", gu: "નાની મેથી" }, category: leafy, fav: false, active: true, min: 15, max: 25, modal: 18, subOf: "c96" },
  { id: "c79", names: { en: "Dill Leaves (Suva Bhaji)", hi: "सुवा भाजी", gu: "સુવાની ભાજી" }, category: leafy, fav: false, active: true, min: 12, max: 20, modal: 15 },
  { id: "c80", names: { en: "Coriander Leaves (Dhana)", hi: "धनिया पत्ती", gu: "ધાણા" }, category: leafy, fav: false, active: true, min: 20, max: 40, modal: 28 },
  { id: "c81", names: { en: "Spring Onion (Lila Kanda)", hi: "हरा प्याज़", gu: "લીલા કાંદા" }, category: leafy, fav: false, active: true, min: 18, max: 32, modal: 24 },
  { id: "c82", names: { en: "Green Garlic (Lilu Lasan)", hi: "हरा लहसुन", gu: "લીલુ લસણ" }, category: leafy, fav: false, active: true, min: 30, max: 55, modal: 40 },
  { id: "c83", names: { en: "Green Tea Leaf (Lili Cha)", hi: "हरी चाय पत्ती", gu: "લીલી ચા" }, category: leafy, fav: false, active: true, min: 20, max: 35, modal: 26 },
  { id: "c84", names: { en: "Curry Leaves (Kadhi Limdo)", hi: "करी पत्ता", gu: "કઢી લીમડો" }, category: leafy, fav: false, active: true, min: 25, max: 45, modal: 32 },
  { id: "c85", names: { en: "Radish (Mula)", hi: "मूली", gu: "મૂળા" }, category: veg, fav: false, active: true, min: 12, max: 20, modal: 15 },
  { id: "c86", names: { en: "Colocasia Leaves (Patra)", hi: "पत्रा (अरबी के पत्ते)", gu: "પાતરા" }, category: leafy, fav: false, active: true, min: 15, max: 25, modal: 18 },
  { id: "c87", names: { en: "Watermelon (Tarbuch)", hi: "तरबूज़", gu: "તરબૂચ" }, category: fruit, fav: false, active: true, min: 10, max: 20, modal: 14 },
  { id: "c88", names: { en: "Orange (Santra)", hi: "संतरा", gu: "સંતરા" }, category: fruit, fav: false, active: true, min: 35, max: 60, modal: 45 },
  { id: "c89", names: { en: "Sweet Lime (Mosambi)", hi: "मौसंबी", gu: "મોસંબી" }, category: fruit, fav: false, active: true, min: 30, max: 50, modal: 38 },
  { id: "c90", names: { en: "Muskmelon (Shakkarteti)", hi: "खरबूजा (शक्करटेटी)", gu: "શક્કરટેટી" }, category: fruit, fav: false, active: true, min: 18, max: 32, modal: 24 },
  { id: "c91", names: { en: "Apple (Safarjan)", hi: "सेब (सफरजन)", gu: "સફરજન" }, category: fruit, fav: false, active: true, min: 90, max: 160, modal: 120 },
  { id: "c92", names: { en: "Guava (Jamrukh)", hi: "अमरूद (जामरुख)", gu: "જમરૂખ" }, category: fruit, fav: false, active: true, min: 30, max: 55, modal: 40 },
  { id: "c93", names: { en: "Pomegranate (Dadam)", hi: "अनार (दाडम)", gu: "દાડમ" }, category: fruit, fav: false, active: true, min: 80, max: 150, modal: 110 },

  // Umbrella items for families whose named varieties (marked subOf above) don't already have a generic parent
  { id: "c94", names: { en: "Mango (Keri)", hi: "आम (केरी)", gu: "કેરી" }, category: fruit, fav: false, active: true, min: 40, max: 200, modal: 90 },
  { id: "c95", names: { en: "Purple Yam (Ratalu)", hi: "रतालू", gu: "રતાળુ" }, category: bulb, fav: false, active: true, min: 30, max: 50, modal: 40 },
  { id: "c96", names: { en: "Fenugreek (Methi)", hi: "मेथी", gu: "મેથી" }, category: leafy, fav: false, active: true, min: 15, max: 25, modal: 18 },
  { id: "c97", names: { en: "Cucumber (Kankdi)", hi: "खीरा (कांकडी)", gu: "કાંકડી" }, category: veg, fav: false, active: true, min: 12, max: 22, modal: 16 },
];

// Icon per commodity for tile/card UI — falls back to a category glyph when an item has no exact emoji
const iconById: Record<string, string> = {
  c1: "🥔", c2: "🧅", c3: "🧄", c4: "🍅", c5: "🍆", c6: "🥬", c7: "🌶️",
  c8: "🫛", c9: "🥒", c10: "🥒", c11: "🫘", c12: "🥒",
  c13: "🍠", c14: "🍠", c15: "🍠", c16: "🍠",
  c17: "🍆", c18: "🍆", c19: "🍆", c20: "🍆", c21: "🍆",
  c22: "💮", c23: "🫘", c24: "🫘", c25: "🫘", c26: "🫘", c27: "🫘",
  c28: "🥒", c29: "🥒", c30: "🌿", c31: "🥒", c32: "🥒", c33: "🎃",
  c34: "🥒", c35: "🥒", c36: "🥒", c37: "🥒", c38: "🥕", c39: "🫜",
  c40: "🫛", c41: "🌶️", c42: "🌶️", c43: "🌶️", c44: "🌶️",
  c45: "🫑", c46: "🫑", c47: "🫚", c48: "🫚", c49: "🫚",
  c50: "🍋", c51: "🥭", c52: "🥭", c53: "🥭", c54: "🥭", c55: "🥭",
  c56: "🥭", c57: "🥭", c58: "🥭", c59: "🥭",
  c60: "🥒", c61: "🌽", c62: "🥜", c63: "🍌", c64: "🍌", c65: "🍈",
  c66: "🫜", c67: "🍠", c68: "🫒", c69: "🥬", c70: "🥦", c71: "🍄",
  c72: "🌽", c73: "🌼", c74: "🥬", c75: "🌿", c76: "🥬", c77: "🌿",
  c78: "🌿", c79: "🌿", c80: "🌿", c81: "🧅", c82: "🧄", c83: "🍵",
  c84: "🌿", c85: "🫜", c86: "🍃", c87: "🍉", c88: "🍊", c89: "🍋",
  c90: "🍈", c91: "🍎", c92: "🍏", c93: "🍎",
  c94: "🥭", c95: "🍠", c96: "🌿", c97: "🥒",
};

const fallbackIconByCategory: Record<string, string> = {
  [veg.en]: "🥬", [bulb.en]: "🍠", [fruit.en]: "🍈", [leafy.en]: "🌿", [spice.en]: "🫚", [flower.en]: "🌼",
};

export function commodityIcon(c: Commodity): string {
  return iconById[c.id] ?? fallbackIconByCategory[c.category.en] ?? "🥬";
}

export function subTypesOf(id: string): Commodity[] {
  return commodities.filter((c) => c.subOf === id && c.active);
}

// Historical min/max/modal rates per commodity, for the Charge Sheet's day-vs-day comparison view.
// The last date matches each commodity's current min/max/modal exactly; earlier days wobble
// deterministically off that anchor so re-renders (and re-loads) always reproduce the same numbers.
export type DailyRate = { date: string; id: string; min: number; max: number; modal: number };

export const rateDates = [
  "28 Aug 2026", "29 Aug 2026", "30 Aug 2026", "31 Aug 2026",
  "01 Sep 2026", "02 Sep 2026", "03 Sep 2026", "04 Sep 2026", "05 Sep 2026",
  "06 Sep 2026", "07 Sep 2026", "08 Sep 2026", "09 Sep 2026", "10 Sep 2026",
];

function wobble(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1; // deterministic pseudo-random, -1..1
}

export const dailyRates: DailyRate[] = commodities
  .filter((c) => c.active)
  .flatMap((c, ci) =>
    rateDates.map((date, di) => {
      if (di === rateDates.length - 1) {
        return { date, id: c.id, min: c.min, max: c.max, modal: c.modal };
      }
      const drift = wobble(ci * 97 + di * 13.7) * 0.08; // up to ±8% day-to-day
      const modal = Math.max(1, Math.round(c.modal * (1 + drift)));
      const spread = Math.max(1, Math.round(((c.max - c.min) / 2) * (1 + wobble(ci * 53 + di * 7.1) * 0.15)));
      return { date, id: c.id, min: Math.max(1, modal - spread), max: modal + spread, modal };
    })
  );

export type TraderRow = {
  id: string;
  name: Record<Lang, string>;
  stall: string;
  commodity: string; // commodity id
  inwardQty: number;
  soldQty: number;
  sale: number;
  status: "ok" | "short" | "excess" | "review";
};

export const traderRows: TraderRow[] = [
  { id: "t1", name: { en: "Bharat Vegetable Co.", hi: "भरत वेजिटेबल कं.", gu: "ભરત વેજિટેબલ કં." }, stall: "A-12", commodity: "c1", inwardQty: 4200, soldQty: 4180, sale: 75240, status: "ok" },
  { id: "t2", name: { en: "Shakti Traders", hi: "शक्ति ट्रेडर्स", gu: "શક્તિ ટ્રેડર્સ" }, stall: "B-03", commodity: "c2", inwardQty: 3600, soldQty: 3120, sale: 84240, status: "short" },
  { id: "t3", name: { en: "Umiya Kanda Agency", hi: "उमिया कांदा एजेंसी", gu: "ઉમિયા કાંદા એજન્સી" }, stall: "B-08", commodity: "c4", inwardQty: 2800, soldQty: 2840, sale: 79520, status: "excess" },
  { id: "t4", name: { en: "Jalaram Veg Mart", hi: "जलाराम वेज मार्ट", gu: "જલારામ વેજ માર્ટ" }, stall: "C-01", commodity: "c7", inwardQty: 1500, soldQty: 900, sale: 54000, status: "review" },
  { id: "t5", name: { en: "Krishna Agro", hi: "कृष्णा एग्रो", gu: "કૃષ્ણા એગ્રો" }, stall: "A-05", commodity: "c3", inwardQty: 800, soldQty: 780, sale: 93600, status: "ok" },
  { id: "t6", name: { en: "Patel Brothers", hi: "पटेल ब्रदर्स", gu: "પટેલ બ્રધર્સ" }, stall: "D-11", commodity: "c8", inwardQty: 1200, soldQty: 1120, sale: 47040, status: "ok" },
  { id: "t7", name: { en: "XYZ Vegetable Company", hi: "XYZ वेजिटेबल कंपनी", gu: "XYZ વેજિટેબલ કંપની" }, stall: "D-36", commodity: "c5", inwardQty: 1850, soldQty: 1420, sale: 48200, status: "ok" },
];

export const hourlyFlow = [
  { h: "5a", inward: 1800, sold: 200 },
  { h: "6a", inward: 3200, sold: 1400 },
  { h: "7a", inward: 4100, sold: 3600 },
  { h: "8a", inward: 2600, sold: 4200 },
  { h: "9a", inward: 900, sold: 3100 },
  { h: "10a", inward: 400, sold: 1600 },
  { h: "11a", inward: 150, sold: 700 },
];

export type Buyer = { id: string; name: Record<Lang, string>; outstanding: number; last: string };
export const buyers: Buyer[] = [
  { id: "b1", name: { en: "Ramesh Retail", hi: "रमेश रिटेल", gu: "રમેશ રિટેલ" }, outstanding: 0, last: "Batata 80kg" },
  { id: "b2", name: { en: "Suresh Hotel", hi: "सुरेश होटल", gu: "સુરેશ હોટેલ" }, outstanding: 4200, last: "Tameta 40kg" },
  { id: "b3", name: { en: "Meena Sabji", hi: "मीना सब्ज़ी", gu: "મીના શાકભાજી" }, outstanding: 1850, last: "Kanda 60kg" },
  { id: "b4", name: { en: "Kirti Store", hi: "कीर्ति स्टोर", gu: "કીર્તિ સ્ટોર" }, outstanding: 0, last: "Marcha 15kg" },
  { id: "b5", name: { en: "Anil Cart", hi: "अनिल कार्ट", gu: "અનિલ કાર્ટ" }, outstanding: 620, last: "Bhinda 25kg" },
];

// trader's own inward vs sold so far today, per commodity id — the starting point for the Trader app's live stock.
// Items with named varieties (e.g. Chilli) are stocked and sold by variety, so this uses the variety id.
export const traderStock = [
  { c: "c1", inward: 5200, sold: 4800 },
  { c: "c2", inward: 3600, sold: 3140 },
  { c: "c4", inward: 2400, sold: 2200 },
  { c: "c41", inward: 1250, sold: 840 },
];

// Detailed bills raised by each trader (feeds fee collection drill-down)
export type BillLine = { comm: string; qty: number; rate: number };
export type Bill = { no: string; date: string; buyer: Record<Lang, string>; lines: BillLine[] };

export const traderBills: Record<string, Bill[]> = {
  t1: [
    { no: "B-1042", date: "08 Sep", buyer: buyers[0].name, lines: [{ comm: "c1", qty: 80, rate: 18 }, { comm: "c1", qty: 40, rate: 20 }] },
    { no: "B-1051", date: "08 Sep", buyer: buyers[1].name, lines: [{ comm: "c1", qty: 120, rate: 19 }] },
    { no: "B-1063", date: "09 Sep", buyer: buyers[3].name, lines: [{ comm: "c1", qty: 60, rate: 18 }, { comm: "c1", qty: 30, rate: 22 }] },
  ],
  t2: [
    { no: "B-2210", date: "08 Sep", buyer: buyers[2].name, lines: [{ comm: "c2", qty: 60, rate: 27 }, { comm: "c2", qty: 40, rate: 30 }] },
    { no: "B-2231", date: "09 Sep", buyer: buyers[4].name, lines: [{ comm: "c2", qty: 100, rate: 26 }] },
  ],
  t3: [
    { no: "B-3305", date: "09 Sep", buyer: buyers[1].name, lines: [{ comm: "c4", qty: 40, rate: 28 }, { comm: "c4", qty: 50, rate: 32 }] },
  ],
  t4: [
    { no: "B-4402", date: "28 Aug", buyer: buyers[3].name, lines: [{ comm: "c7", qty: 15, rate: 60 }, { comm: "c7", qty: 10, rate: 70 }] },
  ],
  t5: [
    { no: "B-5501", date: "08 Sep", buyer: buyers[0].name, lines: [{ comm: "c3", qty: 30, rate: 120 }, { comm: "c3", qty: 20, rate: 130 }] },
    { no: "B-5522", date: "09 Sep", buyer: buyers[2].name, lines: [{ comm: "c3", qty: 25, rate: 118 }] },
  ],
};

export function billTotal(b: Bill) {
  return b.lines.reduce((s, l) => s + l.qty * l.rate, 0);
}
export function traderSalesTotal(id: string) {
  return (traderBills[id] ?? []).reduce((s, b) => s + billTotal(b), 0);
}

export const feeRows = [
  { id: "t1", period: "1–15 Sep", paid: 4820, status: "paid" as const },
  { id: "t2", period: "1–15 Sep", paid: 0, status: "pending" as const },
  { id: "t3", period: "1–15 Sep", paid: 2000, status: "pending" as const },
  { id: "t4", period: "16–31 Aug", paid: 0, status: "overdue" as const },
  { id: "t5", period: "1–15 Sep", paid: 7220, status: "paid" as const },
];
