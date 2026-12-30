/* =====================================================
   QUALITOOTH DENTAL CLINIC: THE FIRST WORDS ON THE WEBSITE
   After you save in the admin page, the website uses the words from there.
   Then change words in the admin page, not here.
   -----------------------------------------------------
   Change the text between the quote marks " ". Then save.
   Leave something empty ("") if you do not have it yet:
   the website then shows a polite "ask us" or "coming soon".
   The Khmer and Chinese words are in data/translations.js. If you change
   English words here, change the same English words there too.
   ===================================================== */
window.SITE = {
  name: "Qualitooth Dental Clinic",

  /* ---------- 1. CONTACT: please fill these in ---------- */
  contact: {
    phone: "", // for example "012 345 678"
    whatsapp: "", // number with country code, only digits: "85512345678"
    telegram: "", // Telegram username without @: "qualitooth"
    messenger: "492115110944401", // Facebook page username, the last part of your m.me link: "qualitooth"
    email: "",
    facebook: "", // full link: "https://www.facebook.com/..."
    address: "",
    map: "", // name or address as it is on Google Maps
    hours: [
      // { days: "Monday to Saturday", time: "8am to 6pm" },
      // { days: "Sunday", time: "Closed" },
    ],
  },

  /* ---------- BRANCHES: THE MAPS ON THE WEBSITE ----------
     Change them in the admin page, at "Maps".
     map: in Google Maps click Share, then "Embed a map", and copy only the link after src= */
  branches: [
    {
      name: "Tuol Kouk Branch",
      address: "#79, St. 608, Sangkat Boeng Kak 2, Khan Tuol Kouk, Phnom Penh, Cambodia",
      phone: "012 32 20 52 / 098 32 20 52",
      map: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2501.1654024668205!2d104.8930911936668!3d11.572392753953169!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31095115330b79a7%3A0xb684fd8a6b34434a!2sQualitooth%20Dental%20Clinic!5e1!3m2!1sen!2skh!4v1798253077322!5m2!1sen!2skh",
    },
    {
      name: "Tuol Svay Prey Branch",
      address: "#114, St. 193 corner 366, Sangkat Tuol Svay Prey 1, Khan Boeng Keng Kang, Phnom Penh, Cambodia",
      phone: "017 32 20 52 / 016 32 20 52",
      map: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d6026.418235248292!2d104.91056287653178!3d11.547981028762608!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x310951c04f8d24bf%3A0x4ceac02f978d4c82!2sQualitooth%20Dental%20Clinic!5e1!3m2!1sen!2skh!4v1798251851693!5m2!1sen!2skh",
    },
  ],

  /* ---------- 2. HOME PAGE ---------- */
  home: {
    // small and title: bottom right. noteTitle and text: top left
    small: "Kids love us;",
    title: "Adults trust us!",
    big: "QUALITOOTH", // the big word behind the tooth
    image: "images/tooth-3d.webp", // a picture without background (PNG or WebP)
    noteTitle: "Qualitooth is the German standard",
    text: "dental clinic in Cambodia.",
    welcomeTitle: "Welcome to Qualitooth",
    welcome:
      "Going to the dentist is easier when you know what to expect. Here you can see what we treat, what it costs and who will look after you, before you book.",
  },

  /* ---------- 3. OUR SERVICE & PRICE LIST ----------
     price: "$20", "$20 to $40", "From $20"... or "" for "Ask us" */
  services: [
    {
      id: "kid-patient",
      name: "Kid Patient",
      short: "Gentle visits for baby teeth and growing smiles.",
      text: "We take the time to let children look around, ask questions and feel safe before we start. Regular visits help them keep healthy teeth as they grow.",
      prices: [
        { name: "Check-up for children", price: "" },
        { name: "Cleaning and fluoride", price: "" },
        { name: "Sealant", price: "" },
        { name: "Baby tooth filling", price: "" },
        { name: "Baby tooth extraction", price: "" },
      ],
    },
    {
      id: "general-service",
      name: "General Service",
      short: "Check-ups, cleaning, fillings and tooth pain.",
      text: "The everyday care that keeps your teeth and gums healthy. If something hurts, start here and we will find out why.",
      prices: [
        { name: "Check-up and consultation", price: "" },
        { name: "Dental X-ray", price: "" },
        { name: "Scaling and polishing", price: "" },
        { name: "Filling", price: "" },
        { name: "Root canal treatment", price: "" },
        { name: "Tooth extraction", price: "" },
      ],
    },
    {
      id: "implant",
      name: "Implant",
      short: "A fixed replacement for a missing tooth.",
      text: "An implant is a small post placed in the jaw bone. It holds a new tooth. We first check your mouth and explain each step, the time it takes and the cost.",
      prices: [
        { name: "Implant consultation", price: "" },
        { name: "Single implant", price: "" },
        { name: "Crown on implant", price: "" },
        { name: "Bone graft", price: "" },
      ],
    },
    {
      id: "ortho",
      name: "Ortho",
      short: "Braces and aligners for straighter teeth.",
      text: "Orthodontic treatment moves teeth into a better position. It can help both your smile and your bite, for teenagers and for adults.",
      prices: [
        { name: "Ortho consultation", price: "" },
        { name: "Metal braces", price: "" },
        { name: "Ceramic braces", price: "" },
        { name: "Clear aligners", price: "" },
        { name: "Retainer", price: "" },
      ],
    },
    {
      id: "crown",
      name: "Crown",
      short: "A strong cover for a weak or broken tooth.",
      text: "A crown covers the whole tooth to protect it and give back its shape. We match the colour to the teeth around it.",
      prices: [
        { name: "Porcelain and metal crown", price: "" },
        { name: "Zirconia crown", price: "" },
        { name: "Full ceramic crown", price: "" },
        { name: "Bridge, per tooth", price: "" },
      ],
    },
  ],

  /* ---------- 4. PACKAGES ----------
     price: "$91", or "" for "Ask for price"
     includes: "Scaling x2" shows Scaling, and x2 at the end of the line */
  packageGroups: [
    {
      title: "For one or two",
      packages: [
        {
          id: "single",
          name: "Single Package",
          text: "1 year dental care for one person.",
          price: "$91",
          picture: "images/Packages/single.jpg",
          includes: ["Scaling x2", "Filling x2", "Fluoride application x2"],
        },
        {
          id: "double",
          name: "Double Package",
          text: "1 year dental care for two people.",
          price: "$172",
          picture: "images/Packages/double.jpg",
          includes: ["Scaling x4", "Filling x4", "Fluoride application x4"],
        },
      ],
    },
    {
      title: "For families",
      packages: [
        {
          id: "family-1",
          name: "Family of 1 Package",
          text: "1 year dental care for parents with 1 child.",
          price: "$333",
          picture: "images/Packages/family-1.jpg",
          includes: ["Scaling x6", "Filling x6", "Sealant x4", "Fluoride application x6"],
        },
        {
          id: "family-2",
          name: "Family of 2 Package",
          text: "1 year dental care for parents with 2 children.",
          price: "$474",
          picture: "images/Packages/family-2.jpg",
          includes: ["Scaling x8", "Filling x8", "Sealant x8", "Fluoride application x8"],
        },
        {
          id: "family-3",
          name: "Family of 3 Package",
          text: "1 year dental care for parents with 3 children.",
          price: "$605",
          picture: "images/Packages/family-3.jpg",
          includes: ["Scaling x10", "Filling x10", "Sealant x12", "Fluoride application x10"],
        },
      ],
    },
    {
      title: "For life's big moments",
      packages: [
        {
          id: "pre-wedding",
          name: "Pre-wedding Package",
          text: "1 year dental care for 2 persons, before the big day.",
          price: "$280",
          picture: "images/Packages/pre-wedding.jpg",
          includes: ["Panoramic X-ray x1", "Extraction x2", "Root canal treatment x2", "Filling x4", "Scaling x4"],
        },
        {
          id: "pre-pregnancy",
          name: "Pre-pregnancy Package",
          text: "1 year dental care before you start a pregnancy.",
          price: "$280",
          picture: "images/Packages/pre-pregnancy.jpg",
          includes: ["Scaling x2", "Filling x4", "Root canal treatment x2", "Extraction x2", "Panoramic X-ray x1"],
        },
        {
          id: "pregnant-women",
          name: "Pregnant Women Package",
          text: "1 year dental care during your pregnancy.",
          price: "$280",
          picture: "images/Packages/pregnant-women.jpg",
          includes: ["Scaling x4", "Filling x4", "Root canal treatment x2", "Extraction x2", "Panoramic X-ray x1"],
        },
      ],
    },
  ],

  /* ---------- 5. DOCTOR AND DENTIST ----------
     Put the photos in the images folder, for example "images/dr-dara.jpg".
     Copy a line to add a person. Delete a line to remove one. */
  team: [
    {
      id: "doctor",
      name: "Doctor",
      text: "The co-founders of our clinic.",
      people: [
        { name: "Keo Lundi, DBA", position: "Co-founder", photo: "images/Doctors and dentists/keo-lundi.jpg" },
        { name: "Dr. Cheang Mengchou", position: "Co-founder & Prosthodontist", photo: "images/Doctors and dentists/cheang-mengchou.jpg" },
        { name: "Dr. Cheang Pengleang", position: "Co-founder & Oral Surgeon", photo: "images/Doctors and dentists/cheang-pengleang.jpg" },
        { name: "Dr. Heng Sreynich", position: "Co-founder & Orthodontist", photo: "images/Doctors and dentists/heng-sreynich.jpg" },
      ],
    },
    {
      id: "dentist",
      name: "Dentist",
      text: "The dentists who look after you at every visit.",
      people: [
        { name: "Dr. Chhay Kim", position: "Dentist", photo: "images/Doctors and dentists/chhay-kim.jpg" },
        { name: "Dr. Sambath Darady", position: "Dentist", photo: "images/Doctors and dentists/sambath-darady.jpg" },
        { name: "Dr. Bun Gechkeang", position: "Dentist", photo: "images/Doctors and dentists/bun-gechkeang.jpg" },
        { name: "Dr. Lim Vouch", position: "Dentist", photo: "images/Doctors and dentists/lim-vouch.jpg" },
        { name: "Dr. Ham Menglin", position: "Dentist", photo: "images/Doctors and dentists/ham-menglin.jpg" },
        { name: "Dr. Srun Somavutin", position: "Dentist", photo: "images/Doctors and dentists/srun-somavutin.jpg" },
      ],
    },
  ],

  /* ---------- MEET OUR TEAM: PHOTOS UNDER THE DENTISTS ----------
     Add them in the admin page, at "Meet our team". 8 photos is the most.
     Without photos, visitors do not see this part. */
  teamPhotos: [
    "images/Meet our team/1-whole-team.jpg",
    "images/Meet our team/2-front-desk.jpg",
    "images/Meet our team/3-hands.jpg",
    "images/Meet our team/4-four-smiles.jpg",
    "images/Meet our team/5-navy-team.jpg",
    "images/Meet our team/6-white-coats.jpg",
    "images/Meet our team/7-two-at-work.jpg",
    "images/Meet our team/8-with-tools.jpg",
  ],

  /* ---------- 6. TEXT ON THE PAGES ----------
     Keep {name}: the website puts the clinic name there. */
  texts: {
    services: "Prices can change with the condition of your teeth. We always tell you the cost before we start.",
    packagesLead: "One plan for you, your family or a special time in your life.",
    packages: "Choose the package that fits you. Not sure which one? Tell us who is coming and we will help you choose.",
    packagesNote: "Any unused quantity can be transferred to someone else.",
    // Bold words before the text below, only on the home page. Empty: not shown
    aboutLead: "",
    // English, Khmer and Chinese together. An empty line starts a new paragraph
    about: {
      en: `Qualitooth Dental Clinic is the dental care provider founded by the professional, internationally exposed and experienced dentists who share the common goal to offer kids and adults in Cambodia the best dental care experiences. Inspired by the German dental standard, our co-founders got their dental specialist degrees from the University in Germany. Thus, today we are the Germany standard dental clinic.

We are the true believers that preventative care and education are the keys to optimal dental health. Not only are we focused on the beauty of your smile, we’re also concerned about your health.

At Qualitooth, kids love us; adults trust us!`,
      km: `គ្លីនិកធ្មេញ Qualitooth គឺជាគ្លីនិកថែទាំធ្មេញដែលបង្កើតឡើងដោយទន្តពេទ្យដែលមានជំនាញ មានបទពិសោធន៍ និងធ្លាប់ឆ្លងកាត់បទពិសោធន៍អន្តរជាតិ ដែលមានគោលដៅរួមគ្នាក្នុងការផ្តល់ជូនកុមារ និងមនុស្សពេញវ័យនៅកម្ពុជា នូវបទពិសោធន៍ថែទាំធ្មេញដ៏ល្អបំផុត។ ដោយទទួលការបំផុសគំនិតពីស្តង់ដារទន្តសាស្ត្រអាល្លឺម៉ង់ សហស្ថាបនិករបស់យើងបានទទួលសញ្ញាបត្រឯកទេសទន្តសាស្ត្រពីសាកលវិទ្យាល័យនៅប្រទេសអាល្លឺម៉ង់។ ដូច្នេះ សព្វថ្ងៃនេះ យើងគឺជាគ្លីនិកធ្មេញស្តង់ដារអាល្លឺម៉ង់។

យើងជឿជាក់យ៉ាងមុតមាំថា ការថែទាំបង្ការ និងការអប់រំ គឺជាគន្លឹះនៃសុខភាពធ្មេញដ៏ល្អបំផុត។ យើងមិនត្រឹមតែផ្តោតលើភាពស្រស់ស្អាតនៃស្នាមញញឹមរបស់អ្នកប៉ុណ្ណោះទេ យើងក៏យកចិត្តទុកដាក់ចំពោះសុខភាពរបស់អ្នកផងដែរ។

នៅ Qualitooth ក្មេងៗស្រឡាញ់យើង មនុស្សពេញវ័យមានទំនុកចិត្តយើង!`,
      zh: `Qualitooth 牙科诊所由一群专业、经验丰富并具有国际背景的牙医创立。我们有着共同的目标：为柬埔寨的儿童和成人提供最好的牙科护理体验。受德国牙科标准的启发，我们的联合创始人在德国的大学取得了牙科专科学位。因此，今天的我们是一家德国标准的牙科诊所。

我们坚信，预防护理和口腔健康教育是保持最佳牙齿健康的关键。我们不仅关注您笑容的美丽，也关心您的健康。

在 Qualitooth，孩子们喜欢我们，大人们信任我们！`,
    },
    photosTitle: "Meet our team",
    photosText: "A few moments from our clinic.",
    helpTitle: "How can we help?",
    helpText: "Chat with us now so we can assist you.",
    maps: "Find your way to {name}.",
    booking: "Tell us when you would like to come. We will reply to confirm the time.",
    readyTitle: "Ready for your visit?",
    readyText: "Choose a day and a time that work for you.",
  },
};

/* ---------- Do not change anything below ----------
   A group saved in the admin page that still has only the first example people
   ("Doctor Name", "Dentist Name") shows the real people from this file. */
window.realTeam = (team) =>
  team.map((group) => {
    const first = window.SITE.team.find((item) => item.id === group.id);
    const example = (person) => !person.photo && /^(Doctor|Dentist) Name$/.test(person.name?.en ?? person.name);
    return first && group.people.length && group.people.every(example) ? { ...first, name: group.name } : group;
  });

/* The About Us text saved in the admin page before it could be long (the first short
   text, or a text that was cut off) shows the text from this file. */
window.realTexts = (saved) => {
  const { aboutLead, about } = window.SITE.texts;
  const lead = saved?.aboutLead?.en || "";
  const cutOff = lead.length > 100 && about.en.startsWith(lead);
  return {
    ...window.SITE.texts,
    ...saved,
    ...((cutOff || lead === "Who will look after you") && { aboutLead }),
    ...(saved?.about?.en === "Meet the people at {name}." && { about }),
  };
};

/* Messenger or Telegram, saved empty in the admin page, uses the one from this file. */
window.realContact = (saved) => {
  const first = window.SITE.contact;
  return {
    ...first,
    ...saved,
    messenger: saved?.messenger || first.messenger,
    telegram: saved?.telegram || first.telegram,
  };
};

/* A package saved in the admin page without a price, a picture and "what is
   included" shows the price, picture and words from this file. */
window.realPackages = (groups) =>
  groups.map((group) => ({
    ...group,
    packages: group.packages.map((item) => {
      const first = window.SITE.packageGroups.flatMap((other) => other.packages).find((other) => other.id === item.id);
      const empty = !item.price && !item.includes.length && !item.picture;
      return first && empty ? { ...first, name: item.name } : item;
    }),
  }));

/* The fonts for the banner in the admin page, from Google Fonts. Each choice has
   a font for English, and one for Khmer and Chinese letters that looks similar.
   Without a Chinese font, the font of the visitor's computer is used. */
window.BANNER_FONTS = {
  poppins: { label: "Poppins (modern)", en: "Poppins:wght@400;600;700;800", km: "Kantumruy Pro:wght@400..700" },
  montserrat: { label: "Montserrat (wide)", en: "Montserrat:wght@400..800", km: "Battambang:wght@400;700" },
  playfair: {
    label: "Playfair Display (elegant)",
    en: "Playfair Display:wght@400..800",
    km: "Noto Serif Khmer:wght@400..800",
    zh: "Noto Serif SC:wght@400..800",
  },
  lora: { label: "Lora (classic)", en: "Lora:wght@400..700", km: "Hanuman:wght@400..800", zh: "Noto Serif SC:wght@400..800" },
  cinzel: { label: "Cinzel (formal)", en: "Cinzel:wght@400..800", km: "Moul", zh: "Noto Serif SC:wght@400..800" },
  oswald: { label: "Oswald (narrow)", en: "Oswald:wght@400..700", km: "Koulen", zh: "ZCOOL QingKe HuangYou" },
  fredoka: { label: "Fredoka (playful)", en: "Fredoka:wght@400..700", km: "Dangrek", zh: "ZCOOL KuaiLe" },
  dancing: { label: "Dancing Script (handwriting)", en: "Dancing Script:wght@400..700", km: "Fasthand", zh: "Ma Shan Zheng" },
};

/* A branch saved in the admin page with its first name or address ("Branch 1",
   "Branch 2") shows the new name and address. The map stays the same.
   A branch saved without a phone number gets the one written above, at "branches". */
window.realBranches = (branches) => {
  const now = {
    "Branch 1": "Tuol Kouk Branch",
    "Branch 2": "Tuol Svay Prey Branch",
    "79 Street 608, Phnom Penh 120408": "#79, St. 608, Sangkat Boeng Kak 2, Khan Tuol Kouk, Phnom Penh, Cambodia",
    "114, St. 193 corner of St. 366, Sangkat Tuol Svay Prey, 1, Phnom Penh 121306":
      "#114, St. 193 corner 366, Sangkat Tuol Svay Prey 1, Khan Boeng Keng Kang, Phnom Penh, Cambodia",
  };
  const real = (words) => now[words?.en ?? words] || words;
  const english = (words) => words?.en ?? words;
  return branches.map((branch) => {
    const name = real(branch.name);
    const first = window.SITE.branches.find((item) => english(item.name) === english(name));
    return { ...branch, name, address: real(branch.address), phone: branch.phone || first?.phone || "" };
  });
};
