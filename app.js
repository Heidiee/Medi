const asset = (name, className = "", alt = "") =>
  `<img class="${className}" src="./assets/figma/${name}.svg" alt="${alt}">`;

const escapeHTML = (value) =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

const medications = [
  { id: "sertraline", name: "Sertraline", dose: "25–200 mg tablet", detail: "Generic Zoloft · SSRI", image: "med-sertraline", refill: "Pharmacy refill", type: "refill", category: "Antidepressants", doseOptions: ["25 mg", "50 mg", "75 mg", "100 mg", "150 mg", "200 mg"] },
  { id: "escitalopram", name: "Escitalopram", dose: "5–20 mg tablet", detail: "Generic Lexapro · SSRI", image: "med-sertraline", refill: "Pharmacy refill", type: "refill", category: "Antidepressants", doseOptions: ["5 mg", "10 mg", "15 mg", "20 mg"] },
  { id: "concerta", name: "Concerta", dose: "18–54 mg ER tablet", detail: "Methylphenidate · stimulant", image: "med-concerta", refill: "Doctor only", type: "doctor", category: "ADHD", doseOptions: ["18 mg", "27 mg", "36 mg", "54 mg"] },
  { id: "loestrin", name: "Loestrin 1/20", dose: "28-day pack", detail: "Birth control · combination", image: "med-loestrin", refill: "Brand only", type: "brand", category: "Birth Control", doseOptions: ["1 tablet"] },
];

// The wider "medication list" the search box looks through (stands in for a medication API).
// Entries with an `id` of a card above select that card; the rest are added as new cards when picked.
// `aliases` let a brand name match its generic, e.g. typing "Sert" also finds Zoloft.
const medicationCatalog = [
  { id: "sertraline", name: "Sertraline", summary: "Generic Zoloft · SSRI · 25–200 mg tablet" },
  { name: "Sertraline oral solution", summary: "Generic Zoloft · SSRI · 20 mg/mL liquid", dose: "20 mg/mL liquid", detail: "Generic Zoloft · SSRI", image: "med-sertraline", type: "refill", category: "Antidepressants", doseOptions: ["25 mg (1.25 mL)", "50 mg (2.5 mL)", "100 mg (5 mL)"], aliases: ["sertraline"] },
  { name: "Zoloft", summary: "Brand · SSRI · 25–100 mg tablet", dose: "25–100 mg tablet", detail: "Brand sertraline · SSRI", image: "med-sertraline", type: "brand", category: "Antidepressants", doseOptions: ["25 mg", "50 mg", "100 mg"], aliases: ["sertraline"] },
  { id: "escitalopram", name: "Escitalopram", summary: "Generic Lexapro · SSRI · 5–20 mg tablet" },
  { name: "Lexapro", summary: "Brand · SSRI · 5–20 mg tablet", dose: "5–20 mg tablet", detail: "Brand escitalopram · SSRI", image: "med-sertraline", type: "brand", category: "Antidepressants", doseOptions: ["5 mg", "10 mg", "20 mg"], aliases: ["escitalopram"] },
  { name: "Fluoxetine", summary: "Generic Prozac · SSRI · 10–40 mg capsule", dose: "10–40 mg capsule", detail: "Generic Prozac · SSRI", image: "med-sertraline", type: "refill", category: "Antidepressants", doseOptions: ["10 mg", "20 mg", "40 mg"], aliases: ["prozac"] },
  { id: "concerta", name: "Concerta", summary: "Methylphenidate · stimulant · 18–54 mg ER tablet" },
  { name: "Ritalin", summary: "Brand · methylphenidate · 5–20 mg tablet", dose: "5–20 mg tablet", detail: "Methylphenidate · stimulant", image: "med-concerta", type: "doctor", category: "ADHD", doseOptions: ["5 mg", "10 mg", "20 mg"], aliases: ["methylphenidate"] },
  { name: "Adderall XR", summary: "Brand · amphetamine · 5–30 mg ER capsule", dose: "5–30 mg ER capsule", detail: "Amphetamine · stimulant", image: "med-concerta", type: "doctor", category: "ADHD", doseOptions: ["5 mg", "10 mg", "20 mg", "30 mg"], aliases: ["amphetamine"] },
  { id: "loestrin", name: "Loestrin 1/20", summary: "Birth control · combination · 28-day pack" },
  { name: "Yaz", summary: "Brand · birth control · 28-day pack", dose: "28-day pack", detail: "Birth control · combination", image: "med-loestrin", type: "brand", category: "Birth Control", doseOptions: ["1 tablet"], aliases: ["drospirenone"] },
];

const REFILL_LABELS = { refill: "Pharmacy refill", doctor: "Doctor only", brand: "Brand only" };

// ---- Real dates ----
// Dates are keyed "YYYY-MM-DD" in local time. The app uses the device's real date and clock.
function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function keyToDate(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function todayDate() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function todayKey() {
  return dateKey(todayDate());
}

// Prototype history: the last few days are filled in so the strip and calendar have something to show.
// 4, 3 and 1 days ago every dose was taken; 2 days ago was missed.
function seedTakenDoses() {
  const today = todayDate();
  const keys = [-4, -3, -1].flatMap((offset) => ["9 AM", "12 PM", "6 PM"].flatMap((time) =>
    ["sertraline", "concerta"].map((id) => `${dateKey(addDays(today, offset))}:${time}:${id}`)));
  return new Set(keys);
}

const state = {
  screen: "signin",
  selectedMedication: medications[0],
  // Medications ticked on the pick page, in the order they were picked. The details page lists these.
  pickedMedications: [medications[0].id],
  selectedCategory: "All",
  search: "",
  searchOpen: false,
  searchActive: 0,
  // Latest Health Canada lookup for the search box: { query, status: idle|loading|done|error, results }.
  remoteSearch: { query: "", status: "idle", results: [] },
  dose: "50 mg",
  times: new Set(["9 AM", "11 AM", "3 PM"]),
  activeMedicationDetail: "sertraline",
  // Per-medication answers on the details page; every field starts empty for the user to fill in.
  medicationDetails: {},
  // Set when the user presses Continue with missing details; turns on the error message and field highlights.
  detailErrors: false,
  detailOpenMenu: null,
  trackSymptoms: true,
  refillType: "Pharmacist",
  bottleCount: 25,
  refillsLeft: 5,
  reminder: "3 days before",
  meds: [
    // Prototype supply: pills left in the box, how many the box holds when full, and doses per day.
    // Each dose marked taken uses one pill. Sertraline starts close to the refill line so a few presses show the alert.
    // The pharmacy bottle at home (bottlePills of bottleCapacity) is shown on the refill page and adjusted by hand.
    { ...medications[0], prescribedDose: "50 mg", time: "Morning", pillsLeft: 11, boxCapacity: 30, dosesPerDay: 3, bottlePills: 20, bottleCapacity: 30 },
    { ...medications[2], prescribedDose: "36 mg", time: "Morning", pillsLeft: 17, boxCapacity: 30, dosesPerDay: 3, bottlePills: 25, bottleCapacity: 30 },
    { ...medications[3], prescribedDose: "1 tablet", time: "Evening", pillsLeft: 9, boxCapacity: 28, dosesPerDay: 1, bottlePills: 28, bottleCapacity: 28 },
  ],
  taken: seedTakenDoses(),
  // Meds › Refills page: which medication it shows, and the refill steps ticked per medication.
  refillMedicationId: "concerta",
  refillSteps: { concerta: new Set([0]) },
  // Home page view: "partner" (accountability partner watching) or "personal" (the user taking the meds).
  // Both read and write the same doses in state.taken, so a dose ticked in one view shows in the other.
  homeView: "partner",
  mood: 3,
  moodCaptions: ["Take it gently today.", "One step at a time.", "Today feels okay.", "Today is a good day.", "You're feeling great."],
  signals: { Sleep: "Worse", Energy: "Normal", Appetite: "Lower" },
  symptoms: new Set(["Nausea", "Trouble sleeping"]),
  calendarMode: "Month",
  calendarMonth: new Date(todayDate().getFullYear(), todayDate().getMonth(), 1),
  // The day shown on the home page, "YYYY-MM-DD". Starts on today.
  selectedDate: todayKey(),
  // Horizontal scroll position of the home week strip, kept across re-renders (null = centre on the selected day).
  weekStripScroll: null,
  modal: null,
  toast: "",
};


// The partner's daily schedule shown on the home page.
const DOSE_SCHEDULE = [
  { time: "9 AM", icon: "sun", label: "morning", period: "Morning", personalIcon: "personal-sun" },
  { time: "12 PM", icon: "twilight", label: "midday", period: "Afternoon", personalIcon: "personal-twilight" },
  { time: "6 PM", icon: "nightlight", label: "evening", period: "Night", personalIcon: "personal-night" },
];

// Onboarding shortcut for the prototype: Continue on the medication details page skips the
// required fields and goes straight to the home page. Set to false to require every detail
// and continue to the Refills step instead.
const SKIP_DETAILS_TO_HOME = true;

// The Meds tab warns once any medication has this many days of pills left, or fewer.
const REFILL_ALERT_DAYS = 3;

function medicationSupply(medication) {
  const capacity = Math.max(1, medication.boxCapacity || 30);
  const pills = Math.max(0, Math.min(capacity, medication.pillsLeft ?? capacity));
  const days = Math.ceil(pills / Math.max(1, medication.dosesPerDay || 1));
  return { pills, capacity, days, percent: Math.round((pills / capacity) * 100), low: days <= REFILL_ALERT_DAYS };
}

// Marks a dose taken or not taken and moves one pill out of (or back into) that medication's box.
// Dose keys look like "2026-10-05:9 AM:sertraline".
function setDoseTaken(doseKey, taken) {
  if (state.taken.has(doseKey) === taken) return;
  taken ? state.taken.add(doseKey) : state.taken.delete(doseKey);
  const medicationId = doseKey.slice(doseKey.lastIndexOf(":") + 1);
  const medication = state.meds.find((item) => item.id === medicationId);
  if (!medication) return;
  const before = medicationSupply(medication);
  medication.pillsLeft = Math.max(0, Math.min(before.capacity, before.pills + (taken ? -1 : 1)));
  const supply = medicationSupply(medication);
  if (taken && supply.low && !before.low) toast(`${medication.name} is running low: ${supply.days} day${supply.days === 1 ? "" : "s"} left. Time to refill.`);
}

// ---- Home view toggle: the white thumb slides between partner and personal, by tap or by dragging. ----
const VIEW_TOGGLE_TRAVEL = 38; // one 36px option + the 2px gap
const VIEW_TOGGLE_MS = 220;
const viewToggleDrag = { pointerId: null, startX: 0, startOffset: 0, offset: 0, moved: false, suppressClickUntil: 0 };

function setViewToggleThumb(offset, animate) {
  const toggle = document.querySelector(".view-toggle");
  if (!toggle) return;
  const thumb = toggle.querySelector(".view-toggle__thumb");
  thumb.classList.toggle("is-dragging", !animate);
  thumb.style.transform = `translateX(${offset}px)`;
  // Icons follow the thumb: whichever side it is over shows as active.
  const personalSide = offset > VIEW_TOGGLE_TRAVEL / 2;
  toggle.querySelectorAll(".view-toggle__option").forEach((option) => {
    option.classList.toggle("is-active", (option.dataset.homeView === "personal") === personalSide);
  });
}

// Slide the thumb first, then switch the page once the motion has finished.
function switchHomeView(view) {
  setViewToggleThumb(view === "personal" ? VIEW_TOGGLE_TRAVEL : 0, true);
  if (view === state.homeView) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(() => {
    state.homeView = view;
    render();
  }, reduceMotion ? 0 : VIEW_TOGGLE_MS);
}


function doseHour(time) {
  const [hour, meridiem] = time.split(" ");
  return (Number(hour) % 12) + (meridiem === "PM" ? 12 : 0);
}

// A dose time counts as reached once the real clock passes it (any time on an earlier day).
function isTimeReached(key, time) {
  const today = todayKey();
  if (key !== today) return key < today;
  return new Date().getHours() >= doseHour(time);
}

// Today's dose time nearest to the current clock, e.g. "9 AM" at 2:15 AM, "12 PM" at 11 AM.
function closestDoseTime(now = new Date()) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  return DOSE_SCHEDULE.reduce((best, { time }) =>
    Math.abs(doseHour(time) * 60 - minutes) < Math.abs(doseHour(best) * 60 - minutes) ? time : best, DOSE_SCHEDULE[0].time);
}

const HOME_DOSE_MEDICATIONS = 2; // the home page tracks the first two medications' doses

// "taken" (every dose taken), "missed" (any dose missed), "today", "call" (refill call due) or "".
function dayStatus(key) {
  const today = todayKey();
  if (key === today) return "today";
  if (key < today) {
    const doses = DOSE_SCHEDULE.flatMap(({ time }) => state.meds.slice(0, HOME_DOSE_MEDICATIONS).map((medication) => `${key}:${time}:${medication.id}`));
    return doses.every((dose) => state.taken.has(dose)) ? "taken" : "missed";
  }
  return refillEvents().some((event) => event.kind === "call" && event.key === key) ? "call" : "";
}

// Upcoming refill dates worked out from each medication's pill count.
function refillEvents() {
  const today = todayDate();
  return state.meds.flatMap((medication) => {
    const { days } = medicationSupply(medication);
    const callIn = Math.max(1, days - REFILL_ALERT_DAYS);
    const doctor = medication.type === "doctor";
    return [
      { kind: "call", key: dateKey(addDays(today, callIn)), icon: doctor ? "calendar-doctor" : "calendar-store", tint: doctor ? "#e7f1ab" : "", text: `${doctor ? "Call Dr. Patel" : "Call pharmacy"} · ${medication.name}` },
      { kind: "runout", key: dateKey(addDays(today, Math.max(1, days))), icon: "calendar-tag", tint: "#d0dcf2", text: `${medication.name} runs out` },
    ];
  }).concat({ kind: "visit", key: dateKey(addDays(today, 23)), icon: "calendar-visit", tint: "", text: "Dr. Patel visit" })
    .sort((a, b) => a.key.localeCompare(b.key));
}

const app = document.querySelector("#app");
let toastTimer;
let arduinoEvents;

function iconButton(action, filename, label) {
  return `<button class="icon-button" data-action="${action}" aria-label="${label}">${asset(filename)}</button>`;
}

function progress(active) {
  return `<div class="progress" aria-label="Step ${active} of 3">
    <span class="active"></span><span class="${active > 1 ? "active" : ""}"></span><span class="${active > 2 ? "active" : active === 2 ? "future" : ""}"></span>
  </div>`;
}

function nav(active) {
  const tabs = [
    ["today", "Today", "home"],
    ["calendar", "Calendar", "med-tab-calendar"],
    ["meds", "Meds", "pill"],
    ["symptoms", "Symptoms", "nav-heartpulse"],
  ];
  return `<div class="bottom-nav">
    <nav class="bottom-nav__bar" aria-label="Main navigation">
      ${tabs.map(([id, label, icon]) => `<button class="${active === id ? "active" : ""}" data-tab="${id}" aria-current="${active === id ? "page" : "false"}">
        <span class="bottom-nav__icon bottom-nav__icon--${id}" style="--icon: url('./assets/figma/${icon}.svg')" aria-hidden="true"><i></i></span><span>${label}</span>
      </button>`).join("")}
    </nav>
    <span class="bottom-nav__home-indicator" aria-hidden="true"></span>
  </div>`;
}

function renderSignIn() {
  return `<section class="screen screen--signin" aria-label="Sign in">
    <div class="signin-hero">
      ${asset("logo", "brand-logo", "Medily")}
      <h1 class="hero-title">Stay on track,<br>together.</h1>
      <p class="hero-copy">Reminders and refills, shared with your partner.</p>
    </div>
    <div class="grow"></div>
    <form class="form-stack" data-form="signin" novalidate>
      <div class="field"><label for="email">Email</label><div class="input-wrap"><input id="email" name="email" type="email" placeholder="you@example.com" autocomplete="email"></div></div>
      <div class="field"><label for="password">Password</label><div class="input-wrap"><input id="password" name="password" type="password" placeholder="••••••••••" autocomplete="current-password">${asset("lock", "input-icon")}</div></div>
      <button class="text-button" type="button" data-action="forgot">Forgot password?</button>
      <button class="primary" type="submit">Log in</button>
      <button class="secondary-button" type="button" data-action="apple">${asset("apple")}Continue with Apple</button>
    </form>
    <div class="footer-links">
      <div>New here?&nbsp; <button data-action="create-account">Create an account</button></div>
      <button class="link" data-action="invite">Invited as a partner? &nbsp;Enter invite code</button>
    </div>
  </section>`;
}

function renderPickerCards() {
  const list = medications.filter((medication) => {
    return state.selectedCategory === "All" || medication.category === state.selectedCategory;
  });
  if (!list.length) return `<div class="empty-state">No medications in this category yet. Search above or add it manually.</div>`;
  return list.map((medication) => {
    const dot = medication.type === "doctor" ? "dot-doctor" : medication.type === "brand" ? "dot-brand" : "dot-refill";
    const picked = state.pickedMedications.includes(medication.id);
    return `<button class="med-card ${picked ? "selected" : ""}" data-medication="${medication.id}" aria-pressed="${picked}">
      ${asset(medication.image, "med-card__image", `${medication.name} illustration`)}
      <span class="badge">${asset(dot)}${medication.refill}</span>
      <span class="med-card__text"><span class="med-card__name">${escapeHTML(medication.name)}</span><span class="med-card__dose">${escapeHTML(medication.dose)}</span></span>
    </button>`;
  }).join("");
}

function searchCatalog(query) {
  const text = query.trim().toLowerCase();
  if (!text) return medicationCatalog;
  const rank = (entry) => {
    const name = entry.name.toLowerCase();
    if (name.startsWith(text)) return 0;
    if (name.includes(text)) return 1;
    if ((entry.aliases || []).some((alias) => alias.includes(text))) return 2;
    return -1;
  };
  return medicationCatalog
    .map((entry, index) => ({ entry, index, score: rank(entry) }))
    .filter(({ score }) => score >= 0)
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map(({ entry }) => entry);
}

// ---- Health Canada Drug Product Database (DPD) ----
// Documentation contained in: https://health-products.canada.ca/api/documentation/dpd-documentation-en.html
const DPD_API = "https://health-products.canada.ca/api/drug";
const DPD_MIN_QUERY = 2;
const DPD_MAX_RESULTS = 12;
const dpdCache = new Map(); // query -> grouped brand results
let dpdTimer = null;
let dpdRequest = 0;

async function dpdFetch(path, params) {
  const url = new URL(`${DPD_API}/${path}/`);
  Object.entries({ lang: "en", type: "json", ...params }).forEach(([key, value]) => url.searchParams.set(key, value));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Health Canada API ${response.status}`);
  return response.json();
}

// "APO-SERTRALINE" -> "Apo-Sertraline", "ZOLOFT" -> "Zoloft"
function titleCase(text) {
  return text.toLowerCase().replace(/(^|[\s\-/(])([a-z])/g, (match, lead, letter) => lead + letter.toUpperCase());
}

// Marketed human products whose brand name contains the query, one result per brand.
async function searchHealthCanada(query) {
  const key = query.toLowerCase();
  if (dpdCache.has(key)) return dpdCache.get(key);
  const products = await dpdFetch("drugproduct", { brandname: query, status: 2 });
  const brands = new Map();
  products.filter((product) => product.class_name === "Human").forEach((product) => {
    const brand = product.brand_name.trim();
    if (!brands.has(brand)) brands.set(brand, { source: "dpd", name: titleCase(brand), companies: new Set(), dins: [], drugCodes: [] });
    brands.get(brand).companies.add(titleCase(product.company_name));
    brands.get(brand).dins.push(product.drug_identification_number);
    brands.get(brand).drugCodes.push(product.drug_code);
  });
  const results = [...brands.values()]
    .map((entry) => ({
      ...entry,
      summary: `${entry.companies.size > 1 ? `${entry.companies.size} makers` : [...entry.companies][0]} · ${entry.dins.length > 1 ? `${entry.dins.length} DINs` : `DIN ${entry.dins[0]}`}`,
    }))
    .sort((a, b) => Number(!a.name.toLowerCase().startsWith(key)) - Number(!b.name.toLowerCase().startsWith(key)) || a.name.localeCompare(b.name))
    .slice(0, DPD_MAX_RESULTS);
  dpdCache.set(key, results);
  return results;
}

// Debounced so we query once the user pauses typing; stale responses are ignored.
function scheduleRemoteSearch() {
  clearTimeout(dpdTimer);
  const query = state.search.trim();
  if (query.length < DPD_MIN_QUERY) {
    state.remoteSearch = { query: "", status: "idle", results: [] };
    return;
  }
  if (state.remoteSearch.query === query && state.remoteSearch.status !== "error") return;
  const cached = dpdCache.get(query.toLowerCase());
  if (cached) {
    state.remoteSearch = { query, status: "done", results: cached };
    return;
  }
  state.remoteSearch = { query, status: "loading", results: [] };
  const request = ++dpdRequest;
  dpdTimer = setTimeout(async () => {
    let next;
    try {
      next = { query, status: "done", results: await searchHealthCanada(query) };
    } catch (error) {
      console.warn(error);
      next = { query, status: "error", results: [] };
    }
    if (request !== dpdRequest || state.search.trim() !== query) return;
    state.remoteSearch = next;
    updateSearchUI();
  }, 250);
}

// What the dropdown lists right now: Health Canada results once the query is long enough,
// the built-in list for short queries or when the API can't be reached.
function searchResults() {
  const query = state.search.trim();
  const remote = state.remoteSearch;
  if (query.length >= DPD_MIN_QUERY && remote.query === query) {
    if (remote.status === "done") return remote.results;
    if (remote.status === "loading") return [];
  }
  return searchCatalog(state.search);
}

function searchSourceLabel(count) {
  const query = state.search.trim();
  const remote = state.remoteSearch;
  const plural = count === 1 ? "" : "s";
  if (query.length >= DPD_MIN_QUERY && remote.query === query) {
    if (remote.status === "loading") return "Searching Health Canada…";
    if (remote.status === "done") return `${count} result${plural} from Health Canada`;
    if (remote.status === "error") return `Health Canada unavailable · ${count} result${plural} from medication list`;
  }
  return `${count} result${plural} from medication list`;
}

const ATC_CATEGORIES = [
  ["N06A", "Antidepressants", "med-sertraline"],
  ["N06B", "ADHD", "med-concerta"],
  ["G03A", "Birth Control", "med-loestrin"],
];

function formatStrength(ingredient) {
  const unit = (value) => value.toLowerCase();
  let text = `${Number(ingredient.strength) || ingredient.strength} ${unit(ingredient.strength_unit)}`;
  if (ingredient.dosage_unit) text += `/${ingredient.dosage_value && ingredient.dosage_value !== "1" ? `${ingredient.dosage_value} ` : ""}${unit(ingredient.dosage_unit)}`;
  return text;
}

// Turn a Health Canada brand into a pick-page medication: strengths become the dose options.
async function buildHealthCanadaMedication(entry) {
  const codes = entry.drugCodes.slice(0, 12);
  const perProduct = await Promise.all(codes.map(async (id) => {
    const [ingredients, forms] = await Promise.all([dpdFetch("activeingredient", { id }), dpdFetch("form", { id })]);
    return { ingredients, form: forms[0]?.pharmaceutical_form_name || "" };
  }));
  const classes = await dpdFetch("therapeuticclass", { id: codes[0] }).catch(() => []);
  const atc = classes[0]?.tc_atc_number || "";
  const [, category, image] = ATC_CATEGORIES.find(([prefix]) => atc.startsWith(prefix)) || [null, "Other", "med-sertraline"];
  const doseOptions = [...new Set(perProduct.map(({ ingredients }) => ingredients.map(formatStrength).join(" / ")).filter(Boolean))]
    .sort((a, b) => parseFloat(a) - parseFloat(b));
  const forms = [...new Set(perProduct.map(({ form }) => form.toLowerCase()).filter(Boolean))];
  const ingredientNames = [...new Set(perProduct.flatMap(({ ingredients }) => ingredients.map((item) => titleCase(item.ingredient_name.replace(/\s*\(.*\)$/, "")))))];
  const range = doseOptions.length > 1 && !doseOptions[0].includes(" / ") ? `${doseOptions[0].split(" ")[0]}–${doseOptions[doseOptions.length - 1]}` : doseOptions[0] || "";
  return {
    id: `dpd-${entry.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: entry.name,
    dose: [range, forms[0]].filter(Boolean).join(" "),
    detail: `${ingredientNames.join(" + ")} · DIN ${entry.dins[0]}`,
    image,
    refill: REFILL_LABELS.refill,
    type: "refill",
    category,
    doseOptions: doseOptions.length ? doseOptions : ["As prescribed"],
    dins: entry.dins,
  };
}

// Bold the part of the name that matches what was typed (brand-name matches via an alias stay plain).
function highlightMatch(name, query) {
  const text = query.trim();
  const start = text ? name.toLowerCase().indexOf(text.toLowerCase()) : -1;
  if (start < 0) return escapeHTML(name);
  const end = start + text.length;
  return `${escapeHTML(name.slice(0, start))}<strong>${escapeHTML(name.slice(start, end))}</strong>${escapeHTML(name.slice(end))}`;
}

function renderSearchResults() {
  if (!state.searchOpen) return "";
  const results = searchResults();
  const loading = state.remoteSearch.status === "loading" && state.remoteSearch.query === state.search.trim();
  const active = Math.min(state.searchActive, results.length - 1);
  return `<div class="search-listbox" id="search-listbox" role="listbox" aria-label="Medication results" aria-busy="${loading}">
    <div class="search-listbox__header" role="presentation" aria-live="polite">${searchSourceLabel(results.length)}</div>
    ${results.map((entry, index) => `<button type="button" class="search-option ${index === active ? "active" : ""}" id="search-option-${index}" role="option" aria-selected="${index === active}" data-search-option="${index}">
      <span class="search-option__name">${highlightMatch(entry.name, state.search)}</span>
      <span class="search-option__summary">${escapeHTML(entry.summary)}</span>
    </button>`).join("")}
    ${results.length || loading ? "" : `<p class="search-listbox__empty">No matches for “${escapeHTML(state.search.trim())}”.</p>`}
    <div class="search-listbox__divider" role="presentation"></div>
    <button type="button" class="search-listbox__manual" data-action="manual">Can't find it? Add manually</button>
  </div>`;
}

function renderSearchCombobox() {
  const open = state.searchOpen;
  return `<div class="search-combobox ${open ? "open" : ""}">
    <div class="search-box">
      ${asset("search")}
      <input type="text" placeholder="Search medications" value="${escapeHTML(state.search)}" data-input="search" role="combobox" aria-label="Search medications" aria-autocomplete="list" aria-controls="search-listbox" aria-expanded="${open}" autocomplete="off" ${open && searchResults().length ? `aria-activedescendant="search-option-${state.searchActive}"` : ""}>
      <button type="button" class="search-box__toggle" data-action="toggle-search" aria-label="${open ? "Hide" : "Show"} medication list">${asset(open ? "med-detail-chevron-up" : "chevron-down")}</button>
    </div>
    <div id="search-results">${renderSearchResults()}</div>
  </div>`;
}

// Re-draw only the dropdown so the search field keeps focus and caret while typing.
function updateSearchUI() {
  const combobox = document.querySelector(".search-combobox");
  if (!combobox) return;
  const results = searchResults();
  state.searchActive = Math.max(0, Math.min(state.searchActive, results.length - 1));
  combobox.classList.toggle("open", state.searchOpen);
  combobox.querySelector("#search-results").innerHTML = renderSearchResults();
  const input = combobox.querySelector("[data-input='search']");
  input.setAttribute("aria-expanded", String(state.searchOpen));
  if (state.searchOpen && results.length) input.setAttribute("aria-activedescendant", `search-option-${state.searchActive}`);
  else input.removeAttribute("aria-activedescendant");
  const toggle = combobox.querySelector(".search-box__toggle");
  toggle.setAttribute("aria-label", `${state.searchOpen ? "Hide" : "Show"} medication list`);
  toggle.innerHTML = asset(state.searchOpen ? "med-detail-chevron-up" : "chevron-down");
  combobox.querySelector(".search-option.active")?.scrollIntoView({ block: "nearest" });
}

function closeSearch() {
  if (!state.searchOpen) return;
  state.searchOpen = false;
  updateSearchUI();
}

// Picking a result ticks its card; results that aren't on the grid yet are added as new cards.
async function chooseSearchResult(entry) {
  if (!entry) return;
  let medication = medications.find((item) => item.id === entry.id || item.name === entry.name);
  if (!medication && entry.source === "dpd") {
    state.searchOpen = false;
    updateSearchUI();
    try {
      medication = await buildHealthCanadaMedication(entry);
    } catch (error) {
      console.warn(error);
      medication = { id: `dpd-${entry.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name: entry.name, dose: "See label", detail: `DIN ${entry.dins[0]}`, image: "med-sertraline", refill: REFILL_LABELS.refill, type: "refill", category: "Other", doseOptions: ["As prescribed"], dins: entry.dins };
    }
    if (state.screen !== "pick") return;
    medications.push(medication);
  }
  if (!medication) {
    medication = {
      id: `catalog-${entry.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      name: entry.name,
      dose: entry.dose,
      detail: entry.detail,
      image: entry.image,
      refill: REFILL_LABELS[entry.type],
      type: entry.type,
      category: entry.category,
      doseOptions: entry.doseOptions,
    };
    medications.push(medication);
  }
  if (!state.pickedMedications.includes(medication.id)) state.pickedMedications = [...state.pickedMedications, medication.id];
  state.selectedMedication = getPickedMedications()[0];
  state.selectedCategory = "All";
  state.search = "";
  state.searchOpen = false;
  state.searchActive = 0;
  toast(`${medication.name} selected.`);
  document.querySelector(`[data-medication="${CSS.escape(medication.id)}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderPick() {
  const categories = ["All", "Antidepressants", "ADHD", "Birth Control"];
  return `<section class="screen screen--pick">
    <div class="flow-content">
      <header class="topbar">${iconButton("back", "back", "Go back")}<h1>Add medication</h1><span class="step">Step 1 of 3</span></header>
      ${progress(1)}
      <h2 class="screen-title">Pick your medication</h2>
      ${renderSearchCombobox()}
      <div class="chip-row" aria-label="Medication category">
        ${categories.map((category) => `<button class="chip ${state.selectedCategory === category ? "selected" : ""}" data-category="${category}">${category}</button>`).join("")}
      </div>
      <div class="medication-grid" id="picker-cards">${renderPickerCards()}</div>
    </div>
    <div class="footer-action">
      <button class="primary" data-action="to-details">Continue</button>
      <button class="subtle-link" data-action="manual">Can't find it? Add it manually</button>
    </div>
  </section>`;
}

function getMedicationDetailState(medication) {
  if (!state.medicationDetails[medication.id]) {
    state.medicationDetails[medication.id] = { dose: "", times: new Set(), days: new Set(), pills: "" };
  }
  return state.medicationDetails[medication.id];
}

function getPickedMedications() {
  return state.pickedMedications
    .map((id) => medications.find((medication) => medication.id === id))
    .filter(Boolean);
}

function missingDetailFields(detail) {
  return {
    dose: !detail.dose,
    times: detail.times.size === 0,
    days: detail.days.size === 0,
    pills: !detail.pills,
  };
}

function isDetailComplete(medication) {
  return !Object.values(missingDetailFields(getMedicationDetailState(medication))).some(Boolean);
}

function renderMedicationDetail(medication, subtitle) {
  const detail = getMedicationDetailState(medication);
  const expanded = state.activeMedicationDetail === medication.id;
  const doseOptions = medication.doseOptions || [medication.dose];
  const complete = isDetailComplete(medication);
  const missing = state.detailErrors ? missingDetailFields(detail) : {};
  const showMissing = state.detailErrors && !complete;
  const description = medication.id === "sertraline" || medication.id === "escitalopram"
    ? "Eases depression and anxiety. Full effect in 4–6 weeks."
    : medication.id === "concerta"
      ? "Helps improve focus and attention throughout the day."
      : "Add dose and schedule details for your medication.";
  const icon = medication.id === "concerta" ? "med-detail-labs" : "med-detail-pill";
  const iconClass = medication.id === "concerta" ? "medication-accordion__glyph--labs" : "medication-accordion__glyph--pill";
  return `<article class="medication-accordion ${expanded ? "expanded" : ""} ${showMissing ? "medication-accordion--invalid" : ""}" id="detail-${escapeHTML(medication.id)}">
    <button class="medication-accordion__trigger ${complete && !expanded ? "medication-accordion__trigger--primary" : ""}" data-detail-medication="${escapeHTML(medication.id)}" aria-expanded="${expanded}">
      <span class="medication-accordion__icon">${asset(icon, iconClass)}</span>
      <span class="medication-accordion__title"><strong>${escapeHTML(medication.name)}</strong><small class="${showMissing ? "medication-accordion__missing" : ""}">${showMissing ? "Missing details" : escapeHTML(subtitle)}</small></span>
      ${asset(expanded ? "med-detail-chevron-up" : "chevron-down", "medication-accordion__chevron")}
    </button>
    ${expanded ? `<div class="medication-accordion__content">
      <div class="medication-accordion__intro">
        <img class="medication-accordion__divider" src="./assets/figma/med-detail-divider.svg" alt="">
        <p class="medication-accordion__description">${escapeHTML(description)}</p>
      </div>
      <div class="medication-detail-field">
        <div class="label-row">${asset("med-detail-pill", "medication-detail-label-icon")}<span>Your dose</span></div>
        <label class="dose-select medication-detail-select ${detail.dose ? "" : "medication-detail-select--muted"} ${missing.dose ? "is-invalid" : ""}">
          <select data-detail-dose="${escapeHTML(medication.id)}" aria-label="${escapeHTML(medication.name)} dose" aria-invalid="${Boolean(missing.dose)}">
            <option value="" disabled hidden ${detail.dose ? "" : "selected"}>Select dose</option>
            ${doseOptions.map((dose) => `<option ${detail.dose === dose ? "selected" : ""}>${escapeHTML(dose)}</option>`).join("")}
          </select>
          ${asset("chevron-down")}
        </label>
      </div>
      ${renderDetailMultiSelect(medication, "times", "When do you take it?", DOSE_TIME_OPTIONS, "9 AM, 3 PM", missing.times)}
      ${renderDetailMultiSelect(medication, "days", "What days in a week?", WEEKDAY_OPTIONS, "Monday, Wednesday", missing.days)}
      <div class="medication-detail-field">
        <div class="label-row">${asset("med-detail-pill", "medication-detail-label-icon")}<span>How many pills stored</span></div>
        <label class="dose-select medication-detail-select ${detail.pills ? "" : "medication-detail-select--muted"} ${missing.pills ? "is-invalid" : ""}">
          <select data-detail-pills="${escapeHTML(medication.id)}" aria-label="How many ${escapeHTML(medication.name)} pills you have stored" aria-invalid="${Boolean(missing.pills)}">
            <option value="" disabled hidden ${detail.pills ? "" : "selected"}>2</option>
            ${PILL_COUNT_OPTIONS.map((count) => `<option ${detail.pills === String(count) ? "selected" : ""}>${count}</option>`).join("")}
          </select>
          ${asset("chevron-down")}
        </label>
      </div>
    </div>` : ""}
  </article>`;
}

const DOSE_TIME_OPTIONS = ["9 AM", "10 AM", "11 AM", "2 PM", "3 PM", "4 PM", "6 PM"];
const WEEKDAY_OPTIONS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PILL_COUNT_OPTIONS = Array.from({ length: 120 }, (_, index) => index + 1);

// Multi-select field used for "When do you take it?" (times) and "What days in a week?" (days).
// Users can type values separated by commas, or tick them in the dropdown menu.
function renderDetailMultiSelect(medication, kind, label, options, placeholder, invalid) {
  const detail = getMedicationDetailState(medication);
  const values = detail[kind];
  const open = state.detailOpenMenu === kind;
  const menuOptions = sortDetailValues(kind, [...new Set([...options, ...values])]);
  const id = escapeHTML(medication.id);
  return `<div class="medication-detail-field">
    <div class="label-row">${asset("clock")}<span>${label}</span></div>
    <p class="medication-detail-hint">Separate with a comma or select from dropdown</p>
    <div class="medication-time-picker">
      <div class="medication-time-picker__value ${open ? "open" : ""} ${invalid ? "is-invalid" : ""}">
        <input data-detail-text="${kind}" data-detail-id="${id}" value="${escapeHTML(sortDetailValues(kind, [...values]).join(", "))}" placeholder="${placeholder}" aria-label="${label}" aria-invalid="${Boolean(invalid)}" autocomplete="off">
        <button type="button" data-detail-menu-toggle="${kind}" aria-expanded="${open}" aria-label="${open ? "Hide" : "Show"} options">${asset(open ? "med-detail-chevron-up" : "chevron-down")}</button>
      </div>
      ${open ? `<div class="medication-time-menu" role="group" aria-label="${label}">
        ${menuOptions.map((option) => {
          const selected = values.has(option);
          return `<button class="medication-time-option ${selected ? "selected" : ""}" data-detail-option="${kind}" data-detail-id="${id}" data-option-value="${escapeHTML(option)}" aria-pressed="${selected}">
            <span>${escapeHTML(option)}</span>${selected ? asset("med-detail-check") : ""}
          </button>`;
        }).join("")}
      </div>` : ""}
    </div>
  </div>`;
}

function timeToMinutes(time) {
  const match = /^(\d{1,2})(?::(\d{2}))? (AM|PM)$/.exec(time);
  if (!match) return 0;
  const hour = Number(match[1]) % 12 + (match[3] === "PM" ? 12 : 0);
  return hour * 60 + Number(match[2] || 0);
}

function sortDetailValues(kind, values) {
  return kind === "times"
    ? [...values].sort((a, b) => timeToMinutes(a) - timeToMinutes(b))
    : [...values].sort((a, b) => WEEKDAY_OPTIONS.indexOf(a) - WEEKDAY_OPTIONS.indexOf(b));
}

// "9am", "9 AM", "3:30pm", or a bare hour ("9" → 9 AM, "3" → 3 PM) → "9 AM" / "3:30 PM".
function parseTime(token) {
  const match = /^(\d{1,2})(?::(\d{2}))?\s*(a|p)?\.?\s*m?\.?$/i.exec(token);
  if (!match) return null;
  const hour = Number(match[1]);
  const minutes = match[2] || "00";
  if (hour < 1 || hour > 12 || Number(minutes) > 59) return null;
  const meridiem = match[3] ? (match[3].toLowerCase() === "a" ? "AM" : "PM") : hour >= 6 && hour < 12 ? "AM" : "PM";
  return `${hour}${minutes === "00" ? "" : `:${minutes}`} ${meridiem}`;
}

// "mon", "Tue", "thursday", plus "daily" / "every day" and "weekdays" / "weekends".
function parseDays(token) {
  const text = token.toLowerCase().replace(/\s+/g, " ");
  if (["daily", "every day", "everyday", "all"].includes(text)) return WEEKDAY_OPTIONS;
  if (text === "weekdays") return WEEKDAY_OPTIONS.slice(0, 5);
  if (text === "weekends") return WEEKDAY_OPTIONS.slice(5);
  const day = text.length >= 2 && WEEKDAY_OPTIONS.find((option) => option.toLowerCase().startsWith(text));
  return day ? [day] : null;
}

function parseDetailText(kind, text) {
  const values = new Set();
  const unknown = [];
  text.split(",").map((token) => token.trim()).filter(Boolean).forEach((token) => {
    const parsed = kind === "times" ? parseTime(token) : parseDays(token);
    if (!parsed) unknown.push(token);
    else [].concat(parsed).forEach((value) => values.add(value));
  });
  return { values, unknown };
}

function renderDetails() {
  const picked = getPickedMedications();
  const incomplete = picked.filter((medication) => !isDetailComplete(medication));
  const error = state.detailErrors && incomplete.length
    ? `<p class="form-error" role="alert">${asset("warning")}<span>Fill in every detail for ${escapeHTML(listNames(incomplete.map((medication) => medication.name)))} before continuing.</span></p>`
    : "";
  return `<section class="screen screen--details">
    <div class="flow-content">
      <header class="topbar">${iconButton("back", "back", "Go back")}<h1>Medication details</h1><span class="step">Step 2 of 3</span></header>
      ${progress(2)}
      <div class="medication-detail-list">
        ${picked.map((medication) => renderMedicationDetail(medication, medication.detail || medication.dose)).join("")}
      </div>
    </div>
    <div class="footer-action">${error}<button class="primary" data-action="to-refills">Continue</button></div>
  </section>`;
}

function listNames(names) {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function renderRefills() {
  const options = [
    ["Pharmacist", "6–12 mo refills"],
    ["Brand only", "No generic swap"],
    ["Doctor only", "No refills"],
  ];
  const medicationOptions = [
    { id: "escitalopram", name: "Escitalopram", icon: "med-detail-pill" },
    { id: "sertraline", name: "Sertraline", icon: "med-detail-pill" },
    { id: "concerta", name: "Concerta", icon: "med-detail-labs" },
    { id: "ibuprofen", name: "Ibuprofen", icon: "med-detail-pill" },
  ];
  if (!medicationOptions.some(({ id }) => id === state.selectedMedication.id)) {
    medicationOptions.push({
      id: state.selectedMedication.id,
      name: state.selectedMedication.name,
      icon: "med-detail-pill",
    });
  }
  const bottlePercent = Math.round((state.bottleCount / 30) * 100);
  return `<section class="screen screen--refills">
    <div class="flow-content">
      <header class="topbar">${iconButton("back", "back-flow", "Go back")}<h1>Refills</h1><span class="step">Step 3 of 3</span></header>
      ${progress(3)}
      <h2 class="screen-title">Refill reminders</h2>
      <div class="refill-medication-chips" role="list" aria-label="Medications">
        ${medicationOptions.map(({ id, name, icon }) => `<span class="refill-medication-chip ${state.selectedMedication.id === id ? "selected" : ""}" role="listitem">
          ${asset(state.selectedMedication.id === id ? "refill-pill-selected" : icon, "refill-medication-chip__icon")}
          <span>${escapeHTML(name)}</span>
        </span>`).join("")}
      </div>
      <div class="selector refill-type-selector" role="group" aria-label="Refill type">${options.map(([label, hint]) => `<button class="${state.refillType === label ? "selected" : ""}" data-refill-type="${label}" aria-pressed="${state.refillType === label}">${label}<small>${hint}</small></button>`).join("")}</div>
      <div class="supply-grid">
        <article class="supply-card">
          <div class="supply-illustration"><div class="bottle" role="img" aria-label="Pill bottle, ${bottlePercent} percent full">
            <span class="bottle-neck"></span><span class="bottle-level" style="height:${bottlePercent}%"></span>
            <strong class="bottle-percent">${bottlePercent}%</strong><i class="bottle-tick bottle-tick--one"></i><i class="bottle-tick bottle-tick--two"></i><i class="bottle-tick bottle-tick--three"></i>
          </div></div>
          <div class="supply-card__copy"><strong>Pills in bottle</strong><p>${state.bottleCount} of 30 · 1 a day</p></div>
          <div class="counter"><button data-counter="bottleCount" data-delta="-1" aria-label="Remove one pill" ${state.bottleCount === 0 ? "disabled" : ""}>${asset("minus")}</button><strong>${state.bottleCount}</strong><button data-counter="bottleCount" data-delta="1" aria-label="Add one pill" ${state.bottleCount === 30 ? "disabled" : ""}>${asset("plus")}</button></div>
        </article>
        <article class="supply-card">
          <div class="supply-illustration"><div class="refill-vials" role="img" aria-label="${state.refillsLeft} refills left, ${11 - state.refillsLeft} used">
            ${Array.from({ length: 11 }, (_, index) => `<span class="refill-vial ${index < state.refillsLeft ? "refill-vial--left" : "refill-vial--used"}"><i></i><b></b></span>`).join("")}
            <span class="refill-vials__summary">${state.refillsLeft} left · ${11 - state.refillsLeft} used</span>
          </div></div>
          <div class="supply-card__copy"><strong>Refills left</strong><p>${state.refillsLeft} of 11 on this script</p></div>
          <div class="counter"><button data-counter="refillsLeft" data-delta="-1" aria-label="Remove one refill" ${state.refillsLeft === 0 ? "disabled" : ""}>${asset("minus")}</button><strong>${state.refillsLeft}</strong><button data-counter="refillsLeft" data-delta="1" aria-label="Add one refill" ${state.refillsLeft === 11 ? "disabled" : ""}>${asset("plus")}</button></div>
        </article>
      </div>
      <article class="pharmacy-card">
        ${asset("store-refill", "store-icon")}
        <div class="pharmacy-copy"><strong>Shoppers Drug Mart</strong><span>Queen St W · (416) 555-0142</span></div>
        <a class="phone-link" href="tel:+14165550142" aria-label="Call pharmacy">${asset("phone")}</a>
        <span class="pharmacy-edit" aria-label="Edit pharmacy">${asset("refill-edit")}</span>
      </article>
      <div class="reminder-row"><div class="label-row">${asset("bell")}<span>Remind me</span></div>
        <div class="reminder-options" role="group" aria-label="Reminder lead time">${["3 days before", "5 days before", "1 week before"].map((item) => `<button class="reminder-chip ${state.reminder === item ? "selected" : ""}" data-reminder="${item}" aria-pressed="${state.reminder === item}">${item}</button>`).join("")}</div>
      </div>
    </div>
    <div class="footer-action"><button class="primary" data-action="finish-setup">Finish setup</button></div>
  </section>`;
}

const WEEK_STRIP_RANGE = 21; // days shown either side of today; drag the strip to see them

function renderWeekStrip() {
  const today = todayDate();
  const todayK = dateKey(today);
  const weekday = new Intl.DateTimeFormat("en", { weekday: "narrow" });
  const label = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" });
  const days = Array.from({ length: WEEK_STRIP_RANGE * 2 + 1 }, (_, index) => addDays(today, index - WEEK_STRIP_RANGE));
  return `<div class="week-strip" data-week-strip>${days.map((date) => {
    const key = dateKey(date);
    const status = dayStatus(key);
    const marker = status === "taken" ? asset("taken", "week-day__status")
      : status === "missed" ? `<span class="week-day__missed">${asset("warning")}</span>`
      : status === "call" ? asset("refill-call", "week-day__status")
      : status === "today" ? `<i class="week-day__today-dot"></i>` : "";
    return `<button class="week-day ${state.selectedDate === key ? "selected" : ""} ${key > todayK ? "week-day--upcoming" : ""}" data-day="${key}" aria-pressed="${state.selectedDate === key}" aria-label="${label.format(date)}${key === todayK ? ", today" : ""}"><small>${weekday.format(date)}</small><strong>${date.getDate()}</strong>${marker}</button>`;
  }).join("")}</div>`;
}

function renderToday() {
  const selectedDate = keyToDate(state.selectedDate);
  const dateLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(selectedDate);
  const monthLabelShort = new Intl.DateTimeFormat("en", { month: "short" }).format(selectedDate);
  const selectedKey = state.selectedDate;
  const offset = Math.round((selectedDate - todayDate()) / 86400000);
  const dayHeading = offset === 0 ? "Today" : offset === -1 ? "Yesterday" : offset === 1 ? "Tomorrow" : offset < 0 ? "Past day" : "Upcoming day";
  const doseMedications = state.meds.slice(0, HOME_DOSE_MEDICATIONS);
  const personal = state.homeView === "personal";
  return `<section class="screen tabs-screen screen--today ${personal ? "screen--today-personal" : ""}">
    <header class="home-header">
      <div class="profile-row"><div class="profile-avatar">${asset(personal ? "avatar-personal" : "avatar")}</div>
        <div><div class="profile-name">User Name</div>${personal ? "" : `<div class="profile-subtitle">Accountability partner for<br>user partner name</div>`}</div>
        <div class="view-toggle" role="group" aria-label="Home view">
          <span class="view-toggle__thumb" aria-hidden="true" style="transform:translateX(${personal ? VIEW_TOGGLE_TRAVEL : 0}px)"></span>
          <button class="view-toggle__option ${personal ? "" : "is-active"}" data-home-view="partner" aria-pressed="${!personal}" aria-label="Partner view">${asset("view-partner")}</button>
          <button class="view-toggle__option ${personal ? "is-active" : ""}" data-home-view="personal" aria-pressed="${personal}" aria-label="Personal view">${asset("view-personal")}</button>
        </div>
      </div>
      ${renderWeekStrip()}
    </header>
    <div class="home-content">
      <div class="home-page-title"><div class="today-heading">${personal ? "" : asset("home")}<span>${dayHeading}</span></div><h1>${escapeHTML(dateLabel)}</h1></div>
      ${DOSE_SCHEDULE.map(({ time, icon, label, period, personalIcon }) => {
        // Banner: dark ("selected") for the dose time closest to right now, light for the others.
        // Missed/taken on the cards still go by whether the time has passed.
        const reached = isTimeReached(selectedKey, time);
        const current = selectedKey === todayKey() && time === closestDoseTime();
        return `<section class="dose-time-group" aria-label="${escapeHTML(time)} doses">
        <div class="dose-time-heading ${current ? "dose-time-heading--reached" : "dose-time-heading--upcoming"}" ${current ? 'aria-current="time"' : ""}>
          ${personal
            ? `<span class="dose-time-heading__period">${period}</span>${asset(personalIcon, "dose-time-heading__icon")}`
            : `<span class="dose-time-heading__copy"><strong>${String(selectedDate.getDate()).padStart(2, "0")}</strong><span>${monthLabelShort}, ${time.replace(" ", "")}</span></span>
          ${asset(icon, `dose-time-heading__icon dose-time-heading__icon--${label}`)}`}
        </div>
        <div class="dose-list">
          ${doseMedications.map((medication) => {
            const doseKey = `${selectedKey}:${time}:${medication.id}`;
            const taken = state.taken.has(doseKey);
            // A dose can be taken before its time (e.g. via the medication box); it still shows as taken.
            const status = taken ? "taken" : reached ? "missed" : "upcoming";
            const statusLabel = { taken: "taken", missed: "missed", upcoming: "not taken yet" }[status];
            return `<div class="dose-card dose-card--${status}">
              <span class="dose-copy"><strong>${escapeHTML(medication.name)}</strong><span>${escapeHTML(medication.prescribedDose || medication.dose)} · 1 tablet</span></span>
              <button class="status-pill status-pill--${status}" data-dose-take="${escapeHTML(doseKey)}" role="checkbox" aria-checked="${taken}" aria-label="${escapeHTML(medication.name)} at ${escapeHTML(time)}: ${statusLabel}. Tap to mark ${taken ? "not taken" : "taken"}.">${personal ? asset({ taken: "personal-check", missed: "personal-missed", upcoming: "personal-empty" }[status]) : status === "taken" ? asset("check") : status === "missed" ? asset("warning") : ""}</button>
            </div>`;
          }).join("")}
        </div>
      </section>`;
      }).join("")}
    </div>
    ${nav("today")}
  </section>`;
}

// A confirmed box press marks the next untaken dose for today.
function markNextDoseTakenFromBox() {
  const key = todayKey();
  for (const { time } of DOSE_SCHEDULE) {
    for (const medication of state.meds.slice(0, HOME_DOSE_MEDICATIONS)) {
      const doseKey = `${key}:${time}:${medication.id}`;
      if (!state.taken.has(doseKey)) {
        setDoseTaken(doseKey, true);
        render();
        return;
      }
    }
  }
}

const boxPress = { lastCount: null };

function handleBoxButtonReading(sensors = {}) {
  const count = sensors.buttonPressCount;
  if (!Number.isSafeInteger(count)) return;
  const presses = boxPress.lastCount === null
    ? count
    : count > boxPress.lastCount
      ? count - boxPress.lastCount
      : 0;
  boxPress.lastCount = count;
  for (let press = 0; press < presses; press += 1) markNextDoseTakenFromBox();
}

function monthLabel(date) {
  return new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(date);
}

function calendarCells() {
  const month = state.calendarMonth;
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const values = [...Array(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  while (values.length % 7) values.push(null);
  const runOutKeys = new Set(refillEvents().filter((event) => event.kind === "runout").map((event) => event.key));
  return values.map((day) => {
    if (!day) return `<span class="day-cell" aria-hidden="true"></span>`;
    const key = dateKey(new Date(month.getFullYear(), month.getMonth(), day));
    const selected = key === state.selectedDate;
    const today = key === todayKey();
    // Past days show how the doses went, but only from the seeded history onward (older days have no data).
    const dayState = dayStatus(key);
    const hasHistory = key >= dateKey(addDays(todayDate(), -4));
    const status = key < todayKey() && hasHistory ? (dayState === "taken" ? "taken" : "warning") : "";
    const event = runOutKeys.has(key);
    return `<button class="day-cell ${selected ? "selected" : ""} ${today ? "today" : ""}" data-calendar-day="${key}" aria-pressed="${selected}">
      <strong>${day}</strong>${status ? asset(status) : event ? `<span class="marker"></span>` : ""}
    </button>`;
  }).join("");
}

function renderCalendar() {
  const weekdays = ["M", "T", "W", "T", "F", "S", "S"];
  return `<section class="screen tabs-screen screen--calendar">
    <header class="calendar-header">
      ${iconButton("back", "calendar-back", "Go back")}
      <div class="calendar-title-wrap"><div class="section-label">${asset("med-tab-calendar")}<span>Calendar</span></div><h1>${monthLabel(state.calendarMonth)}</h1></div>
      <div class="month-buttons"><button data-month="-1" aria-label="Previous month">${asset("calendar-chevron")}</button><button data-month="1" aria-label="Next month">${asset("calendar-next")}</button></div>
    </header>
    <div class="selector calendar-selector">${["Week", "Month"].map((mode) => `<button class="${state.calendarMode === mode ? "selected" : ""}" data-calendar-mode="${mode}">${mode}</button>`).join("")}</div>
    <div class="calendar-grid">
      <div class="weekdays">${weekdays.map((day) => `<span>${day}</span>`).join("")}</div>
      <div class="days-grid">${calendarCells()}</div>
    </div>
    <div class="legend">
      <span>${asset("calendar-taken")}All taken</span><span>${asset("calendar-warning")}Missed</span><span>○ &nbsp;Call due</span><span><i class="marker"></i>Runs out</span><span>◆ Appointment</span>
    </div>
    <article class="upcoming">
      <div class="upcoming-title">${asset("med-tab-calendar")}<span>Coming up</span></div>
      ${refillEvents().slice(0, 4).map((event) => `<div class="event"><span class="event-icon" ${event.tint ? `style="background:${event.tint}"` : ""}>${asset(event.icon)}</span><span class="event-copy"><strong>${new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(keyToDate(event.key))}</strong><span>${escapeHTML(event.text)}</span></span></div>`).join("")}
    </article>
    ${nav("calendar")}
  </section>`;
}

function renderSymptoms() {
  const moods = ["mood-rough", "mood-low", "mood-okay", "mood-good", "mood-great"];
  const rows = [
    ["Sleep", ["Worse", "Same", "Better"]],
    ["Energy", ["Lower", "Normal", "Higher"]],
    ["Appetite", ["Lower", "Normal", "Higher"]],
  ];
  const effects = ["Nausea", "Trouble sleeping", "Headache", "Dizziness", "Restless", "Dry mouth", "Sweating"];
  const extraEffects = [...state.symptoms].filter((effect) => !effects.includes(effect));
  return `<section class="screen tabs-screen screen--symptoms">
    <header class="symptom-heading">${iconButton("back", "symptoms-back", "Go back")}<div class="title-group"><div class="section-label">${asset("symptoms-heartpulse")}<span>Symptoms</span></div><h1>Daily check-in</h1></div><span class="day-count">Day 9 of 42</span></header>
    <p class="symptom-med">Sertraline 50 mg · week 2</p>
    <h2 class="symptom-title">How are you feeling today?</h2>
    <article class="mood-card">
      <div class="mood-track">${moods.map((mood, index) => `<button class="mood-button ${state.mood === index ? "selected" : ""}" data-mood="${index}" aria-label="${["Rough", "Low", "Okay", "Good", "Great"][index]}" aria-pressed="${state.mood === index}">${asset(mood)}</button>`).join("")}</div>
      <p class="mood-caption">${state.moodCaptions[state.mood]}</p>
    </article>
    <article class="signals-card">${rows.map(([label, choices]) => `<div class="signal-row"><span>${label}</span><div class="segments">${choices.map((choice) => `<button class="${state.signals[label] === choice ? "selected" : ""}" data-signal="${label}" data-value="${choice}">${choice}</button>`).join("")}</div></div>`).join("")}</article>
    <div class="label-row">${asset("symptoms-footer-heart")}<span>Any side effects?</span></div>
    <div class="symptom-tags">${[...effects, ...extraEffects].map((effect) => `<button class="symptom-chip ${state.symptoms.has(effect) ? "selected" : ""}" data-symptom="${escapeHTML(effect)}" aria-pressed="${state.symptoms.has(effect)}">${escapeHTML(effect)}</button>`).join("")}<button class="symptom-chip" data-action="other-symptom">+ Other</button></div>
    <div class="footer-action"><button class="primary" data-action="save-checkin">Save check-in</button><p class="safety-note">Thoughts of harming yourself? Call or text 988 any time.</p></div>
    ${nav("symptoms")}
  </section>`;
}

function renderMeds() {
  const tabImages = { sertraline: "med-tab-sertraline", concerta: "med-tab-concerta", loestrin: "med-tab-loestrin" };
  const lowMeds = state.meds.filter((medication) => medicationSupply(medication).low);
  return `<section class="screen tabs-screen screen--meds">
    <header class="meds-header">
      <div class="meds-header__title"><div class="section-label">${asset("pill")}<span>Meds</span></div><h1 class="screen-title">Your medications</h1></div>
      <button class="meds-add-button" data-action="start-add" aria-label="Add medication">${asset("meds-plus")}</button>
    </header>
    <div class="medication-grid meds-grid">
      ${state.meds.map((medication) => {
        const { days, pills, percent, low } = medicationSupply(medication);
        return `<button class="med-card meds-card ${low ? "meds-card--low" : ""}" data-med-detail="${medication.id}">
        <span class="meds-card__media">
          ${asset(tabImages[medication.id] || medication.image, "med-card__image", `${escapeHTML(medication.name)} illustration`)}
          <span class="badge">${asset(`dot-${medication.type || "refill"}`)}${days} day${days === 1 ? "" : "s"}</span>
          <span class="supply-track" role="img" aria-label="${pills} pills left, about ${days} day${days === 1 ? "" : "s"}"><span style="width:${percent}%"></span></span>
        </span>
        <span class="med-card__text"><span class="med-card__name">${escapeHTML(medication.name)}</span><span class="med-card__dose">${escapeHTML(medication.prescribedDose || medication.dose)} · ${escapeHTML(medication.time || "Morning")}</span></span>
      </button>`;
      }).join("")}
      <button class="med-card med-card--add" data-action="start-add"><span class="add-circle">${asset("meds-plus-card")}</span><span>Add medication</span></button>
    </div>
    ${lowMeds.length ? renderRefillAlert(lowMeds) : `<button class="tracking-card meds-supply-card" data-tab="symptoms">${asset("meds-heartpulse")}<span class="meds-supply-card__text"><strong>There’s sufficient medication in the box</strong><span>No need to refill any prescriptions</span></span>${asset("meds-chev", "meds-supply-card__chev")}</button>`}
    ${nav("meds")}
  </section>`;
}

// What to do when a medication needs refilling, by refill type.
const REFILL_PLANS = {
  doctor: {
    action: "Call your doctor",
    badge: "Controlled · no refills",
    locked: true,
    steps: ["Call Dr. Patel", "Send script to Shoppers", "Confirm it’s in stock", "Pick up with ID"],
    call: { label: "Call Dr. Patel", tel: "+14165550188" },
  },
  refill: {
    action: "Request a refill at your pharmacy",
    badge: "Pharmacy refill",
    steps: ["Call Shoppers for a refill", "Confirm it’s in stock", "Pick up at Shoppers"],
    call: { label: "Call Shoppers Drug Mart", tel: "+14165550142" },
  },
  brand: {
    action: "Refill the brand at your pharmacy",
    badge: "Brand only · no generic swap",
    steps: ["Call Shoppers for a refill", "Ask for the brand, not a generic", "Confirm it’s in stock", "Pick up at Shoppers"],
    call: { label: "Call Shoppers Drug Mart", tel: "+14165550142" },
  },
};

function openRefillPage(medicationId) {
  state.refillMedicationId = medicationId;
  setScreen("refill");
}

// Pills left in the medication box, drawn as small bottles: filled = left, outlined = used.
function renderBoxPills(left, capacity) {
  const columns = capacity <= 12 ? 6 : capacity <= 30 ? 10 : 15;
  const gap = columns === 6 ? 6.8 : 3;
  const width = (127 - (columns - 1) * gap) / columns;
  return `<div class="box-pills" role="img" aria-label="${left} pills left in the box, ${capacity - left} used" style="--columns:${columns};--gap:${gap}px;--pill-w:${width.toFixed(2)}px;--pill-h:${(width * 1.125).toFixed(2)}px">
    <span class="box-pills__grid">${Array.from({ length: capacity }, (_, index) => `<i class="${index < left ? "is-left" : "is-used"}"></i>`).join("")}</span>
    <span class="box-pills__summary">${left} left · ${capacity - left} used</span>
  </div>`;
}

function renderRefillAction() {
  const medication = state.meds.find((item) => item.id === state.refillMedicationId) || state.meds[0];
  const plan = REFILL_PLANS[medication.type] || REFILL_PLANS.refill;
  const supply = medicationSupply(medication);
  const bottleCapacity = medication.bottleCapacity || 30;
  const bottlePills = Math.max(0, Math.min(bottleCapacity, medication.bottlePills ?? bottleCapacity));
  const bottlePercent = Math.round((bottlePills / bottleCapacity) * 100);
  const done = state.refillSteps[medication.id] || new Set();
  const counter = (field, value, max, noun) => `<div class="counter">
    <button data-refill-counter="${field}" data-delta="-1" aria-label="Remove one ${noun}" ${value === 0 ? "disabled" : ""}>${asset("refill-minus")}</button>
    <strong>${value}</strong>
    <button data-refill-counter="${field}" data-delta="1" aria-label="Add one ${noun}" ${value === max ? "disabled" : ""}>${asset("refill-plus")}</button>
  </div>`;
  return `<section class="screen tabs-screen screen--refill-action">
    <header class="refill-header">
      ${iconButton("back", "refill-back", "Back to your medications")}
      <div class="refill-header__title"><div class="section-label">${asset("pill")}<span>Meds › Refills</span></div><h1>${escapeHTML(medication.name)} ${escapeHTML(medication.prescribedDose || "")}</h1></div>
    </header>
    <article class="refill-hero ${supply.low ? "refill-hero--low" : ""}">
      <p class="refill-hero__days"><strong>${supply.days}</strong><span>day${supply.days === 1 ? "" : "s"} left</span></p>
      <p class="refill-hero__action">${escapeHTML(plan.action)}</p>
      <span class="refill-hero__badge">${plan.locked ? asset("refill-lock") : ""}${escapeHTML(plan.badge)}</span>
    </article>
    <div class="supply-grid">
      <article class="supply-card">
        <div class="supply-illustration"><div class="bottle" role="img" aria-label="Pill bottle, ${bottlePercent} percent full">
          <span class="bottle-neck"></span><span class="bottle-level" style="height:${bottlePercent}%"></span>
          <strong class="bottle-percent">${bottlePercent}%</strong><i class="bottle-tick bottle-tick--one"></i><i class="bottle-tick bottle-tick--two"></i><i class="bottle-tick bottle-tick--three"></i>
        </div></div>
        <div class="supply-card__copy"><strong>Pills in bottle</strong><p>${bottlePills} left of ${bottleCapacity}</p></div>
        ${counter("bottlePills", bottlePills, bottleCapacity, "pill from the bottle")}
      </article>
      <article class="supply-card">
        <div class="supply-illustration">${renderBoxPills(supply.pills, supply.capacity)}</div>
        <div class="supply-card__copy"><strong>Pills left in box</strong><p>${supply.pills} left from ${supply.capacity} added</p></div>
        ${counter("pillsLeft", supply.pills, supply.capacity, "pill in the box")}
      </article>
    </div>
    <article class="pharmacy-card">
      <span class="store-tile">${asset("refill-store")}</span>
      <div class="pharmacy-copy"><strong>Shoppers Drug Mart</strong><span>Queen St W · (416) 555-0142</span></div>
      <a class="phone-link" href="tel:+14165550142" aria-label="Call Shoppers Drug Mart">${asset("refill-phone")}</a>
      <span class="pharmacy-edit" aria-hidden="true">${asset("refill-edit-square")}</span>
    </article>
    <article class="refill-steps">
      <div class="card-label">${asset("refill-steps")}<span>Your steps</span></div>
      ${plan.steps.map((step, index) => `<button class="refill-step ${done.has(index) ? "is-done" : ""}" data-refill-step="${index}" role="checkbox" aria-checked="${done.has(index)}">
        <span class="refill-step__box">${done.has(index) ? asset("refill-check") : ""}</span><span>${escapeHTML(step)}</span>
      </button>`).join("")}
    </article>
    <a class="refill-call" href="tel:${plan.call.tel}">${asset("refill-phone-white")}<span>${escapeHTML(plan.call.label)}</span></a>
    ${nav("meds")}
  </section>`;
}

function renderRefillAlert(lowMeds) {
  const names = lowMeds.map((medication) => medication.name);
  const title = `${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)} are` : `${names[0]} is`} running low`;
  const detail = lowMeds.map((medication) => {
    const { days } = medicationSupply(medication);
    return `${medication.name}: ${days === 0 ? "none left" : `${days} day${days === 1 ? "" : "s"} left`}`;
  }).join(" · ");
  return `<button class="tracking-card meds-supply-card meds-supply-card--refill" data-refill-open="${lowMeds[0].id}">${asset("calendar-warning")}<span class="meds-supply-card__text"><strong>Refill needed · ${escapeHTML(title)}</strong><span>${escapeHTML(detail)}</span></span>${asset("meds-chev", "meds-supply-card__chev")}</button>`;
}

function renderModal() {
  if (!state.modal) return "";
  let title = "A quick note";
  let body = "";
  let form = "";
  let confirm = "Done";
  if (state.modal === "forgot") {
    title = "Reset your password";
    body = "Enter your email and we’ll send you a password reset link.";
    form = `<div class="field"><label for="reset-email">Email</label><div class="input-wrap"><input id="reset-email" type="email" placeholder="you@example.com" required></div></div>`;
    confirm = "Send link";
  } else if (state.modal === "invite") {
    title = "Join your partner";
    body = "Enter the invite code your partner shared with you.";
    form = `<div class="field"><label for="invite-code">Invite code</label><div class="input-wrap"><input id="invite-code" placeholder="e.g. H7K2P9" required></div></div>`;
    confirm = "Join";
  } else if (state.modal === "manual") {
    title = "Add medication";
    body = "Add the medication name and its current dose.";
    form = `<div class="field"><label for="manual-name">Medication name</label><div class="input-wrap"><input id="manual-name" placeholder="Medication name" required></div></div><div class="field"><label for="manual-dose">Dose</label><div class="input-wrap"><input id="manual-dose" placeholder="e.g. 10 mg" required></div></div>`;
    confirm = "Continue";
  } else if (state.modal === "other-symptom") {
    title = "Add a side effect";
    body = "Add a note to today’s check-in.";
    form = `<div class="field"><label for="other-effect">Side effect</label><div class="input-wrap"><input id="other-effect" placeholder="Type a side effect" required></div></div>`;
    confirm = "Add";
  } else if (state.modal === "apple") {
    title = "Continue with Apple";
    body = "Apple sign-in is ready to connect. For this demo, continue to your medication dashboard.";
    confirm = "Continue";
  }
  return `<div class="modal-backdrop" data-action="dismiss-modal">
    <form class="modal" data-form="modal" data-modal-kind="${state.modal}">
      <h2>${title}</h2><p>${body}</p>${form}
      <div class="modal-actions"><button class="secondary-button" type="button" data-action="close-modal">Cancel</button><button class="primary" type="submit">${confirm}</button></div>
    </form>
  </div>`;
}

function render() {
  const screens = {
    signin: renderSignIn,
    pick: renderPick,
    details: renderDetails,
    refills: renderRefills,
    today: renderToday,
    calendar: renderCalendar,
    symptoms: renderSymptoms,
    meds: renderMeds,
    refill: renderRefillAction,
  };
  app.innerHTML = `${(screens[state.screen] || renderSignIn)()}${renderModal()}${state.toast ? `<div class="toast" role="status">${escapeHTML(state.toast)}</div>` : ""}`;
  restoreWeekStripScroll();
}

// ---- Home week strip: scrolls sideways by dragging (mouse) or swiping (touch), and snaps to whole days. ----
const WEEK_STRIP_SELECTED_SLOT = 4;
const weekStripDrag = { pointerId: null, startX: 0, startScroll: 0, lastX: 0, lastTime: 0, velocity: 0, moved: false, suppressClickUntil: 0 };

// The strip is re-drawn on every render, so put it back where the user left it (or centre the selected day).
function restoreWeekStripScroll() {
  const strip = document.querySelector("[data-week-strip]");
  if (!strip) return;
  if (state.weekStripScroll === null) {
    const selected = strip.querySelector(".week-day.selected") || strip.querySelector(`[data-day="${todayKey()}"]`);
    // Figma puts the selected day 4 slots in (x = 173), so the strip snaps on that same 49px grid.
    if (selected) strip.scrollLeft = selected.offsetLeft - WEEK_STRIP_SELECTED_SLOT * (selected.offsetWidth + 7);
    state.weekStripScroll = strip.scrollLeft;
  } else {
    strip.scrollLeft = state.weekStripScroll;
  }
}

function toast(message) {
  state.toast = message;
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    state.toast = "";
    render();
  }, 2400);
}

function setScreen(screen) {
  state.screen = screen;
  state.modal = null;
  state.search = screen === "pick" ? state.search : "";
  state.searchOpen = false;
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function back() {
  const previous = { refill: "meds", pick: "meds", details: "pick", refills: "details", calendar: "today", symptoms: "today" };
  setScreen(previous[state.screen] || "signin");
}

function addPickedMedications() {
  getPickedMedications().forEach((medication) => {
    const detail = getMedicationDetailState(medication);
    const newMedication = {
      ...medication,
      prescribedDose: detail.dose,
      time: sortDetailValues("times", detail.times).join(", "),
      daysOfWeek: sortDetailValues("days", detail.days),
      pillsLeft: Number(detail.pills) || 30,
      boxCapacity: Number(detail.pills) || 30,
      dosesPerDay: detail.times.size || 1,
    };
    const existing = state.meds.some((item) => item.id === medication.id);
    if (existing) state.meds = state.meds.map((item) => item.id === medication.id ? newMedication : item);
    else state.meds = [...state.meds, newMedication];
  });
}

function showPicker() {
  state.selectedCategory = "All";
  setScreen("pick");
}

function startArduinoEvents() {
  if (arduinoEvents) return;
  if (!("EventSource" in window)) {
    console.error("This browser does not support live Arduino button updates.");
    return;
  }
  arduinoEvents = new EventSource("/api/sensors/events");
  arduinoEvents.addEventListener("reading", (event) => {
    const reading = JSON.parse(event.data);
    handleBoxButtonReading(reading.sensors);
  });
  arduinoEvents.addEventListener("error", (event) => {
    if (event.data) {
      const detail = JSON.parse(event.data);
      console.error(`Arduino serial frame rejected: ${detail.message}`);
    } else {
      console.error("Arduino event stream interrupted; the browser will retry automatically.");
    }
  });
}

app.addEventListener("input", (event) => {
  if (event.target.matches('[data-input="search"]')) {
    state.search = event.target.value;
    state.searchOpen = true;
    state.searchActive = 0;
    scheduleRemoteSearch();
    updateSearchUI();
  }
});

app.addEventListener("keydown", (event) => {
  if (!event.target.matches("[data-input='search']")) return;
  const results = searchResults();
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!state.searchOpen) { state.searchOpen = true; state.searchActive = 0; }
    else if (results.length) state.searchActive = (state.searchActive + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
    updateSearchUI();
  } else if (event.key === "Enter" && state.searchOpen && results.length) {
    event.preventDefault();
    chooseSearchResult(results[state.searchActive]);
  } else if (event.key === "Escape" && state.searchOpen) {
    event.preventDefault();
    closeSearch();
  }
});

app.addEventListener("change", (event) => {
  if (event.target.matches('[data-input="dose"]')) state.dose = event.target.value;
  if (event.target.matches("[data-detail-dose]")) {
    const medicationId = event.target.dataset.detailDose;
    state.medicationDetails[medicationId].dose = event.target.value;
    if (medicationId === state.activeMedicationDetail) state.dose = event.target.value;
    render();
  }
  if (event.target.matches("[data-detail-text]")) {
    const kind = event.target.dataset.detailText;
    const { values, unknown } = parseDetailText(kind, event.target.value);
    state.medicationDetails[event.target.dataset.detailId][kind] = values;
    if (unknown.length) toast(`Couldn't read "${unknown.join(", ")}". Try ${kind === "times" ? "9 AM, 3 PM" : "Monday, Wednesday"}.`);
    else render();
  }
  if (event.target.matches("[data-detail-pills]")) {
    state.medicationDetails[event.target.dataset.detailPills].pills = event.target.value;
    render();
  }
});

app.addEventListener("submit", (event) => {
  const form = event.target;
  if (!form.matches("form")) return;
  event.preventDefault();
  if (form.dataset.form === "signin") {
    setScreen("today");
    return;
  }
  if (form.dataset.form !== "modal") return;
  const kind = form.dataset.modalKind;
  if (kind === "forgot") {
    state.modal = null;
    toast("Password reset link sent.");
  } else if (kind === "invite") {
    state.modal = null;
    toast("Invite code accepted.");
    setScreen("today");
  } else if (kind === "manual") {
    const name = form.querySelector("#manual-name").value.trim();
    const dose = form.querySelector("#manual-dose").value.trim();
    if (!name || !dose) return;
    state.selectedMedication = {
      id: `custom-${Date.now()}`,
      name,
      dose,
      detail: "Your medication",
      image: "med-sertraline",
      refill: "Pharmacy refill",
      type: "refill",
      category: "All",
    };
    medications.push(state.selectedMedication);
    state.pickedMedications = [...state.pickedMedications, state.selectedMedication.id];
    state.activeMedicationDetail = state.selectedMedication.id;
    state.detailOpenMenu = null;
    state.detailErrors = false;
    setScreen("details");
  } else if (kind === "other-symptom") {
    const effect = form.querySelector("#other-effect").value.trim();
    if (!effect) return;
    state.symptoms.add(effect);
    state.modal = null;
    render();
  } else if (kind === "apple") {
    state.modal = null;
    setScreen("today");
  }
});

app.addEventListener("click", (event) => {
  if (state.searchOpen && !event.target.closest(".search-combobox")) closeSearch();
  if (event.target.matches("[data-input='search']") && state.search && !state.searchOpen) {
    state.searchOpen = true;
    updateSearchUI();
  }
  const target = event.target.closest("button, a, [data-action='dismiss-modal']");
  if (!target) return;
  if (target.matches("[data-action='dismiss-modal']")) {
    if (event.target === target) { state.modal = null; render(); }
    return;
  }
  if (target.matches("[data-tab]")) { setScreen(target.dataset.tab); return; }
  if (target.matches("[data-action='back']")) { back(); return; }
  if (target.matches("[data-action='create-account']")) { showPicker(); return; }
  if (target.matches("[data-action='forgot']")) { state.modal = "forgot"; render(); return; }
  if (target.matches("[data-action='invite']")) { state.modal = "invite"; render(); return; }
  if (target.matches("[data-action='apple']")) { setScreen("today"); return; }
  if (target.matches("[data-action='close-modal']")) { state.modal = null; render(); return; }
  if (target.matches("[data-action='manual']")) { state.searchOpen = false; state.modal = "manual"; render(); return; }
  if (target.matches("[data-action='toggle-search']")) {
    state.searchOpen = !state.searchOpen;
    state.searchActive = 0;
    updateSearchUI();
    if (state.searchOpen) document.querySelector("[data-input='search']")?.focus();
    return;
  }
  if (target.matches("[data-search-option]")) {
    chooseSearchResult(searchResults()[Number(target.dataset.searchOption)]);
    return;
  }
  if (target.matches("[data-action='other-symptom']")) { state.modal = "other-symptom"; render(); return; }
  if (target.matches("[data-action='start-add']")) { showPicker(); return; }
  if (target.matches("[data-action='to-details']")) {
    const picked = getPickedMedications();
    if (!picked.length) { toast("Pick at least one medication to continue."); return; }
    // The first medication opens automatically so the user can start filling it in.
    state.activeMedicationDetail = picked[0].id;
    state.selectedMedication = picked[0];
    state.detailOpenMenu = null;
    state.detailErrors = false;
    setScreen("details");
    return;
  }
  if (target.matches("[data-action='to-refills']")) {
    if (SKIP_DETAILS_TO_HOME) {
      state.detailErrors = false;
      state.selectedDate = todayKey();
      state.weekStripScroll = null;
      setScreen("today");
      return;
    }
    const firstIncomplete = getPickedMedications().find((medication) => !isDetailComplete(medication));
    if (firstIncomplete) {
      state.detailErrors = true;
      state.activeMedicationDetail = firstIncomplete.id;
      state.detailOpenMenu = null;
      render();
      document.querySelector(`#detail-${CSS.escape(firstIncomplete.id)}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    state.detailErrors = false;
    setScreen("refills");
    return;
  }
  if (target.matches("[data-action='finish-setup']")) {
    const picked = getPickedMedications();
    addPickedMedications();
    setScreen("meds");
    toast(picked.length === 1 ? `${picked[0].name} added to your medications.` : `${listNames(picked.map((medication) => medication.name))} added to your medications.`);
    return;
  }
  if (target.matches("[data-action='toggle-tracking']")) {
    state.trackSymptoms = !state.trackSymptoms;
    render();
    return;
  }
  if (target.matches("[data-action='open-calendar']")) { setScreen("calendar"); return; }
  if (target.matches("[data-action='save-checkin']")) {
    toast("Check-in saved. Thanks for checking in.");
    return;
  }
  if (target.matches("[data-category]")) {
    state.selectedCategory = target.dataset.category;
    render();
    return;
  }
  if (target.matches("[data-detail-medication]")) {
    const medicationId = target.dataset.detailMedication;
    const medication = medications.find((item) => item.id === medicationId) || state.selectedMedication;
    if (state.activeMedicationDetail === medicationId) {
      state.activeMedicationDetail = "";
      state.detailOpenMenu = null;
      render();
      return;
    }
    state.activeMedicationDetail = medicationId;
    state.selectedMedication = medication;
    const detail = getMedicationDetailState(medication);
    state.dose = detail.dose;
    state.times = new Set(detail.times);
    state.detailOpenMenu = null;
    render();
    return;
  }
  if (target.matches("[data-detail-menu-toggle]")) {
    const kind = target.dataset.detailMenuToggle;
    state.detailOpenMenu = state.detailOpenMenu === kind ? null : kind;
    render();
    return;
  }
  if (target.matches("[data-detail-option]")) {
    const kind = target.dataset.detailOption;
    const medicationId = target.dataset.detailId;
    const values = state.medicationDetails[medicationId][kind];
    const value = target.dataset.optionValue;
    values.has(value) ? values.delete(value) : values.add(value);
    if (kind === "times" && medicationId === state.activeMedicationDetail) state.times = new Set(values);
    render();
    return;
  }
  if (target.matches("[data-medication]")) {
    const id = target.dataset.medication;
    state.pickedMedications = state.pickedMedications.includes(id)
      ? state.pickedMedications.filter((pickedId) => pickedId !== id)
      : [...state.pickedMedications, id];
    const first = getPickedMedications()[0];
    if (first) state.selectedMedication = first;
    render();
    return;
  }
  if (target.matches("[data-time]")) {
    const time = target.dataset.time;
    state.times.has(time) ? state.times.delete(time) : state.times.add(time);
    render();
    return;
  }
  if (target.matches("[data-refill-type]")) {
    state.refillType = target.dataset.refillType;
    render();
    return;
  }
  if (target.matches("[data-counter]")) {
    const property = target.dataset.counter;
    state[property] = Math.max(0, Math.min(property === "bottleCount" ? 30 : 11, state[property] + Number(target.dataset.delta)));
    render();
    return;
  }
  if (target.matches("[data-reminder]")) {
    state.reminder = target.dataset.reminder;
    render();
    return;
  }
  if (target.matches("[data-day]")) {
    if (performance.now() < weekStripDrag.suppressClickUntil) return; // released a drag, not a tap
    state.selectedDate = target.dataset.day;
    render();
    return;
  }
  if (target.matches("[data-calendar-day]")) {
    state.selectedDate = target.dataset.calendarDay;
    state.weekStripScroll = null; // re-centre the home strip on the newly picked day
    render();
    return;
  }
  if (target.matches("[data-calendar-mode]")) {
    state.calendarMode = target.dataset.calendarMode;
    render();
    return;
  }
  if (target.matches("[data-month]")) {
    state.calendarMonth = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth() + Number(target.dataset.month), 1);
    render();
    return;
  }
  if (target.matches("[data-home-view]")) {
    // The click the browser fires right after a drag release shouldn't switch views a second time.
    if (performance.now() < viewToggleDrag.suppressClickUntil) return;
    switchHomeView(target.dataset.homeView);
    return;
  }
  if (target.matches("[data-dose-take]")) {
    const key = target.dataset.doseTake;
    setDoseTaken(key, !state.taken.has(key));
    render();
    return;
  }
  if (target.matches("[data-mood]")) {
    state.mood = Number(target.dataset.mood);
    render();
    return;
  }
  if (target.matches("[data-signal]")) {
    state.signals[target.dataset.signal] = target.dataset.value;
    render();
    return;
  }
  if (target.matches("[data-symptom]")) {
    const symptom = target.dataset.symptom;
    state.symptoms.has(symptom) ? state.symptoms.delete(symptom) : state.symptoms.add(symptom);
    render();
    return;
  }
  if (target.matches("[data-med-detail]")) {
    if (state.meds.some((item) => item.id === target.dataset.medDetail)) openRefillPage(target.dataset.medDetail);
    return;
  }
  if (target.matches("[data-refill-open]")) { openRefillPage(target.dataset.refillOpen); return; }
  if (target.matches("[data-refill-counter]")) {
    const medication = state.meds.find((item) => item.id === state.refillMedicationId);
    if (!medication) return;
    const field = target.dataset.refillCounter;
    const max = field === "bottlePills" ? medication.bottleCapacity || 30 : medicationSupply(medication).capacity;
    const current = field === "bottlePills" ? medication.bottlePills ?? max : medicationSupply(medication).pills;
    medication[field] = Math.max(0, Math.min(max, current + Number(target.dataset.delta)));
    render();
    return;
  }
  if (target.matches("[data-refill-step]")) {
    const id = state.refillMedicationId;
    const steps = state.refillSteps[id] || (state.refillSteps[id] = new Set());
    const index = Number(target.dataset.refillStep);
    steps.has(index) ? steps.delete(index) : steps.add(index);
    render();
    return;
  }
});

app.addEventListener("scroll", (event) => {
  if (event.target.matches?.("[data-week-strip]")) state.weekStripScroll = event.target.scrollLeft;
}, true);

// Touch already scrolls natively; mouse and pen get click-and-drag with a short fling.
app.addEventListener("pointerdown", (event) => {
  const strip = event.target.closest("[data-week-strip]");
  if (!strip || event.pointerType === "touch" || event.button !== 0) return;
  Object.assign(weekStripDrag, { pointerId: event.pointerId, startX: event.clientX, startScroll: strip.scrollLeft, lastX: event.clientX, lastTime: performance.now(), velocity: 0, moved: false });
});

app.addEventListener("pointermove", (event) => {
  if (event.pointerId !== weekStripDrag.pointerId) return;
  const strip = document.querySelector("[data-week-strip]");
  if (!strip) return;
  const dx = event.clientX - weekStripDrag.startX;
  if (!weekStripDrag.moved) {
    if (Math.abs(dx) < 5) return;
    weekStripDrag.moved = true;
    strip.classList.add("is-dragging");
    strip.setPointerCapture(event.pointerId);
  }
  const now = performance.now();
  weekStripDrag.velocity = (event.clientX - weekStripDrag.lastX) / Math.max(1, now - weekStripDrag.lastTime);
  weekStripDrag.lastX = event.clientX;
  weekStripDrag.lastTime = now;
  strip.scrollLeft = weekStripDrag.startScroll - dx;
});

function endWeekStripDrag(event) {
  if (event.pointerId !== weekStripDrag.pointerId) return;
  weekStripDrag.pointerId = null;
  if (!weekStripDrag.moved) return; // a plain click picks the day
  weekStripDrag.suppressClickUntil = performance.now() + 300;
  const strip = document.querySelector("[data-week-strip]");
  if (!strip) return;
  strip.classList.remove("is-dragging");
  // Carry the drag on a little (fling, capped), then settle exactly on the 49px day grid.
  const velocity = Math.max(-2.5, Math.min(2.5, weekStripDrag.velocity));
  const firstDay = strip.querySelector(".week-day");
  const pitch = firstDay.offsetWidth + 7;
  const target = strip.scrollLeft - velocity * 160;
  const snapped = firstDay.offsetLeft + Math.round((target - firstDay.offsetLeft) / pitch) * pitch;
  strip.scrollTo({ left: Math.max(0, Math.min(strip.scrollWidth - strip.clientWidth, snapped)), behavior: "smooth" });
}
app.addEventListener("pointerup", endWeekStripDrag);
app.addEventListener("pointercancel", endWeekStripDrag);

app.addEventListener("pointerdown", (event) => {
  const toggle = event.target.closest(".view-toggle");
  if (!toggle || event.button !== 0) return;
  const offset = state.homeView === "personal" ? VIEW_TOGGLE_TRAVEL : 0;
  Object.assign(viewToggleDrag, { pointerId: event.pointerId, startX: event.clientX, startOffset: offset, offset, moved: false, suppressClickUntil: 0 });
  toggle.setPointerCapture(event.pointerId);
});

app.addEventListener("pointermove", (event) => {
  if (event.pointerId !== viewToggleDrag.pointerId) return;
  const dx = event.clientX - viewToggleDrag.startX;
  if (!viewToggleDrag.moved && Math.abs(dx) < 4) return;
  viewToggleDrag.moved = true;
  viewToggleDrag.offset = Math.max(0, Math.min(VIEW_TOGGLE_TRAVEL, viewToggleDrag.startOffset + dx));
  setViewToggleThumb(viewToggleDrag.offset, false);
});

function endViewToggleDrag(event) {
  if (event.pointerId !== viewToggleDrag.pointerId) return;
  viewToggleDrag.pointerId = null;
  if (!viewToggleDrag.moved) return; // a plain tap: the click handler switches views
  if (event.type === "pointerup") viewToggleDrag.suppressClickUntil = performance.now() + 300;
  switchHomeView(viewToggleDrag.offset > VIEW_TOGGLE_TRAVEL / 2 ? "personal" : "partner");
}
app.addEventListener("pointerup", endViewToggleDrag);
app.addEventListener("pointercancel", endViewToggleDrag);

// Keep the home banners in step with the clock: re-draw when the closest dose time changes or a dose time passes.
let homeClockSignature = "";
function homeClockState() {
  return `${todayKey()}|${closestDoseTime()}|${DOSE_SCHEDULE.map(({ time }) => isTimeReached(todayKey(), time)).join()}`;
}
setInterval(() => {
  const signature = homeClockState();
  if (signature === homeClockSignature) return;
  homeClockSignature = signature;
  const dragging = weekStripDrag.pointerId !== null || viewToggleDrag.pointerId !== null;
  if (state.screen === "today" && !dragging) render();
}, 30000);
homeClockSignature = homeClockState();

render();
startArduinoEvents();
