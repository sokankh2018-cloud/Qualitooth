/* How the website works. To change words, prices or doctors, use the admin page
   (admin/index.html). Without a database, the words come from data/content.js.
   Each page says which one it is with <body data-page="...">. */
const PAGE_TITLE = document.title;
const CLINIC_NAME = window.SITE.name;

// Remembers small things in this browser, when the browser allows it
const memory = {
  get(store, key) { try { return store().getItem(key); } catch { return null; } },
  set(store, key, value) { try { store().setItem(key, value); return true; } catch { return false; } },
};
const local = () => localStorage;
const tab = () => sessionStorage;

let drawing; // the listeners of the page that is shown now

/* ---------- The two flags behind the tooth ----------
   Real 3D cloth (WebGL): "cloth" gives the place of every point of the flag at this
   moment, and the light on it shows the folds. The pictures are images/flag-....svg */
const flagPictures = Object.fromEntries(
  ["cambodia", "germany"].map((country) => [country, Object.assign(new Image(), { src: `images/flag-${country}.svg` })]),
);

// The shape of the cloth. at.x goes from the tooth (0) to the loose end (1), at.y from the bottom (0) to the top (1)
const CLOTH = `
  precision highp float;
  uniform float time;
  // A wave with narrow tops, like folds in silk
  float sharp(float place) { return 1.7 * exp(1.3 * (sin(place) - 1.0)) - 0.85; }
  vec3 cloth(vec2 at) {
    float u = at.x, v = at.y;
    float loose = 0.35 + 0.65 * smoothstep(0.0, 0.9, u);
    float bend = 0.9 * sin(v * 3.1 + u * 2.0 - time * 0.5) + 0.35 * sin(v * 7.3 - time * 0.8);
    float wave = 0.042 * sin(u * 7.0 + v * 1.6 + bend * 0.5 - time * 2.1);
    float fold = 0.022 * sharp(u * 12.0 - v * 7.0 + bend * 1.3 - time * 2.7 + 1.0);
    float crease = 0.0075 * sharp(u * 17.0 - v * 19.0 + bend * 2.6 - time * 3.0) * (0.6 + 0.4 * sin(u * 5.0 + v * 4.0 - time));
    float fine = 0.0028 * sin(u * 30.0 + v * 26.0 + bend * 3.0 - time * 3.4);
    float z = loose * (wave + fold + crease + fine);
    float end = u * u * u * u;
    float start = pow(1.0 - u, 6.0);
    float x = u + end * (0.030 * sin(v * 5.6 - time * 1.7 + 0.6) + 0.017 * sin(v * 13.0 + time * 1.3) + 0.007 * sin(v * 27.0 - time * 2.0))
                + start * 0.012 * sin(v * 9.0 + time);
    float y = (v - 0.5) / 1.5 + 0.55 * z + loose * 0.018 * sin(u * 5.0 - time * 1.5)
                + end * 0.022 * sin(v * 6.0 + time * 1.6);
    return vec3(x, y, z);
  }`;
const CLOTH_PLACE = `${CLOTH}
  attribute vec2 spot;
  uniform vec2 shape; // 1 or -1: the side of the tooth. The width of the canvas divided by its height
  varying vec2 at;
  void main() {
    at = spot;
    vec3 place = cloth(spot);
    gl_Position = vec4(shape.x * (place.x * 1.76 - 0.96), place.y * 1.76 * shape.y, 0.0, 1.0);
  }`;
const CLOTH_COLOUR = `${CLOTH}
  uniform vec2 shape;
  uniform sampler2D picture;
  varying vec2 at;
  void main() {
    vec3 here = cloth(at);
    vec3 along = cloth(at + vec2(0.004, 0.0)) - here;
    vec3 up = cloth(at + vec2(0.0, 0.004)) - here;
    vec3 face = normalize(cross(along, up));
    face.x *= shape.x;
    float light = dot(face, normalize(vec3(-0.45, 0.65, 0.8)));
    float shine = pow(max(dot(face, normalize(vec3(-0.35, 0.45, 0.95))), 0.0), 18.0);
    vec3 colour = texture2D(picture, vec2(shape.x > 0.0 ? at.x : 1.0 - at.x, 1.0 - at.y)).rgb;
    colour = (colour * 0.94 + 0.035) * (0.4 + 0.62 * smoothstep(0.1, 0.98, light)) + 0.10 * shine;
    gl_FragColor = vec4(colour, 1.0);
  }`;

function waveFlags(canvases, signal) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true;
  let frame;

  const flags = canvases.map((canvas) => {
    const picture = flagPictures[canvas.dataset.flag];
    const side = canvas.matches(".flag-left") ? -1 : 1;
    const gl = canvas.getContext("webgl", { antialias: true });
    let points = 0;
    let set;

    const build = () => {
      points = 0;
      if (!gl || !picture.naturalWidth || gl.isContextLost()) return;
      const program = gl.createProgram();
      [[gl.VERTEX_SHADER, CLOTH_PLACE], [gl.FRAGMENT_SHADER, CLOTH_COLOUR]].forEach(([kind, code]) => {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, code);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      });
      gl.linkProgram(program);
      gl.useProgram(program);
      set = Object.fromEntries(["time", "shape"].map((name) => [name, gl.getUniformLocation(program, name)]));

      // A net of 90 x 60 small squares, each made of two triangles
      const net = [];
      for (let x = 0; x < 90; x++)
        for (let y = 0; y < 60; y++)
          [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]].forEach(([a, b]) => net.push((x + a) / 90, (y + b) / 60));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(net), gl.STATIC_DRAW);
      const spot = gl.getAttribLocation(program, "spot");
      gl.enableVertexAttribArray(spot);
      gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);

      const flat = Object.assign(document.createElement("canvas"), { width: 2048, height: 1024 });
      flat.getContext("2d").drawImage(picture, 0, 0, flat.width, flat.height);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, flat);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      points = net.length / 2;
    };

    const size = () => {
      const sharp = Math.min(2, devicePixelRatio);
      canvas.width = Math.round(canvas.clientWidth * sharp);
      canvas.height = Math.round(canvas.clientHeight * sharp);
      if (gl || !picture.naturalWidth) return;
      // A browser without 3D shows the flag flat
      const { width, height } = canvas;
      canvas.getContext("2d").drawImage(picture, width * 0.06, height * 0.1, width * 0.88, height * 0.8);
    };

    const draw = (seconds) => {
      if (!points) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(set.shape, side, canvas.width / canvas.height);
      gl.uniform1f(set.time, seconds + (side > 0 ? 7 : 0)); // the two flags do not move the same
      gl.drawArrays(gl.TRIANGLES, 0, points);
    };

    const start = () => {
      build();
      size();
      restart();
    };
    picture.addEventListener("load", start, { signal });
    canvas.addEventListener("webglcontextlost", (event) => event.preventDefault(), { signal });
    canvas.addEventListener("webglcontextrestored", start, { signal });
    signal.addEventListener("abort", () => gl?.getExtension("WEBGL_lose_context")?.loseContext());
    build();
    size();
    return { size, draw };
  });

  const run = (time) => {
    flags.forEach((flag) => flag.draw(still.matches ? 2 : time / 1000));
    frame = visible && !still.matches && !signal.aborted ? requestAnimationFrame(run) : 0;
  };
  function restart() {
    cancelAnimationFrame(frame);
    if (!signal.aborted) run(performance.now());
  }
  restart();
  still.addEventListener("change", restart, { signal });
  addEventListener("resize", () => {
    flags.forEach((flag) => flag.size());
    restart();
  }, { signal });
  // The flags rest while the visitor reads the rest of the page
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    restart();
  });
  watcher.observe(canvases[0]);
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    watcher.disconnect();
  });
}

/* ---------- The red cape of the tooth in the help banner ----------
   The picture of the cape is drawn in small upright strips. A strip further from the body
   moves more up and down, and it is darker or lighter on the slope of a fold. */
function waveCape(canvas, signal) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const pen = canvas.getContext("2d");
  const cape = new Image();
  const STRIP = 2;
  const [left, top] = [15, 45]; // empty space around the cape, for the wave
  let visible = false;
  let frame = 0;

  const draw = (seconds) => {
    if (!cape.naturalWidth) return;
    const { width, height } = cape;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    const wave = (x) => {
      const away = Math.max(0, (x - 0.36 * width) / (0.64 * width)); // 0 at the body, 1 at the end of the cape
      return 4 * Math.sin(x / 26 - seconds * 2.4) * (1 - away) + 34 * away ** 1.4 * Math.sin(away * 6.5 - seconds * 3.1);
    };
    for (let x = 0; x < width; x += STRIP) {
      const move = wave(x);
      // Behind the arm the top stays in place, and only the lower side moves
      const loose = Math.min(1, Math.max(0, (x / width - 0.6) / 0.14));
      const lift = move * loose;
      const place = left + x;
      pen.globalCompositeOperation = "source-over";
      pen.drawImage(cape, x, 0, STRIP, height, place, top + lift, STRIP, height + move - lift);
      const slope = (wave(x + 4) - wave(x - 4)) / 8;
      pen.globalCompositeOperation = "source-atop";
      pen.fillStyle = slope > 0 ? `rgb(60 0 12 / ${Math.min(0.4, slope * 0.7)})` : `rgb(255 170 160 / ${Math.min(0.28, -slope * 0.5)})`;
      pen.fillRect(place, 0, STRIP, canvas.height);
    }
  };
  const run = (time) => {
    draw(still.matches ? 0 : time / 1000);
    frame = visible && !still.matches && !signal.aborted ? requestAnimationFrame(run) : 0;
  };
  const restart = () => {
    cancelAnimationFrame(frame);
    if (!signal.aborted) run(performance.now());
  };
  cape.addEventListener("load", restart, { signal });
  cape.src = "images/help-cape.webp";
  still.addEventListener("change", restart, { signal });
  // The cape rests while the banner is not on the screen
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    restart();
  });
  watcher.observe(canvas);
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    watcher.disconnect();
  });
}

/* Makes the whole page. "preview" is only used inside the admin page. */
function drawSite(content, preview) {
  drawing?.abort();
  drawing = new AbortController();
  const { signal } = drawing;
  const { name, contact, home, services, texts } = content;
  // An empty group is not shown
  const packageGroups = content.packageGroups.filter((group) => group.packages.length);
  const team = content.team.filter((group) => group.people.length);
  const teamPhotos = (content.teamPhotos || []).filter(Boolean).slice(0, 8);
  const page = document.body.dataset.page;

  /* ---------- Small helpers ---------- */
  // Makes text safe to put inside the page
  const safe = (text) => String(text).replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);
  const list = (items, draw) => items.map(draw).join("");

  /* ---------- Languages ----------
     A text from the admin page has all languages: { en: "", km: "", zh: "" }.
     A text from data/content.js is only English: its Khmer and Chinese words are
     in data/translations.js. The visitor's choice is kept for the next page. */
  const languages = {
    km: { label: "ខ្មែរ", short: "ខ្មែរ", html: "km", map: "km" },
    en: { label: "English", short: "EN", html: "en", map: "en" },
    zh: { label: "中文", short: "中文", html: "zh-Hans", map: "zh-CN" },
  };
  // The full name on a computer, the short name on a phone (see style.css)
  const languageName = ({ label, short }) => `<span class="full-name">${label}</span><span class="short-name">${short}</span>`;
  const address = new URL(location.href);
  const asked = [preview?.lang, address.searchParams.get("lang"), memory.get(local, "language")];
  const lang = asked.find((code) => Object.hasOwn(languages, code || "")) || "en";
  const remembered = preview ? true : memory.set(local, "language", lang);

  // en: the English words, or another language when there is no English
  const en = (text) => (text && typeof text === "object" ? text.en || text.km || text.zh || "" : text || "");
  // t: the words in the visitor's language. say: the same, safe to put inside the page
  const t = (any, fill = {}) => {
    const english = en(any);
    const text = any?.[lang] || window.translate(english)[lang] || english;
    return text.replace(/\{(\w+)\}/g, (all, key) => fill[key] ?? all);
  };
  const say = (english, fill) => safe(t(english, fill));
  // A title: the same words, but in Khmer without the full stop at the end
  const sayTitle = (english) => say(english).replace(/\s*។\s*$/, "");
  const gap = lang === "zh" ? "" : " "; // Chinese has no space between sentences
  // A longer text: an empty line in it starts a new paragraph. It goes inside a <p>
  const paragraphs = (text, fill) => say(text, fill).trim().split(/\n\s*\n/).join("</p><p>").replaceAll("\n", "<br>");
  const fullStop = { en: ".", km: "។", zh: "。" }[lang];
  const clinic = t(name);
  const priceWords = (price) => {
    const from = price.match(/^from (.+)$/i);
    const range = price.match(/^(.+) to (.+)$/i);
    if (from) return say("From {price}", { price: from[1] });
    if (range) return say("{low} to {high}", { low: range[1], high: range[2] });
    return say(price);
  };

  document.documentElement.lang = languages[lang].html;
  document.title = PAGE_TITLE.split(" | ").map((part) => (part === CLINIC_NAME ? clinic : t(part))).join(" | ");
  const digits = (text) => text.replace(/[^\d+]/g, "");
  // Only the name, also when the whole link was written
  const username = (text) => text.trim().replace(/^(https?:\/\/)?(www\.)?(m\.me|t\.me|facebook\.com)\//i, "").replace(/^@/, "");
  const webLink = (text) => (/^https?:\/\//i.test(text) ? text : `https://${text}`);
  const allPackages = packageGroups.flatMap((group) => group.packages);

  const serviceLink = (service) => `services.html#${service.id}`;
  // The icon of a service: in the menu on hover, in the booking list always. Kid Patient has a rainbow in style.css
  const hoverIcon = ({ id }) =>
    SERVICE_ICONS[id] && id !== "kid-patient"
      ? `<svg class="service-icon" viewBox="-48 0 96 48" aria-hidden="true"><path class="stars" d="M-17 7q0 7 7 7q-7 0-7 7q0-7-7-7q7 0 7-7ZM-30 25q0 5 5 5q-5 0-5 5q0-5-5-5q5 0 5-5ZM-10 33q0 4 4 4q-4 0-4 4q0-4-4-4q4 0 4-4Z"/>${SERVICE_ICONS[id]}</svg>`
      : "";
  const packageLink = (item) => `packages.html#${item.id}`;
  // The heading already says "Our Packages", so "Single Package" is just "Single" in the menu and on the card
  const shortName = (item) => t(item.name).replace(/ Package$|^កញ្ចប់|套餐/, "").trim() || t(item.name);
  const teamLink = (group) => `about.html#${group.id}`;
  const bookLink = (choice) => `booking.html?for=${encodeURIComponent(choice)}`;

  const chevron = `<svg class="chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4"/></svg>`;
  const priceHtml = (price) => (price ? `<b>${priceWords(price)}</b>` : `<span class="ask">${say("Ask us")}</span>`);

  /* ---------- Menu bar ---------- */
  const current = (...pages) => (pages.includes(page) ? "current" : "");
  const here = (...pages) => (pages.includes(page) ? 'aria-current="page"' : "");

  const header = `
    <a class="skip" href="#main">${say("Skip to content")}</a>
    <header class="bar">
      <a class="logo" href="index.html"><img src="images/Logo/L1.png" width="619" height="209" alt="${say("{name}, home", { name: clinic })}"></a>
      <button class="menu-button" aria-expanded="false" aria-controls="menu" aria-label="${say("Menu")}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="l1" d="M4 8h16"/><path class="l2" d="M4 16h16"/></svg>
      </button>
      <nav id="menu" aria-label="${say("Main")}">
        <div class="item has-drop ${current("services", "packages")}">
          <button class="top" aria-expanded="false" aria-controls="drop-care">${say("Dental Care")} ${chevron}</button>
          <div class="drop drop-wide" id="drop-care">
            <div>
              <a class="drop-title" href="services.html" ${here("services")}>${say("Our Service & Price List")}</a>
              ${list(services, (service) => `<a href="${serviceLink(service)}">${say(service.name)}${hoverIcon(service)}</a>`)}
            </div>
            <div>
              <a class="drop-title" href="packages.html" ${here("packages")}>${say("Our Packages")}</a>
              <div class="drop-columns">
                ${list(allPackages, (item) => `<a href="${packageLink(item)}">${safe(shortName(item))}</a>`)}
              </div>
            </div>
          </div>
        </div>
        <div class="item has-drop ${current("about")}">
          <button class="top" aria-expanded="false" aria-controls="drop-about">${say("About Us")} ${chevron}</button>
          <div class="drop" id="drop-about">
            ${list(team, (group) => `<a href="${teamLink(group)}">${say(group.name)}</a>`)}
            ${teamPhotos.length ? `<a href="about.html#team-photos">${say(texts.photosTitle)}</a>` : ""}
          </div>
        </div>
        <div class="item ${current("contact")}"><a class="top" href="contact.html" ${here("contact")}>${say("Contact Us")}</a></div>
        <div class="item ${current("maps")}"><a class="top" href="maps.html" ${here("maps")}>${say("Maps")}</a></div>
        <a class="button book" href="booking.html" ${here("booking")}>${say("Book Appointment")}</a>
      </nav>
      <div class="item has-drop lang">
        <button class="top" aria-expanded="false" aria-controls="drop-lang" aria-label="${say("Language")}: ${languages[lang].label}">
          <svg class="globe" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg>
          <span lang="${languages[lang].html}">${languageName(languages[lang])}</span> ${chevron}
        </button>
        <div class="drop" id="drop-lang">
          ${list(Object.entries(languages), ([code, language]) => `<button data-lang="${code}" lang="${language.html}" aria-label="${language.label}" ${code === lang ? 'aria-current="true"' : ""}>${languageName(language)}</button>`)}
        </div>
      </div>
    </header>`;

  /* ---------- Contact details, used on several pages ---------- */
  const channels = [
    contact.phone && { label: "Phone", text: contact.phone, link: `tel:${digits(contact.phone)}` },
    contact.whatsapp && { label: "WhatsApp", text: `+${digits(contact.whatsapp).replace("+", "")}`, link: `https://wa.me/${digits(contact.whatsapp).replace("+", "")}` },
    contact.telegram && { label: "Telegram", text: `@${username(contact.telegram)}`, link: `https://t.me/${encodeURIComponent(username(contact.telegram))}` },
    contact.email && { label: "Email", text: contact.email, link: `mailto:${contact.email}` },
    contact.facebook && { label: "Facebook", text: t("Open our page"), link: webLink(contact.facebook) },
  ].filter(Boolean);
  const soon = `<span class="soon">${say("Coming soon")}</span>`;

  const branches = content.branches || [];
  // More details from the admin page. An empty one is not shown
  const detail = (label, html) => `<div><dt>${say(label)}</dt><dd>${html}</dd></div>`;
  const details = [
    ...channels.map((c) => detail(c.label, `<a href="${safe(c.link)}">${safe(c.text)}</a>`)),
    contact.hours.length && detail("Opening hours", list(contact.hours, (row) => `<span class="hours"><span>${say(row.days)}</span><span>${say(row.time)}</span></span>`)),
    en(contact.address) && detail("Address", say(contact.address)),
  ].filter(Boolean).join("");
  const detailsHtml = details && `<dl class="details">${details}</dl>`;

  const place = contact.map || en(contact.address);
  const noMap = `<div class="map map-empty"><img src="images/Logo/tooth.svg" alt=""><p>${say("Our map is coming soon.")}</p></div>`;
  const mapHtml = place
    ? `<iframe class="map" title="${say("Map to {name}", { name: clinic })}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(place)}&hl=${languages[lang].map}&output=embed"></iframe>`
    : noMap;

  /* ---------- Parts of pages ---------- */
  const top = (title, text, more = "") => `
    <section class="page-top"><div class="wrap">
      <h1>${title}</h1>${text ? `<p>${text}</p>` : ""}${more}
    </div></section>`;

  // A long position goes to a new line after "&", so "Oral Surgeon" stays together
  const positionHtml = (position) =>
    list(t(position).match(/.+?(?:[&,、]\s*|\s(?=និង)|$)/g) || [], (part) => `<span>${safe(part.trimEnd())}</span>${/\s$/.test(part) ? " " : ""}`);

  const personHtml = (person) => `
    <li class="person">
      <span class="photo">${
        person.photo ? `<img src="${safe(person.photo)}" alt="" loading="lazy">` : `<img class="no-photo" src="images/Logo/tooth.svg" alt="">`
      }</span>
      <b>${say(person.name)}</b>
      <span class="position">${positionHtml(person.position)}</span>
    </li>`;

  const bookingStrip = `
    <section class="wrap"><div class="strip">
      <div><h2>${say(texts.readyTitle)}</h2><p>${say(texts.readyText)}</p></div>
      <a class="button light" href="booking.html">${say("Book Appointment")}</a>
    </div></section>`;

  /* ---------- Page parts ----------
     Each part is written once here. It is shown on its own page and on the
     long home page. "h" is the size of the heading: h2, h3, h4... */
  const intros = {
    services: [say("Our Service & Price List"), say(texts.services)],
    packages: [say("Our Packages"), say(texts.packages)],
    about: [say("About Us"), paragraphs(texts.about, { name: clinic })],
    maps: [say("Maps")],
    booking: [say("Book Appointment"), say(texts.booking)],
  };

  /* ---------- Services: the wheel ----------
     The cards stand on a round plate that never ends (see serviceWheel below).
     "See more" opens the price list of a service. */
  const serviceIcon = ({ id }) =>
    SERVICE_ICONS[id]
      ? `<svg class="service-icon" viewBox="0 0 48 48" aria-hidden="true">${SERVICE_ICONS[id]}</svg>`
      : `<img src="images/Logo/tooth.svg" alt="">`;
  // Khmer and English together, like on the clinic's price list. On the Chinese page: Chinese and English
  const twoNames = (text) => {
    const code = lang === "zh" ? "zh" : "km";
    const own = text?.[code] || window.translate(en(text))[code];
    const english = `<span lang="en">${safe(en(text))}</span>`;
    return own && own !== en(text) ? `<b lang="${languages[code].html}">${safe(own)}</b> <i>/</i> ${english}` : `<b>${english}</b>`;
  };
  const servicesHtml = (h) => `
        <section class="service-wheel" aria-label="${say("Services")}">
          <div class="wheel-tabs">${list(services, (service) => `<button type="button" data-service="${service.id}">${serviceIcon(service)}${say(service.name)}</button>`)}</div>
          <ul class="wheel-cards">${list(services, (service) => `
            <li class="service" id="${service.id}" data-service="${service.id}"><div class="service-card">
              <div class="service-photo">${service.picture ? `<img src="${safe(service.picture)}" alt="" draggable="false">` : ""}<span>${serviceIcon(service)}</span></div>
              <${h}>${say(service.name)}</${h}>
              <button type="button" class="see-more" aria-haspopup="dialog" aria-label="${say("See more")}: ${say(service.name)}">${say("See more")} ${chevron}</button>
            </div></li>`)}
          </ul>
          <div class="wheel-buttons">
            <button type="button" data-step="-1" aria-label="${say("Previous")}">${chevron}</button>
            <span aria-hidden="true">${"<i></i>".repeat(services.length)}</span>
            <button type="button" data-step="1" aria-label="${say("Next")}">${chevron}</button>
          </div>
        </section>
        ${list(services, servicePopup)}`;
  const servicePopup = (service) => `
        <dialog class="service-popup" id="${service.id}-prices" aria-labelledby="${service.id}-title">
          <button class="popup-close" aria-label="${say("Close")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
          ${service.picture ? `<img src="${safe(service.picture)}" alt="" loading="lazy">` : ""}
          <div class="price-list">
            <p>${say(service.text)}</p>
            <div class="price-frame">
              <h2 id="${service.id}-title">${twoNames(en(service.priceTitle) ? service.priceTitle : service.name)}</h2>
              <table>${list(service.prices, (row) => `
                <tr><td>${twoNames(row.name)}</td><td><span>${say(row.count || "")}</span></td><td>${row.price ? priceWords(row.price) : say("Ask us")}</td></tr>`)}
              </table>
            </div>
          </div>
          <div class="price-foot"><a class="button" href="${bookLink(en(service.name))}" aria-label="${say("Book {what}", { what: t(service.name) })}">${say("Book")}</a></div>
        </dialog>`;

  // "Scaling x2": the x2 stands at the end of the line
  const includedHtml = (thing) => {
    const [, treatment, count] = t(thing).match(/^(.+) (x\d+)$/) || [];
    return count ? `<li><span>${safe(treatment)}</span><b>${count}</b></li>` : `<li><span>${say(thing)}</span></li>`;
  };
  /* The card has the words on the left and the picture on the right. A click on the card opens the
     pop-up with the clear picture and everything that is included. */
  const packageHtml = (tag, item) => `
              <li class="package" id="${item.id}">
                ${item.picture ? `<img src="${safe(item.picture)}" alt="" loading="lazy">` : ""}
                <${tag}>${safe(shortName(item))}</${tag}>
                <p>${say(item.text)}</p>
                <button class="more" data-package="${item.id}" aria-haspopup="dialog" aria-label="${say("See more detail")}: ${say(item.name)}">${say("See more detail")} ${chevron}</button>
                <div class="package-foot">
                  <span class="package-price">${item.price ? priceWords(item.price) : say("Ask for price")}</span>
                  <a class="button small" href="${bookLink(en(item.name))}" aria-label="${say("Book {what}", { what: t(item.name) })}">${say("Book")}</a>
                </div>
              </li>`;
  /* The list with full prices in the pop-up, from packagePrices in data/content.js.
     A treatment that the admin adds to a package, and that has no full price, stands at the end */
  const { packagePrices } = window.SITE;
  const pricesHtml = (item) => {
    const left = item.includes.map((thing) => ({ thing, parts: en(thing).match(/^(.+) (x\d+)$/) || [] }));
    const rows = packagePrices.services.map((service) => {
      const index = left.findIndex(({ parts }) => parts[1]?.toLowerCase() === service.name.en.toLowerCase());
      const count = index < 0 ? "" : left.splice(index, 1)[0].parts[2];
      const value = service.gives || count;
      return value ? `<li><span>${say(service.name)}</span><small>${safe(service.price)}</small><b${en(value).includes("%") ? ' class="part"' : ""}>${say(value)}</b></li>` : "";
    });
    return rows.join("") + list(left, ({ thing }) => includedHtml(thing));
  };
  const includesHtml = (item) => {
    const withPrice = packagePrices.packages.includes(item.id);
    return `<ul class="includes">
                <li><b>${say("Services")}</b>${withPrice ? `<small>${say("Full Price")}</small>` : ""}<b>${say("You get")}</b></li>
                ${withPrice ? pricesHtml(item) : list(item.includes, includedHtml)}
              </ul>`;
  };
  // In the pop-up the word "Package" is small, and the rest of the name is in capitals (see style.css)
  const popupName = (item) => say(item.name).replace(/ Package$|套餐/, "<small>$&</small>");
  // "1 year dental care for one person." is only "1 year dental care." here
  const popupText = (item) => say(en(item.text).startsWith("1 year dental care") ? "1 year dental care." : item.text);
  const packagePopup = (item) => `
          <dialog class="package-popup" id="${item.id}-popup" aria-labelledby="${item.id}-title">
            <button class="popup-close" aria-label="${say("Close")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
            ${item.picture ? `<img src="${safe(item.picture)}" alt="" loading="lazy">` : ""}
            <div class="popup-words">
              <div class="popup-head">
                <div>
                  <h2 id="${item.id}-title">${popupName(item)}</h2>
                  <span class="package-price">${item.price ? priceWords(item.price) : say("Ask for price")}</span>
                </div>
                <img src="images/Packages/transferable-${lang === "km" ? "km" : "en"}.webp" alt="${say("Transferable")}">
              </div>
              <p>${popupText(item)}</p>
              ${
                packagePrices.packages.includes(item.id) || item.includes.length
                  ? includesHtml(item)
                  : `<p class="soon">${say("Ask us what is included.")}</p>`
              }
            </div>
            <div class="popup-book"><a class="button" href="${bookLink(en(item.name))}" aria-label="${say("Book {what}", { what: t(item.name) })}">${say("Book")}</a></div>
          </dialog>`;

  const packagesHtml = (h, small) => `
          ${en(texts.packagesNote) ? `<p class="packages-note">${sayTitle(texts.packagesNote)}</p>` : ""}
          ${list(
            packageGroups,
            (group) => `
          <section class="package-group">
            <${h}>${say(group.title)}</${h}>
            <ul class="packages">${list(group.packages, (item) => packageHtml(small, item))}</ul>
          </section>`,
          )}
          ${list(allPackages, packagePopup)}`;

  const teamHtml = (h) => list(team, (group) => `
          <section class="team" id="${group.id}">
            <${h}>${say(group.name)}</${h}><p>${say(group.text)}</p>
            <ul class="people">${list(group.people, personHtml)}</ul>
          </section>`) + photosHtml(h);

  /* Meet our team: 1 to 8 photos, always one full block without holes.
     Left: a big photo, small ones under it. Right: a wide photo, tall ones under it.
     Without photos visitors do not see it. The admin preview shows empty frames. */
  function photosHtml(h) {
    const photos = teamPhotos.length || !preview ? teamPhotos : Array(8).fill("");
    const count = photos.length;
    if (!count) return "";
    const small = { 5: 2, 6: 2, 7: 3, 8: 4 }[count] || 0;
    const tall = Math.max(0, count - 2 - small);
    // Column and row of each photo. The columns are in style.css: 12 on the left, 2 on the right
    const spot = (index) => {
      if (index === 0) return [count === 1 ? "1 / -1" : "1 / 13", small ? "1 / 3" : "1 / 4"];
      if (index === 1) return ["13 / 15", tall ? "1" : "1 / 4"];
      if (index < 2 + tall) return [tall === 1 ? "13 / 15" : `${11 + index}`, "2 / 4"];
      const wide = 12 / small;
      return [`${(index - 2 - tall) * wide + 1} / span ${wide}`, "3"];
    };
    // On a phone the first photo is as wide as the screen. The others share rows of 6 parts
    const phone = [6, ...[[], [6], [4, 2], [2, 2, 2], [3, 3, 3, 3], [4, 2, 2, 2, 2], [2, 2, 2, 2, 2, 2], [4, 2, 2, 2, 3, 3, 2]][count - 1]];
    return `
          <section class="team" id="team-photos">
            <${h}>${say(texts.photosTitle)}</${h}><p>${say(texts.photosText)}</p>
            <ul class="team-photos">
              ${list(photos.map((photo, index) => [photo, index + 1, ...spot(index)]), ([photo, number, column, row]) => `
                <li class="phone-${phone[number - 1]}" style="--column: ${column}; --row: ${row}">${
                  photo
                    ? `<img src="${safe(photo)}" alt="${say("Our team, photo {number}", { number })}" loading="lazy">`
                    : `<img class="no-photo" src="images/Logo/tooth.svg" alt="">`
                }</li>`)}
            </ul>
          </section>`;
  }

  // Only a map from Google is shown, in the visitor's language
  const branchMap = (branch) =>
    branch.map.startsWith("https://www.google.com/maps/embed?pb=")
      ? `<iframe class="map" title="${say("Map to {name}", { name: `${clinic}, ${t(branch.name)}` })}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="${safe(branch.map.replace(/!1s[a-z]{2}(-\w+)?(?=!2s)/g, `!1s${languages[lang].map}`))}"></iframe>`
      : noMap;
  // The map link has the number of the place in it. "Get directions" needs that number,
  // because both branches have the same name on Google Maps. Without it: the address.
  const directions = (branch) => {
    const [, first, second] = branch.map.match(/!1s0x([0-9a-f]+)(?:%3A|:)0x([0-9a-f]+)/i) || [];
    const link = "https://www.google.com/maps/dir/?api=1&destination=";
    if (!first || /^0+$/.test(first)) return link + encodeURIComponent(en(branch.address) || en(name));
    const bytes = (hex) => hex.padStart(16, "0").match(/../g).reverse().map((pair) => String.fromCharCode(parseInt(pair, 16))).join("");
    const id = btoa(`\x0a\x12\x09${bytes(first)}\x11${bytes(second)}`).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `${link}${encodeURIComponent(en(name))}&destination_place_id=${id}`;
  };

  // One map for each branch, next to each other. Without branches: one map of the address.
  // Two numbers with "/" between them get a link each. The last one is the Telegram number
  const phoneLinks = (phone) => {
    if (!phone) return "";
    const numbers = phone.split("/").map((number) => number.trim()).filter(Boolean);
    const telegram = numbers.length > 1 && !/telegram/i.test(phone) ? " (Telegram)" : "";
    const link = (number, index) => `<a href="tel:${digits(number)}">${safe(number)}${index === numbers.length - 1 ? telegram : ""}</a>`;
    return `<span class="branch-phone">${numbers.map(link).join(" / ")}</span>`;
  };
  // Under each map: the opening hours, the address and the phone numbers
  const placeHtml = (address, phone) =>
    `<p>${t(texts.branchHours) ? `<b class="branch-hours">${say(texts.branchHours)}</b>` : ""}${address}${phoneLinks(phone)}</p>`;
  // The slide button shows only the name of the place: "Tuol Kouk Branch" is "Tuol Kouk"
  const branchPlace = (branch) => t(branch.name).replace(/ Branch$|^សាខា| ?分院$/, "").trim() || t(branch.name);
  const branchHtml = (h, branch) => `
          <div class="branch">
            <${h} class="slide-title"><a class="slide" target="_blank" rel="noopener" href="${safe(directions(branch))}" aria-label="${say(branch.name)}: ${say("Get directions")}">
              <span class="slide-name"><svg viewBox="3 1 18 22" aria-hidden="true"><path d="M12 2a8 8 0 0 0-8 8c0 6 8 12 8 12s8-6 8-12a8 8 0 0 0-8-8Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z"/></svg><b>${safe(branchPlace(branch))}</b></span>
              <span class="slide-knob">${say("Direction")}<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 6 6-6 6M13 6l6 6-6 6"/></svg></i></span>
            </a></${h}>
            ${branchMap(branch)}
            <div class="map-foot">${placeHtml(say(branch.address) || soon, branch.phone)}</div>
          </div>`;
  const mapsHtml = (h) => branches.length ? `
        <div class="branches">${list(branches, (branch) => branchHtml(h, branch))}</div>` : `
        ${mapHtml}
        <div class="map-foot">${placeHtml(addressHtml, contact.phone)}
          ${place ? `<a class="button" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}">${say("Get directions")}</a>` : ""}
        </div>`;

  /* ---------- Contact cards and the buttons at the bottom of a phone ----------
     Two numbers with "/" between them: the first is for calls, the last is Telegram */
  const phoneIcon = `<path d="M6.600 10.800a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.25 11.400 11.400 0 0 0 3.600.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.250.2 2.450.57 3.570a1 1 0 0 1-.25 1.020Z"/>`;
  const pinIcon = `<path d="M12 2a8 8 0 0 0-8 8c0 6 8 12 8 12s8-6 8-12a8 8 0 0 0-8-8Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z"/>`;
  const clockIcon = `<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 10.600 3.500 2-1 1.700-4.500-2.600V6.500h2Z"/>`;
  const dayIcon = `<path d="M7 2v2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2Zm-2 8h14v9H5Z"/>`;
  const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
  const numbersOf = (branch) => (branch.phone || "").split("/").map((number) => number.trim()).filter(Boolean);
  const callLink = (number) => `tel:${digits(number)}`;
  const telegramLink = (number) => `https://t.me/${digits(number).replace(/^0/, "+855")}`;
  const contactCards = (h) => `
    <div class="contact-cards">${list(branches, (branch) => {
      const numbers = numbersOf(branch);
      return `
      <div class="contact-card">
        <${h}>${safe(branchPlace(branch))}</${h}>
        ${t(texts.branchHours) ? `<p>${icon(clockIcon)}<span>${say(texts.branchHours)}</span></p>` : ""}
        <p>${icon(pinIcon)}<span>${say(branch.address) || soon}</span></p>
        <div class="contact-buttons">
          ${numbers.length ? `<a href="${callLink(numbers[0])}">${icon(phoneIcon)}<span><small>${say("Call")}</small>${safe(numbers[0])}</span></a>` : ""}
          ${numbers.length > 1 ? `<a href="${telegramLink(numbers.at(-1))}" target="_blank" rel="noopener">${icon(chats[1].icon)}<span><small>Telegram</small>${safe(numbers.at(-1))}</span></a>` : ""}
          <a class="go" href="${safe(directions(branch))}" target="_blank" rel="noopener">${icon(pinIcon)}${say("Get directions")}</a>
        </div>
      </div>`;
    })}</div>`;
  const sheetRow = (link, path, title, text) =>
    `<a class="sheet-row" href="${safe(link)}" ${link.startsWith("tel:") ? "" : 'target="_blank" rel="noopener"'}><i>${icon(path)}</i><span><b>${title}</b>${text}</span></a>`;
  const sheet = (id, title, rows) => `
    <dialog class="sheet" id="${id}" aria-labelledby="${id}Title">
      <h2 id="${id}Title">${say(title)}</h2>${rows}
      <button class="button line-dark" data-close>${say("Close")}</button>
    </dialog>`;
  const quickHtml = () => `
    ${page === "booking" ? "" : `<nav class="quick" aria-label="${say("Contact Us")}">
      <button data-sheet="callSheet">${icon(phoneIcon)}${say("Call")}</button>
      <button data-sheet="chatSheet">${icon(chats[1].icon)}${say("Chat")}</button>
      <a href="booking.html">${icon(dayIcon)}${say("Book now")}</a>
    </nav>`}
    ${sheet("callSheet", "Which branch?", list(branches.filter((branch) => numbersOf(branch).length), (branch) =>
      sheetRow(callLink(numbersOf(branch)[0]), phoneIcon, safe(branchPlace(branch)), safe(numbersOf(branch)[0]))))}
    ${sheet("chatSheet", "Chat with us", list(branches.filter((branch) => numbersOf(branch).length > 1), (branch) =>
      sheetRow(telegramLink(numbersOf(branch).at(-1)), chats[1].icon, "Telegram", safe(branchPlace(branch))))
      + (chats[0].link ? sheetRow(chats[0].link, chats[0].icon, "Facebook Messenger", clinic) : ""))}`;

  const sendLabel = canSendBookings
    ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 10 14M21 3l-7 18-4-7-7-4Z"/></svg>${say("Send request")}`
    : say("Continue");
  const withIcon = (path, field) =>
    `<span class="with-icon"><svg class="field-icon" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>${field}</span>`;
  // A field that opens one of our own lists. The button shows what is chosen in the real field under it
  const TOOTH = '<path d="M8 3.500c1.800 0 2.500 1 4 1s2.200-1 4-1c2.800 0 4.500 2.200 4.500 5 0 4-1.700 5-2.200 8.500-.3 2-.8 3.500-2.100 3.500-2.200 0-1.200-6-4.200-6s-2 6-4.200 6c-1.300 0-1.800-1.500-2.100-3.500C5.200 13.500 3.500 12.500 3.500 8.500c0-2.800 1.700-5 4.500-5Z"/>';
  const PIN = '<path d="M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/>';
  const listField = (name, label, icon, options) => `<label><span id="${name}Label">${say(label)}</span>
              ${withIcon(icon, `<span class="choice">
                <button type="button" id="${name}Button" aria-haspopup="dialog" aria-labelledby="${name}Label ${name}Button">${say("Please choose")}</button>
                <select name="${name}" required tabindex="-1" aria-hidden="true">
                  <option value="">${say("Please choose")}</option>${options}
                </select>
                ${chevron}
              </span>`)}</label>`;
  const formTitle = (number, title) => `<h3 class="form-title"><i aria-hidden="true">${number}</i>${say(title)}</h3>`;
  // A card of the form: the age and the gender of the patient
  const cardHtml = (field) => ({ key, label, years, icon }) => `
              <label class="age"><input type="radio" name="${field}" value="${key}" required>
                <i></i><svg viewBox="0 0 48 48" aria-hidden="true">${icon}</svg>
                <span>${say(label)}</span>${years ? `<small>${say("{years} years", { years })}</small>` : ""}</label>`;
  const formHtml = `
        <form id="bookingForm" class="card">
          <div class="form-part">
            ${formTitle(1, "Your details")}
            <label>${say("Your name")}${withIcon('<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0"/>', `<input name="name" required maxlength="100" autocomplete="name" placeholder="${say("Full Name")}">`)}</label>
            <label>${say("Telegram Number")}${withIcon('<path d="M21 4 3 11.500l5.500 2L18 7.500l-7 7.500 6.500 4.500Z"/><path d="M8.500 13.500 10 19l2.500-3"/>', `<input name="phone" type="tel" required maxlength="40" autocomplete="tel" placeholder="${say("Telegram Number")}">`)}</label>
          </div>
          <div class="form-part" role="radiogroup" aria-label="${say("Age of the patient")}">
            ${formTitle(2, "Age of the patient")}
            <div class="ages">${list(AGES, cardHtml("age"))}
            </div>
          </div>
          <div class="form-part" role="radiogroup" aria-label="${say("Gender of the patient")}">
            ${formTitle(3, "Gender of the patient")}
            <div class="ages genders">${list(GENDERS, cardHtml("gender"))}
            </div>
          </div>
          <div class="form-part visit">
            ${formTitle(4, "Your visit")}
            ${listField("service", "Choose service", TOOTH, `
                  <optgroup label="${say("Service")}">${list(services, (s) => `<option value="${safe(en(s.name))}">${say(s.name)}</option>`)}</optgroup>
                  <optgroup label="${say("Package")}">${list(allPackages, (p) => `<option value="${safe(en(p.name))}">${say(p.name)}</option>`)}</optgroup>
                  <option value="I am not sure">${say("I am not sure")}</option>`)}
            ${branches.length ? listField("branch", "Choose branch", PIN, list(branches, (branch) => `<option value="${safe(en(branch.name))}" ${branches.length === 1 ? "selected" : ""}>${say(branch.name)}</option>`)) : ""}
            <label>${say("Day")}${withIcon('<rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17M8 3v4M16 3v4"/>', '<input name="date" type="date" required><span class="day-text" aria-hidden="true"></span>')}</label>
            ${listField("time", "Time", '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', list(TIMES, (time) => `<option value="${time}">${clockTime(time)}</option>`))}
            <label class="full">${say("Anything we should know? (optional)")}<textarea name="note" maxlength="500"></textarea></label>
          </div>
          <div class="form-end">
            <button class="button">${sendLabel}</button>
            <p class="confirm-note"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20.500 11.500a8 8 0 0 1-11.700 7.100L4 20l1.400-4.600A8 8 0 1 1 20.500 11.500Z"/><path d="m9 11.700 2.500 2.500 4.500-4.700"/></svg></i><span>${sayTitle("We will contact you to confirm your appointment.")}</span></p>
          </div>
        </form>`;

  /* The list of "What do you need?" in the colors of the website. The phone's own list is grey and
     cannot be styled. The real field stays under it, so the booking gets the same words as before. */
  const choiceHtml = ({ id, name, picture, text, icon, drawing }, title = t(name)) => `
              <li><button type="button" ${drawing ? `class="service-choice ${id}"` : ""} data-choice="${safe(en(name))}">
                ${drawing ? "" : icon && !picture ? `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>` : `<img ${picture ? `src="${safe(picture)}"` : 'class="no-photo" src="images/Logo/tooth.svg"'} alt="" loading="lazy">`}
                <span><b>${safe(title)}</b>${text ? `<small>${say(text)}</small>` : ""}</span>
                ${drawing ? hoverIcon({ id }) : ""}<i aria-hidden="true"></i>
              </button></li>`;
  const choicesHtml = (title, choices) => (choices ? `<h3>${say(title)}</h3><ul>${choices}</ul>` : "");
  const listPopup = (name, title, choices) => `
        <dialog class="choice-popup" id="${name}Popup" aria-labelledby="${name}Title">
          <div class="choice-top">
            <h2 id="${name}Title">${say(title)}</h2>
            <button class="popup-close" aria-label="${say("Close")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
          </div>
          <div class="choice-list">${choices}</div>
        </dialog>`;
  const popupHtml = `
        ${listPopup("service", "What do you need?", `
            ${choicesHtml("Service", list(services, (s) => choiceHtml({ ...s, text: s.short, drawing: SERVICE_ICONS[s.id] })))}
            ${choicesHtml("Package", list(allPackages, (p) => choiceHtml(p, shortName(p))))}
            <ul class="not-sure">${choiceHtml({ name: "I am not sure" })}</ul>`)}
        ${branches.length ? listPopup("branch", "Which branch?", `
            <ul>${list(branches, ({ name, address, picture }) => choiceHtml({ name, picture, text: address, icon: PIN }))}</ul>`) : ""}
        <dialog id="timePopup" tabindex="-1" aria-label="${say("Time")}">
          <div class="wheels">
            ${list(WHEELS, ([label, values]) => `<ul class="wheel" role="listbox" tabindex="0" aria-label="${say(label)}">${list(values, (value) => `<li role="option"><span>${value}</span></li>`)}</ul>`)}
          </div>
          <div class="time-buttons">
            <button type="button" data-reset>${say("Reset")}</button>
            <button type="button" class="time-done" aria-label="${say("Done")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 5L19 6.500"/></svg></button>
          </div>
        </dialog>
        <dialog id="sendPopup" aria-labelledby="sendTitle"></dialog>`;

  /* ---------- The look of the banner text ----------
     The admin page keeps only what was changed: { title: { font: "lora", size: 120 } }.
     Text without a change looks as it does in style.css. */
  // Words and places: noteTitle and text are at the top left, small and title at the bottom right.
  // The looks in home.styles belong to the place, so the words can change without changing the design.
  const bannerFonts = new Set();
  const styled = (part, html) => {
    const { font, size, color, strength, bold, italic, underline } = home.styles?.[part] || {};
    const css = [];
    const choice = window.BANNER_FONTS?.[font];
    if (choice) {
      const files = [choice.en, choice[lang]].filter(Boolean);
      files.forEach((file) => bannerFonts.add(file));
      const names = [...new Set(files.map((file) => `'${file.split(":")[0]}'`))];
      css.push(`font-family:${names},'Noto Sans Khmer','PingFang SC','Microsoft YaHei',sans-serif`, "letter-spacing:0");
    }
    if (Number(size)) css.push(`--size:${Math.min(200, Math.max(50, size)) / 100}`);
    const paint = /^#[0-9a-f]{6}$/i.test(color) ? color : "#ffffff";
    if (part === "big" && (color || strength)) css.push(`color:color-mix(in srgb, ${paint} ${Number(strength) || 18}%, transparent)`);
    else if (color) css.push(`color:${paint}`);
    if (typeof bold === "boolean") css.push(`font-weight:${bold ? 700 : 400}`);
    if (italic) css.push("font-style:italic");
    if (underline) css.push("text-decoration:underline");
    return css.length ? `<span class="styled" style="${css.join(";")}">${html}</span>` : html;
  };

  /* ---------- "How can we help?" ----------
     The banner at the bottom of every page. The two links come from the contact details
     in the admin page. Without a Telegram there, the button asks which branch to chat with. */
  const chats = [
    {
      label: "Facebook Messenger",
      link: contact.messenger && `https://m.me/${encodeURIComponent(username(contact.messenger))}`,
      icon: `<path fill-rule="evenodd" d="M12 2C6.400 2 2 6.100 2 11.500c0 2.900 1.200 5.400 3.300 7.100V22l3.100-1.700c1.100.3 2.300.5 3.600.5 5.600 0 10-4.100 10-9.400S17.600 2 12 2Zm-6 12 5.200-5.500 2.700 2.700L18 8.500 12.900 14l-2.700-2.700L6 14Z"/>`,
    },
    {
      label: "Telegram",
      link: contact.telegram && `https://t.me/${encodeURIComponent(username(contact.telegram))}`,
      icon: `<path d="M21.500 3.200 2.300 10.700c-.8.3-.8 1.400 0 1.700l4.700 1.600L18 6.800l-8.600 8.500-.3 4.600c0 .7.8 1 1.300.5l2.600-2.500 4.600 3.400c.6.400 1.400.1 1.500-.6L22.800 4.300c.2-.8-.6-1.400-1.300-1.100Z"/>`,
    },
  ];
  const chatHtml = ({ label, link, icon }) => {
    const inside = `<i><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></i>`;
    return link
      ? `<li><a class="chat" href="${safe(link)}" target="_blank" rel="noopener">${inside}<span><b>${label}</b></span></a></li>`
      : `<li><button type="button" class="chat" data-sheet="chatSheet">${inside}<span><b>${label}</b></span></button></li>`;
  };
  // An eye of the tooth: "look" moves the pupil a little and "lid" closes the eye (see style.css)
  const eyeHtml = (id, [x, y, width, height], pupil, light, lid) => `
          <clipPath id="${id}"><ellipse cx="${x}" cy="${y}" rx="${width + 2}" ry="${height + 2}"/></clipPath>
          <g clip-path="url(#${id})">
            <ellipse cx="${x}" cy="${y}" rx="${width}" ry="${height}" fill="#dbe3ea"/>
            <g class="look">${pupil}${light}</g>
            <path class="lid" fill="${lid}" stroke="#10243d" stroke-width="9" d="M${x - width - 12} ${y - 1.3 * height}h${2 * width + 24}v${1.7 * height}q${-width - 12} ${height} ${-2 * width - 24} 0Z"/>
          </g>`;
  const helpHtml = (h) => `
    <section class="help" id="contact">
      <div class="wrap help-parts">
        <svg class="help-waves" viewBox="0 0 2000 520" preserveAspectRatio="none" aria-hidden="true">
          <path fill="#4a667f" d="M0 340C150 430 300 474 500 496 700 514 860 512 1010 520H0Z"/>
          <path fill="#d9e3eb" fill-opacity="0.35" d="M1000 520C1380 470 1620 262 2000 150V262C1690 340 1480 490 1130 520Z"/>
          <path fill="#4a667f" d="M1090 520C1470 486 1680 330 2000 252V400C1790 420 1610 500 1400 520Z"/>
          <path fill="#2b4054" d="M1370 520C1610 498 1790 404 2000 384V520Z"/>
        </svg>
        <a class="help-logo" href="index.html"><img src="images/Logo/L3-white.png" width="377" height="349" alt="${say("{name}, home", { name: clinic })}"></a>
        <div class="help-words">
          <${h}>${say(texts.helpTitle)}</${h}>
          <p>${say(texts.helpText)}</p>
          <ul class="chats">${list(chats, chatHtml)}</ul>
        </div>
        <div class="helper" aria-hidden="true">
          <canvas width="652" height="526"></canvas>
          <img src="images/help-tooth.webp" width="1000" height="947" alt="">
          <svg viewBox="0 0 1200 1136">
            ${eyeHtml("eyeLeft", [256, 297, 51, 58], `<ellipse cx="263" cy="299" rx="41" ry="50" fill="#27303f"/><path fill="#46587a" opacity="0.6" d="M225 312a41 50 0 0 0 52 34C250 343 234 332 225 312Z"/>`, `<ellipse cx="236" cy="272" rx="14" ry="18" fill="#dfe8f1"/>`, "#0b63b2")}
            ${eyeHtml("eyeRight", [509, 304, 64, 59], `<ellipse cx="503" cy="306" rx="51" ry="54" fill="#231f2c"/>`, `<ellipse cx="477" cy="284" rx="15" ry="17" fill="#cfdae6"/>`, "#0b60b2")}
          </svg>
        </div>
      </div>
    </section>`;

  /* ---------- Awards in About Us ----------
     A tap opens the award in 3D. The photos are in images/Awards, the 3D parts in data/awards. */
  const awards = [
    { id: "dental-students-2018", name: "Cambodian Dental Students Association, 2018" },
    { id: "dental-association-2019", name: "Cambodian Dental Association, CDAMEX 2019" },
    { id: "apdsa-2019", name: "APDSA Cambodia, 2019" },
  ];
  const awardsHtml = `
        <ul class="awards">${list(awards, ({ id, name }) => `
          <li><button type="button" data-award="${id}" aria-haspopup="dialog" aria-label="${say("Award")}: ${safe(name)}, 3D">
            <img src="images/Awards/${id}.webp" width="600" height="600" alt="" loading="lazy"><i>3D</i>
          </button></li>`)}
        </ul>`;
  const awardPopupHtml = `
      <dialog class="award-popup" id="awardPopup" aria-label="${say("Award")}">
        <button class="popup-close" aria-label="${say("Close")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
        <div class="award-view"></div>
        <p>${say("Drag to turn the award")}</p>
      </dialog>`;

  /* ---------- Pages ---------- */
  const pages = {
    // The long home page: the banner, then every page in the order of the menu
    home: () => `
      <section class="hero"><div class="wrap hero-stage">
        <canvas class="flag flag-left" data-flag="cambodia" aria-hidden="true"></canvas>
        <canvas class="flag flag-right" data-flag="germany" aria-hidden="true"></canvas>
        <div class="hero-big" aria-hidden="true">${styled("big", safe(home.big))}</div>
        <h1><small>${styled("small", sayTitle(home.noteTitle))}</small> ${styled("title", sayTitle(home.text))}</h1>
        <i class="hero-shadow shadow-left"></i>
        <i class="hero-shadow shadow-right"></i>
        <img class="hero-image" src="${safe(home.image)}" alt="" fetchpriority="high">
        <div class="buttons">
          <a class="button light" href="booking.html">${say("Book Appointment")}</a>
          <a class="button line" href="services.html">${say("See prices")}</a>
        </div>
        <p class="hero-note"><b>${styled("noteTitle", sayTitle(home.small))}</b> <span>${styled("text", say(home.title))}</span></p>
      </div></section>

      <section class="long tone-care" id="dental-care">
        <div class="wrap long-part">
          <div class="intro"><h2>${say("Dental Care")}</h2><p><b>${say(home.welcomeTitle)}${fullStop}</b>${gap}${say(home.welcome)}</p></div>
          <div class="intro long-sub center" id="services"><h3>${intros.services[0]}</h3><p>${intros.services[1]}</p></div>
          ${servicesHtml("h4")}
        </div>
        <div class="tone-packages" id="packages"><div class="wrap long-part">
          <div class="intro"><h3>${say("Our Packages")}</h3><p>${say(texts.packagesLead)}${gap}${intros.packages[1]}</p></div>
          ${packagesHtml("h4", "h5")}
        </div></div>
      </section>

      <section class="long dark tone-about" id="about"><div class="wrap long-part">
        <div class="intro"><h2>${intros.about[0]}</h2><p>${t(texts.aboutLead) ? `<b>${say(texts.aboutLead)}${fullStop}</b>${gap}` : ""}${intros.about[1]}</p></div>
        ${awardsHtml}
        ${teamHtml("h3")}
      </div></section>
      ${awardPopupHtml}

      <section class="long dark tone-maps" id="maps"><div class="wrap long-part">
        <div class="intro"><h2>${intros.maps[0]}</h2></div>
        ${mapsHtml("h3")}
      </div></section>

      <section class="long tone-booking" id="booking"><div class="wrap long-part two">
        <div class="intro"><h2>${intros.booking[0]}</h2><p><b>${say(texts.readyTitle)}</b> ${say(texts.readyText)}</p><p>${intros.booking[1]}</p>
          <p><b>${say("Prefer to talk?")}</b> <a class="text-link" href="contact.html">${say("See how to reach us")}</a></p>
        </div>
        ${formHtml}
      </div></section>
      ${popupHtml}`,

    services: () => `
      ${top(...intros.services)}
      <div class="tone-care"><div class="wrap wheel-page">${servicesHtml("h2")}</div></div>
      ${bookingStrip}`,

    packages: () => `
      ${top(...intros.packages)}
      <div class="wrap">${packagesHtml("h2", "h3")}</div>`,

    about: () => `
      ${top(...intros.about, awardsHtml)}
      <div class="wrap">${teamHtml("h2")}</div>
      ${bookingStrip}
      ${awardPopupHtml}`,

    contact: () => `
      ${top(say("Contact Us"), say("Call, chat or visit the branch near you."))}
      <div class="wrap section">${contactCards("h2")}${detailsHtml}</div>`,

    maps: () => `
      ${top(...intros.maps)}
      <div class="wrap section">${mapsHtml("h2")}</div>`,

    booking: () => `
      ${top(...intros.booking)}
      <div class="wrap section two">
        ${formHtml}
        <div><h2>${say("Prefer to talk?")}</h2>${contactCards("h3")}${detailsHtml}</div>
      </div>
      ${popupHtml}`,
  };

  const html = `${header}<main id="main">${pages[page]()}</main><footer>${helpHtml("h2")}${quickHtml()}</footer>`;
  document.querySelectorAll("body > :is(.skip, .bar, main, footer)").forEach((part) => part.remove());
  document.body.insertAdjacentHTML("afterbegin", html);

  // Opened from a folder, some browsers do not share the choice between pages:
  // then the links carry it, for example about.html?lang=km
  if (location.protocol === "file:" || !remembered) {
    document.querySelectorAll('a[href*=".html"]').forEach((link) => {
      const url = new URL(link.href);
      url.searchParams.set("lang", lang);
      link.href = url.href;
    });
  }

  /* ---------- Menu: mouse, touch and keyboard ---------- */
  const bar = document.querySelector(".bar");
  const menuButton = document.querySelector(".menu-button");
  const drops = [...document.querySelectorAll(".has-drop")];
  const isPhone = window.matchMedia("(max-width: 960px)");
  const hasMouse = window.matchMedia("(hover: hover)");

  function setDrop(item, open) {
    item.classList.toggle("open", open);
    item.querySelector(".top").setAttribute("aria-expanded", open);
  }
  const closeDrops = (except) => drops.forEach((item) => item !== except && setDrop(item, false));
  function setMenu(open) {
    bar.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", open);
    closeDrops();
  }

  menuButton.onclick = () => setMenu(!bar.classList.contains("menu-open"));
  drops.forEach((item) => {
    let openedByMouse = 0;
    let closing;
    item.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse" || isPhone.matches || !hasMouse.matches) return;
      clearTimeout(closing);
      if (!item.classList.contains("open")) openedByMouse = Date.now();
      closeDrops(item);
      setDrop(item, true);
    });
    item.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "mouse" || isPhone.matches) return;
      closing = setTimeout(() => setDrop(item, false), 180);
    });
    item.querySelector(".top").onclick = () => {
      // On a phone the language list and the menu are not open at the same time
      if (item.matches(".lang") && bar.classList.contains("menu-open")) setMenu(false);
      // The mouse just opened it: the same click must not close it again
      if (Date.now() - openedByMouse < 400) return;
      closeDrops(item);
      setDrop(item, !item.classList.contains("open"));
    };
    item.addEventListener("focusout", (event) => {
      if (!isPhone.matches && event.relatedTarget && !item.contains(event.relatedTarget)) setDrop(item, false);
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = drops.find((item) => item.classList.contains("open"));
    if (open) {
      setDrop(open, false);
      open.querySelector(".top").focus();
    } else if (bar.classList.contains("menu-open")) {
      setMenu(false);
      menuButton.focus();
    }
  }, { signal });
  document.addEventListener("click", (event) => {
    if (!bar.contains(event.target) || event.target.closest('.drop a, .top[href^="#"]')) setMenu(false);
  }, { signal });
  isPhone.addEventListener("change", () => setMenu(false), { signal });

  /* ---------- Services: turn the wheel, open a price list ----------
     The menu links to a service, for example services.html#implant: the wheel turns to it. */
  const wheel = document.querySelector(".service-wheel");
  const turnTo = wheel ? serviceWheel(wheel, signal, (id) => {
    const popup = document.getElementById(`${id}-prices`);
    popup.showModal();
    popup.querySelector(".price-list").scrollTop = 0;
  }) : () => {};
  if (wheel && !document.getElementById("priceFonts")) {
    // The letters of the price lists
    const href = "https://fonts.googleapis.com/css2?family=Work+Sans:wght@500..700&family=Kantumruy+Pro:wght@500..700&display=swap";
    document.head.append(Object.assign(document.createElement("link"), { id: "priceFonts", rel: "stylesheet", href }));
  }

  /* ---------- Packages: the pop-up ----------
     The menu links to a package, for example packages.html#single, also open it. */
  // Long words get smaller until they fit in one line. Words that are far too long go to a second line
  const fitLines = () => {
    const lines = ".popup-head h2, .popup-words > p, .includes li > :first-child, .includes li:first-child > *";
    document.querySelectorAll(".package-popup[open]").forEach((popup) => popup.querySelectorAll(lines).forEach((line) => {
      line.removeAttribute("style");
      const tooLong = () => line.scrollWidth > line.clientWidth;
      for (let size = parseFloat(getComputedStyle(line).fontSize); tooLong() && size > 9; ) line.style.fontSize = `${(size -= 0.25)}px`;
      if (tooLong()) line.style.cssText = "white-space: normal";
    }));
  };
  window.addEventListener("resize", fitLines, { signal });
  document.fonts.addEventListener("loadingdone", fitLines, { signal });
  const openPackage = (id) => {
    document.getElementById(`${id}-popup`)?.showModal();
    fitLines();
  };
  document.querySelectorAll("[data-package]").forEach((button) => {
    button.onclick = () => openPackage(button.dataset.package);
  });
  document.querySelectorAll(".package-popup, .service-popup").forEach((popup) => {
    popup.onclick = (event) => {
      // A click on the cross or outside the pop-up closes it
      if (event.target === popup || event.target.closest(".popup-close")) popup.close();
    };
  });

  /* ---------- Awards: a tap opens the award in 3D ----------
     The 3D files are only loaded at the first tap, so the page stays fast. */
  const awardPopup = document.getElementById("awardPopup");
  if (awardPopup) {
    const place = awardPopup.querySelector(".award-view");
    let stop;
    const openAward = async (id) => {
      const canvas = Object.assign(document.createElement("canvas"), { tabIndex: 0 }); // the arrow keys also turn it
      place.replaceChildren(canvas);
      awardPopup.showModal();
      try {
        await loadScript("data/awards/three.min.js");
        await Promise.all([loadScript("data/awards/view.js"), loadScript(`data/awards/print-${id}.js`)]);
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const stopView = await window.showAward(canvas, id, window.AWARD_PRINTS[id], { still, close: () => awardPopup.close() });
        if (canvas.isConnected) stop = stopView;
        else stopView();
      } catch {
        // The 3D view does not work on this device: show the photo
        if (canvas.isConnected) place.innerHTML = `<img src="images/Awards/${id}.webp" alt="">`;
      }
    };
    document.querySelectorAll("[data-award]").forEach((button) => {
      button.onclick = () => openAward(button.dataset.award);
    });
    awardPopup.onclick = (event) => {
      if (event.target === awardPopup || event.target.closest(".popup-close, .award-view img")) awardPopup.close();
    };
    awardPopup.onclose = () => {
      stop?.();
      stop = null;
      place.replaceChildren();
    };
  }

  document.querySelectorAll('a[href*="#"]').forEach((link) => {
    link.addEventListener("click", () => {
      const id = link.hash.slice(1);
      turnTo(id);
      openPackage(id);
    });
  });

  /* ---------- The buttons at the bottom of a phone ---------- */
  document.querySelectorAll("[data-sheet]").forEach((button) => {
    button.onclick = () => document.getElementById(button.dataset.sheet).showModal();
  });
  document.querySelectorAll(".sheet").forEach((popup) => {
    popup.onclick = (event) => {
      if (event.target === popup || event.target.closest("[data-close], a")) popup.close();
    };
  });
  // They go away while the booking form is on the screen
  const quick = document.querySelector(".quick");
  const formOnPage = document.getElementById("bookingForm");
  if (quick && formOnPage) {
    const watcher = new IntersectionObserver((entries) => quick.classList.toggle("away", entries.at(-1).isIntersecting), { rootMargin: "0px 0px -25% 0px" });
    watcher.observe(formOnPage);
    signal.addEventListener("abort", () => watcher.disconnect());
  }

  /* ---------- Change the language ----------
     The page loads again in the new language, at the same place, and keeps
     what the visitor already typed in the booking form. */
  const parts = () => [...document.querySelectorAll("main section, main .intro, footer")];
  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.onclick = () => {
      const code = button.dataset.lang;
      if (code === lang) return closeDrops();
      if (preview) return parent.postMessage({ type: "qualitooth-language", lang: code }, "*");
      const middle = innerHeight / 3;
      const seen = parts().findLastIndex((part) => part.getBoundingClientRect().top <= middle);
      const typed = document.getElementById("bookingForm");
      memory.set(tab, "languageChange", JSON.stringify({
        part: scrollY < 40 ? -1 : seen,
        top: seen < 0 ? 0 : parts()[seen].getBoundingClientRect().top,
        form: typed ? Object.fromEntries(new FormData(typed)) : {},
        service: document.querySelector(".service.front")?.id,
      }));
      const saved = memory.set(local, "language", code);
      history.scrollRestoration = "manual";
      const url = new URL(location.href);
      if (saved && !url.searchParams.has("lang")) return location.reload();
      url.searchParams.set("lang", code);
      location.replace(url.href);
    };
  });

  /* ---------- Booking ----------
     The request goes to the database, and the clinic sees it in the admin page.
     Without a database, or when it does not answer, the visitor can send the
     request with WhatsApp, Telegram or email from the contact details. */
  const form = document.getElementById("bookingForm");
  if (form) {
    const { service, branch: branchField, date, time } = form.elements;
    const wanted = new URLSearchParams(location.search).get("for");
    if ([...service.options].some((option) => option.value === wanted)) service.value = wanted;
    // The service and the branch open our own lists
    [service, branchField].filter(Boolean).forEach((field) => {
      const choicePopup = document.getElementById(`${field.name}Popup`);
      const choices = [...choicePopup.querySelectorAll("[data-choice]")];
      const markChoice = () => choices.forEach((choice) => choice.setAttribute("aria-pressed", choice.dataset.choice === field.value));
      document.getElementById(`${field.name}Button`).onclick = () => {
        markChoice();
        choicePopup.showModal();
        const chosen = choices.find((choice) => choice.dataset.choice === field.value);
        choicePopup.querySelector(".choice-list").scrollTop = 0;
        chosen?.focus({ preventScroll: true });
        chosen?.scrollIntoView({ block: "center", behavior: "instant" });
      };
      choicePopup.onclick = (event) => {
        const choice = event.target.closest("[data-choice]");
        if (choice) {
          field.value = choice.dataset.choice;
          field.dispatchEvent(new Event("change", { bubbles: true }));
          markChoice();
          setTimeout(() => choicePopup.close(), 160); // time to see the check mark
        } else if (event.target === choicePopup || event.target.closest(".popup-close")) choicePopup.close();
      };
    });

    timePicker(time, document.getElementById("timeButton"), document.getElementById("timePopup"));

    // The buttons, and the day on a phone (an empty day shows nothing there), show what is chosen
    const showChosen = () => {
      [service, branchField, time].forEach((field) => {
        if (field) document.getElementById(`${field.name}Button`).textContent = field.selectedOptions[0].text.replace(/ ([AP]M)$/, "\u00a0$1");
      });
      form.querySelector(".day-text").textContent = date.value ? date.value.split("-").reverse().join("/") : t("Choose day");
    };
    form.addEventListener("change", showChosen);
    form.addEventListener("input", showChosen);
    form.addEventListener("reset", () => setTimeout(showChosen));
    showChosen();

    const now = new Date();
    date.min = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

    // The clinic gets the visitor's language and English together
    const both = (text) => (t(text) === en(text) ? en(text) : `${t(text)} / ${en(text)}`);
    const popup = document.getElementById("sendPopup");
    const showPopup = (title, text, inside, buttons = "") => {
      popup.innerHTML = `
        <h2 id="sendTitle">${title}</h2>
        <p>${text}</p>
        ${inside}
        <div class="buttons">${buttons}<button class="button line-dark" data-close>${say("Close")}</button></div>`;
      popup.showModal();
      popup.querySelector("[data-close]").onclick = () => popup.close();
    };
    const sendButton = form.querySelector(".button");
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (preview || sendButton.disabled) return;
      const data = Object.fromEntries(new FormData(form));
      const chosen = [...services, ...allPackages].find((item) => en(item.name) === data.service);
      const age = AGES.find((group) => group.key === data.age);
      const gender = GENDERS.find((item) => item.key === data.gender);
      const branch = branches.find((item) => en(item.name) === data.branch);
      const message = [
        `${both("Appointment request")}: ${en(name)}`,
        `${both("Name")}: ${data.name.trim()}`,
        `${both("Telegram Number")}: ${data.phone.trim()}`,
        `${both("Age")}: ${both(age.label)} (${age.years})`,
        `${both("Gender")}: ${both(gender.label)}`,
        `${both("For")}: ${both(chosen ? chosen.name : data.service)}`,
        branch && `${both("Branch")}: ${both(branch.name)}`,
        `${both("Day")}: ${data.date.split("-").reverse().join("/")}, ${clockTime(data.time)}`,
        data.note.trim() && `${both("Note")}: ${data.note.trim()}`,
      ].filter(Boolean).join("\n");

      let failed = false;
      if (canSendBookings) {
        sendButton.disabled = true;
        sendButton.textContent = t("Sending...");
        const { saved, problem } = await sendBooking({
          name: data.name.trim(), phone: data.phone.trim(), service: data.service, serviceText: t(chosen ? chosen.name : data.service),
          day: data.date, time: data.time, note: data.note.trim(), language: lang, age: data.age, ageYears: age.years, gender: data.gender,
          branch: data.branch, branchText: branch && t(branch.name),
        });
        sendButton.disabled = false;
        sendButton.innerHTML = sendLabel;
        if (saved) {
          const number = bookingNumber(saved);
          const date = saved.sentDay.split("-").reverse().join("/");
          // The private link to our bot. Only a link to Telegram is shown
          const [, bot, code] = /^https:\/\/t\.me\/(\w+)\?start=(\w+)$/.exec(saved.telegram) || [];
          if (code) memory.set(local, "qualitoothTelegram", JSON.stringify([code, ...telegramKeys()].slice(0, 10)));
          // receipt.html inside Telegram sends the receipt to new and old patients. Until it is on in BotFather: the Start button.
          // Telegram knows this patient already: the receipt is in the chat
          const chat = saved.telegramSent ? `https://t.me/${bot}` : saved.telegramApp ? `https://t.me/${bot}?startapp=${code}-${lang}` : saved.telegram;
          const receipt = bot
            ? `<div class="get-receipt">
                <a class="button" target="_blank" rel="noopener" href="${chat}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4 3 11.500l5.500 2L18 7.500l-7 7.500 6.500 4.500Z"/><path d="M8.500 13.500 10 19l2.500-3"/></svg>${say("Get receipt")}</a>
              </div>`
            : "";
          const trial = trialMode ? "<p><b>Trial:</b> this request is saved only in this browser. Open admin/index.html to see it.</p>" : "";
          showPopup(say("Request sent"), say("Thank you. We will contact you to confirm the time."),
            `<p><b>${say("Your request number: {number}", { number })}</b><br>${say("Sent on {date}", { date })}</p>${receipt}${trial}<pre>${number}, ${t("Sent on {date}").replace("{date}", date)}\n${safe(message)}</pre>`);
          form.reset();
          return;
        }
        // The visitor can repair these
        const repair = { phone: "Please check your Telegram number.", day: "Please choose another day." }[problem];
        if (repair) return showPopup(say("Your request was not sent"), say(repair), "");
        failed = problem;
      }

      const text = encodeURIComponent(message);
      const ways = [
        contact.whatsapp && ["WhatsApp", `https://wa.me/${digits(contact.whatsapp).replace("+", "")}?text=${text}`],
        contact.telegram && ["Telegram", `https://t.me/${encodeURIComponent(username(contact.telegram))}?text=${text}`],
        contact.email && ["Email", `mailto:${contact.email}?subject=${encodeURIComponent(both("Appointment request"))}&body=${text}`],
      ].filter(Boolean);

      const title = failed ? "Your request was not sent" : ways.length ? "One more step" : "Online booking opens soon";
      const busy = failed === "busy" ? `${say("Too many requests were sent. Please wait 10 minutes or contact us.")}${gap}` : "";
      showPopup(
        say(title),
        busy + say(ways.length ? "Your request is not sent yet. Choose how to send it to us:" : "Your request was not sent. You can copy it and give it to us when you contact the clinic."),
        `<pre>${safe(message)}</pre>`,
        `${list(ways, ([label, link]) => `<a class="button" target="_blank" rel="noopener" href="${safe(link)}">${say("Send with {way}", { way: t(label) })}</a>`)}
          <button class="button line-dark" data-copy>${say("Copy text")}</button>`,
      );
      popup.querySelector("[data-copy]").onclick = async (click) => {
        const button = click.currentTarget;
        try {
          await navigator.clipboard.writeText(message);
          button.textContent = t("Copied");
        } catch {
          getSelection().selectAllChildren(popup.querySelector("pre"));
          button.textContent = t("Selected, now copy it");
        }
      };
    };
  }

  /* ---------- The banner: load the chosen fonts, keep big text in its place ----------
     A text that is too big for the screen becomes smaller, so it never
     covers the buttons or goes outside. */
  const fontLink = document.getElementById("bannerFonts") || document.createElement("link");
  if (bannerFonts.size) {
    const families = [...bannerFonts].map((file) => `family=${file.replaceAll(" ", "+")}`).join("&");
    const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    if (fontLink.href !== href) Object.assign(fontLink, { id: "bannerFonts", rel: "stylesheet", href });
    document.head.append(fontLink);
  }
  const stage = document.querySelector(".hero-stage");
  if (stage?.querySelector(".styled")) {
    const [big, title, note, picture, buttons] = [".hero-big", "h1", ".hero-note", ".hero-image", ".buttons"].map((name) => stage.querySelector(name));
    const bottom = (item) => item.offsetTop + item.offsetHeight;
    const shrink = (item, tooBig) => {
      let fit = 1;
      item.style.setProperty("--fit", fit);
      while (item.querySelector(".styled") && fit > 0.3 && (item.scrollWidth > item.clientWidth + 1 || tooBig?.())) {
        fit -= 0.05;
        item.style.setProperty("--fit", fit);
      }
    };
    const fitBanner = () => {
      const phone = matchMedia("(max-width: 700px)").matches;
      shrink(big);
      shrink(title, () => bottom(title) > (phone ? picture : buttons).offsetTop);
      shrink(note, () => (phone ? note.offsetTop < bottom(picture) : bottom(note) > stage.clientHeight));
    };
    fitBanner();
    addEventListener("resize", fitBanner, { signal });
    picture.addEventListener("load", fitBanner, { signal });
    document.fonts.addEventListener("loadingdone", fitBanner, { signal });
  }

  /* ---------- Maps: slide the button to open the directions ----------
     It is a normal link, so a tap and the Enter key also open Google Maps.
     --go is the place of the blue part: 0 on the left, 1 on the right (see style.css). */
  document.querySelectorAll(".slide").forEach((slide) => {
    const knob = slide.querySelector(".slide-knob");
    let from = null; // where the finger or the mouse started
    let go = 0;
    let moved = false;
    const place = (value) => {
      go = value;
      slide.style.setProperty("--go", value);
    };
    const letGo = () => {
      from = null;
      slide.classList.remove("moving");
      place(0);
    };
    slide.addEventListener("dragstart", (event) => event.preventDefault());
    slide.addEventListener("pointerdown", (event) => {
      moved = false;
      if (event.isPrimary && event.button === 0) from = event.clientX;
    });
    slide.addEventListener("pointermove", (event) => {
      if (from === null) return;
      const way = event.clientX - from;
      if (!moved) {
        if (Math.abs(way) < 6) return; // still a tap
        moved = true;
        slide.setPointerCapture(event.pointerId);
        slide.classList.add("moving");
      }
      place(Math.min(1, Math.max(0, way / (slide.clientWidth - knob.offsetWidth - 2 * knob.offsetTop))));
    });
    slide.addEventListener("pointerup", (event) => {
      if (from === null) return;
      if (go < 0.15) moved = false; // the finger only shook a little: still a tap
      if (go < 0.6) return letGo();
      from = null;
      slide.classList.remove("moving");
      place(1);
      moved = false;
      // At the end: open the link. An iPhone blocks a new tab after a slide, so a finger opens it in the same tab
      if (event.pointerType === "mouse") slide.click();
      else location.href = slide.href;
      moved = true; // the browser's own click after the slide must not open it again
      setTimeout(letGo, 900);
    });
    slide.addEventListener("pointercancel", letGo);
    slide.addEventListener("click", (event) => {
      if (moved) event.preventDefault();
      if (event.detail) moved = false;
    });
  });

  const hero = document.querySelector(".hero");
  if (hero) waveFlags([...hero.querySelectorAll(".flag")], signal);
  waveCape(document.querySelector(".helper canvas"), signal);

  // The About Us text has the same lines on every screen

  // In the admin page: the service that is being changed stands in front, with its price list open
  if (preview?.service) {
    turnTo(preview.service, true);
    const popup = document.getElementById(`${preview.service}-prices`);
    if (popup) popup.open = true;
  }

  if (preview) return;

  // The tooth and the big word follow the mouse a little
  const lean = (x, y) => {
    hero.style.setProperty("--x", x.toFixed(3));
    hero.style.setProperty("--y", y.toFixed(3));
  };
  hero?.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const box = hero.getBoundingClientRect();
    lean((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5);
  });
  hero?.addEventListener("pointerleave", () => lean(0, 0));

  // The page is made by this file, so go to the #part of the address now
  const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target) {
    turnTo(target.id, true);
    target.scrollIntoView({ behavior: "instant" });
    if (!memory.get(tab, "languageChange")) openPackage(target.id);
  }

  // After a language change: the same place and the same form
  const change = JSON.parse(memory.get(tab, "languageChange") || "null");
  if (change) {
    try { sessionStorage.removeItem("languageChange"); } catch {}
    turnTo(change.service, true);
    if (form) {
      Object.entries(change.form).forEach(([key, value]) => { if (form.elements[key]) form.elements[key].value = value; });
      form.dispatchEvent(new Event("change"));
    }
    const goBack = () => {
      const part = parts()[change.part];
      scrollTo({ top: part ? scrollY + part.getBoundingClientRect().top - change.top : 0, behavior: "instant" });
    };
    goBack();
    const finish = () => {
      goBack();
      // later, so the browser does not move the page itself
      setTimeout(() => { history.scrollRestoration = "auto"; }, 500);
    };
    if (document.readyState === "complete") setTimeout(finish, 100);
    else addEventListener("load", finish, { once: true });
    document.querySelector(".lang .top").focus({ preventScroll: true });
  }

  bringIn(signal, Boolean(change));
}

/* ---------- The wheel of the services ----------
   "place" is the card in front. It can stand between two cards while the wheel turns, and
   it can count on forever: with 5 cards, 5 is the first card again.
   Gives a function that turns the wheel to the service with this id. */
function serviceWheel(wheel, signal, open) {
  const stage = wheel.querySelector(".wheel-cards");
  const cards = [...stage.children];
  const tabs = [...wheel.querySelectorAll(".wheel-tabs button")];
  const dots = [...wheel.querySelectorAll(".wheel-buttons i")];
  const count = cards.length;
  const round = (number) => ((number % count) + count) % count;
  // The shortest way from the front: -1 is the card on the left, 1 is the card on the right
  const awayFrom = (index, from) => {
    const away = round(index - from);
    return away > count / 2 ? away - count : away;
  };
  let place = 0;
  let goal = 0;
  let frame = 0;
  let radius = 0;

  function draw() {
    const width = stage.clientWidth;
    const phone = width < 652;
    radius = phone ? width * 0.48 : Math.min(490, width * 0.4);
    const beside = count < 3 ? Math.PI : 0.4 * Math.PI; // where the next card stands on the circle
    cards.forEach((card, index) => {
      const away = awayFrom(index, place);
      const far = Math.abs(away);
      const angle = far <= 1 ? far * beside : beside + ((far - 1) / (count / 2 - 1)) * (Math.PI - beside);
      const back = (1 - Math.cos(angle)) / 2; // 0 is the front, 1 is the back of the wheel
      const x = Math.sign(away) * Math.sin(angle) * radius;
      card.style.zIndex = Math.round(100 * (1 - back));
      card.style.setProperty("--back", back.toFixed(3));
      const blur = Math.round(Math.min(phone ? 3 : 5, back * (phone ? 6 : 10)) * 2) / 2;
      Object.assign(card.firstElementChild.style, {
        transform: `translate(${x.toFixed(1)}px, ${(back * (phone ? -84 : -156)).toFixed(1)}px) scale(${(1 - 0.4 * back).toFixed(4)})`,
        filter: blur ? `blur(${blur}px)` : "",
      });
    });
  }

  function mark() {
    const front = round(goal);
    cards.forEach((card, index) => {
      card.classList.toggle("front", index === front);
      card.setAttribute("aria-hidden", index !== front);
      card.querySelector(".see-more").tabIndex = index === front ? 0 : -1;
    });
    dots.forEach((dot, index) => dot.classList.toggle("on", index === front));
    tabs.forEach((tab, index) => tab.setAttribute("aria-pressed", index === front));
    // On a phone the buttons are wider than the screen: show the chosen one
    const row = tabs[front]?.parentElement;
    row?.scrollTo({ left: tabs[front].offsetLeft - (row.clientWidth - tabs[front].offsetWidth) / 2 });
  }

  function turn(to, atOnce) {
    cancelAnimationFrame(frame);
    goal = to;
    mark();
    const from = place;
    const start = performance.now();
    const time = atOnce || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600;
    const step = (now) => {
      const part = time ? Math.min(1, Math.max(0, now - start) / time) : 1;
      place = from + (to - from) * (1 - (1 - part) ** 3);
      if (part === 1) place = goal = round(to);
      else frame = requestAnimationFrame(step);
      draw();
    };
    step(start);
  }
  const turnToCard = (index, atOnce) => turn(goal + awayFrom(index, goal), atOnce);

  wheel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-step]");
    if (button) return turn(goal + Number(button.dataset.step));
    const tab = tabs.indexOf(event.target.closest(".wheel-tabs button"));
    if (tab >= 0) return turnToCard(tab);
    const card = event.target.closest(".service");
    if (!card) return;
    if (card.classList.contains("front")) open(card.id);
    else turnToCard(cards.indexOf(card));
  });
  wheel.addEventListener("keydown", (event) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const inCard = stage.contains(document.activeElement);
    const onTab = tabs.includes(document.activeElement);
    turn(goal + by);
    if (inCard) cards[round(goal)].querySelector(".see-more").focus({ preventScroll: true });
    if (onTab) tabs[round(goal)].focus({ preventScroll: true });
  });

  /* A finger or the mouse pulls the wheel. Up and down still moves the page (touch-action in style.css) */
  let pull = null;
  stage.addEventListener("pointerdown", (event) => {
    if (event.button || count < 2 || !event.isPrimary) return;
    pull = { x: event.clientX, place, moved: false };
  });
  stage.addEventListener("pointermove", (event) => {
    if (!pull || !event.isPrimary) return;
    const by = event.clientX - pull.x;
    if (!pull.moved) {
      if (Math.abs(by) < 8) return;
      cancelAnimationFrame(frame);
      stage.setPointerCapture(event.pointerId);
      pull = { x: event.clientX, place, moved: true };
      return;
    }
    place = pull.place - by / radius;
    draw();
  });
  const letGo = (event) => {
    if (!pull?.moved) return (pull = null);
    const by = event.clientX - pull.x;
    const start = Math.round(pull.place);
    let to = Math.round(place);
    // A short quick pull also goes to the next card
    if (to === start && Math.abs(by) > 24 && event.type === "pointerup") to -= Math.sign(by);
    pull = null;
    turn(to);
    // The click that comes after a pull must not open a card
    const stop = (click) => { click.stopPropagation(); click.preventDefault(); };
    stage.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => stage.removeEventListener("click", stop, { capture: true }), 50);
  };
  stage.addEventListener("pointerup", letGo);
  stage.addEventListener("pointercancel", letGo);

  const size = new ResizeObserver(draw);
  size.observe(stage);
  signal.addEventListener("abort", () => { size.disconnect(); cancelAnimationFrame(frame); });
  wheel.classList.toggle("alone", count < 2);
  turn(0, true);
  return (id, atOnce) => {
    const index = cards.findIndex((card) => card.id === id);
    if (index >= 0) turnToCard(index, atOnce);
  };
}

// Loads a script once
const scripts = {};
const loadScript = (src) =>
  (scripts[src] ??= new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement("script"), { src, onload: resolve, onerror: reject });
    document.head.append(script);
  }).catch((error) => {
    delete scripts[src];
    throw error;
  }));

/* ---------- Things arrive softly while the visitor scrolls ----------
   "wait" hides a thing until it is on the screen, "arrive" plays the animation
   (see style.css). If this does not work, everything is simply visible. */
const ARRIVING = `.intro > *, .wheel-tabs button, .wheel-cards, .package-group > :first-child, .package,
  .team > :not(ul), .person, .team-photos li, .awards li, .two > :not(.intro), #bookingForm > *, .branch > h2, .branch > h3, .map, .map-foot, .strip,
  .help-logo, .help-words > :not(ul), .chats li`;

function bringIn(signal, skipSeen) {
  if (!window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const arrive = (entries, watcher) =>
    entries.filter((entry) => entry.isIntersecting).forEach(({ target }, index) => {
      watcher.unobserve(target);
      target.style.setProperty("--wait", `${Math.min(index, 8) * 60}ms`); // one after the other
      target.classList.replace("wait", "arrive");
    });
  const inPage = new IntersectionObserver(arrive, { rootMargin: "0px 0px -60px" });
  const inFooter = new IntersectionObserver(arrive); // the end of the page cannot scroll higher
  signal.addEventListener("abort", () => [inPage, inFooter].forEach((watcher) => watcher.disconnect()));

  const items = [...document.querySelectorAll(ARRIVING)].filter((item) => {
    const { top, bottom } = item.getBoundingClientRect();
    return bottom >= 0 && !(skipSeen && top < innerHeight);
  });
  items.forEach((item) => {
    item.classList.add("wait");
    (item.closest("footer") ? inFooter : inPage).observe(item);
  });
}

/* =====================================================
   THE DATABASE (Supabase)
   The key in data/supabase.js is public: with it, visitors can only read the
   website words and send a booking. They can never read bookings.
   Without a database, on your own computer, everything stays in this browser
   (trial mode), so you can try the admin page first.
   ===================================================== */
const DATABASE = window.SUPABASE?.url ? window.SUPABASE : null;
const onThisComputer = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
const trialMode = !DATABASE && !window.SUPABASE?.problem && onThisComputer;
const canSendBookings = Boolean(DATABASE) || trialMode;

function askDatabase(path, data, wait) {
  return fetch(`${DATABASE.url}/rest/v1/${path}`, {
    method: data ? "POST" : "GET",
    headers: { apikey: DATABASE.key, "Content-Type": "application/json" },
    body: data && JSON.stringify(data),
    signal: AbortSignal.timeout(wait),
  });
}

// The same groups are in admin/admin.js, setup.sql and telegram-alerts.sql
const AGES = [
  { key: "kid", label: "Baby & Kids", years: "0–12", icon: '<circle cx="24" cy="26" r="15"/><path d="M24 11c-3-5 4-8 5-4"/><path d="M18.500 24v.1M29.500 24v.1" stroke-width="3.500"/><path d="M18 30c2.500 5 9.500 5 12 0Z"/>' },
  { key: "teen", label: "Teenager", years: "13–17", icon: '<path d="M10 23C9 5 39 5 38 23"/><path d="M10 22c7 0 12-2 15-6 3 4 7 6 13 6"/><path d="M10 22v4a14 14 0 0 0 28 0v-4"/><path d="M18.500 27v.1M29.500 27v.1" stroke-width="3.500"/><path d="M19.500 33c2.500 2.500 6.500 2.500 9 0"/>' },
  { key: "adult", label: "Adult", years: "18–49", icon: '<circle cx="24" cy="16" r="9.500"/><path d="M14.500 15c5 0 9-2 11-5 2 3 4.500 4.500 8 5"/><path d="M20.500 19.500c2 2 5 2 7 0"/><path d="M7 43c0-9 6-13 12-13l5 5 5-5c6 0 12 4 12 13"/><path d="m24 35-2 8h4Z"/>' },
  { key: "senior", label: "Senior", years: "50+", icon: '<circle cx="24" cy="25" r="15"/><path d="M9.500 21c-4-3-1-9 3-8M38.500 21c4-3 1-9-3-8"/><circle cx="18" cy="24" r="4.500"/><circle cx="30" cy="24" r="4.500"/><path d="M22.500 24h3M19 33.500c3 2.500 7 2.500 10 0"/><path d="M18 14.500c4-1.500 8-1.500 12 0"/>' },
];

// The same words are in admin/admin.js, setup.sql and telegram-alerts.sql
const GENDERS = [
  { key: "male", label: "Male", icon: '<path d="M14 20c-2-10 3-15 11-15 7 0 11 5 9 14"/><path d="M14.500 17v4.500a9.500 9.500 0 0 0 19 0V17c-4 .3-7-1-8.500-4-2 2.500-6 4-10.500 4Z"/><path d="M20 21.500v.1M28 21.500v.1" stroke-width="3"/><path d="M21 26c1.800 1.600 4.200 1.600 6 0"/><path d="M7 43.500c0-7 5-10.500 12-11.500 1.500 4 8.500 4 10 0 7 1 12 4.500 12 11.500"/>' },
  { key: "female", label: "Female", icon: '<path d="M19 34c-4 1-8 .5-10.500-1.500C12 29 11.500 24 11.500 18 11.500 9.500 16.500 5 24 5s12.500 4.500 12.500 13c0 6-.5 11 3 14.500-2.500 2-6.500 2.500-10.500 1.500"/><path d="M15 19v2.500a9 9 0 0 0 18 0V19c-5-.5-9-3-11-7-1 3.500-3.500 6-7 7Z"/><path d="M20 22.500v.1M28 22.500v.1" stroke-width="3"/><path d="M21 26.500c1.800 1.600 4.200 1.600 6 0"/><path d="M8 43.500c.5-4 3-6.500 6.500-8M40 43.500c-.5-4-3-6.500-6.500-8M19 34c1 4 9 4 10 0"/>' },
];

/* ---------- The icons of the services in "What do you need?" ----------
   Found by the id of the service, so a new name in the admin page keeps the icon.
   A service without an icon here shows the tooth of the logo. The colors are in style.css. */
const SERVICE_ICONS = {
  "kid-patient": '<path class="tint" d="M24 13.500c-3-1.700-5.700-2.500-8.500-2.500C9.500 11 6 15 6 20.500c0 4.500 2 7.500 3 12 1 4.700 1.700 9.500 5.200 9.500 4 0 3.600-7.500 9.800-7.500s5.800 7.500 9.800 7.500c3.500 0 4.200-4.800 5.200-9.500 1-4.500 3-7.500 3-12 0-5.500-3.500-9.500-9.500-9.500-2.800 0-5.500.8-8.500 2.500Z"/><path d="M24 13.500c-4.500-5 2.500-10.500 5-5.500"/><path d="M17.500 21v.1M30.500 21v.1" stroke-width="4"/><path d="M18.500 26c2 4 9 4 11 0"/>',
  "general-service": '<path class="tint" d="M21 9.500C18 7.800 15.500 7 13 7 7.500 7 4 11 4 16.500c0 4.700 2 7.700 3 12.500 1 5 1.700 12 5 12 4 0 3-11.500 9-11.500S26 41 30 41c3.300 0 4-7 5-12 1-4.800 3-7.800 3-12.500C38 11 34.500 7 29 7c-2.500 0-5 .8-8 2.500Z"/><path class="gap" d="m35.700 37.500 6.800 7.500"/><circle class="gap" cx="30.500" cy="31.500" r="8"/><path d="m35.700 37.500 6.800 7.500" stroke-width="3"/><circle class="white" cx="30.500" cy="31.500" r="8"/><path d="M26.500 31.500a4 4 0 0 1 4-4"/>',
  implant: '<path class="tint" d="M29.500 6.200c-3 1.700-6.500-1.200-9.300-2.700C17.500 2 11 1.800 8.800 8c-2 6 1.700 15.300 4.700 18.500 2.700 2.800 6.500.3 10.500.3s7.800 2.500 10.500-.3C37.500 23.300 41.200 14 39.200 8 37 1.800 31 2.200 27.500 3.800"/><path d="M13 13c-.3-3 .7-5.300 3-6"/><path d="M17.500 31.500h13" stroke-width="3"/><path d="m18.500 37.500 11-2.500M19.500 42l9-2M21.500 46l5.500-1.200" stroke-width="2.800"/>',
  ortho: '<path class="tint" d="M15.500 14.500C22 13.500 27 7 34 7c5.500 0 9 4 9 9.500 0 4.500-2 8-3 12.500-1 5-1.700 13-5.200 13C30.500 42 30.500 30.500 24 30.500S17.500 42 13.200 42C9.700 42 9 34 8 29 7 24.500 5 21 5 16.500 5 11 8.500 7 14 7c3.500 0 6 1.300 9 3"/><path d="M5 21.500c10 3.500 28 3.500 38 0"/><rect class="white" x="8.300" y="19.500" width="5.600" height="7.500" rx="1.800"/><rect class="white" x="16.900" y="20" width="5.600" height="7.500" rx="1.800"/><rect class="white" x="25.500" y="20" width="5.600" height="7.500" rx="1.800"/><rect class="white" x="34.100" y="19.500" width="5.600" height="7.500" rx="1.800"/>',
  crown: '<path class="tint" d="M24 4.500C21.500 2.500 19.500 2 17.300 2 12 2 8.700 6 9.400 11l1.600 9c4-4.300 22-4.300 26 0l1.600-9C39.300 6 36 2 30.700 2 28.500 2 26.500 2.500 24 4.500Z"/><path d="M11 20c.5 1.800 3 3 6.500 3.500M37 20c-.5 1.800-3 3-6.500 3.500"/><path d="M13.500 10.500c0-2.500 1.500-4 4-4"/><path class="tint" d="M15.500 28c2-1.500 2.500-3 2.500-5.500 0-1.800.8-2.500 2.500-2.500h7c1.700 0 2.500.7 2.500 2.500 0 2.500.5 4 2.500 5.500"/><path d="M11.500 28h25l-2.800 6.500c-.7 5-1.500 8-3 10.500-1 1.600-3.200 1-3.200-1 0-5-.8-9-3.500-9s-3.500 4-3.500 9c0 2-2.200 2.600-3.200 1-1.500-2.500-2.300-5.500-3-10.500Z"/>',
};

/* ---------- Booking times ----------
   Patients can choose 8:00 AM to 6:00 PM, every 15 minutes. The clinic works from 8 AM to 7 PM. */
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const MINUTES = ["00", "15", "30", "45"];
const LAST_TIME = "18:00";
const timeOf = (hourRow, minuteRow) => `${String(HOURS[hourRow]).padStart(2, "0")}:${MINUTES[minuteRow]}`;
const TIMES = HOURS.flatMap((_, hour) => MINUTES.map((_, minute) => timeOf(hour, minute))).filter((time) => time <= LAST_TIME);
// "14:15" is shown as 2:15 PM. The same in admin/admin.js
const clockTime = (time) => {
  const [hour, minute] = time.split(":");
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? "AM" : "PM"}`;
};

/* The time picker looks like the one of an iPhone, on every phone and computer. It has three
   wheels, and shows only the times above. An hour is always AM or always PM (8 to 11 is AM, 12 to 6
   is PM), so the AM/PM wheel turns with the hour. */
const WHEELS = [["Hour", HOURS.map((hour) => hour % 12 || 12)], ["Minutes", MINUTES], ["AM or PM", ["AM", "PM"]]];
function timePicker(field, button, popup) {
  const ROW = 44; // the height of one row, the same as in style.css
  const FIRST_PM = HOURS.indexOf(12);
  const wheels = [...popup.querySelectorAll(".wheel")].map((list) => ({ list, rows: [...list.children], timer: 0, byHand: false, held: false }));
  const [hours, minutes, halves] = wheels;
  let chosen = [0, 0, 0]; // the row of each wheel

  // Rows far from the middle turn away, like on a real wheel
  const paint = ({ list, rows }) => rows.forEach((row, index) => {
    const angle = Math.max(-1.5, Math.min(1.5, (index - list.scrollTop / ROW) * 0.35));
    const middle = Math.abs(angle) < 0.17;
    row.firstChild.style.transform = `translateY(${(Math.sin(angle) / 0.35) * ROW - (index * ROW - list.scrollTop)}px) scaleY(${Math.cos(angle)})`;
    row.firstChild.style.opacity = middle ? 1 : Math.max(0, 0.62 - Math.abs(angle) * 0.36) * (row.ariaDisabled === "true" ? 0.4 : 1);
  });
  const show = (smooth) => {
    wheels.forEach((wheel, number) => {
      wheel.rows.forEach((row, index) => {
        row.ariaSelected = String(index === chosen[number]);
        if (wheel === minutes) row.ariaDisabled = String(!TIMES.includes(timeOf(chosen[0], index)));
      });
      if (Math.abs(wheel.list.scrollTop - chosen[number] * ROW) > 1)
        wheel.list.scrollTo({ top: chosen[number] * ROW, behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
      paint(wheel);
    });
  };
  const save = () => {
    field.value = timeOf(chosen[0], chosen[1]);
    field.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const choose = (wheel, row) => {
    let [hour, minute] = chosen;
    if (wheel === hours) hour = row;
    if (wheel === minutes) minute = row;
    if (wheel === halves && row !== chosen[2]) hour = row ? FIRST_PM : 0;
    if (!TIMES.includes(timeOf(hour, minute))) minute = 0; // 6:15 PM becomes 6:00 PM
    chosen = [hour, minute, hour < FIRST_PM ? 0 : 1];
    save();
    show(true);
  };
  // The wheel stopped: take the row in the middle
  const stop = (wheel) => {
    clearTimeout(wheel.timer);
    if (!wheel.byHand || wheel.held) return;
    wheel.byHand = false;
    choose(wheel, Math.max(0, Math.min(wheel.rows.length - 1, Math.round(wheel.list.scrollTop / ROW))));
  };

  wheels.forEach((wheel, number) => {
    const { list, rows } = wheel;
    let lastTurn = 0;
    const turn = (step) => {
      const row = chosen[number] + step;
      if (rows[row]) choose(wheel, row);
    };
    const stopSoon = () => {
      clearTimeout(wheel.timer);
      wheel.timer = setTimeout(stop, 130, wheel);
    };
    list.addEventListener("scroll", () => {
      paint(wheel);
      stopSoon();
    });
    // While a finger holds the wheel, it does not turn by itself
    list.addEventListener("touchstart", () => { wheel.byHand = wheel.held = true; }, { passive: true });
    ["touchend", "touchcancel"].forEach((end) => list.addEventListener(end, () => {
      wheel.held = false;
      stopSoon();
    }));
    list.addEventListener("wheel", (event) => {
      event.preventDefault();
      if (Math.abs(event.deltaY) < 4 || event.timeStamp - lastTurn < 90) return;
      lastTurn = event.timeStamp;
      turn(Math.sign(event.deltaY));
    }, { passive: false });
    list.addEventListener("click", (event) => {
      const row = rows.indexOf(event.target.closest("li"));
      wheel.byHand = false;
      if (row >= 0) choose(wheel, row);
    });
    list.addEventListener("keydown", (event) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (event.key === "Enter") popup.close();
      if (!step) return;
      event.preventDefault();
      turn(step);
    });
  });

  button.onclick = () => {
    const [hour, minute] = (field.value || TIMES[0]).split(":");
    chosen = [HOURS.indexOf(Number(hour)), MINUTES.indexOf(minute), hour < 12 ? 0 : 1];
    // Opened where the patient looks, or Android moves the page to the top
    const place = scrollY;
    popup.style.top = `${place}px`;
    popup.showModal();
    scrollTo({ top: place, behavior: "instant" });
    // Above the field, or under it when there is no space
    let box = button.getBoundingClientRect();
    const space = popup.offsetHeight + 22;
    const above = box.top > space + 68 || box.top > innerHeight - box.bottom;
    // A low screen, for example inside Telegram: move the page a little, so the field stays visible
    const missing = space - (above ? box.top : innerHeight - box.bottom);
    if (missing > 0 && innerHeight > space + box.height) {
      scrollBy({ top: above ? -missing : missing, behavior: "instant" });
      box = button.getBoundingClientRect();
    }
    const left = Math.max(12, Math.min(box.left + (box.width - popup.offsetWidth) / 2, document.documentElement.clientWidth - popup.offsetWidth - 12));
    popup.classList.toggle("under", !above);
    popup.style.left = `${left + scrollX}px`;
    popup.style.top = `${scrollY + (above ? Math.max(8, box.top - popup.offsetHeight - 14) : box.bottom + 14)}px`;
    popup.style.setProperty("--arrow", `${box.left + box.width / 2 - left}px`);
    show(false);
    popup.focus({ preventScroll: true }); // not on a wheel: Safari would draw a frame around it
  };
  popup.querySelector("[data-reset]").onclick = () => {
    wheels.forEach((wheel) => { wheel.byHand = false; });
    chosen = [0, 0, 0];
    show(true);
    field.value = "";
    field.dispatchEvent(new Event("change", { bubbles: true }));
  };
  popup.querySelector(".time-done").onclick = () => {
    wheels.forEach(stop); // also a wheel that still turns
    save();
    popup.close();
  };
  popup.addEventListener("click", (event) => {
    if (event.target !== popup) return;
    const box = popup.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
      wheels.forEach(stop);
      popup.close();
    }
  });
  // A closed wheel has no position, so nothing is read from it
  popup.addEventListener("close", () => wheels.forEach((wheel) => { wheel.byHand = wheel.held = false; }));
}

/* ---------- Send a booking ---------- */
// The numbers start again at #QT01 each day (Cambodia time), so the day is always next to the number.
// A booking without a number shows its id, for example #1042. The same in admin/admin.js
const bookingNumber = ({ id, dayNumber }) => (dayNumber ? `#QT${String(dayNumber).padStart(2, "0")}` : `#${id}`);
const clinicToday = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Phnom_Penh" }); // 2026-12-31

// The secret words of the bookings from this browser, so a returning patient gets the receipt without pressing Start
const telegramKeys = () => {
  try { return JSON.parse(memory.get(local, "qualitoothTelegram")) || []; } catch { return []; }
};
let lastBooking = {}; // the same request sent again keeps its key, so it is saved only once
async function sendBooking(booking) {
  const text = JSON.stringify(booking);
  if (lastBooking.text !== text) {
    const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    lastBooking = { text, key };
  }
  try {
    let answer;
    if (trialMode) answer = saveTrialBooking(booking);
    else {
      const response = await askDatabase("rpc/place_booking", { booking: { ...booking, telegramKeys: telegramKeys() }, booking_key: lastBooking.key }, 15000);
      answer = await response.json();
      if (!response.ok) return { problem: answer.message || "database" };
    }
    if (!answer?.number) return { problem: answer?.problem || "database" };
    lastBooking = {};
    return { saved: { id: answer.number, dayNumber: answer.dayNumber, sentDay: answer.sentDay || clinicToday(), telegram: answer.telegram, telegramSent: answer.telegramSent === true, telegramApp: answer.telegramApp === true } };
  } catch {
    return { problem: "database" };
  }
}

function saveTrialBooking(booking) {
  if (booking.phone.replace(/[^\d០-៩]/g, "").length < 6) return { problem: "phone" };
  const bookings = JSON.parse(memory.get(local, "qualitoothTrialBookings") || "[]");
  const id = Math.max(1000, ...bookings.map((item) => item.id)) + 1;
  const sentDay = clinicToday();
  const dayNumber = Math.max(0, ...bookings.filter((item) => item.sentDay === sentDay).map((item) => item.dayNumber)) + 1;
  bookings.unshift({ id, dayNumber, sentDay, created: new Date().toISOString(), status: "new", ...booking });
  return memory.set(local, "qualitoothTrialBookings", JSON.stringify(bookings)) ? { number: id, dayNumber, sentDay } : {};
}

/* ---------- Load the words ----------
   1. from the database  2. the last ones this browser saw  3. data/content.js */
const readSaved = (key) => {
  try { return JSON.parse(memory.get(local, key)); } catch { return null; }
};
// Something that is missing comes from data/content.js
const complete = (data) => ({
  ...window.SITE,
  ...data,
  services: window.realServices(data?.services || window.SITE.services),
  team: window.realTeam(data?.team || window.SITE.team),
  packageGroups: window.realPackages(data?.packageGroups || window.SITE.packageGroups),
  branches: window.realBranches(data?.branches || window.SITE.branches),
  contact: window.realContact(data?.contact),
  home: { ...window.SITE.home, ...data?.home },
  texts: window.realTexts(data?.texts),
});

async function loadContent() {
  if (trialMode) return readSaved("qualitoothTrialContent");
  if (!DATABASE) return null;
  const before = readSaved("qualitoothContent");
  try {
    const response = await askDatabase("site_content?select=data&id=eq.1", null, before ? 2500 : 5000);
    if (!response.ok) return before;
    const rows = await response.json();
    const data = rows[0]?.data || null;
    memory.set(local, "qualitoothContent", JSON.stringify(data));
    return data;
  } catch {
    return before;
  }
}

/* ---------- The live preview inside the admin page ---------- */
let previewShown = false;
let previewPart = "";
addEventListener("message", (event) => {
  const fromAdmin = parent !== window && event.source === parent && (event.origin === location.origin || location.protocol === "file:");
  if (!fromAdmin || event.data?.type !== "qualitooth-preview") return;
  const place = scrollY;
  document.documentElement.classList.add("preview");
  previewPart = event.data.show || previewPart;
  const listPlace = document.querySelector(".service-popup[open] .price-list")?.scrollTop || 0;
  drawSite(complete(event.data.content), { lang: event.data.lang, service: previewPart });
  document.querySelector(".service-popup[open] .price-list")?.scrollTo(0, listPlace);
  const target = event.data.show && document.getElementById(event.data.show);
  // Not scrollIntoView: that also moves the admin page around the preview
  const top = target ? scrollY + target.getBoundingClientRect().top - 110 : event.data.show ? 0 : place;
  scrollTo({ top, behavior: "instant" });
  previewShown = true;
});

async function start() {
  if (parent !== window) {
    // Inside the admin page: it sends the words that are being edited
    parent.postMessage({ type: "qualitooth-preview-ready" }, "*");
    await new Promise((done) => setTimeout(done, 1500));
    if (previewShown) return;
  }
  const data = await loadContent();
  if (previewShown) return;
  try {
    drawSite(complete(data));
  } catch (error) {
    console.error(error);
    drawSite(window.SITE); // never show an empty page
  }
}
start();
