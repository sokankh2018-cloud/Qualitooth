/* =====================================================
   CLINIC ADMIN
   1. Database or trial mode   5. Services and prices
   2. Login                    6. Packages
   3. Menu, save and preview   7. Doctors, dentists, team photos
   4. Fields and pop-up        8. Contact, maps, texts, password
   9. Pictures                10. Bookings
   ===================================================== */
const ROOT = document.documentElement.dataset.root; // where the website is
// The pages of the admin, in the order of the website
const PAGES = {
  bookings: "Bookings",
  home: "Home banner",
  welcome: "Welcome text",
  services: "Services and prices",
  packages: "Packages",
  team: "Doctors and dentists",
  photos: "Meet our team",
  contact: "Contact details",
  maps: "Maps",
  booking: "Booking text",
  name: "Clinic name",
  account: "Password and login",
};
// The part of the home page that the preview shows. These pages have no preview: Bookings, Password
const PREVIEW_PLACE = {
  home: "top",
  welcome: "dental-care",
  services: "services",
  packages: "packages",
  team: "about",
  photos: "team-photos",
  contact: "contact",
  maps: "maps",
  booking: "booking",
  name: "maps",
};
const LANGUAGES = { en: "English", km: "ខ្មែរ", zh: "中文" };
const WEBSITE_PICTURES = ["images/tooth-3d.webp"];

let trial = false; // true = no database, changes stay in this browser
let content; // what you are editing now
let saved; // what the website has, as text
let page = "bookings";
let previewLang = "en";

/* ---------- Small helpers ---------- */
const get = (id) => document.getElementById(id);
const copy = (value) => JSON.parse(JSON.stringify(value));
const safe = (text) => String(text).replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);
const pictureUrl = (path) => (/^(data:|blob:|https?:)/.test(path) ? path : ROOT + path);
const english = (text) => text.en || text.km || text.zh;

let messageTimer;
function showMessage(text, bad = false) {
  const box = get("message");
  box.textContent = text;
  box.classList.toggle("bad", bad);
  if (box.matches(":popover-open")) box.hidePopover();
  box.showPopover();
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => box.matches(":popover-open") && box.hidePopover(), bad ? 6000 : 2800);
}

function ask(title, text, buttonText) {
  const popup = get("questionPopup");
  popup.innerHTML = `
    <form method="dialog">
      <h2>${safe(title)}</h2>
      <p>${safe(text)}</p>
      <div class="popup-buttons">
        <button class="button" value="no">Cancel</button>
        <button class="button main" value="yes">${safe(buttonText)}</button>
      </div>
    </form>`;
  popup.returnValue = "";
  popup.showModal();
  return new Promise((done) => {
    popup.onclose = () => done(popup.returnValue === "yes");
  });
}

/* ---------- Every text in three languages ----------
   Words from data/content.js are only English. Here they get their Khmer and
   Chinese words from data/translations.js: { en: "", km: "", zh: "" }. */
function text(value) {
  if (value && typeof value === "object") return { en: value.en || "", km: value.km || "", zh: value.zh || "" };
  const words = window.translate(value || "");
  return { en: value || "", km: words.km || "", zh: words.zh || "" };
}

function prepare(data) {
  const first = window.SITE;
  const site = { ...first, ...copy(data || {}) };
  const contact = window.realContact(site.contact);
  const home = { ...first.home, ...site.home };
  const texts = window.realTexts(site.texts);
  return {
    name: text(site.name),
    contact: {
      ...contact,
      address: text(contact.address),
      hours: contact.hours.map((row) => ({ days: text(row.days), time: text(row.time) })),
    },
    home: {
      ...home,
      styles: { ...home.styles },
      ...Object.fromEntries(["small", "title", "noteTitle", "text", "welcomeTitle", "welcome"].map((key) => [key, text(home[key])])),
    },
    texts: Object.fromEntries(Object.keys(first.texts).map((key) => [key, text(texts[key])])),
    services: window.realServices(site.services).map((service) => ({
      ...service,
      name: text(service.name),
      short: text(service.short),
      text: text(service.text),
      picture: service.picture || "",
      priceTitle: text(service.priceTitle),
      prices: service.prices.map((row) => ({ name: text(row.name), count: row.count || "", price: row.price })),
    })),
    packageGroups: window.realPackages(site.packageGroups).map((group) => ({
      title: text(group.title),
      packages: group.packages.map((item) => ({
        ...item,
        name: text(item.name),
        text: text(item.text),
        includes: item.includes.map(text),
      })),
    })),
    team: window.realTeam(site.team).map((group) => ({
      ...group,
      name: text(group.name),
      text: text(group.text),
      people: group.people.map((person) => ({ ...person, name: text(person.name), position: text(person.position) })),
    })),
    teamPhotos: [...(site.teamPhotos || [])],
    branches: window.realBranches(site.branches || []).map((branch) => ({ name: text(branch.name), address: text(branch.address), phone: branch.phone || "", map: branch.map })),
  };
}

/* =====================================================
   1. DATABASE OR TRIAL MODE
   With data/supabase.js filled in, your Supabase database does the real work.
   Without it, on your own computer, everything stays in this browser.
   ===================================================== */
let database;

function connect() {
  const { url, key } = window.SUPABASE || {};
  if (!url || !key) return false;
  database = supabase.createClient(url, key, {
    auth: { storage: sessionStorage, detectSessionInUrl: false }, // closing the tab logs you out
  });
  return true;
}

// Gives the data, or stops with a clear message
async function result(question) {
  const { data, error, status } = await question;
  if (!error) return data;
  if (/invalid api key/i.test(error.message))
    throw new Error("Supabase does not know the key in data/supabase.js. Copy the publishable key again.");
  if (status === 401 || error.code === "PGRST301" || error.name === "AuthSessionMissingError") {
    showLogin(true);
    throw new Error("Please log in again.");
  }
  if (error.name === "AuthRetryableFetchError" || /fetch|network/i.test(error.message))
    throw new Error(
      "The database did not answer. Check your internet, check that your Supabase project is not paused, and check the url in data/supabase.js.",
    );
  if (error.code === "invalid_credentials") throw new Error("Wrong email or password.");
  if (error.code === "PGRST202" || error.code === "PGRST205" || error.code === "42P01")
    throw new Error("The database is not ready. Run setup.sql in the Supabase SQL Editor.");
  if (error.code === "PGRST204" || error.code === "42703")
    throw new Error("The database needs an update first. Run the newest SQL file in the Supabase SQL Editor.");
  if (error.code === "42501") throw new Error("This account is not allowed to do that.");
  throw new Error(error.message);
}

const databaseServer = {
  async login({ email, password }) {
    await result(database.auth.signInWithPassword({ email, password }));
    if (await this.needsCode()) return { needsCode: true };
    await this.checkAdmin();
    return {};
  },
  // Null when two-step-login.sql was never run
  async twoStep() {
    const { data, error } = await database.rpc("login_state");
    if (error && error.code !== "PGRST202") throw error;
    return data;
  },
  // Two-step login is on, and this login did not give the code yet
  async needsCode() {
    const state = await this.twoStep();
    return Boolean(state?.on && !state.confirmed);
  },
  async sendCode() {
    return { answer: await result(database.rpc("login_send_code")) };
  },
  async code({ code }) {
    const answer = await result(database.rpc("login_check_code", { given: code }));
    if (answer === "wrong") throw new Error("Wrong code. Look at the newest message from the bot.");
    if (answer !== "ok") throw new Error("This code does not work any more. Get a new code.");
    return {};
  },
  async twoStepStart() {
    const link = await result(database.rpc("login_connect"));
    if (!link) throw new Error("The Telegram bot does not answer now. Try again in one minute.");
    return link;
  },
  async twoStepOff() {
    await result(database.rpc("login_off"));
    return {};
  },
  async checkAdmin() {
    let admin = false;
    try {
      admin = await result(database.rpc("am_i_admin"));
    } finally {
      if (!admin) await database.auth.signOut({ scope: "local" });
    }
    if (!admin) throw new Error("This account is not the clinic admin.");
  },
  async logout() {
    await result(database.auth.signOut());
    return {};
  },
  async password({ old, password }) {
    if (password.length < 8) throw new Error("The password needs 8 letters or more.");
    const { user } = await result(database.auth.getUser());
    // Tried in a second connection, because a new login here would need a new code
    const { url, key } = window.SUPABASE;
    const second = supabase.createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "password-check" },
    });
    await result(second.auth.signInWithPassword({ email: user.email, password: old })).catch((problem) => {
      throw problem.message.startsWith("Wrong") ? new Error("Your current password is not correct.") : problem;
    });
    await second.auth.signOut({ scope: "local" });
    await result(database.auth.updateUser({ password, current_password: old }));
    await database.auth.signOut({ scope: "others" });
    return {};
  },
  async content() {
    const rows = await result(database.from("site_content").select("data").eq("id", 1));
    return rows[0]?.data;
  },
  async save(data) {
    await result(database.from("site_content").upsert({ id: 1, data }));
    return {};
  },
  async upload(file) {
    const ending = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg" }[file.type];
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ending}`;
    const pictures = database.storage.from("pictures");
    await result(pictures.upload(name, file, { contentType: file.type, cacheControl: "31536000" }));
    return { path: pictures.getPublicUrl(name).data.publicUrl };
  },
  bookings: ({ status, search, before, date, from, to }) =>
    result(
      database.rpc("list_bookings", {
        with_status: status,
        search,
        before_id: before,
        by_date: date,
        from_day: from,
        to_day: to,
      }),
    ),
  async bookingCount() {
    const { count, error } = await database
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("status", "new");
    if (error) throw error;
    return { newBookings: count };
  },
  async bookingStatus({ id, status, reason, details }) {
    const change = { status };
    if (status === "cancelled") change.cancel_reason = reason;
    if (details) change.branch_details = details;
    const rows = await result(database.from("bookings").update(change).eq("id", id).select("id"));
    if (!rows.length) throw new Error("This booking was not found.");
    return this.bookingCount();
  },
  async bookingDelete({ id }) {
    const rows = await result(database.from("bookings").delete().eq("id", id).select("id"));
    if (!rows.length) throw new Error("This booking was not found.");
    return this.bookingCount();
  },
};

const notes = {}; // used when the browser does not allow saving
const memory = {
  read(name) {
    try {
      return localStorage.getItem(name);
    } catch {
      return notes[name] ?? null;
    }
  },
  write(name, value) {
    try {
      localStorage.setItem(name, value);
    } catch (error) {
      if (error.name === "SecurityError") {
        notes[name] = value;
        return;
      }
      throw new Error("This browser has no more space. In trial mode, use fewer or smaller pictures.");
    }
  },
};

async function scramble(password, salt) {
  const bytes = new TextEncoder().encode(salt + password);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// The same jobs, but inside this browser
const trialServer = {
  async setup({ password }) {
    if (password.length < 8) throw new Error("The password needs 8 letters or more.");
    const salt = String(Math.random());
    memory.write("qualitoothTrialLogin", JSON.stringify({ salt, hash: await scramble(password, salt) }));
    return {};
  },
  async login({ password }) {
    const login = JSON.parse(memory.read("qualitoothTrialLogin") || "{}");
    if ((await scramble(password, login.salt)) !== login.hash) throw new Error("Wrong password.");
    return {};
  },
  async password({ old, password }) {
    await this.login({ password: old }).catch(() => {
      throw new Error("Your current password is not correct.");
    });
    return this.setup({ password });
  },
  async logout() {
    return {};
  },
  async content() {
    return JSON.parse(memory.read("qualitoothTrialContent"));
  },
  async save(data) {
    memory.write("qualitoothTrialContent", JSON.stringify(data));
    return {};
  },
  read: () => JSON.parse(memory.read("qualitoothTrialBookings")) || [],
  write: (bookings) => memory.write("qualitoothTrialBookings", JSON.stringify(bookings)),
  newBookings: (bookings) => bookings.filter((booking) => booking.status === "new").length,
  async bookings({ status, search, before, date, from, to }) {
    const all = this.read();
    const words = search.trim().toLowerCase();
    const dayNumber = Number(words.match(/^#?\s*qt\s*(\d+)$/)?.[1]);
    const dayOf = (booking) => (date === "sent" ? sentDay(booking) : booking.day);
    const matching = all.filter(
      (booking) =>
        (!from || (dayOf(booking) >= from && dayOf(booking) <= to)) &&
        (booking.dayNumber === dayNumber ||
          String(booking.id) === words.replace("#", "") ||
          [booking.name, booking.phone, booking.service, booking.branch || ""].some((value) => value.toLowerCase().includes(words))),
    );
    const count = (list) => list.reduce((counts, key) => ({ ...counts, [key]: (counts[key] || 0) + 1 }), {});
    const chosen = matching.filter((booking) => !status || booking.status === status);
    const visit = (booking) => `${booking.day} ${booking.time} ${booking.id}`;
    chosen.sort((a, b) => (from && date === "visit" ? visit(a).localeCompare(visit(b)) : b.id - a.id));
    const start = chosen.findIndex((booking) => booking.id === before) + 1;
    const groups = count(chosen.map((booking) => dayOf(booking).slice(0, from ? 10 : 7)));
    return {
      bookings: chosen.slice(start, start + 50),
      more: chosen.length > start + 50,
      statuses: count(matching.map((booking) => booking.status)),
      groups: Object.keys(groups)
        .sort()
        .map((day) => ({ day, count: groups[day] })),
      newBookings: this.newBookings(all),
    };
  },
  async bookingCount() {
    return { newBookings: this.newBookings(this.read()) };
  },
  async bookingStatus({ id, status, reason }) {
    const all = this.read();
    Object.assign(
      all.find((booking) => booking.id === id),
      status === "cancelled" ? { status, cancelReason: reason } : { status },
    );
    this.write(all);
    return this.bookingCount();
  },
  async bookingDelete({ id }) {
    this.write(this.read().filter((booking) => booking.id !== id));
    return this.bookingCount();
  },
  upload(file) {
    return new Promise((done) => {
      const reader = new FileReader();
      reader.onload = () => done({ path: reader.result });
      reader.readAsDataURL(file);
    });
  },
};

const server = (action, data) => (trial ? trialServer : databaseServer)[action](data);

/* =====================================================
   2. LOGIN
   ===================================================== */
let firstTime = false;
let codeStep = false; // the password was correct, now the code from Telegram

async function start() {
  trial = !connect();
  const onThisComputer =
    location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
  const problem = window.SUPABASE?.problem;
  if (trial && (problem || !onThisComputer)) {
    showLogin();
    get("loginTitle").textContent = "Not connected yet";
    get("loginText").textContent =
      problem || "Fill in data/supabase.js with your Supabase url and publishable key, and upload it to GitHub.";
    get("loginHint").textContent = "After you repair it, reload this page.";
    ["emailField", "passwordField", "repeatField", "loginSubmit"].forEach((id) => (get(id).hidden = true));
    return;
  }
  firstTime = trial && !memory.read("qualitoothTrialLogin");
  if (!trial) {
    try {
      const { data } = await database.auth.getSession();
      if (data.session) {
        if (await databaseServer.needsCode()) return showCodeStep();
        await databaseServer.checkAdmin();
        return await openAdmin();
      }
    } catch {}
  }
  showLogin();
}

function showLogin(again = false) {
  document.querySelectorAll("dialog[open]").forEach((popup) => popup.close());
  // Patients' details do not stay behind the login page
  bookings = [];
  if (get("bookingList")) get("bookingList").innerHTML = "";
  get("adminPage").hidden = true;
  get("loginPage").hidden = false;
  codeStep = false;
  get("codeField").hidden = true;
  get("code").required = false;
  get("code").value = "";
  get("sendAgain").hidden = true;
  get("passwordField").hidden = false;
  get("password").required = true;
  get("loginTitle").textContent = firstTime ? "Create your admin password" : "Admin login";
  get("loginText").textContent = firstTime
    ? "Do this once. After that, you use this password to log in."
    : again
      ? "You were logged out. Log in again to continue. Your changes are still here."
      : "Log in to see bookings and change your website.";
  get("emailField").hidden = trial;
  get("email").required = !trial;
  get("repeatField").hidden = !firstTime;
  get("passwordRepeat").required = firstTime;
  get("passwordLabel").textContent = firstTime ? "New password (8 letters or more)" : "Password";
  get("password").autocomplete = firstTime ? "new-password" : "current-password";
  get("loginSubmit").textContent = firstTime ? "Create password" : "Log in";
  get("loginError").textContent = "";
  get("loginHint").textContent = trial
    ? "Trial mode: this login and your changes stay in this browser only. The real, safe login works when data/supabase.js is filled in."
    : "";
}

// The second step of the login: the bot sends a code to the Telegram of the admin
function showCodeStep() {
  showLogin();
  codeStep = true;
  get("loginTitle").textContent = "Code from Telegram";
  get("loginText").textContent = "Our bot sent 6 numbers to the Telegram of the admin. Write them here. Is it not your Telegram? Ask the admin to press Share code, then look in the staff group.";
  ["emailField", "passwordField"].forEach((id) => (get(id).hidden = true));
  ["email", "password"].forEach((id) => (get(id).required = false));
  get("password").value = "";
  get("codeField").hidden = false;
  get("code").required = true;
  get("sendAgain").hidden = false;
  get("code").focus();
  get("loginHint").textContent = "No message? See NO CODE FROM TELEGRAM in READ-ME-FIRST.txt.";
  return sendCode();
}

async function sendCode(again = false) {
  const button = get("sendAgain");
  button.disabled = true;
  setTimeout(() => (button.disabled = false), 30000); // the database sends one code in 30 seconds
  try {
    const { answer } = await server("sendCode");
    if (answer === "many") get("loginError").textContent = "Too many codes. Wait one hour, or use the newest code.";
    else if (again) {
      get("loginError").textContent = "";
      get("code").value = "";
      get("loginText").textContent =
        answer === "sent" ? "We sent a new code. Only the newest code works." : "Please wait 30 seconds, then ask for a new code.";
    }
  } catch (problem) {
    get("loginError").textContent = problem.message;
  }
}
get("sendAgain").onclick = () => sendCode(true);

const onlyDigits = (code) => code.replace(/\D/g, "");

get("loginForm").onsubmit = async (event) => {
  event.preventDefault();
  const password = get("password").value;
  const error = get("loginError");
  error.textContent = "";
  if (firstTime && password !== get("passwordRepeat").value) {
    error.textContent = "The two passwords are not the same.";
    return;
  }
  get("loginSubmit").disabled = true;
  try {
    if (codeStep) {
      await server("code", { code: onlyDigits(get("code").value) });
      await databaseServer.checkAdmin();
    } else {
      const answer = await server(firstTime ? "setup" : "login", { password, email: get("email").value.trim() });
      if (answer.needsCode) {
        get("loginSubmit").disabled = false;
        return showCodeStep();
      }
    }
    firstTime = false;
    await openAdmin();
    event.target.reset();
  } catch (problem) {
    error.textContent = problem.message;
  }
  get("loginSubmit").disabled = false;
};

get("logout").onclick = async () => {
  if (
    isChanged() &&
    !(await ask("Log out?", "You have changes that are not saved. They will be lost.", "Log out"))
  )
    return;
  try {
    await server("logout");
  } catch {}
  content = null;
  showLogin();
};

/* =====================================================
   3. MENU, SAVE AND PREVIEW
   ===================================================== */
async function openAdmin() {
  if (!content) {
    content = prepare(await server("content"));
    saved = JSON.stringify(content);
  }
  get("loginPage").hidden = true;
  get("adminPage").hidden = false;
  get("trialNote").hidden = !trial;
  get("trialNote").textContent =
    "Trial mode: changes are saved in this browser only. Visitors will see changes when the website is online with Supabase.";
  if (!get("previewFrame").src) get("previewFrame").src = ROOT + "index.html";
  openPage(page);
  if (page !== "bookings") checkNewBookings();
}

// Opens one drop-down of the menu and closes the others. Without a name, all are closed.
function openGroup(id) {
  document.querySelectorAll("[data-group]").forEach((button) => {
    button.setAttribute("aria-expanded", button.dataset.group === id);
  });
}

function openPage(name) {
  page = name;
  previewPlace = "";
  get("adminPage").classList.toggle("no-preview", !PREVIEW_PLACE[name]);
  document.querySelectorAll("#menu button").forEach((button) => {
    if (button.dataset.page === name) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const group = document.querySelector(`.menu-group:has([data-page="${name}"]) [data-group]`);
  openGroup(group?.dataset.group);
  get("pageTitle").textContent = PAGES[name];
  drawPage();
  scrollTo(0, 0);
  if (name === "bookings") loadBookings();
  if (PREVIEW_PLACE[name]) {
    sizePreview();
    showInPreview(PREVIEW_PLACE[name]);
  }
}

function drawPage() {
  get("page").innerHTML = {
    bookings: bookingsPage,
    home: homePage,
    welcome: welcomePage,
    services: servicesPage,
    packages: packagesPage,
    team: teamPage,
    photos: photosPage,
    contact: contactPage,
    maps: mapsPage,
    booking: bookingPage,
    name: namePage,
    account: accountPage,
  }[page]();
  if (page === "account") showTwoStep();
  showState();
}

const isChanged = () => Boolean(content) && JSON.stringify(content) !== saved;

function showState() {
  const changed = isChanged();
  get("saveState").textContent = changed ? "Not saved yet" : "All saved";
  get("saveState").classList.toggle("changed", changed);
  get("save").disabled = !changed;
  get("discard").disabled = !changed;
  get("brand").textContent = english(content.name) || "Clinic";
}

// Call this after every change
let previewTimer;
function changed() {
  showState();
  previewSoon();
}

function previewSoon() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => updatePreview(editing?.isNew ? draftPlace() : undefined), 200);
}

// What the preview shows: also the item in the pop-up, before you click Done
function previewContent() {
  const shown = copy(content);
  if (!editing) return shown;
  const list = editing.path.split(".").reduce((value, key) => value[key], shown);
  const item = copy(draft);
  editing.editor.clean(item);
  if (!editing.isNew) list[editing.index] = item;
  else if (english(item.name).trim()) list.push(item);
  return shown;
}

// Where the item in the pop-up is on the website
function draftPlace() {
  if (editing.path.startsWith("team.")) return content.team[editing.path.split(".")[1]].id;
  if (!draft.id || (editing.isNew && !english(draft.name).trim())) return PREVIEW_PLACE[page];
  return draft.id;
}

// Moves the preview to a part of the website, only when it is another part
let previewPlace;
function showInPreview(place) {
  if (place === previewPlace) return;
  previewPlace = place;
  updatePreview(place);
}

function updatePreview(place) {
  if (!content) return;
  get("previewFrame").contentWindow?.postMessage(
    { type: "qualitooth-preview", content: previewContent(), lang: previewLang, show: place },
    location.protocol === "file:" ? "*" : location.origin,
  );
}

function setPreviewLang(lang) {
  previewLang = lang;
  document
    .querySelectorAll("[data-preview-lang]")
    .forEach((button) => button.setAttribute("aria-pressed", button.dataset.previewLang === lang));
  updatePreview();
}

window.addEventListener("message", (event) => {
  if (event.source !== get("previewFrame").contentWindow) return;
  if (event.data?.type === "qualitooth-preview-ready") updatePreview(PREVIEW_PLACE[page]);
  if (event.data?.type === "qualitooth-language" && Object.hasOwn(LANGUAGES, event.data.lang))
    setPreviewLang(event.data.lang);
});

let previewWidth = 1280;
function sizePreview() {
  const box = get("previewWindow");
  const scale = Math.min(1, box.clientWidth / previewWidth);
  if (!scale) return;
  Object.assign(get("previewFrame").style, {
    width: previewWidth + "px",
    height: box.clientHeight / scale + "px",
    marginLeft: (-previewWidth * scale) / 2 + "px",
    transform: `scale(${scale})`,
  });
}
new ResizeObserver(sizePreview).observe(get("previewWindow"));

get("save").onclick = async () => {
  if (!english(content.name)) return showMessage("Please write the clinic name.", true);
  get("save").disabled = true;
  get("saveState").textContent = "Saving...";
  const sending = JSON.stringify(content);
  try {
    await server("save", JSON.parse(sending));
    saved = sending;
    showMessage(trial ? "Saved in this browser" : "Saved. Your website is updated.");
  } catch (error) {
    showMessage(error.message, true);
  }
  if (content) showState();
};

get("discard").onclick = async () => {
  if (!(await ask("Undo all changes?", "Everything goes back to the last time you saved.", "Undo changes")))
    return;
  content = JSON.parse(saved);
  drawPage();
  updatePreview();
};

window.addEventListener("beforeunload", (event) => {
  if (isChanged()) event.preventDefault();
});

/* =====================================================
   4. FIELDS AND POP-UP
   data-field="home.title.km" changes content.home.title.km
   data-field="draft.name.en" changes the item that is open in the pop-up
   ===================================================== */
let draft;
const place = (path) => {
  const keys = path.split(".");
  return keys[0] === "draft" ? [draft, keys.slice(1)] : [content, keys];
};
const read = (path) => {
  const [object, keys] = place(path);
  return keys.reduce((value, key) => value[key], object);
};
function write(path, value) {
  const [object, keys] = place(path);
  const last = keys.pop();
  keys.reduce((inside, key) => inside[key], object)[last] = value;
}

const textField = (path, label, { max = 100, hint = "", type = "text" } = {}) =>
  `<label class="full">${label}<input data-field="${path}" type="${type}" maxlength="${max}" value="${safe(read(path))}">${hint ? `<span class="hint">${hint}</span>` : ""}</label>`;

// One text in English, Khmer and Chinese
const languageField = (path, label, { max = 120, long = false } = {}) => `
  <div class="field full" role="group" aria-label="${label}">${label}
    ${Object.entries(LANGUAGES)
      .map(([code, language]) => {
        const name = `${label}, ${{ en: "English", km: "Khmer", zh: "Chinese" }[code]}`;
        const settings = `data-field="${path}.${code}" maxlength="${max}" aria-label="${name}" lang="${code}"`;
        const value = safe(read(`${path}.${code}`));
        return `<div class="language"><span lang="${code}">${language}</span>${long ? `<textarea ${settings}>${value}</textarea>` : `<input ${settings} value="${value}">`}</div>`;
      })
      .join("")}
  </div>`;

const BACKGROUND = 1600; // background pictures are kept bigger than photos of people

const pictureField = (path, label, { hint = "", size = 1000 } = {}) => `
  <div class="field full">${label}
    <div class="picture">
      ${read(path) ? `<img src="${safe(pictureUrl(read(path)))}" alt="">` : ""}
      <button type="button" class="button" data-picture="${path}" data-picture-size="${size}">${read(path) ? "Change picture" : "Add picture"}</button>
      ${read(path) && path.startsWith("draft.") ? `<button type="button" class="button danger" data-picture-remove="${path}">Remove</button>` : ""}
    </div>
    ${hint ? `<span class="hint">${hint}</span>` : ""}
  </div>`;

const languageHint =
  '<p class="hint">When you change the words in one language, change the other two also. An empty language shows the English words.</p>';

document.addEventListener("input", (event) => {
  const { field } = event.target.dataset;
  if (!field) return;
  write(field, event.target.value);
  if (field.startsWith("draft.")) previewSoon();
  else changed();
});

// The preview follows the group you are working on
document.addEventListener("focusin", (event) => {
  const [list, index] = (event.target.dataset.field || "").split(".");
  if (list === "team") showInPreview(content.team[index].id);
  if (list === "packageGroups") showInPreview(content.packageGroups[index].packages[0]?.id || "packages");
});

/* ---------- The look of the banner text ----------
   content.home.styles keeps only what is different from the normal look:
   { title: { font: "lora", size: 120 } }. site.js uses it. */
const NORMAL_STYLE = { font: "", size: 100, color: "#ffffff", strength: 18, bold: false, italic: false, underline: false };
const BOLD_PARTS = ["title", "big", "noteTitle"];
const normalStyle = (part) => ({ ...NORMAL_STYLE, bold: BOLD_PARTS.includes(part) });
const styleOf = (part) => ({ ...normalStyle(part), ...content.home.styles[part] });

function setStyle(part, key, value) {
  const normal = normalStyle(part);
  const style = { ...styleOf(part), [key]: value };
  const different = Object.keys(normal).filter((name) => style[name] !== normal[name]);
  const styles = { ...content.home.styles, [part]: Object.fromEntries(different.map((name) => [name, style[name]])) };
  content.home.styles = Object.fromEntries(
    ["small", "title", "big", "noteTitle", "text"].filter((name) => Object.keys(styles[name] || {}).length).map((name) => [name, styles[name]]),
  );
  document.querySelector(`[data-style-reset="${part}"]`).disabled = !different.length;
  changed();
}

const styleField = (part, label) => {
  const style = styleOf(part);
  const settings = (key, name) => `data-style="${part}" data-key="${key}" aria-label="${label}, ${name}"`;
  const slider = (key, name, min, max) => `
      <label>${name}
        <span class="slider"><input type="range" min="${min}" max="${max}" step="1" value="${style[key]}" ${settings(key, name.toLowerCase())}><output>${style[key]}%</output></span>
      </label>`;
  const toggle = (key, letter) =>
    `<button type="button" class="toggle ${key}" title="${key[0].toUpperCase() + key.slice(1)}" aria-pressed="${style[key]}" ${settings(key, key)}>${letter}</button>`;
  return `
  <div class="style-tools" role="group" aria-label="${label}, style">
    <label>Font
      <select ${settings("font", "font")}>
        <option value="">Website font</option>
        ${Object.entries(window.BANNER_FONTS)
          .map(([id, font]) => `<option value="${id}" ${id === style.font ? "selected" : ""}>${font.label}</option>`)
          .join("")}
      </select>
    </label>
    ${slider("size", "Size", 50, 200)}
    <label>Color<input type="color" list="brandColors" value="${style.color}" ${settings("color", "color")}></label>
    <div class="toggles">${toggle("bold", "B")}${toggle("italic", "I")}${toggle("underline", "U")}</div>
    ${part === "big" ? slider("strength", "How strong", 5, 100) : ""}
    <button type="button" class="button" data-style-reset="${part}" ${content.home.styles[part] ? "" : "disabled"}>Normal style</button>
  </div>`;
};

document.addEventListener("input", (event) => {
  const { style, key } = event.target.dataset;
  if (!style) return;
  const isNumber = event.target.type === "range";
  if (isNumber) event.target.nextElementSibling.textContent = `${event.target.value}%`;
  setStyle(style, key, isNumber ? Number(event.target.value) : event.target.value);
});

const rowButtons = (kind, path, index, count, name) => `
  <div class="row-buttons">
    <button data-move="${path}" data-index="${index}" data-by="-1" aria-label="Move ${name} up" ${index === 0 ? "disabled" : ""}>↑</button>
    <button data-move="${path}" data-index="${index}" data-by="1" aria-label="Move ${name} down" ${index === count - 1 ? "disabled" : ""}>↓</button>
    <button data-edit="${kind}" data-path="${path}" data-index="${index}" aria-label="Edit ${name}">Edit</button>
    <button data-delete="${path}" data-index="${index}" aria-label="Delete ${name}">Delete</button>
  </div>`;

const newId = (kind) => `${kind}-${Date.now().toString(36)}`;
const empty = () => text("");

// Keeps only the link of the map from the code that Google Maps gives
const googleMap = (code) => code.match(/https:\/\/www\.google\.com\/maps\/embed\?pb=[^"'\s<>&]+/)?.[0] || "";

/* What the pop-up shows for each kind of item. "check" gives the problem, when there is one.
   "clean" runs before the item is kept. */
const EDITORS = {
  service: {
    name: "service",
    create: () => ({ id: newId("service"), name: empty(), short: empty(), text: empty(), picture: "", priceTitle: empty(), prices: [] }),
    form: () => `
      ${languageField("draft.name", "Name")}
      ${languageField("draft.short", "Short text", { max: 160 })}
      ${languageField("draft.text", "Description", { max: 800, long: true })}
      ${pictureField("draft.picture", "Picture", { hint: "It stands on the card, and above the price list. 1200 x 800 pixels is best. Keep the important part in the middle.", size: BACKGROUND })}
      <h2>Price list</h2>
      ${languageField("draft.priceTitle", "Title of the price list")}
      <p class="hint">Khmer and English show together. Leave the title empty to use the name of the service.</p>
      <p class="hint">Write a price like $20, $20 - $40 or From $20. Leave it empty to show "Ask us".</p>
      ${draft.prices
        .map(
          (row, index) => `
        <div class="card small-card">
          ${languageField(`draft.prices.${index}.name`, `Treatment ${index + 1}`)}
          ${textField(`draft.prices.${index}.count`, "How many (like 1, or upper & lower)", { max: 30 })}
          ${textField(`draft.prices.${index}.price`, "Price", { max: 40 })}
          <button type="button" class="button danger" data-line-remove="prices" data-index="${index}">Remove treatment</button>
        </div>`,
        )
        .join("")}
      <button type="button" class="button" data-line-add="prices">Add treatment</button>`,
    lines: { prices: () => ({ name: empty(), count: "", price: "" }) },
    clean: (item) => (item.prices = item.prices.filter((row) => english(row.name))),
  },
  package: {
    name: "package",
    create: () => ({ id: newId("package"), name: empty(), text: empty(), picture: "", price: "", includes: [] }),
    form: () => `
      ${languageField("draft.name", "Name")}
      ${languageField("draft.text", "Description", { max: 400, long: true })}
      ${pictureField("draft.picture", "Picture", { hint: "It stands next to the words, and in the pop-up. 1200 x 750 pixels is best.", size: BACKGROUND })}
      ${textField("draft.price", "Price", { max: 40, hint: 'Like $20, $20 to $40 or From $20. Leave it empty to show "Ask for price".' })}
      <h2>What is included</h2>
      <p class="hint">Write the treatment and how many times, like Scaling x2.</p>
      ${draft.includes
        .map(
          (thing, index) => `
        <div class="card small-card">
          ${languageField(`draft.includes.${index}`, `Included ${index + 1}`)}
          <button type="button" class="button danger" data-line-remove="includes" data-index="${index}">Remove</button>
        </div>`,
        )
        .join("")}
      <button type="button" class="button" data-line-add="includes">Add a line</button>`,
    lines: { includes: empty },
    clean: (item) => (item.includes = item.includes.filter(english)),
  },
  person: {
    name: "person",
    create: () => ({ name: empty(), position: empty(), photo: "" }),
    form: () => `
      ${pictureField("draft.photo", "Photo")}
      ${languageField("draft.name", "Name")}
      ${languageField("draft.position", "Position")}`,
    lines: {},
    clean: () => {},
  },
  branch: {
    name: "branch",
    create: () => ({ name: empty(), address: empty(), phone: "", map: "" }),
    form: () => `
      ${languageField("draft.name", "Name")}
      ${languageField("draft.address", "Address", { max: 300, long: true })}
      <label class="full">Phone <input data-field="draft.phone" maxlength="60" value="${safe(draft.phone)}" placeholder="Phone number of this branch">
        <span class="hint">The website shows it at Maps. Patients get it on Telegram when you confirm their booking. For two numbers, write "/" between them: the website writes (Telegram) after the last one. When this is empty, the first number of this branch is used.</span>
      </label>
      <label class="full">${draft.map ? "New Google map" : "Google map"}
        <textarea data-field="draft.paste" maxlength="5000" spellcheck="false" placeholder="&lt;iframe src=&quot;https://www.google.com/maps/embed?pb=...">${safe(draft.paste || "")}</textarea>
        <span class="hint">In Google Maps, open the clinic. Click Share, then "Embed a map", then "Copy HTML". Paste it here.${draft.map ? " Leave this empty to keep the map you have now." : ""}</span>
      </label>`,
    lines: {},
    check: ({ paste = "", map }) => {
      if (paste.trim() && !googleMap(paste))
        return 'This is not a map code from Google Maps. Click Share, then "Embed a map", then "Copy HTML".';
      return paste.trim() || map ? "" : "Please paste the map code from Google Maps.";
    },
    clean: (item) => {
      item.map = googleMap(item.paste || "") || item.map;
      delete item.paste;
    },
  },
};

let editing; // which list and which item the pop-up changes
function openEditor(kind, path, index) {
  const editor = EDITORS[kind];
  const isNew = index === "new";
  draft = isNew ? editor.create() : copy(read(path)[index]);
  editing = { editor, path, index, isNew };
  drawEditor();
  get("editPopup").showModal();
  get("editPopup").scrollTop = 0;
  previewPlace = "";
  showInPreview(draftPlace());
}

get("editPopup").addEventListener("close", () => {
  editing = null;
  if (page === "services") showInPreview("services"); // closes the price list in the preview
  previewSoon();
});

function drawEditor() {
  const { editor, isNew } = editing;
  const popup = get("editPopup");
  const scroll = popup.scrollTop;
  popup.innerHTML = `
    <form id="editForm">
      <h1>${isNew ? "Add" : "Edit"} ${editor.name}</h1>
      ${editor.form()}
      <p class="error" id="editError" role="alert"></p>
      <div class="popup-buttons">
        <button type="button" class="button" id="editCancel">Cancel</button>
        <button class="button main">${isNew ? `Add ${editor.name}` : "Done"}</button>
      </div>
    </form>`;
  popup.scrollTop = scroll;
  previewSoon();
  get("editCancel").onclick = () => popup.close();
  get("editForm").onsubmit = (event) => {
    event.preventDefault();
    if (!english(draft.name).trim()) {
      get("editError").textContent = "Please write a name.";
      return;
    }
    const problem = editor.check?.(draft);
    if (problem) {
      get("editError").textContent = problem;
      return;
    }
    editor.clean(draft);
    const list = read(editing.path);
    if (isNew) list.push(draft);
    else list[editing.index] = draft;
    popup.close();
    drawPage();
    changed();
  };
}

/* =====================================================
   5. SERVICES AND PRICES
   ===================================================== */
function servicesPage() {
  const { services } = content;
  return `
    <div class="card">
      <h2>Text above the services</h2>
      ${languageField("texts.services", "Text", { max: 400, long: true })}
      ${languageHint}
    </div>
    <div class="card">
      <div class="line">
        <h2>${services.length} services</h2>
        <button class="button main" data-edit="service" data-path="services" data-index="new">Add service</button>
      </div>
      <div>
        ${services
          .map((service, index) => {
            const name = safe(english(service.name));
            const priced = service.prices.filter((row) => row.price.trim()).length;
            return `
          <div class="item-row">
            <div><b>${name}</b><span>${service.prices.length} treatments, ${priced} with a price${service.picture ? " · with picture" : ""}</span></div>
            ${rowButtons("service", "services", index, services.length, name)}
          </div>`;
          })
          .join("")}
      </div>
    </div>`;
}

/* =====================================================
   6. PACKAGES
   ===================================================== */
function packagesPage() {
  return `
    <div class="card">
      <h2>Text above the packages</h2>
      ${languageField("texts.packagesLead", "First sentence, on the home page", { max: 200 })}
      ${languageField("texts.packages", "Text", { max: 400, long: true })}
      ${languageField("texts.packagesNote", "Note above the packages", { max: 200 })}
      ${languageHint}
    </div>
    ${content.packageGroups
      .map((group, number) => {
        const path = `packageGroups.${number}.packages`;
        return `
    <div class="card">
      <div class="line">
        <h2>${safe(english(group.title))}</h2>
        <button class="button main" data-edit="package" data-path="${path}" data-index="new">Add package</button>
      </div>
      ${languageField(`packageGroups.${number}.title`, "Title of this group")}
      <div>
        ${group.packages
          .map((item, index) => {
            const name = safe(english(item.name));
            return `
          <div class="item-row">
            <div><b>${name}</b><span>${safe(item.price.trim() || "No price yet")} · ${item.includes.length} included${item.picture ? " · with picture" : ""}</span></div>
            ${rowButtons("package", path, index, group.packages.length, name)}
          </div>`;
          })
          .join("")}
      </div>
    </div>`;
      })
      .join("")}`;
}

/* =====================================================
   7. DOCTORS AND DENTISTS
   ===================================================== */
function teamPage() {
  return `
    <div class="card">
      <h2>Text above the team</h2>
      ${languageField("texts.about", "About Us text", { max: 3000, long: true })}
      <p class="hint">To start a new paragraph, leave one empty line.</p>
      ${languageField("texts.aboutLead", "Bold words before the text, only on the home page. It can be empty", { max: 200 })}
      ${languageHint}
    </div>
    ${content.team
      .map((group, number) => {
        const path = `team.${number}.people`;
        return `
    <div class="card">
      <div class="line">
        <h2>${safe(english(group.name))}</h2>
        <button class="button main" data-edit="person" data-path="${path}" data-index="new">Add person</button>
      </div>
      ${languageField(`team.${number}.name`, "Title of this group")}
      ${languageField(`team.${number}.text`, "Text under the title", { max: 300 })}
      <div>
        ${group.people
          .map((person, index) => {
            const name = safe(english(person.name));
            return `
          <div class="item-row with-photo">
            <img src="${safe(pictureUrl(person.photo || "images/Logo/tooth.svg"))}" alt="" ${person.photo ? "" : 'class="no-photo"'}>
            <div><b>${name}</b><span>${safe(english(person.position))}</span></div>
            ${rowButtons("person", path, index, group.people.length, name)}
          </div>`;
          })
          .join("")}
      </div>
    </div>`;
      })
      .join("")}`;
}

/* ---------- Meet our team: the photos under the dentists ---------- */
const MOST_PHOTOS = 8; // site.js has a place for 8

function photosPage() {
  const photos = content.teamPhotos;
  const full = photos.length >= MOST_PHOTOS;
  return `
    <div class="card">
      <h2>Text above the photos</h2>
      ${languageField("texts.photosTitle", "Title")}
      ${languageField("texts.photosText", "Text under the title", { max: 300 })}
      ${languageHint}
    </div>
    <div class="card">
      <div class="line">
        <h2>${photos.length} of ${MOST_PHOTOS} photos</h2>
        <button class="button main" data-photos-add ${full ? "disabled" : ""}>Add photos</button>
        <input type="file" id="photoFiles" accept="image/png,image/jpeg,image/webp" multiple hidden>
      </div>
      <p class="hint">You can choose many photos at the same time. Photo 1 is the big one: a photo of the whole team is best. Use ↑ and ↓ to change the places. Without photos, visitors do not see this part.</p>
      <div>
        ${photos
          .map((photo, index) => {
            const name = `photo ${index + 1}`;
            return `
          <div class="item-row with-photo">
            <img src="${safe(pictureUrl(photo))}" alt="">
            <div><b>Photo ${index + 1}</b><span>${index === 0 ? "The big photo" : ""}</span></div>
            <div class="row-buttons">
              <button data-move="teamPhotos" data-index="${index}" data-by="-1" aria-label="Move ${name} up" ${index === 0 ? "disabled" : ""}>↑</button>
              <button data-move="teamPhotos" data-index="${index}" data-by="1" aria-label="Move ${name} down" ${index === photos.length - 1 ? "disabled" : ""}>↓</button>
              <button data-picture="teamPhotos.${index}" data-picture-size="${BACKGROUND}" aria-label="Change ${name}">Change</button>
              <button data-photo-remove="${index}" aria-label="Remove ${name}">Remove</button>
            </div>
          </div>`;
          })
          .join("")}
      </div>
    </div>`;
}

get("page").addEventListener("change", async (event) => {
  if (event.target.id !== "photoFiles") return;
  const chosen = [...event.target.files];
  const files = chosen.slice(0, MOST_PHOTOS - content.teamPhotos.length);
  const button = document.querySelector("[data-photos-add]");
  button.disabled = true;
  let problem = files.length < chosen.length ? `Only ${MOST_PHOTOS} photos fit here. The other photos were not added.` : "";
  const added = [];
  for (const [index, file] of files.entries()) {
    button.textContent = `Uploading ${index + 1} of ${files.length}...`;
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      problem = `"${file.name}" did not open. Please use a JPG, PNG or WebP picture.`;
      continue;
    }
    try {
      added.push(await uploadPicture(shrinkPicture(bitmap, BACKGROUND), BACKGROUND));
    } catch (error) {
      problem = error.message;
      break;
    }
  }
  if (!content) return; // logged out while it was uploading
  content.teamPhotos.push(...added.slice(0, MOST_PHOTOS - content.teamPhotos.length));
  if (page === "photos") drawPage();
  changed();
  if (page === "photos") updatePreview("team-photos");
  if (problem) showMessage(problem, true);
  else showMessage('Photos added. Now click "Save to website".');
});

/* =====================================================
   8. CONTACT, TEXT AND PASSWORD
   ===================================================== */
function contactPage() {
  const { hours } = content.contact;
  return `
    <div class="card">
      <h2>Banner at the bottom of every page</h2>
      ${languageField("texts.helpTitle", "Title", { max: 80 })}
      ${languageField("texts.helpText", "Text", { max: 200 })}
      ${languageHint}
    </div>
    <div class="card">
      <h2>Phone and chat</h2>
      <p class="hint">Messenger and Telegram are the two buttons in the banner. The others are on the booking page.</p>
      ${textField("contact.phone", "Phone number", { max: 40, type: "tel" })}
      ${textField("contact.whatsapp", "WhatsApp", { max: 40, type: "tel", hint: "With the country code, for example 855..." })}
      ${textField("contact.telegram", "Telegram", { hint: "Your Telegram username or your t.me link." })}
      ${textField("contact.messenger", "Messenger", { hint: "Your m.me link, or the last part of it." })}
      ${textField("contact.email", "Email", { type: "email" })}
      ${textField("contact.facebook", "Facebook page", { max: 300, hint: "The full link, starting with https://" })}
    </div>
    <div class="card">
      <h2>Opening hours</h2>
      ${hours
        .map(
          (row, index) => `
        <div class="card small-card">
          ${languageField(`contact.hours.${index}.days`, "Days, like Monday to Saturday")}
          ${languageField(`contact.hours.${index}.time`, "Hours, like 8am to 6pm")}
          <button class="button danger" data-hours-remove="${index}">Remove this line</button>
        </div>`,
        )
        .join("")}
      <div><button class="button" data-hours-add>Add opening hours</button></div>
    </div>
    <div class="card">
      <h2>Address</h2>
      ${languageField("contact.address", "Address", { max: 300, long: true })}
      <p class="hint">If empty, the booking page shows the address of each branch. Change the branches and their maps at "Maps" in the menu.</p>
    </div>`;
}

/* ---------- Maps: one map for each branch ---------- */
function mapsPage() {
  const { branches } = content;
  return `
    <div class="card">
      <h2>Opening hours under the maps</h2>
      ${languageField("texts.branchHours", "Text", { max: 100 })}
      <p class="hint">The website shows it under the map of each branch.</p>
      ${languageHint}
    </div>
    <div class="card">
      <div class="line">
        <h2>${branches.length} ${branches.length === 1 ? "branch" : "branches"}</h2>
        <button class="button main" data-edit="branch" data-path="branches" data-index="new">Add branch</button>
      </div>
      <p class="hint">Click Edit to change the name, the address, the phone number or the map of a branch. On a computer, two maps are next to each other. On a phone, they are one under the other.</p>
      <div>
        ${branches
          .map((branch, index) => {
            const name = safe(english(branch.name));
            return `
          <div class="item-row">
            <div><b>${name}</b><span>${safe(english(branch.address) || "No address yet")}<br>${safe(branch.phone || "No phone number yet")}</span></div>
            ${rowButtons("branch", "branches", index, branches.length, name)}
          </div>`;
          })
          .join("")}
      </div>
    </div>`;
}

// The words and the looks have different names: a look stays at its place on the banner (see site.js)
function homePage() {
  return `
    <div class="card">
      <h2>Text and picture</h2>
      <p class="hint">Under each text you can choose the font, size and color. The style is the same in all three languages. If a text gets too big for the screen, the website makes it smaller by itself.</p>
      <datalist id="brandColors">${["#ffffff", "#d8d0bc", "#b9bbbd", "#58758c", "#425e74", "#2b4054"].map((color) => `<option value="${color}"></option>`).join("")}</datalist>
      ${languageField("home.noteTitle", "Small text, top left")}
      ${styleField("small", "Small text, top left")}
      ${languageField("home.text", "Title, top left", { max: 80 })}
      ${styleField("title", "Title, top left")}
      ${textField("home.big", "Big word behind the picture", { max: 14 })}
      ${styleField("big", "Big word")}
      ${pictureField("home.image", "Picture (without background is best)")}
      ${languageField("home.small", "Bold text, bottom right")}
      ${styleField("noteTitle", "Bold text, bottom right")}
      ${languageField("home.title", "Text, bottom right", { max: 240, long: true })}
      ${styleField("text", "Text, bottom right")}
      ${languageHint}
    </div>`;
}

function welcomePage() {
  return `
    <div class="card">
      <h2>Welcome</h2>
      <p class="hint">This is under "Dental Care" on the home page.</p>
      ${languageField("home.welcomeTitle", "Title")}
      ${languageField("home.welcome", "Text", { max: 600, long: true })}
      ${languageHint}
    </div>`;
}

function bookingPage() {
  return `
    <div class="card">
      <h2>Text next to the booking form</h2>
      <p class="hint">The first two are also in the blue box at the end of the services page and the team page.</p>
      ${languageField("texts.readyTitle", "First words")}
      ${languageField("texts.readyText", "Text after the first words", { max: 300 })}
      ${languageField("texts.booking", "Text above the booking form", { max: 400, long: true })}
      ${languageHint}
    </div>`;
}

function namePage() {
  return `
    <div class="card">
      <h2>Clinic name</h2>
      <p class="hint">Visitors see it in the browser tab and in some texts.</p>
      ${languageField("name", "Name")}
      ${languageHint}
    </div>`;
}

function accountPage() {
  return `
    <form class="card" id="passwordForm">
      <h2>Change your password</h2>
      <label>Current password<input name="old" type="password" required autocomplete="current-password"></label>
      <label>New password (8 letters or more)<input name="password" type="password" required minlength="8" autocomplete="new-password"></label>
      <label>Repeat new password<input name="repeat" type="password" required autocomplete="new-password"></label>
      <p class="error" id="passwordError" role="alert"></p>
      <button class="button main">Change password</button>
    </form>
    <div class="card" id="twoStep"></div>`;
}

/* ---------- Two-step login ---------- */
// With it, a stolen password is not enough: the database also asks for the code from Telegram.
async function showTwoStep() {
  const draw = (html) => {
    if (get("twoStep")) get("twoStep").innerHTML = `<h2>Two-step login</h2>${html}`;
  };
  if (trial) return draw('<p class="hint">This works when data/supabase.js is filled in.</p>');
  draw('<p class="hint">Checking...</p>');
  try {
    const state = await server("twoStep");
    if (!state)
      draw(`<p class="error">The database is not ready for this. Run 2-KEEP-ON-PC/two-step-login.sql in the Supabase SQL Editor, then reload this page.</p>`);
    else if (state.on)
      draw(`
        <p><b>On.</b> To log in you need your password and the code from Telegram.</p>
        ${state.name ? `<p class="hint">The code goes to the Telegram of <b>${safe(state.name)}</b>. To use another Telegram, turn it off and on again.</p>` : ""}
        ${
          !state.group
            ? ""
            : state.topic
              ? '<p class="hint">"Share code" sends the code to your topic in the staff group.</p>'
              : `<p class="hint">"Share code" sends the code to the staff group. To use a topic, write <b class="two-step-word">/verifycode@${safe(state.bot)}</b> inside the topic Verify Code.</p>`
        }
        <div><button class="button danger" data-two-step="off">Turn off</button></div>`);
    else
      draw(`
        <p><b>Off.</b> Turn it on, and nobody can log in with only your password. Our Telegram bot sends you a code for each login.</p>
        <p class="hint">The code goes to your own private chat with the bot, not to the staff group. When another person logs in, you can press <b>Share code</b> in Telegram, and the bot sends the code to the group.</p>
        <div><button class="button main" data-two-step="start">Turn on</button></div>`);
  } catch (problem) {
    draw(`<p class="error">${safe(problem.message)}</p>`);
  }
}

async function startTwoStep() {
  const { bot, word } = await server("twoStepStart");
  const command = `/start ${word}`;
  get("twoStep").innerHTML = `
    <h2>Two-step login</h2>
    <p>1. Open our bot in your own Telegram and press <b>Start</b>.</p>
    <div><a class="button main" target="_blank" rel="noopener" href="https://t.me/${encodeURIComponent(bot)}?start=${encodeURIComponent(word)}">Open Telegram</a></div>
    <p class="hint">No Start button? Send this message to <b>@${safe(bot)}</b>: <b class="two-step-word">${safe(command)}</b></p>
    <div><button class="button" type="button" data-two-step="copy" data-text="${safe(command)}">Copy the message</button></div>
    <p>2. The bot sends you 6 numbers after a few seconds.</p>
    <form id="twoStepForm">
      <label>3. Write the 6 numbers here<input name="code" required inputmode="numeric" autocomplete="one-time-code" maxlength="7"></label>
      <p class="error" id="twoStepError" role="alert"></p>
      <div class="line">
        <button class="button main">Turn on</button>
        <button class="button" type="button" data-two-step="cancel">Cancel</button>
      </div>
    </form>`;
}

async function finishTwoStep(form) {
  const button = form.querySelector(".main");
  button.disabled = true;
  try {
    await server("code", { code: onlyDigits(form.elements.code.value) });
    showMessage("Two-step login is on");
    showTwoStep();
  } catch (problem) {
    get("twoStepError").textContent = problem.message.replace("Get a new code.", "Click Cancel and start again.");
    button.disabled = false;
  }
}

get("page").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-two-step]");
  if (!button) return;
  const step = button.dataset.twoStep;
  if (step === "cancel") return showTwoStep();
  if (step === "copy")
    return navigator.clipboard.writeText(button.dataset.text).then(
      () => showMessage("Copied"),
      () => showMessage("Could not copy. Select the text and copy it.", true),
    );
  if (step === "off" && !(await ask("Turn off two-step login?", "Then your password alone opens the admin.", "Turn off")))
    return;
  button.disabled = true;
  try {
    if (step === "start") return await startTwoStep();
    await server("twoStepOff");
    showMessage("Two-step login is off");
    showTwoStep();
  } catch (problem) {
    showMessage(problem.message, true);
    button.disabled = false;
  }
});

get("page").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (event.target.id === "twoStepForm") return finishTwoStep(event.target);
  const form = Object.fromEntries(new FormData(event.target));
  const error = get("passwordError");
  error.textContent = form.password === form.repeat ? "" : "The two new passwords are not the same.";
  if (error.textContent) return;
  try {
    await server("password", { old: form.old, password: form.password });
    event.target.reset();
    showMessage("Password changed");
  } catch (problem) {
    error.textContent = problem.message;
  }
});

/* ---------- Clicks on all pages ---------- */
document.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const data = button.dataset;
  const index = data.index === "new" ? "new" : Number(data.index);
  if (data.page) openPage(data.page);
  if (data.group) openGroup(button.getAttribute("aria-expanded") === "true" ? "" : data.group);
  if (data.edit) openEditor(data.edit, data.path, index);
  if (data.move) {
    const list = read(data.move);
    const [item] = list.splice(index, 1);
    list.splice(index + Number(data.by), 0, item);
    drawPage();
    changed();
  }
  if (data.delete) {
    const list = read(data.delete);
    const name = english(list[index].name);
    if (!(await ask("Delete this?", `"${name}" will be removed from your website when you save.`, "Delete"))) return;
    list.splice(index, 1);
    drawPage();
    changed();
  }
  if (data.lineAdd) {
    draft[data.lineAdd].push(editing.editor.lines[data.lineAdd]());
    drawEditor();
    get("editPopup").querySelector(`[data-field^="draft.${data.lineAdd}.${draft[data.lineAdd].length - 1}."]`).focus();
  }
  if (data.lineRemove) {
    draft[data.lineRemove].splice(index, 1);
    drawEditor();
  }
  if ("hoursAdd" in data) {
    content.contact.hours.push({ days: empty(), time: empty() });
    drawPage();
    changed();
  }
  if (data.hoursRemove) {
    content.contact.hours.splice(Number(data.hoursRemove), 1);
    drawPage();
    changed();
  }
  if (data.picture) {
    choosePicture((path) => {
      write(data.picture, path);
      if (data.picture.startsWith("draft.")) return drawEditor();
      drawPage();
      changed();
    }, Number(data.pictureSize));
  }
  if ("photosAdd" in data) get("photoFiles").click();
  if (data.photoRemove) {
    content.teamPhotos.splice(Number(data.photoRemove), 1);
    drawPage();
    changed();
  }
  if (data.pictureRemove) {
    write(data.pictureRemove, "");
    drawEditor();
  }
  if (data.style) {
    const on = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", on);
    setStyle(data.style, data.key, on);
  }
  if (data.styleReset) {
    delete content.home.styles[data.styleReset];
    drawPage();
    changed();
  }
  if (data.size) {
    previewWidth = Number(data.size);
    document
      .querySelectorAll("[data-size]")
      .forEach((item) => item.setAttribute("aria-pressed", item === button));
    sizePreview();
  }
  if (data.previewLang) setPreviewLang(data.previewLang);
  if (data.bookingFilter !== undefined) {
    bookingFilter = data.bookingFilter;
    document
      .querySelectorAll("[data-booking-filter]")
      .forEach((item) => item.setAttribute("aria-pressed", item === button));
    loadBookings();
  }
  if (data.bookingPeriod) chooseBookingPeriod(data.bookingPeriod);
  if (data.bookingStep) stepBookingPeriod(Number(data.bookingStep));
  if (data.bookingOpen) setBookingPeriod(data.bookingOpen);
  if (data.bookingConfirm) setBookingStatus(Number(data.bookingConfirm), "confirmed");
  if (data.bookingCancel) setBookingStatus(Number(data.bookingCancel), "cancelled");
  if (data.bookingDone) setBookingStatus(Number(data.bookingDone), "done");
  if (data.bookingDelete) deleteBooking(Number(data.bookingDelete));
  if ("bookingRefresh" in data) loadBookings();
  if ("bookingMore" in data) loadBookings(true);
  if ("bookingExample" in data) addExampleBooking();
});

get("previewButton").onclick = () => {
  get("preview").classList.add("open");
  sizePreview();
};
get("previewClose").onclick = () => get("preview").classList.remove("open");

/* =====================================================
   9. PICTURES
   Uploads are made smaller first, so the website stays fast.
   ===================================================== */
function choosePicture(done, size) {
  const popup = get("picturePopup");
  const people = content.team.flatMap((group) => group.people.map((person) => person.photo));
  const backgrounds = [...content.services, ...content.packageGroups.flatMap((group) => group.packages)].map((item) => item.picture);
  const pictures = [...new Set([...backgrounds, ...people, ...content.teamPhotos, content.home.image, ...WEBSITE_PICTURES])].filter(Boolean);
  popup.innerHTML = `
    <div>
      <h1>Choose a picture</h1>
      <label>Upload from your computer or phone
        <input type="file" id="pictureFile" accept="image/png,image/jpeg,image/webp">
      </label>
      <p class="error" id="pictureError" role="alert"></p>
      <h2>Or use one you already have</h2>
      <div class="gallery">
        ${pictures.map((path, index) => `<button data-use="${index}" aria-label="Use picture ${index + 1}"><img src="${safe(pictureUrl(path))}" alt="" loading="lazy"></button>`).join("")}
      </div>
      <div class="popup-buttons"><button class="button" id="pictureCancel">Cancel</button></div>
    </div>`;
  popup.showModal();
  get("pictureCancel").onclick = () => popup.close();
  popup.querySelectorAll("[data-use]").forEach((button) => {
    button.onclick = () => {
      popup.close();
      done(pictures[button.dataset.use]);
    };
  });
  get("pictureFile").onchange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      checkPicture(bitmap, done, size);
    } catch {
      get("pictureError").textContent = "This file did not open. Please use a JPG, PNG or WebP picture.";
    }
  };
}

function shrinkPicture(bitmap, size) {
  const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Gives the address of the uploaded picture
async function uploadPicture(canvas, size) {
  const make = (type) => new Promise((ready) => canvas.toBlob(ready, type, 0.86));
  let file = await make("image/webp");
  // Some browsers make a very big PNG instead of a WebP
  if (file.type === "image/png" && size === BACKGROUND) file = await make("image/jpeg");
  return (await server("upload", file)).path;
}

function checkPicture(bitmap, done, size) {
  const popup = get("picturePopup");
  const canvas = shrinkPicture(bitmap, size);
  popup.innerHTML = `
    <div>
      <h1>Your picture</h1>
      <div class="big-picture"><img id="pictureShow" alt="Your picture"></div>
      <p class="error" id="pictureError" role="alert"></p>
      <div class="popup-buttons">
        <button class="button" id="pictureCancel">Cancel</button>
        <button class="button main" id="pictureUse">Use this picture</button>
      </div>
    </div>`;
  get("pictureShow").src = canvas.toDataURL("image/png");
  get("pictureCancel").onclick = () => popup.close();
  get("pictureUse").onclick = async () => {
    get("pictureUse").disabled = true;
    get("pictureUse").textContent = "Uploading...";
    try {
      const path = await uploadPicture(canvas, size);
      popup.close();
      done(path);
    } catch (error) {
      if (!popup.open) return showMessage(error.message, true);
      get("pictureError").textContent = error.message;
      get("pictureUse").disabled = false;
      get("pictureUse").textContent = "Use this picture";
    }
  };
}

/* =====================================================
   10. BOOKINGS
   ===================================================== */
const BOOKING_STATUS = { new: "New", confirmed: "Confirmed", done: "Done", cancelled: "Cancelled" };
const SPOKEN = { en: "English", km: "Khmer", zh: "Chinese" };
const AGES = { kid: "Baby & Kids", teen: "Teenager", adult: "Adult", senior: "Senior" }; // the same as in site.js
const GENDERS = { male: "Male", female: "Female" };
// Bookings from before the groups changed keep the years the patient saw
const OLD_YEARS = { kid: "0–12", teen: "13–19", adult: "20–64", senior: "65+" };
// "14:15" is shown as 2:15 PM. The same in site.js
const clockTime = (time) => {
  const [hour, minute] = time.split(":");
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? "AM" : "PM"}`;
};
// Ready reasons when a booking is cancelled. The patient gets the words in their own language
const CANCEL_REASONS = [
  {
    en: "The dentist is not available at this time.",
    km: "ទន្តបណ្ឌិតមិនទំនេរនៅម៉ោងនេះទេ។",
    zh: "牙医在该时间没有空。",
  },
  { en: "This time is fully booked.", km: "ម៉ោងនេះមានអ្នកកក់ពេញហើយ។", zh: "该时段预约已满。" },
  { en: "The clinic is closed on this day.", km: "គ្លីនិកបិទនៅថ្ងៃដែលអ្នកបានកក់។", zh: "诊所当天休息。" },
  { en: "You asked us to cancel.", km: "អ្នកបានស្នើសុំបោះបង់ការកក់។", zh: "应您的要求取消。" },
];
// What staff see about the patient on Telegram. Empty when the database has no bot
const TELEGRAM = {
  yes: "Connected: the patient gets your messages",
  no: "Not connected: please call or write to the patient yourself",
  failed: "The last message did not arrive: please call the patient",
};
let bookings = [];
let moreBookings = false;
let bookingFilter = "";
let bookingSearch = "";
let bookingPeriod = ""; // "" is all time, "2026-12" is a month, "2026-12-31" is a day
let bookingDate = "visit"; // the day of the visit, or "sent": the day the booking was sent
let bookingCounts = { statuses: {}, groups: [] };
let bookingLoad = 0; // only the newest answer is shown

function bookingsPage() {
  const periods = { all: "All time", month: "Month", day: "Day" };
  return `
    <div class="line">
      <div class="choices" role="group" aria-label="Show bookings of">
        ${Object.entries(periods)
          .map(([key, name]) => `<button data-booking-period="${key}">${name}</button>`)
          .join("")}
      </div>
      <div class="line" id="bookingSteps">
        <button class="button" data-booking-step="-1" aria-label="Earlier">&lsaquo;</button>
        <input id="bookingDay" type="date" aria-label="Day">
        <button class="button" data-booking-step="1" aria-label="Later">&rsaquo;</button>
      </div>
      <label class="booking-date">Use
        <select id="bookingDate">
          <option value="visit">Day of the visit</option>
          <option value="sent">Day the booking was sent</option>
        </select>
      </label>
    </div>
    <div class="booking-total">
      <h2 id="bookingTotal" aria-live="polite"></h2>
      <div class="booking-groups" id="bookingGroups"></div>
    </div>
    <div class="line">
      <div class="choices" role="group" aria-label="Show bookings">
        ${Object.entries({ "": "All", ...BOOKING_STATUS })
          .map(
            ([status, name]) =>
              `<button data-booking-filter="${status}" aria-pressed="${status === bookingFilter}">${name} <span></span></button>`,
          )
          .join("")}
      </div>
      <input id="bookingSearch" type="search" value="${safe(bookingSearch)}" placeholder="Name, phone or number like QT01" aria-label="Search bookings">
      <button class="button" data-booking-refresh>Refresh</button>
    </div>
    <div id="bookingList"><p class="hint">Loading bookings...</p></div>`;
}

// The numbers start again at #QT01 each day (Cambodia time), so the day is always next to the number.
// A booking without a number shows its id, for example #1042. The same in site.js
const bookingNumber = ({ id, dayNumber }) => (dayNumber ? `#QT${String(dayNumber).padStart(2, "0")}` : `#${id}`);
const CLINIC_TIME = { timeZone: "Asia/Phnom_Penh" };
const clinicDay = (time) => new Date(time).toLocaleDateString("sv-SE", CLINIC_TIME); // 2026-12-31
const sentDay = (booking) => booking.sentDay || clinicDay(booking.created);
const bookingName = (booking) => `Booking ${bookingNumber(booking)} of ${dayName(sentDay(booking))}`;

// "2026-12-31" is Thu, 31 Dec 2026 and "2026-12" is December 2026
function dayName(day, options = { day: "numeric", month: "short", year: "numeric" }) {
  if (day.length === 7) [day, options] = [`${day}-01`, { month: "long", year: "numeric" }];
  return new Date(`${day}T00:00`).toLocaleDateString("en-GB", options);
}
const WEEKDAY = { weekday: "short", day: "numeric", month: "short", year: "numeric" };

function setBookingPeriod(period) {
  bookingPeriod = period;
  loadBookings();
}

function chooseBookingPeriod(kind) {
  const today = clinicDay(Date.now());
  const month = bookingPeriod.slice(0, 7) || today.slice(0, 7);
  const day = today.startsWith(month) ? today : `${month}-01`;
  setBookingPeriod({ all: "", month, day: bookingPeriod.length === 10 ? bookingPeriod : day }[kind]);
}

function stepBookingPeriod(step) {
  const [year, month, day] = bookingPeriod.split("-").map(Number);
  const next = day ? Date.UTC(year, month - 1, day + step) : Date.UTC(year, month - 1 + step, 1);
  setBookingPeriod(new Date(next).toISOString().slice(0, bookingPeriod.length));
}

// The buttons and counts above the list
function showBookingPeriod() {
  const kind = { 0: "all", 7: "month", 10: "day" }[bookingPeriod.length];
  document
    .querySelectorAll("[data-booking-period]")
    .forEach((button) => button.setAttribute("aria-pressed", button.dataset.bookingPeriod === kind));
  get("bookingSteps").hidden = kind === "all";
  get("bookingDay").hidden = kind !== "day";
  if (kind === "day" && get("bookingDay").value !== bookingPeriod) get("bookingDay").value = bookingPeriod;
  get("bookingDate").value = bookingDate;

  const { statuses, groups } = bookingCounts;
  const all = Object.values(statuses).reduce((sum, count) => sum + count, 0);
  document.querySelectorAll("[data-booking-filter]").forEach((button) => {
    const status = button.dataset.bookingFilter;
    button.querySelector("span").textContent = status ? statuses[status] || 0 : all;
  });
  const total = bookingFilter ? statuses[bookingFilter] || 0 : all;
  const title = kind === "all" ? "All time" : dayName(bookingPeriod, kind === "day" ? WEEKDAY : undefined);
  get("bookingTotal").textContent = `${title}: ${total} ${total === 1 ? "booking" : "bookings"}`;
  get("bookingGroups").innerHTML =
    kind === "day"
      ? ""
      : (kind === "all" ? [...groups].reverse() : groups)
          .map(({ day, count }) => {
            const name = kind === "all" ? dayName(day) : dayName(day, { weekday: "short", day: "numeric" });
            return `<button data-booking-open="${day}">${name} <b>${count}</b></button>`;
          })
          .join("");
}

async function loadBookings(more = false) {
  const load = ++bookingLoad;
  const [year, month] = bookingPeriod.split("-").map(Number);
  const wholeMonth = bookingPeriod.length === 7;
  const lastDay = wholeMonth && new Date(Date.UTC(year, month, 0)).getUTCDate();
  try {
    const answer = await server("bookings", {
      status: bookingFilter,
      search: bookingSearch.trim(),
      before: more ? bookings.at(-1).id : 0,
      date: bookingDate,
      from: wholeMonth ? `${bookingPeriod}-01` : bookingPeriod || null,
      to: wholeMonth ? `${bookingPeriod}-${lastDay}` : bookingPeriod || null,
    });
    if (load !== bookingLoad || get("adminPage").hidden) return;
    bookings = more ? [...bookings, ...answer.bookings] : answer.bookings;
    moreBookings = answer.more;
    bookingCounts = answer;
    showBadge(answer.newBookings);
    showBookings();
  } catch (problem) {
    if (load === bookingLoad && page === "bookings" && get("bookingList"))
      get("bookingList").innerHTML =
        `<div class="card"><h2>Bookings could not be opened</h2><p>${safe(problem.message)}</p></div>`;
  }
}

function showBookings() {
  if (page !== "bookings") return;
  const open = [...document.querySelectorAll(".order[open]")].map((item) => item.dataset.booking);
  const nothing =
    bookingFilter || bookingSearch.trim() || bookingPeriod
      ? "<h2>No bookings found</h2><p>Try another day or word, or choose All time and All.</p>"
      : `<h2>No bookings yet</h2><p>When a visitor sends the Book Appointment form, it shows here.</p>
         ${trial ? '<div><button class="button" data-booking-example>Add an example booking</button></div>' : ""}`;
  let lastDay;
  // A month has a title above each day
  const dayTitle = (booking) => {
    const day = bookingDate === "sent" ? sentDay(booking) : booking.day;
    if (bookingPeriod.length !== 7 || day === lastDay) return "";
    lastDay = day;
    return `<h3>${dayName(day, WEEKDAY)}</h3>`;
  };
  showBookingPeriod();
  get("bookingList").innerHTML = bookings.length
    ? bookings.map((booking) => dayTitle(booking) + bookingHtml(booking, open.includes(String(booking.id)))).join("") +
      (moreBookings ? '<button class="button" data-booking-more>Show more bookings</button>' : "")
    : `<div class="card">${nothing}</div>`;
}

// Khmer numbers become 0 to 9, so the phone link works
const callNumber = (phone) =>
  phone.replace(/[០-៩]/g, (digit) => "០១២៣៤៥៦៧៨៩".indexOf(digit)).replace(/[^\d+]/g, "");

function bookingHtml(booking, open) {
  const sent = new Date(booking.created).toLocaleString("en-GB", { ...CLINIC_TIME, dateStyle: "medium", timeStyle: "short" });
  const day = dayName(booking.day, WEEKDAY);
  const age = AGES[booking.age] && safe(`${AGES[booking.age]} (${booking.ageYears || OLD_YEARS[booking.age]})`); // older bookings have no age
  const gender = GENDERS[booking.gender]; // older bookings have no gender
  const status = Object.entries(BOOKING_STATUS)
    .map(([key, name]) => `<option value="${key}" ${key === booking.status ? "selected" : ""}>${name}</option>`)
    .join("");
  return `
    <details class="order" data-booking="${booking.id}" ${open ? "open" : ""}>
      <summary>
        <b class="order-number">${bookingNumber(booking)}<small>Sent ${dayName(sentDay(booking))}</small></b>
        <span class="order-name">${safe(booking.name)}<small>${age ? `${age} · ` : ""}${gender ? `${gender} · ` : ""}${safe(booking.service)}${booking.branch ? ` · ${safe(booking.branch)}` : ""}${booking.telegram === "yes" ? " · Telegram ✓" : ""}</small></span>
        <b class="visit"><small>Visit</small>${safe(day)}, ${safe(clockTime(booking.time))}</b>
        <span class="order-status ${booking.status}">${BOOKING_STATUS[booking.status]}</span>
      </summary>
      <div class="order-details">
        <dl>
          <dt>Phone</dt><dd><a href="tel:${callNumber(booking.phone)}">${safe(booking.phone)}</a></dd>
          ${age ? `<dt>Age</dt><dd>${age}</dd>` : ""}
          ${gender ? `<dt>Gender</dt><dd>${gender}</dd>` : ""}
          <dt>For</dt><dd>${safe(booking.service)}</dd>
          ${booking.branch ? `<dt>Branch</dt><dd>${safe(booking.branch)}</dd>` : ""}
          <dt>Visit</dt><dd>${safe(day)}, ${safe(clockTime(booking.time))}</dd>
          ${booking.note ? `<dt>Note</dt><dd>${safe(booking.note)}</dd>` : ""}
          ${booking.status === "cancelled" && booking.cancelReason ? `<dt>Reason</dt><dd>${safe(booking.cancelReason)}</dd>` : ""}
          ${TELEGRAM[booking.telegram] ? `<dt>Telegram</dt><dd>${TELEGRAM[booking.telegram]}</dd>` : ""}
          <dt>Language</dt><dd>${SPOKEN[booking.language] || ""}</dd>
          <dt>Sent</dt><dd>${sent}</dd>
        </dl>
        <div class="line">
          <label>Status <select data-booking-status="${booking.id}">${status}</select></label>
          ${booking.status === "new" ? `<button class="button main" data-booking-confirm="${booking.id}">Confirm</button>` : ""}
          ${["new", "confirmed"].includes(booking.status) ? `<button class="button" data-booking-cancel="${booking.id}">Cancel booking</button>` : ""}
          ${["done", "cancelled", "new"].includes(booking.status) ? "" : `<button class="button main" data-booking-done="${booking.id}">Mark as done</button>`}
          <button class="button danger" data-booking-delete="${booking.id}">Delete booking</button>
        </div>
      </div>
    </details>`;
}

let searchTimer;
get("page").addEventListener("input", (event) => {
  if (event.target.id !== "bookingSearch") return;
  bookingSearch = event.target.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadBookings, 400);
});

get("page").addEventListener("change", (event) => {
  const id = Number(event.target.dataset.bookingStatus);
  if (id) setBookingStatus(id, event.target.value);
  if (event.target.id === "bookingDate") {
    bookingDate = event.target.value;
    loadBookings();
  }
  // A year that is not finished yet starts with 0
  if (event.target.id === "bookingDay" && /^[1-9]/.test(event.target.value)) setBookingPeriod(event.target.value);
});

// Asks for the reason of a cancelled booking. Gives null when the staff changes their mind
function askReason(booking) {
  const popup = get("questionPopup");
  const told =
    booking.telegram === "yes"
      ? "The patient gets this reason on Telegram."
      : "This patient is not connected on Telegram. Please call or write to them yourself.";
  popup.innerHTML = `
    <form method="dialog">
      <h2>Cancel ${safe(bookingName(booking).replace("B", "b"))}?</h2>
      <p>${told} Their language is ${SPOKEN[booking.language] || "English"}.</p>
      <div class="reasons">${CANCEL_REASONS.map((reason, index) => `<button type="button" data-reason="${index}">${safe(reason.en)}</button>`).join("")}</div>
      <label>Reason <textarea id="cancelReason" required maxlength="300" rows="3" placeholder="Choose above or write the reason"></textarea></label>
      <div class="popup-buttons">
        <button class="button" value="no" formnovalidate>Back</button>
        <button class="button main" value="yes">Cancel booking</button>
      </div>
    </form>`;
  const field = get("cancelReason");
  field.oninput = () => field.setCustomValidity(field.value.trim() ? "" : "Please write the reason.");
  popup.querySelector(".reasons").onclick = (event) => {
    const reason = CANCEL_REASONS[event.target.dataset.reason];
    if (!reason) return;
    field.value = reason[booking.language] || reason.en;
    field.oninput();
  };
  popup.returnValue = "";
  popup.showModal();
  return new Promise((done) => {
    popup.onclose = () => done(popup.returnValue === "yes" ? field.value.trim() : null);
  });
}

// The link that opens the way to a branch in Google Maps. The same in site.js
function mapLink(branch) {
  const link = "https://www.google.com/maps/dir/?api=1&destination=";
  const [, first, second] = branch.map.match(/!1s0x([0-9a-f]+)(?:%3A|:)0x([0-9a-f]+)/i) || [];
  const clinic = english(JSON.parse(saved).name);
  if (!first || /^0+$/.test(first)) return link + encodeURIComponent(english(branch.address) || clinic);
  const bytes = (hex) => hex.padStart(16, "0").match(/../g).reverse().map((pair) => String.fromCharCode(parseInt(pair, 16))).join("");
  const id = btoa(`\x0a\x12\x09${bytes(first)}\x11${bytes(second)}`).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${link}${encodeURIComponent(clinic)}&destination_place_id=${id}`;
}

// What the patient gets on Telegram about the branch, as it is on the website now
function branchDetails(booking) {
  const { branches, contact } = JSON.parse(saved);
  const branch = booking?.branch && branches.find((item) => english(item.name) === booking.branch);
  if (!branch) return undefined;
  return {
    phone: branch.phone || contact.phone || "",
    address: branch.address[booking.language] || english(branch.address),
    map: mapLink(branch),
  };
}

async function setBookingStatus(id, status) {
  const chosen = bookings.find((item) => item.id === id);
  let reason;
  if (status === "cancelled" && chosen) {
    reason = await askReason(chosen);
    if (reason === null) return showBookings();
  }
  try {
    const answer = await server("bookingStatus", { id, status, reason, details: status === "confirmed" ? branchDetails(chosen) : undefined });
    const booking = bookings.find((item) => item.id === id);
    const { statuses } = bookingCounts;
    if (booking) {
      statuses[booking.status]--;
      statuses[status] = (statuses[status] || 0) + 1;
      booking.status = status;
      if (reason) booking.cancelReason = reason;
    }
    showBadge(answer.newBookings);
    const told = booking?.telegram === "yes" && ["confirmed", "cancelled"].includes(status);
    const news = told ? ". The patient gets a message on Telegram" : "";
    showMessage(`${booking ? bookingName(booking) : "Booking"}: ${BOOKING_STATUS[status]}${news}`);
  } catch (problem) {
    showMessage(problem.message, true);
  }
  showBookings();
}

async function deleteBooking(id) {
  const warning = "The booking and the patient's details are removed forever. This cannot be undone.";
  const name = bookingName(bookings.find((booking) => booking.id === id));
  if (!(await ask(`Delete ${name.replace("B", "b")}?`, warning, "Delete"))) return;
  try {
    const answer = await server("bookingDelete", { id });
    showBadge(answer.newBookings);
    showMessage(`${name} deleted`);
    loadBookings();
  } catch (problem) {
    showMessage(problem.message, true);
  }
}

// Trial mode only
function addExampleBooking() {
  trialServer.write([
    {
      id: 1001,
      dayNumber: 1,
      sentDay: clinicDay(Date.now()),
      created: new Date().toISOString(),
      status: "new",
      name: "Example Patient",
      phone: "000 000 000",
      service: english(content.services[0]?.name || text("I am not sure")),
      day: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      time: "09:00",
      note: "This is only an example.",
      language: "en",
      branch: english(content.branches[0]?.name || empty()),
      age: "adult",
      ageYears: "18–49",
      gender: "female",
    },
  ]);
  loadBookings();
}

/* ---------- The number of new bookings in the menu ---------- */
let newBookings = 0;
function showBadge(count) {
  newBookings = count;
  get("bookingBadge").textContent = count;
  get("bookingBadge").hidden = !count;
}

async function checkNewBookings() {
  if (get("adminPage").hidden || document.hidden) return;
  try {
    const before = newBookings;
    const answer = await server("bookingCount");
    showBadge(answer.newBookings);
    if (answer.newBookings > before) {
      showMessage("You have a new booking");
      if (page === "bookings") loadBookings();
    }
  } catch {} // the Bookings page shows the problem
}
setInterval(checkNewBookings, 120000);

start();
