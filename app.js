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

const state = {
  screen: "signin",
  selectedMedication: medications[0],
  // Medications ticked on the pick page, in the order they were picked. The details page lists these.
  pickedMedications: [medications[0].id],
  selectedCategory: "All",
  search: "",
  searchOpen: false,
  searchActive: 0,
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
    { ...medications[0], prescribedDose: "50 mg", time: "Morning", days: 5 },
    { ...medications[2], prescribedDose: "36 mg", time: "Morning", days: 6 },
    { ...medications[3], prescribedDose: "1 tablet", time: "Evening", days: 9 },
  ],
  taken: new Set([
    ...[1, 2, 4].flatMap((day) => ["9 AM", "12 PM", "6 PM"].flatMap((time) => ["sertraline", "concerta"].map((id) => `2026-10-0${day}:${time}:${id}`))),
    "2026-10-05:9 AM:sertraline",
  ]),
  mood: 3,
  moodCaptions: ["Take it gently today.", "One step at a time.", "Today feels okay.", "Today is a good day.", "You're feeling great."],
  signals: { Sleep: "Worse", Energy: "Normal", Appetite: "Lower" },
  symptoms: new Set(["Nausea", "Trouble sleeping"]),
  calendarMode: "Month",
  calendarMonth: new Date(2026, 9, 1),
  calendarDay: 5,
  sensor: {
    expanded: false,
    ports: [],
    selectedPort: "",
    status: null,
    reading: null,
    error: "",
  },
  modal: null,
  toast: "",
};

// The prototype's "now": Monday, October 5, after the 9 AM dose and before the 12 PM dose.
const PROTOTYPE_TODAY = 5;
const PROTOTYPE_PAST_TIMES = new Set(["9 AM"]);

// The partner's daily schedule shown on the home page.
const DOSE_SCHEDULE = [
  { time: "9 AM", icon: "sun", label: "morning" },
  { time: "12 PM", icon: "twilight", label: "midday" },
  { time: "6 PM", icon: "nightlight", label: "evening" },
];

// Onboarding shortcut for the prototype: Continue on the medication details page skips the
// required fields and goes straight to the home page. Set to false to require every detail
// and continue to the Refills step instead.
const SKIP_DETAILS_TO_HOME = true;

function doseDateKey(day) {
  return `2026-10-${String(day).padStart(2, "0")}`;
}

function isTimeReached(day, time) {
  return day < PROTOTYPE_TODAY || (day === PROTOTYPE_TODAY && PROTOTYPE_PAST_TIMES.has(time));
}

const app = document.querySelector("#app");
let toastTimer;
let sensorEvents;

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
  const results = searchCatalog(state.search);
  const active = Math.min(state.searchActive, results.length - 1);
  return `<div class="search-listbox" id="search-listbox" role="listbox" aria-label="Medication results">
    <div class="search-listbox__header" role="presentation">${results.length} result${results.length === 1 ? "" : "s"} from medication list</div>
    ${results.map((entry, index) => `<button type="button" class="search-option ${index === active ? "active" : ""}" id="search-option-${index}" role="option" aria-selected="${index === active}" data-search-option="${index}">
      <span class="search-option__name">${highlightMatch(entry.name, state.search)}</span>
      <span class="search-option__summary">${escapeHTML(entry.summary)}</span>
    </button>`).join("")}
    ${results.length ? "" : `<p class="search-listbox__empty">No matches for “${escapeHTML(state.search.trim())}”.</p>`}
    <div class="search-listbox__divider" role="presentation"></div>
    <button type="button" class="search-listbox__manual" data-action="manual">Can't find it? Add manually</button>
  </div>`;
}

function renderSearchCombobox() {
  const open = state.searchOpen;
  return `<div class="search-combobox ${open ? "open" : ""}">
    <div class="search-box">
      ${asset("search")}
      <input type="text" placeholder="Search medications" value="${escapeHTML(state.search)}" data-input="search" role="combobox" aria-label="Search medications" aria-autocomplete="list" aria-controls="search-listbox" aria-expanded="${open}" autocomplete="off" ${open && searchCatalog(state.search).length ? `aria-activedescendant="search-option-${state.searchActive}"` : ""}>
      <button type="button" class="search-box__toggle" data-action="toggle-search" aria-label="${open ? "Hide" : "Show"} medication list">${asset(open ? "med-detail-chevron-up" : "chevron-down")}</button>
    </div>
    <div id="search-results">${renderSearchResults()}</div>
  </div>`;
}

// Re-draw only the dropdown so the search field keeps focus and caret while typing.
function updateSearchUI() {
  const combobox = document.querySelector(".search-combobox");
  if (!combobox) return;
  const results = searchCatalog(state.search);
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
function chooseSearchResult(entry) {
  let medication = medications.find((item) => item.id === entry.id || item.name === entry.name);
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

function renderWeekStrip() {
  const days = [
    [1, "T"], [2, "F"], [3, "S"], [4, "S"], [5, "M"], [6, "T"], [7, "W"], [8, "T"], [9, "F"],
  ];
  return `<div class="week-strip">${days.map(([day, weekday]) => {
    const status = [1, 2, 4].includes(day) ? asset("taken", "week-day__status") : day === 3 ? `<span class="week-day__missed">${asset("warning")}</span>` : day === 7 ? asset("refill-call", "week-day__status") : day === 5 ? `<i class="week-day__today-dot" aria-label="Today"></i>` : "";
    return `<button class="week-day ${state.calendarDay === day ? "selected" : ""} ${day > PROTOTYPE_TODAY ? "week-day--upcoming" : ""}" data-day="${day}"><small>${weekday}</small><strong>${day}</strong>${status}</button>`;
  }).join("")}</div>`;
}

function renderToday() {
  const selectedDate = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth(), state.calendarDay);
  const dateLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(selectedDate);
  const monthLabelShort = new Intl.DateTimeFormat("en", { month: "short" }).format(selectedDate);
  const dateKey = doseDateKey(state.calendarDay);
  const doseMedications = state.meds.slice(0, 2);
  return `<section class="screen tabs-screen screen--today">
    <header class="home-header">
      <div class="profile-row"><div class="profile-avatar">${asset("avatar")}</div>
        <div><div class="profile-name">User Name</div><div class="profile-subtitle">Accountability partner for<br>user partner name</div></div>
        <button class="calendar-button" data-tab="calendar" aria-label="Open calendar">${asset("med-tab-calendar")}</button>
      </div>
      ${renderWeekStrip()}
    </header>
    <div class="home-content">
      <div class="home-page-title"><div class="today-heading">${asset("home")}<span>Today</span></div><h1>${escapeHTML(dateLabel)}</h1></div>
      ${DOSE_SCHEDULE.map(({ time, icon, label }) => {
        // Banner: dark ("selected") once this time of day has been reached, light before then.
        const reached = isTimeReached(state.calendarDay, time);
        return `<section class="dose-time-group" aria-label="${escapeHTML(time)} doses">
        <div class="dose-time-heading ${reached ? "dose-time-heading--reached" : "dose-time-heading--upcoming"}">
          <span class="dose-time-heading__copy"><strong>${String(state.calendarDay).padStart(2, "0")}</strong><span>${monthLabelShort}, ${time.replace(" ", "")}</span></span>
          ${asset(icon, `dose-time-heading__icon dose-time-heading__icon--${label}`)}
        </div>
        <div class="dose-list">
          ${doseMedications.map((medication) => {
            const doseKey = `${dateKey}:${time}:${medication.id}`;
            const taken = state.taken.has(doseKey);
            // A dose can be taken before its time (e.g. via the medication box); it still shows as taken.
            const status = taken ? "taken" : reached ? "missed" : "upcoming";
            const statusLabel = { taken: "taken", missed: "missed", upcoming: "not taken yet" }[status];
            return `<div class="dose-card dose-card--${status}">
              <span class="dose-copy"><strong>${escapeHTML(medication.name)}</strong><span>${escapeHTML(medication.prescribedDose || medication.dose)} · 1 tablet</span></span>
              <button class="status-pill status-pill--${status}" data-dose-take="${escapeHTML(doseKey)}" role="checkbox" aria-checked="${taken}" aria-label="${escapeHTML(medication.name)} at ${escapeHTML(time)}: ${statusLabel}. Tap to mark ${taken ? "not taken" : "taken"}.">${status === "taken" ? asset("check") : status === "missed" ? asset("warning") : ""}</button>
            </div>`;
          }).join("")}
        </div>
      </section>`;
      }).join("")}
    </div>
    ${nav("today")}
  </section>`;
}

// One press on the physical medication box marks the partner's next untaken dose for today as taken,
// whatever the time of day (the prototype has no real clock).
function markNextDoseTakenFromBox() {
  const dateKey = doseDateKey(PROTOTYPE_TODAY);
  for (const { time } of DOSE_SCHEDULE) {
    for (const medication of state.meds.slice(0, 2)) {
      const doseKey = `${dateKey}:${time}:${medication.id}`;
      if (!state.taken.has(doseKey)) {
        state.taken.add(doseKey);
        const viewingOtherDay = state.screen === "today" && state.calendarDay !== PROTOTYPE_TODAY;
        toast(`Medication box: ${medication.name} (${time}) marked taken${viewingOtherDay ? " for today" : ""}.`);
        return;
      }
    }
  }
  toast("Medication box pressed: all of today's doses are already marked taken.");
}

// Turns sensor frames into box presses. New sketches send a running press count, so every press
// between frames is counted; older sketches only send buttonPressed, so a false → true change counts as one.
const boxPress = { lastCount: null, lastPressed: null };

function handleBoxSensorReading(sensors = {}) {
  let presses = 0;
  if (Number.isSafeInteger(sensors.buttonPressCount)) {
    const count = sensors.buttonPressCount;
    if (boxPress.lastCount !== null && count > boxPress.lastCount) presses = count - boxPress.lastCount;
    boxPress.lastCount = count; // first frame (or a board reset) just sets the baseline
  } else if (typeof sensors.buttonPressed === "boolean") {
    if (boxPress.lastPressed === false && sensors.buttonPressed) presses = 1;
    boxPress.lastPressed = sensors.buttonPressed;
  }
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
  return values.map((day) => {
    if (!day) return `<span class="day-cell" aria-hidden="true"></span>`;
    const selected = day === state.calendarDay && month.getMonth() === 9 && month.getFullYear() === 2026;
    const today = day === 11 && month.getMonth() === 9 && month.getFullYear() === 2026;
    const status = month.getMonth() === 9 && [1, 2, 4].includes(day) ? "taken" : month.getMonth() === 9 && day === 3 ? "warning" : "";
    const event = month.getMonth() === 9 && [7, 14].includes(day);
    return `<button class="day-cell ${selected ? "selected" : ""} ${today ? "today" : ""}" data-calendar-day="${day}" aria-pressed="${selected}">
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
      <div class="event"><span class="event-icon">${asset("calendar-store")}</span><span class="event-copy"><strong>Wed, Oct 7</strong><span>Call pharmacy · Sertraline</span></span></div>
      <div class="event"><span class="event-icon" style="background:#e7f1ab">${asset("calendar-doctor")}</span><span class="event-copy"><strong>Sun, Oct 11</strong><span>Concerta runs out · call doctor</span></span></div>
      <div class="event"><span class="event-icon" style="background:#d0dcf2">${asset("calendar-tag")}</span><span class="event-copy"><strong>Wed, Oct 14</strong><span>Loestrin runs out · check stock</span></span></div>
      <div class="event"><span class="event-icon">${asset("calendar-visit")}</span><span class="event-copy"><strong>Wed, Oct 28</strong><span>Dr. Patel visit</span></span></div>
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
    ${renderSensorPanel()}
    <div class="footer-action"><button class="primary" data-action="save-checkin">Save check-in</button><p class="safety-note">Thoughts of harming yourself? Call or text 988 any time.</p></div>
    ${nav("symptoms")}
  </section>`;
}

function renderSensorPanel() {
  const connection = state.sensor.status;
  const statusText = state.sensor.error
    ? "Needs attention"
    : connection?.connected
      ? "Connected"
      : connection?.state === "connecting"
        ? "Connecting…"
        : "Not connected";
  const reading = state.sensor.reading?.sensors;
  const metrics = [
    ["Temperature", reading?.temperatureC, "°C"],
    ["Humidity", reading?.humidityPercent, "%"],
    ["Pressure", reading?.pressurePa, "Pa"],
    ["Altitude", reading?.altitudeM, "m"],
    ["Light", reading?.lightRaw, "raw"],
    ["Sound", reading?.soundRaw, "raw"],
    ["Motion X", reading?.accelerationX, "g"],
    ["Motion Y", reading?.accelerationY, "g"],
    ["Motion Z", reading?.accelerationZ, "g"],
    ["Rotary", reading?.knobRaw, "raw"],
    ["Button", typeof reading?.buttonPressed === "boolean" ? (reading.buttonPressed ? "Pressed" : "Released") : null, ""],
  ].filter(([, value]) => value !== undefined && value !== null);
  return `<section class="sensor-card">
    <button class="sensor-summary" data-action="toggle-sensor" aria-expanded="${state.sensor.expanded}">
      <span class="sensor-icon" aria-hidden="true">⌁</span>
      <span class="sensor-summary-copy"><strong>Sensor kit readings</strong><small>${statusText}</small></span>
      <span class="sensor-chevron">${state.sensor.expanded ? "−" : "+"}</span>
    </button>
    ${state.sensor.expanded ? `<div class="sensor-content">
      <p class="sensor-note">Temperature, humidity, pressure and motion are environmental readings—not medical measurements.</p>
      ${state.sensor.error ? `<p class="sensor-error" role="status">${escapeHTML(state.sensor.error)}</p>` : ""}
      <label class="sensor-port-label" for="sensor-port">USB serial port</label>
      <div class="sensor-connect-row">
        <select id="sensor-port" data-input="sensor-port" aria-label="USB serial port">
          <option value="">${state.sensor.ports.length ? "Select an Arduino port" : "No serial ports found"}</option>
          ${state.sensor.ports.map((port) => `<option value="${escapeHTML(port.path)}" ${state.sensor.selectedPort === port.path ? "selected" : ""}>${escapeHTML(port.path)}${port.manufacturer ? ` · ${escapeHTML(port.manufacturer)}` : ""}</option>`).join("")}
        </select>
        <button class="sensor-refresh" data-action="refresh-sensor-ports" aria-label="Refresh serial ports">↻</button>
      </div>
      <div class="sensor-actions">
        ${connection?.connected ? `<button class="secondary-button sensor-disconnect" data-action="disconnect-sensor">Disconnect</button>` : `<button class="primary sensor-connect" data-action="connect-sensor" ${state.sensor.selectedPort ? "" : "disabled"}>Connect USB</button>`}
      </div>
      ${metrics.length ? `<div class="sensor-metrics">${metrics.map(([label, value, unit]) => `<div class="sensor-metric"><span>${label}</span><strong>${typeof value === "number" ? `${Number(value.toFixed(2))} ${unit}`.trim() : value}</strong></div>`).join("")}</div>` : `<p class="sensor-empty">${connection?.connected ? "Waiting for the first sensor frame…" : "Connect the kit to view live readings."}</p>`}
      ${state.sensor.reading?.receivedAt ? `<p class="sensor-updated">Updated ${new Date(state.sensor.reading.receivedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" })}</p>` : ""}
    </div>` : ""}
  </section>`;
}

function renderMeds() {
  return `<section class="screen tabs-screen screen--meds">
    <header class="calendar-header">
      <div class="calendar-title-wrap"><div class="section-label">${asset("pill")}<span>Meds</span></div><h1 class="screen-title">Your medications</h1></div>
      <button class="icon-button add-med-button" data-action="start-add" aria-label="Add medication">${asset("plus")}</button>
    </header>
    <div class="medication-grid meds-grid">
      ${state.meds.map((medication, index) => `<button class="med-card" data-med-detail="${medication.id}">
        ${asset(medication.id === "sertraline" ? "med-tab-sertraline" : medication.id === "concerta" ? "med-tab-concerta" : medication.id === "loestrin" ? "med-tab-loestrin" : medication.image, "med-card__image", `${escapeHTML(medication.name)} illustration`)}
        <span class="badge">${asset(index === 1 ? "dot-doctor" : index === 2 ? "dot-brand" : "dot-refill")}${[5, 6, 9][index] || 5} days</span>
        <span class="supply-track"><span style="width:${[30, 45, 28][index] || 35}%"></span></span>
        <span class="med-card__name">${escapeHTML(medication.name)}</span>
        <span class="med-card__dose">${escapeHTML(medication.prescribedDose || medication.dose)} · ${escapeHTML(medication.time || "Morning")}</span>
      </button>`).join("")}
      <button class="med-card med-card--add" data-action="start-add"><span class="add-circle">+</span><span>Add medication</span></button>
    </div>
    <button class="tracking-card" data-tab="symptoms">${asset("med-tab-heart")}<span><strong>Tracking Sertraline · week 2</strong>Today's check-in isn't done yet</span><b>›</b></button>
    ${nav("meds")}
  </section>`;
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
  };
  app.innerHTML = `${(screens[state.screen] || renderSignIn)()}${renderModal()}${state.toast ? `<div class="toast" role="status">${escapeHTML(state.toast)}</div>` : ""}`;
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
  const previous = { pick: "meds", details: "pick", refills: "details", calendar: "today", symptoms: "today" };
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
      pillsStored: Number(detail.pills),
      days: 5,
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

async function requestSensorApi(path, options = {}) {
  const response = await fetch(path, {
    cache: "no-store",
    ...options,
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...options.headers,
    },
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`Sensor backend returned an invalid response (${response.status}).`);
  }
  if (!response.ok) throw new Error(result.error || `Sensor backend request failed (${response.status}).`);
  return result;
}

async function refreshSensorPorts() {
  try {
    const result = await requestSensorApi("/api/sensors/ports");
    state.sensor.ports = result.ports;
    if (!state.sensor.ports.some((port) => port.path === state.sensor.selectedPort)) {
      state.sensor.selectedPort = state.sensor.ports[0]?.path || "";
    }
    state.sensor.error = state.sensor.ports.length ? "" : "No serial ports found. Connect the kit and refresh.";
  } catch (error) {
    state.sensor.error = `Sensor backend unavailable: ${error.message}`;
  }
  if (state.screen === "symptoms" && state.sensor.expanded) render();
}

async function connectSensor() {
  if (!state.sensor.selectedPort) {
    state.sensor.error = "Select an available USB serial port first.";
    render();
    return;
  }
  state.sensor.error = "";
  render();
  try {
    state.sensor.status = await requestSensorApi("/api/sensors/connect", {
      method: "POST",
      body: JSON.stringify({ path: state.sensor.selectedPort }),
    });
    state.sensor.error = "";
  } catch (error) {
    state.sensor.error = error.message;
  }
  render();
}

async function disconnectSensor() {
  try {
    state.sensor.status = await requestSensorApi("/api/sensors/disconnect", { method: "POST" });
    state.sensor.error = "";
  } catch (error) {
    state.sensor.error = error.message;
  }
  render();
}

function startSensorEvents() {
  if (sensorEvents) return;
  if (!("EventSource" in window)) {
    state.sensor.error = "This browser does not support live sensor updates.";
    return;
  }
  sensorEvents = new EventSource("/api/sensors/events");
  sensorEvents.addEventListener("status", (event) => {
    state.sensor.status = JSON.parse(event.data);
    if (state.screen === "symptoms" && state.sensor.expanded) render();
  });
  sensorEvents.addEventListener("reading", (event) => {
    state.sensor.reading = JSON.parse(event.data);
    handleBoxSensorReading(state.sensor.reading.sensors);
    if (state.screen === "symptoms" && state.sensor.expanded) render();
  });
  sensorEvents.addEventListener("error", (event) => {
    if (event.data) {
      const detail = JSON.parse(event.data);
      state.sensor.error = detail.message;
    } else {
      state.sensor.error = "Live sensor stream interrupted. The browser will retry automatically.";
    }
    if (state.screen === "symptoms" && state.sensor.expanded) render();
  });
}

app.addEventListener("input", (event) => {
  if (event.target.matches('[data-input="search"]')) {
    state.search = event.target.value;
    state.searchOpen = true;
    state.searchActive = 0;
    updateSearchUI();
  }
});

app.addEventListener("keydown", (event) => {
  if (!event.target.matches("[data-input='search']")) return;
  const results = searchCatalog(state.search);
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
  if (event.target.matches('[data-input="sensor-port"]')) state.sensor.selectedPort = event.target.value;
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
    chooseSearchResult(searchCatalog(state.search)[Number(target.dataset.searchOption)]);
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
      state.calendarDay = PROTOTYPE_TODAY;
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
  if (target.matches("[data-action='toggle-sensor']")) {
    state.sensor.expanded = !state.sensor.expanded;
    render();
    if (state.sensor.expanded) {
      void refreshSensorPorts();
      void requestSensorApi("/api/sensors/status").then((status) => {
        state.sensor.status = status;
        state.sensor.reading = status.latest;
        if (state.screen === "symptoms" && state.sensor.expanded) render();
      }).catch((error) => {
        state.sensor.error = `Sensor backend unavailable: ${error.message}`;
        if (state.screen === "symptoms" && state.sensor.expanded) render();
      });
    }
    return;
  }
  if (target.matches("[data-action='refresh-sensor-ports']")) {
    void refreshSensorPorts();
    return;
  }
  if (target.matches("[data-action='connect-sensor']")) {
    void connectSensor();
    return;
  }
  if (target.matches("[data-action='disconnect-sensor']")) {
    void disconnectSensor();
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
    state.calendarDay = Number(target.dataset.day);
    render();
    return;
  }
  if (target.matches("[data-calendar-day]")) {
    state.calendarDay = Number(target.dataset.calendarDay);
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
  if (target.matches("[data-dose-take]")) {
    const key = target.dataset.doseTake;
    state.taken.has(key) ? state.taken.delete(key) : state.taken.add(key);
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
    const medication = state.meds.find((item) => item.id === target.dataset.medDetail);
    if (medication) {
      state.selectedMedication = medication;
      state.dose = medication.prescribedDose || "50 mg";
      setScreen("details");
    }
  }
});

render();
startSensorEvents();
