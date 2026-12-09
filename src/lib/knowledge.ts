export type EntryType = "Fungal" | "Pest" | "Viral" | "Bacterial" | "Deficiency" | "Healthy";

export type KnowledgeEntry = {
  id: string;
  name: string;
  latin: string;
  type: EntryType;
  crops: string[];
  severity: "Low" | "Moderate" | "High";
  symptoms: string;
  spread: string;
  prevention: string[];
  treatment: string;
};

export const LIBRARY: KnowledgeEntry[] = [
  {
    id: "early-blight",
    name: "Early Blight",
    latin: "Alternaria solani",
    type: "Fungal",
    crops: ["Tomato", "Potato"],
    severity: "Moderate",
    symptoms:
      "Concentric brown lesions with a yellow halo on lower leaves; tissue dries from the margin inward.",
    spread: "Rain splash and overhead irrigation move spores between plants.",
    prevention: [
      "Drip irrigate at soil level — never wet the canopy after 10:00.",
      "Rotate away from tomato and potato for two full seasons.",
      "Mulch to stop soil splash reaching the lowest leaves.",
      "Remove and burn infected lower leaves at first sight.",
    ],
    treatment:
      "Copper-based biofungicide on a 7-day interval, applied to the underside of leaves in the evening.",
  },
  {
    id: "armyworm",
    name: "Fall Armyworm",
    latin: "Spodoptera frugiperda",
    type: "Pest",
    crops: ["Maize", "Sorghum", "Rice"],
    severity: "High",
    symptoms:
      "Ragged whorl damage with moist frass; window-pane feeding on young leaves at night.",
    spread: "Moths fly 100 km+ per season and lay up to 1,500 eggs per female.",
    prevention: [
      "Scout whorls twice weekly from emergence; act before instar four.",
      "Intercrop with beans to host natural predators.",
      "Hand-pick cream, fuzzy egg masses before they hatch.",
      "Keep a pheromone trap grid at 5 traps per acre for early warning.",
    ],
    treatment:
      "Bacillus thuringiensis or neem extract directed into the whorl at dusk; rotate modes of action.",
  },
  {
    id: "powdery",
    name: "Powdery Mildew",
    latin: "Erysiphe spp.",
    type: "Fungal",
    crops: ["Tomato", "Kale", "Cucurbits"],
    severity: "Low",
    symptoms:
      "White talcum-like patches on the upper leaf surface; leaves curl and yellow as colonies expand.",
    spread: "Wind carries spores; dense, humid canopies are the perfect incubator.",
    prevention: [
      "Prune for airflow — target 30 cm between plants at canopy level.",
      "Water in the morning so leaves dry before dusk.",
      "Spray a 1:10 milk-water mix weekly as a preventive.",
      "Avoid excess nitrogen, which pushes soft susceptible growth.",
    ],
    treatment: "Sulfur or potassium bicarbonate spray, repeating after rain.",
  },
  {
    id: "n-def",
    name: "Nitrogen Deficiency",
    latin: "N — mobile nutrient",
    type: "Deficiency",
    crops: ["Maize", "Kale", "Beans"],
    severity: "Low",
    symptoms:
      "Older leaves pale from the tip backward; thin stems; slow, spindly new growth.",
    spread: "Not contagious. Severity grows with leaching after heavy rain.",
    prevention: [
      "Apply compost or well-rotted manure before planting.",
      "Split nitrogen applications — little and often beats one big dose.",
      "Grow a legume cover crop in the off-season to fix nitrogen.",
      "Log rainfall: leaching risk rises above 25 mm in 24 hours.",
    ],
    treatment: "Top-dress with 20 kg N/ha equivalent and re-scan in 72 hours.",
  },
  {
    id: "late-blight",
    name: "Late Blight",
    latin: "Phytophthora infestans",
    type: "Fungal",
    crops: ["Tomato", "Potato"],
    severity: "High",
    symptoms:
      "Water-soaked grey-green patches that turn brown; white fuzz on the underside in humid mornings.",
    spread: "Wind-borne sporangia travel kilometres in cool, wet weather.",
    prevention: [
      "Plant resistant varieties where available.",
      "Keep foliage dry — drip only, and ventilate tunnels.",
      "Destroy volunteer potatoes and cull piles.",
      "Spray copper prophylactically before cool, wet spells.",
    ],
    treatment:
      "Remove and destroy infected plants immediately; apply copper or mancozeb to neighbours.",
  },
  {
    id: "aphids",
    name: "Aphids",
    latin: "Aphis gossypii",
    type: "Pest",
    crops: ["Kale", "Tomato", "Beans", "Cucurbits"],
    severity: "Moderate",
    symptoms:
      "Clusters of tiny green or black insects on new shoots; curled leaves, honeydew and sooty mould.",
    spread: "Winged adults colonise new plants; ants farm and protect colonies.",
    prevention: [
      "Encourage ladybirds and lacewings with flowering borders.",
      "Hang yellow sticky traps at canopy height.",
      "Avoid excess nitrogen that produces soft, sappy growth.",
      "Check leaf undersides twice a week during dry spells.",
    ],
    treatment:
      "Strong water jet, then insecticidal soap or neem every 5 days until clear.",
  },
  {
    id: "stem-borer",
    name: "Maize Stem Borer",
    latin: "Busseola fusca",
    type: "Pest",
    crops: ["Maize", "Sorghum"],
    severity: "High",
    symptoms:
      "Shot-hole rows on young leaves, then dead heart and hollow stems with frass.",
    spread: "Larvae overwinter in crop residue and move to the next season's plants.",
    prevention: [
      "Destroy or bury crop residue after harvest.",
      "Push-pull intercrop with Napier grass and Desmodium.",
      "Scout for dead hearts from three weeks after emergence.",
      "Rotate maize with a non-host legume.",
    ],
    treatment:
      "Hand-pick larvae, apply Bt or neem into the whorl, and remove dead hearts.",
  },
  {
    id: "rust",
    name: "Bean Rust",
    latin: "Uromyces appendiculatus",
    type: "Fungal",
    crops: ["Beans", "Wheat"],
    severity: "Moderate",
    symptoms:
      "Orange-brown pustules on leaf undersides; yellowing and early leaf drop in severe cases.",
    spread: "Spores blow in from neighbouring fields and survive on residue.",
    prevention: [
      "Sow resistant varieties and certified seed.",
      "Space rows for airflow and avoid overhead irrigation.",
      "Remove volunteer beans and infected residue.",
      "Scout lower leaves weekly once humidity rises.",
    ],
    treatment: "Copper or sulfur spray at first pustules; repeat after rain.",
  },
  {
    id: "bacterial-wilt",
    name: "Bacterial Wilt",
    latin: "Ralstonia solanacearum",
    type: "Bacterial",
    crops: ["Tomato", "Potato", "Banana"],
    severity: "High",
    symptoms:
      "Sudden wilting of green plants, vascular browning and sticky bacterial ooze from cut stems.",
    spread: "Contaminated soil, water, tools and planting material.",
    prevention: [
      "Use clean seed and disease-free seedlings.",
      "Rotate with cereals for at least three seasons.",
      "Raise beds and improve drainage.",
      "Disinfect tools between plants and blocks.",
    ],
    treatment:
      "No chemical cure — remove and destroy affected plants; solarise soil and rotate.",
  },
  {
    id: "downy-mildew",
    name: "Downy Mildew",
    latin: "Peronospora spp.",
    type: "Fungal",
    crops: ["Cucurbits", "Kale", "Grapes"],
    severity: "Moderate",
    symptoms:
      "Angular yellow patches on upper leaves with grey-violet fuzz underneath.",
    spread: "Spores splash and blow in cool, humid nights with warm days.",
    prevention: [
      "Drip irrigate and water early in the day.",
      "Open the canopy and remove older infected leaves.",
      "Avoid dense planting in low-lying, humid spots.",
      "Apply copper before forecast wet nights.",
    ],
    treatment: "Copper-based spray on a 7-day interval while conditions stay wet.",
  },
  {
    id: "whitefly",
    name: "Whitefly",
    latin: "Bemisia tabaci",
    type: "Pest",
    crops: ["Tomato", "Kale", "Cucurbits"],
    severity: "High",
    symptoms:
      "Clouds of tiny white insects when plants are disturbed; yellowing, honeydew and virus symptoms.",
    spread: "Adults fly between plants and carry begomoviruses.",
    prevention: [
      "Use insect-proof nets on nursery and tunnel openings.",
      "Hang yellow traps and monitor weekly.",
      "Reflective mulch and border crops reduce colonisation.",
      "Remove infected plants showing virus symptoms.",
    ],
    treatment:
      "Neem or insecticidal soap on undersides every 5 days; rotate actives to avoid resistance.",
  },
  {
    id: "k-def",
    name: "Potassium Deficiency",
    latin: "K — mobile nutrient",
    type: "Deficiency",
    crops: ["Tomato", "Banana", "Maize"],
    severity: "Low",
    symptoms:
      "Leaf margins scorch and curl upward; weak stems and poor fruit fill.",
    spread: "Not contagious; worsens with leaching and heavy fruiting loads.",
    prevention: [
      "Apply compost and wood ash where soil K is low.",
      "Split potassium sulfate across the season.",
      "Maintain organic matter to hold nutrients.",
      "Test soil after each harvest cycle.",
    ],
    treatment: "Foliar potassium sulfate at 1% and re-scan in a week.",
  },
  {
    id: "leaf-blight",
    name: "Northern Leaf Blight",
    latin: "Exserohilum turcicum",
    type: "Fungal",
    crops: ["Maize", "Sorghum"],
    severity: "High",
    symptoms:
      "Long cigar-shaped grey-green lesions that turn tan; they start low and climb the canopy.",
    spread: "Wind and rain splash spread conidia from maize residue.",
    prevention: [
      "Plant resistant hybrids where available.",
      "Rotate maize with a non-host and bury residue.",
      "Avoid dense stands and late planting.",
      "Scout lower leaves from knee height.",
    ],
    treatment: "Apply a labelled triazole or strobilurin at first lesions; repeat per label.",
  },
  {
    id: "bacterial-spot",
    name: "Bacterial Spot",
    latin: "Xanthomonas spp.",
    type: "Bacterial",
    crops: ["Tomato", "Pepper"],
    severity: "Moderate",
    symptoms:
      "Small dark water-soaked spots with yellow halos; leaves drop and fruit shows scabby spots.",
    spread: "Splashing rain, contaminated seed and handling spread bacteria.",
    prevention: [
      "Use certified disease-free seed and seedlings.",
      "Drip irrigate and avoid working in wet foliage.",
      "Rotate away from tomato and pepper for two seasons.",
      "Disinfect stakes, tools and hands between blocks.",
    ],
    treatment: "Copper plus mancozeb at first symptoms; remove heavily infected plants.",
  },
  {
    id: "septoria",
    name: "Septoria Leaf Spot",
    latin: "Septoria lycopersici",
    type: "Fungal",
    crops: ["Tomato"],
    severity: "Moderate",
    symptoms:
      "Many small circular spots with grey centres and dark margins on lower leaves.",
    spread: "Spores splash up from soil and crop debris during rain.",
    prevention: [
      "Mulch to block soil splash.",
      "Remove infected lower leaves early.",
      "Stake and prune for airflow.",
      "Rotate away from tomato for two seasons.",
    ],
    treatment: "Copper or chlorothalonil on a 7–10 day interval; stop when fruit sets if required.",
  },
  {
    id: "leaf-mold",
    name: "Tomato Leaf Mold",
    latin: "Passalora fulva",
    type: "Fungal",
    crops: ["Tomato"],
    severity: "Moderate",
    symptoms:
      "Pale yellow patches on top with olive-green velvety mould underneath; common in tunnels.",
    spread: "Spores survive on structures and spread in high humidity.",
    prevention: [
      "Keep tunnel humidity below 85% and ventilate.",
      "Water early and avoid wetting leaves.",
      "Prune lower leaves and remove debris.",
      "Grow resistant varieties where available.",
    ],
    treatment: "Improve airflow first; apply a labelled fungicide if humidity stays high.",
  },
  {
    id: "spider-mites",
    name: "Spider Mites",
    latin: "Tetranychus spp.",
    type: "Pest",
    crops: ["Tomato", "Beans", "Cucurbits"],
    severity: "High",
    symptoms:
      "Fine stippling and bronzing on leaves, faint webbing underneath; hot dry spells accelerate it.",
    spread: "Mites crawl between plants and blow in on wind.",
    prevention: [
      "Keep plants well watered; drought stress invites mites.",
      "Encourage predatory mites and lacewings.",
      "Check undersides weekly in hot, dry weather.",
      "Avoid broad-spectrum sprays that kill predators.",
    ],
    treatment: "Water jet, then insecticidal soap or neem on undersides every 4–5 days.",
  },
  {
    id: "healthy",
    name: "Healthy leaf",
    latin: "No pathogen detected",
    type: "Healthy",
    crops: ["Maize", "Tomato", "Beans", "Kale"],
    severity: "Low",
    symptoms:
      "Uniform green colour with no lesions, stippling, powder or ragged edges detected.",
    spread: "Not applicable — keep scouting to stay ahead.",
    prevention: [
      "Keep scouting weekly, especially leaf undersides.",
      "Maintain airflow and avoid overhead irrigation.",
      "Record healthy blocks so a change is easy to spot.",
      "Re-check after heavy rain or a hot, dry spell.",
    ],
    treatment: "No action needed. Keep the capture in the history for comparison.",
  },
  {
    id: "mosaic-virus",
    name: "Tomato Mosaic Virus",
    latin: "ToMV / TYLCV",
    type: "Viral",
    crops: ["Tomato"],
    severity: "High",
    symptoms:
      "Mottled light and dark green leaves, distortion and stunting; no cure once infected.",
    spread: "Contact, seed, tools and whiteflies transmit the virus.",
    prevention: [
      "Use resistant varieties and clean seed.",
      "Control whiteflies with nets and yellow traps.",
      "Wash hands and disinfect tools between plants.",
      "Remove and destroy infected plants immediately.",
    ],
    treatment: "No cure — rogue infected plants and protect the rest with vector control.",
  },
  {
    id: "gray-leaf-spot",
    name: "Gray Leaf Spot",
    latin: "Cercospora zeae-maydis",
    type: "Fungal",
    crops: ["Maize"],
    severity: "High",
    symptoms:
      "Long rectangular grey-tan lesions running between the veins; they merge and blight the canopy.",
    spread: "Wind-blown spores from maize residue, favoured by humid nights and dense stands.",
    prevention: [
      "Rotate maize with a non-host for one or two seasons.",
      "Plant resistant hybrids where available.",
      "Bury or graze residue that shelters the fungus.",
      "Avoid dense stands and late planting.",
    ],
    treatment: "Apply a labelled strobilurin or triazole at first lesions where pressure is high.",
  },
];

export function searchKnowledge(query: string): KnowledgeEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return LIBRARY;
  return LIBRARY.filter((entry) =>
    [entry.name, entry.latin, entry.type, ...entry.crops, entry.symptoms]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );
}

export const typeTone: Record<EntryType, string> = {
  Fungal: "red",
  Pest: "amber",
  Viral: "blue",
  Bacterial: "teal",
  Deficiency: "lime",
  Healthy: "lime",
};

/**
 * Expected pixel signature per entry, expressed as a percentage of the frame.
 * Used by the offline pixel engine when the ML model is unavailable.
 */
export const SIGNATURES: Record<
  string,
  { brown: number; yellow: number; white: number; dark: number; lesions: number }
> = {
  "early-blight": { brown: 16, yellow: 10, white: 2, dark: 10, lesions: 6 },
  armyworm: { brown: 8, yellow: 4, white: 1, dark: 18, lesions: 4 },
  powdery: { brown: 3, yellow: 6, white: 24, dark: 6, lesions: 3 },
  "n-def": { brown: 2, yellow: 26, white: 1, dark: 5, lesions: 0 },
  "late-blight": { brown: 20, yellow: 10, white: 10, dark: 16, lesions: 5 },
  aphids: { brown: 5, yellow: 14, white: 3, dark: 9, lesions: 2 },
  "stem-borer": { brown: 10, yellow: 5, white: 1, dark: 17, lesions: 3 },
  rust: { brown: 24, yellow: 6, white: 1, dark: 6, lesions: 12 },
  "bacterial-wilt": { brown: 12, yellow: 16, white: 2, dark: 12, lesions: 2 },
  "downy-mildew": { brown: 8, yellow: 22, white: 6, dark: 5, lesions: 2 },
  whitefly: { brown: 4, yellow: 10, white: 9, dark: 5, lesions: 1 },
  "k-def": { brown: 12, yellow: 14, white: 1, dark: 6, lesions: 1 },
  "leaf-blight": { brown: 22, yellow: 8, white: 3, dark: 8, lesions: 4 },
  "bacterial-spot": { brown: 14, yellow: 12, white: 2, dark: 12, lesions: 9 },
  septoria: { brown: 12, yellow: 8, white: 4, dark: 8, lesions: 10 },
  "leaf-mold": { brown: 8, yellow: 18, white: 8, dark: 6, lesions: 3 },
  "spider-mites": { brown: 8, yellow: 16, white: 2, dark: 7, lesions: 1 },
  "mosaic-virus": { brown: 4, yellow: 20, white: 2, dark: 8, lesions: 0 },
  healthy: { brown: 2, yellow: 3, white: 1, dark: 8, lesions: 0 },
  "gray-leaf-spot": { brown: 18, yellow: 6, white: 5, dark: 8, lesions: 6 },
};
