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
  { id: "sertraline", name: "Sertraline", dose: "25–200 mg tablet", detail: "Generic Zoloft · SSRI", image: "med-sertraline", refill: "Pharmacy refill", type: "refill", category: "Antidepressants" },
  { id: "escitalopram", name: "Escitalopram", dose: "5–20 mg tablet", detail: "Generic Lexapro · SSRI", image: "med-sertraline", refill: "Pharmacy refill", type: "refill", category: "Antidepressants" },
  { id: "concerta", name: "Concerta", dose: "18–54 mg ER tablet", detail: "Methylphenidate · stimulant", image: "med-concerta", refill: "Doctor only", type: "doctor", category: "ADHD" },
  { id: "loestrin", name: "Loestrin 1/20", dose: "28-day pack", detail: "Birth control · combination", image: "med-loestrin", refill: "Brand only", type: "brand", category: "Birth Control" },
];

const medicationDetailItems = [
  { id: "escitalopram", subtitle: "5-20 mg" },
  { id: "sertraline", subtitle: "Generic Zoloft · SSRI" },
  { id: "concerta", subtitle: "5-20 mg" },
];

const state = {
  screen: "signin",
  selectedMedication: medications[0],
  selectedCategory: "All",
  search: "",
  dose: "50 mg",
  times: new Set(["9 AM", "11 AM", "3 PM"]),
  activeMedicationDetail: "sertraline",
  medicationDetails: {
    escitalopram: { dose: "10 mg", times: new Set(["9 AM", "11 AM", "3 PM"]), refill: "6 months" },
    sertraline: { dose: "50 mg", times: new Set(["9 AM", "11 AM", "3 PM"]), refill: "6 months" },
    concerta: { dose: "36 mg", times: new Set(["9 AM"]), refill: "6 months" },
  },
  detailTimeMenuOpen: true,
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

const app = document.querySelector("#app");
let toastTimer;
let sensorEvents;

function iconButton(action, filename, label) {
  return `<button class="icon-button" data-action="${action}" aria-label="${label}">${asset(filename)}</button>`;
}

function progress(active) {
  return `<div class="progress" aria-label="Step ${active} of 3">
    <span class="active"></span><span class="${active > 1 ? "active" : ""}"></span><span class="${active > 2 ? "active" : "future"}"></span>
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
    const categoryMatches = state.selectedCategory === "All" || medication.category === state.selectedCategory;
    return categoryMatches && medication.name.toLowerCase().includes(state.search.toLowerCase());
  });
  if (!list.length) return `<div class="empty-state">No matches. Try another name or add it manually.</div>`;
  return list.map((medication) => {
    const dot = medication.type === "doctor" ? "dot-doctor" : medication.type === "brand" ? "dot-brand" : "dot-refill";
    return `<button class="med-card ${state.selectedMedication.id === medication.id ? "selected" : ""}" data-medication="${medication.id}">
      ${asset(medication.image, "med-card__image", `${medication.name} illustration`)}
      <span class="badge">${asset(dot)}${medication.refill}</span>
      <span class="med-card__name">${escapeHTML(medication.name)}</span>
      <span class="med-card__dose">${escapeHTML(medication.dose)}</span>
    </button>`;
  }).join("");
}

function renderPick() {
  const categories = ["All", "Antidepressants", "ADHD", "Birth Control"];
  return `<section class="screen screen--pick">
    <div class="flow-content">
      <header class="topbar">${iconButton("back", "back", "Go back")}<h1>Add medication</h1><span class="step">Step 1 of 3</span></header>
      ${progress(1)}
      <h2 class="screen-title">Pick your medication</h2>
      <label class="search-box">${asset("search")}<input type="search" placeholder="Search medications" value="${escapeHTML(state.search)}" data-input="search" aria-label="Search medications">${asset("chevron-down")}</label>
      <div class="chip-row" aria-label="Medication category">
        ${categories.map((category) => `<button class="chip ${state.selectedCategory === category ? "selected" : ""}" data-category="${category}">${category}</button>`).join("")}
      </div>
      <div class="medication-grid" id="picker-cards">${renderPickerCards()}</div>
    </div>
    <div class="footer-action">
      <button class="primary" data-action="to-details">Continue with ${escapeHTML(state.selectedMedication.name)}</button>
      <button class="subtle-link" data-action="manual">Can't find it? Add it manually</button>
    </div>
  </section>`;
}

function getMedicationDetailState(medication) {
  if (!state.medicationDetails[medication.id]) {
    state.medicationDetails[medication.id] = {
      dose: state.dose || medication.dose,
      times: new Set(state.times),
      refill: "6 months",
    };
  }
  return state.medicationDetails[medication.id];
}

function renderMedicationDetail(medication, subtitle) {
  const detail = getMedicationDetailState(medication);
  const expanded = state.activeMedicationDetail === medication.id;
  const doseOptions = medication.id === "sertraline"
    ? ["25 mg", "50 mg", "75 mg", "100 mg", "150 mg", "200 mg"]
    : medication.id === "escitalopram"
      ? ["5 mg", "10 mg", "15 mg", "20 mg"]
      : medication.id === "concerta"
        ? ["18 mg", "27 mg", "36 mg", "54 mg"]
        : [detail.dose];
  const description = medication.id === "sertraline" || medication.id === "escitalopram"
    ? "Eases depression and anxiety. Full effect in 4–6 weeks."
    : medication.id === "concerta"
      ? "Helps improve focus and attention throughout the day."
      : "Add dose and schedule details for your medication.";
  const icon = medication.id === "concerta" ? "med-detail-labs" : "med-detail-pill";
  const iconClass = medication.id === "concerta" ? "medication-accordion__glyph--labs" : "medication-accordion__glyph--pill";
  const selectedTimes = [...detail.times];

  return `<article class="medication-accordion ${expanded ? "expanded" : ""}">
    <button class="medication-accordion__trigger ${medication.id === "escitalopram" ? "medication-accordion__trigger--primary" : ""}" data-detail-medication="${escapeHTML(medication.id)}" aria-expanded="${expanded}">
      <span class="medication-accordion__icon">${asset(icon, iconClass)}</span>
      <span class="medication-accordion__title"><strong>${escapeHTML(medication.name)}</strong><small>${escapeHTML(subtitle)}</small></span>
      ${asset(expanded ? "med-detail-chevron-up" : "chevron-down", "medication-accordion__chevron")}
    </button>
    ${expanded ? `<div class="medication-accordion__content">
      <img class="medication-accordion__divider" src="./assets/figma/med-detail-divider.svg" alt="">
      <p class="medication-accordion__description">${escapeHTML(description)}</p>
      <div class="medication-detail-field">
        <div class="label-row">${asset("med-detail-pill", "medication-detail-label-icon")}<span>Your dose</span></div>
        <label class="dose-select medication-detail-select">
          <select data-detail-dose="${escapeHTML(medication.id)}" aria-label="${escapeHTML(medication.name)} dose">
            ${doseOptions.map((dose) => `<option ${detail.dose === dose ? "selected" : ""}>${escapeHTML(dose)}</option>`).join("")}
          </select>
          ${asset("chevron-down")}
        </label>
      </div>
      <div class="medication-detail-field">
        <div class="label-row">${asset("clock")}<span>When do you take it?</span></div>
        <p class="medication-detail-hint">Separate with a comma or select from dropdown</p>
        <div class="medication-time-picker">
          <button class="medication-time-picker__value" data-detail-time-toggle="${escapeHTML(medication.id)}" aria-expanded="${state.detailTimeMenuOpen}">
            <span>${escapeHTML(selectedTimes.join(", "))}</span>
            ${asset(state.detailTimeMenuOpen ? "med-detail-chevron-up" : "chevron-down")}
          </button>
          ${state.detailTimeMenuOpen ? `<div class="medication-time-menu" role="group" aria-label="Dose times">
            ${["9 AM", "10 AM", "11 AM", "2 PM", "3 PM", "4 PM", "6 PM"].map((time) => {
              const selected = detail.times.has(time);
              return `<button class="medication-time-option ${selected ? "selected" : ""}" data-detail-time="${escapeHTML(medication.id)}" data-time-value="${escapeHTML(time)}" aria-pressed="${selected}">
                <span>${escapeHTML(time)}</span>${selected ? asset("med-detail-check") : ""}
              </button>`;
            }).join("")}
          </div>` : ""}
        </div>
      </div>
      <div class="medication-detail-field">
        <div class="label-row">${asset("clock")}<span>When do you refill it?</span></div>
        <label class="dose-select medication-detail-select medication-detail-select--muted">
          <select data-detail-refill="${escapeHTML(medication.id)}" aria-label="${escapeHTML(medication.name)} refill timing">
            ${["1 month", "3 months", "6 months", "12 months"].map((refill) => `<option ${detail.refill === refill ? "selected" : ""}>${refill}</option>`).join("")}
          </select>
          ${asset("chevron-down")}
        </label>
      </div>
    </div>` : ""}
  </article>`;
}

function renderDetails() {
  const detailItems = medicationDetailItems.map(({ id, subtitle }) => ({
    medication: medications.find((item) => item.id === id),
    subtitle,
  }));
  if (!detailItems.some(({ medication }) => medication.id === state.selectedMedication.id)) {
    detailItems.push({ medication: state.selectedMedication, subtitle: state.selectedMedication.detail || state.selectedMedication.dose });
  }
  return `<section class="screen screen--details">
    <div class="flow-content">
      <header class="topbar">${iconButton("back", "back", "Go back")}<h1>Medication details</h1><span class="step">Step 2 of 3</span></header>
      ${progress(2)}
      <div class="medication-detail-list">
        ${detailItems.map(({ medication, subtitle }) => renderMedicationDetail(medication, subtitle)).join("")}
      </div>
    </div>
    <div class="footer-action"><button class="primary" data-action="to-refills">Continue</button></div>
  </section>`;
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
  const dateKey = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, "0")}-${String(selectedDate.getDate()).padStart(2, "0")}`;
  const doseSchedule = [
    { time: "9 AM", icon: "sun", className: "morning" },
    { time: "12 PM", icon: "twilight", className: "midday" },
    { time: "6 PM", icon: "nightlight", className: "evening" },
  ];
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
      ${doseSchedule.map(({ time, icon, className }) => `<section class="dose-time-group">
        <div class="dose-time-heading dose-time-heading--${className}">
          <span class="dose-time-heading__copy"><strong>${String(state.calendarDay).padStart(2, "0")}</strong><span>${monthLabelShort}, ${time.replace(" ", "")}</span></span>
          ${asset(icon)}
        </div>
        <div class="dose-list">
          ${doseMedications.map((medication) => {
            const doseKey = `${dateKey}:${time}:${medication.id}`;
            const taken = state.taken.has(doseKey);
            const isPast = state.calendarDay < PROTOTYPE_TODAY || (state.calendarDay === PROTOTYPE_TODAY && PROTOTYPE_PAST_TIMES.has(time));
            const status = taken ? "taken" : isPast ? "missed" : "upcoming";
            return `<button class="dose-card dose-card--${status}" data-dose-take="${escapeHTML(doseKey)}" aria-pressed="${taken}" aria-label="${escapeHTML(medication.name)} ${escapeHTML(medication.prescribedDose || medication.dose)} at ${escapeHTML(time)}, ${status === "upcoming" ? "not taken yet" : status}">
              <span class="dose-copy"><strong>${escapeHTML(medication.name)}</strong><span>${escapeHTML(medication.prescribedDose || medication.dose)} · 1 tablet</span></span>
              <span class="status-pill status-pill--${status}">${status === "taken" ? asset("check") : status === "missed" ? asset("warning") : ""}</span>
            </button>`;
          }).join("")}
        </div>
      </section>`).join("")}
    </div>
    ${nav("today")}
  </section>`;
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
  startSensorEvents();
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
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function back() {
  const previous = { pick: "meds", details: "pick", refills: "details", calendar: "today", symptoms: "today" };
  setScreen(previous[state.screen] || "signin");
}

function addSelectedMedication() {
  const medication = state.selectedMedication;
  const existing = state.meds.some((item) => item.id === medication.id);
  const newMedication = {
    ...medication,
    prescribedDose: state.dose,
    time: [...state.times].join(", ") || "Morning",
    days: 5,
  };
  if (existing) state.meds = state.meds.map((item) => item.id === medication.id ? newMedication : item);
  else state.meds = [...state.meds, newMedication];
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
    const cards = document.querySelector("#picker-cards");
    if (cards) cards.innerHTML = renderPickerCards();
  }
});

app.addEventListener("change", (event) => {
  if (event.target.matches('[data-input="dose"]')) state.dose = event.target.value;
  if (event.target.matches('[data-input="sensor-port"]')) state.sensor.selectedPort = event.target.value;
  if (event.target.matches("[data-detail-dose]")) {
    const medicationId = event.target.dataset.detailDose;
    state.medicationDetails[medicationId].dose = event.target.value;
    if (medicationId === state.activeMedicationDetail) state.dose = event.target.value;
  }
  if (event.target.matches("[data-detail-refill]")) {
    state.medicationDetails[event.target.dataset.detailRefill].refill = event.target.value;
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
    state.dose = dose;
    medications.push(state.selectedMedication);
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
  if (target.matches("[data-action='manual']")) { state.modal = "manual"; render(); return; }
  if (target.matches("[data-action='other-symptom']")) { state.modal = "other-symptom"; render(); return; }
  if (target.matches("[data-action='start-add']")) { showPicker(); return; }
  if (target.matches("[data-action='to-details']")) {
    state.activeMedicationDetail = state.selectedMedication.id;
    const detail = getMedicationDetailState(state.selectedMedication);
    state.dose = detail.dose;
    state.times = new Set(detail.times);
    state.detailTimeMenuOpen = state.activeMedicationDetail === "sertraline";
    setScreen("details");
    return;
  }
  if (target.matches("[data-action='to-refills']")) { setScreen("refills"); return; }
  if (target.matches("[data-action='finish-setup']")) {
    addSelectedMedication();
    setScreen("meds");
    toast(`${state.selectedMedication.name} added to your medications.`);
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
      state.detailTimeMenuOpen = false;
      render();
      return;
    }
    state.activeMedicationDetail = medicationId;
    state.selectedMedication = medication;
    const detail = getMedicationDetailState(medication);
    state.dose = detail.dose;
    state.times = new Set(detail.times);
    state.detailTimeMenuOpen = false;
    render();
    return;
  }
  if (target.matches("[data-detail-time-toggle]")) {
    state.activeMedicationDetail = target.dataset.detailTimeToggle;
    state.detailTimeMenuOpen = !state.detailTimeMenuOpen;
    render();
    return;
  }
  if (target.matches("[data-detail-time]")) {
    const medicationId = target.dataset.detailTime;
    const detail = state.medicationDetails[medicationId];
    const time = target.dataset.timeValue;
    detail.times.has(time) ? detail.times.delete(time) : detail.times.add(time);
    if (medicationId === state.activeMedicationDetail) state.times = new Set(detail.times);
    render();
    return;
  }
  if (target.matches("[data-medication]")) {
    state.selectedMedication = medications.find((medication) => medication.id === target.dataset.medication) || state.selectedMedication;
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
