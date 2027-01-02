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
     price: "$20", "$20 - $40", "From $20"... or "" for "Ask us"
     count: for how many teeth, "1" or "upper & lower". It can be ""
     priceTitle: the title of the price list. Khmer and English show together */
  services: [
    {
      id: "kid-patient",
      name: "Kid Patient",
      short: "Gentle visits for baby teeth and growing smiles.",
      text: "We take the time to let children look around, ask questions and feel safe before we start. Regular visits help them keep healthy teeth as they grow.",
      picture: "images/Services/kid-patient.jpg",
      priceTitle: { en: "Our Menu for Kid Patient", km: "សម្រាប់កុមារ", zh: "儿童牙科价目" },
      prices: [
        { name: { en: "Scale and polishing", km: "សម្អាតធ្មេញ", zh: "洁牙与抛光" }, count: "1", price: "$20 - $30" },
        { name: { en: "Filling", km: "ប៉ះធ្មេញ", zh: "补牙" }, count: "1", price: "$20 - $30" },
        { name: { en: "Extraction", km: "ដកធ្មេញ", zh: "拔牙" }, count: "1", price: "$20 - $30" },
        { name: { en: "Extraction", km: "ដកធ្មេញព្រៃមានខ្ទុះ", zh: "拔除有脓肿的牙齿" }, count: "1", price: "$60 - $70" },
        { name: { en: "Root canal treatment", km: "ព្យាបាល រន្ធឬសធ្មេញ", zh: "根管治疗" }, count: "1", price: "$60 - $70" },
        { name: { en: "Frenectomy", km: "កាត់ហ្វ្រាំងមាត់", zh: "系带切除术" }, count: "1", price: "$150 - $200" },
        { name: { en: "Stainless steel crown", km: "ស្រោបធ្មេញដែកកុមារ", zh: "不锈钢牙冠" }, count: "1", price: "$60" },
        { name: { en: "Fluoride", km: "លាភ្លុយអររ៉ាយ", zh: "涂氟" }, count: "upper & lower", price: "$10" },
        { name: { en: "Sealant", km: "បិតស្រទាប់ការពារធ្មេញស្រុក", zh: "窝沟封闭" }, count: "1", price: "$20" },
        { name: { en: "SDF", km: "លាបសារធាតុបញ្ឈប់ពុក", zh: "涂氟化氨银（SDF）" }, count: "1", price: "$10 - $15" },
        { name: { en: "Sedation", km: "ដាក់ថ្នាំសណ្តំ", zh: "镇静治疗" }, count: "1", price: "$400" },
      ],
    },
    {
      id: "general-service",
      name: "General Service",
      short: "Check-ups, cleaning, fillings and tooth pain.",
      text: "The everyday care that keeps your teeth and gums healthy. If something hurts, start here and we will find out why.",
      picture: "images/Services/general-service.jpg",
      priceTitle: { en: "General Service", km: "សេវាកម្មទូទៅ", zh: "综合牙科" },
      prices: [
        { name: { en: "Scale and polishing", km: "សម្អាតធ្មេញ", zh: "洁牙与抛光" }, count: "1", price: "$20 - $40" },
        { name: { en: "Filling", km: "ប៉ះធ្មេញ", zh: "补牙" }, count: "1", price: "$20 - $40" },
        { name: { en: "Filling", km: "ប៉ះធ្មេញមុខ", zh: "前牙补牙" }, count: "1", price: "$40 - $60" },
        { name: { en: "Extraction (free collacone)", km: "ដកធ្មេញ", zh: "拔牙" }, count: "1", price: "$80 - $100" },
        { name: { en: "Surgery wisdom", km: "វះកាត់ថ្គាមទាល់", zh: "智齿手术" }, count: "1", price: "$120 - $200" },
        { name: { en: "Composite veneer filling", km: "ប៉ះធ្មេញ Veneer", zh: "复合树脂贴面" }, count: "1", price: "$50 - $60" },
        { name: { en: "Veneer", km: "បិតធ្មេញអោយ ស Veneer", zh: "瓷贴面" }, count: "1", price: "$450" },
        { name: { en: "Root canal treatment", km: "ព្យាបាល រន្ធឬសធ្មេញ", zh: "根管治疗" }, count: "1", price: "$90 - $150" },
        { name: { en: "Re-root canal treatment", km: "ព្យាបាលធ្មេញឡើងវិញ", zh: "根管再治疗" }, count: "1", price: "$150 - $200" },
        { name: { en: "Crown lengthening", km: "វះកាត់លើកកម្ពស់ធ្មេញ", zh: "牙冠延长术" }, count: "1", price: "$200" },
        { name: { en: "Upright", km: "ទាញធ្មេញទ្រេតបញ្ឈរឲត្រង់", zh: "扶正倾斜牙齿" }, count: "1", price: "$200" },
        { name: { en: "Cut bridge", km: "កាត់ធ្មេញស្ពាន", zh: "切断牙桥" }, count: "1", price: "$10" },
        { name: { en: "Home whitening (sensitive paste) + Scale", km: "ខាំពុម្ពធ្មេញអោយស + សម្អាតធ្មេញ", zh: "家用美白（含抗敏牙膏）+ 洁牙" }, count: "upper & lower", price: "$190" },
        { name: { en: "Gingivatomy", km: "កាត់អញ្ចាញ", zh: "牙龈切除术" }, count: "1", price: "$200 - $300" },
        { name: { en: "X-ray CBCT 3D", km: "ថតធ្មេញហ្វិលធំប្រភេទ 3D", zh: "CBCT 三维 X 光" }, count: "upper & lower", price: "$45" },
        { name: { en: "X-ray cephalometric", km: "ថតធ្មេញហ្វិល Cephalometric ប្រភេទ 2D", zh: "头影测量 X 光" }, count: "upper & lower", price: "$20" },
        { name: { en: "X-ray panoramic", km: "ថតធ្មេញហ្វិលធំ Cephalometric", zh: "全景 X 光" }, count: "upper & lower", price: "$20" },
        { name: { en: "X-ray periapical (PA)", km: "ថតធ្មេញហ្វិលតូច", zh: "根尖 X 光（PA）" }, count: "upper & lower", price: "$5" },
      ],
    },
    {
      id: "implant",
      name: "Implant",
      short: "A fixed replacement for a missing tooth.",
      text: "An implant is a small post placed in the jaw bone. It holds a new tooth. We first check your mouth and explain each step, the time it takes and the cost.",
      picture: "images/Services/implant.jpg",
      priceTitle: { en: "Implant", km: "ដាំបង្គោលធ្មេញក្នុងឆ្អឹង", zh: "种植牙" },
      prices: [
        { name: { en: "Implant (Switzerland)", km: "ដាំបង្គោលក្នុងឆ្អឹង (ស្វីស)", zh: "种植牙（瑞士）" }, count: "", price: "$2,000" },
        { name: { en: "Implant (Germany)", km: "ដាំបង្គោលក្នុងឆ្អឹង (អាឡឺម៉ង់)", zh: "种植牙（德国）" }, count: "", price: "$1,600" },
        { name: { en: "Implant (Korea)", km: "ដាំបង្គោលក្នុងឆ្អឹង (កូរ៉េ)", zh: "种植牙（韩国）" }, count: "", price: "$1,400" },
        { name: { en: "Crown on implant", km: "ដាក់ធ្មេញសិប្បនិម្មិតលើបង្គោលក្នុងឆ្អឹង", zh: "种植体牙冠" }, count: "", price: "$500" },
        { name: { en: "Bone graft big", km: "បន្ថែមសិប្បនិម្មិតទំហំធំ", zh: "植骨（大）" }, count: "", price: "$1,000" },
        { name: { en: "Bone graft small", km: "បន្ថែមសិប្បនិម្មិតទំហំតូច", zh: "植骨（小）" }, count: "", price: "$400 - $600" },
        { name: { en: "Autogenous block graft", km: "វះកាត់បន្ថែមឆ្អឹង", zh: "自体块状骨移植" }, count: "", price: "$800" },
        { name: { en: "Sinus lift lateral window", km: "វះកាត់លើកប្រអប់ខ្យល់សម្រាប់ការដាំបង្គោលធ្មេញក្នុងឆ្អឹង (តាមឆ្អឹងថ្គាម)", zh: "上颌窦提升（侧壁开窗）" }, count: "", price: "$450" },
        { name: { en: "Sedation for 1h", km: "ដាក់ថ្នាំសណ្តំ", zh: "镇静治疗（1 小时）" }, count: "", price: "$150 - $400" },
      ],
    },
    {
      id: "ortho",
      name: "Ortho",
      short: "Braces and aligners for straighter teeth.",
      text: "Orthodontic treatment moves teeth into a better position. It can help both your smile and your bite, for teenagers and for adults.",
      picture: "images/Services/ortho.jpg",
      priceTitle: { en: "Ortho", km: "ពត់តម្រង់ធ្មេញ", zh: "牙齿矫正" },
      prices: [
        { name: { en: "Functional appliance", km: "", zh: "功能矫治器" }, count: "upper & lower", price: "$1,200 - $1,800" },
        { name: { en: "MARPE", km: "ឧបករណ៍ពង្រីកក្រអូម", zh: "MARPE 扩弓器" }, count: "upper & lower", price: "$300" },
        { name: { en: "Ortho class I", km: "ពត់តម្រង់ធ្មេញកម្រិត I", zh: "牙齿矫正 I 类" }, count: "upper & lower", price: "$3,000" },
        { name: { en: "Ortho class II", km: "ពត់តម្រង់ធ្មេញកម្រិត II", zh: "牙齿矫正 II 类" }, count: "upper & lower", price: "$3,200" },
        { name: { en: "Ortho class III", km: "ពត់តម្រង់ធ្មេញកម្រិត III", zh: "牙齿矫正 III 类" }, count: "upper & lower", price: "$3,500" },
        { name: { en: "Removable appliance", km: "", zh: "活动矫治器" }, count: "upper & lower", price: "$600 - $900" },
      ],
    },
    {
      id: "crown",
      name: "Crown",
      short: "A strong cover for a weak or broken tooth.",
      text: "A crown covers the whole tooth to protect it and give back its shape. We match the colour to the teeth around it.",
      picture: "images/Services/crown.jpg",
      priceTitle: { en: "Crown", km: "ស្រោបធ្មេញសិប្បនិម្មិត", zh: "牙冠" },
      prices: [
        { name: { en: "Zirconium crown", km: "ធ្មេញសិប្បនិម្មិតប្រភេទស៊ីកូនៀម", zh: "氧化锆牙冠" }, count: "", price: "$300 - $350" },
        { name: { en: "Titanium crown", km: "ធ្មេញសិប្បនិម្មិតប្រភេទទីតាញ៉ូម", zh: "钛牙冠" }, count: "", price: "$200 - $250" },
        { name: { en: "Ceramic crown", km: "ធ្មេញសិប្បនិម្មិតប្រភេទសេរ៉ាមិច", zh: "陶瓷牙冠" }, count: "", price: "$100 - $150" },
        { name: { en: "Fiber post", km: "បណ្តុះបង្គោល", zh: "纤维桩" }, count: "", price: "$40" },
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

  /* ---------- FULL PRICES OF THE PACKAGES ----------
     The list in the pop-up of each package here. The "x2" comes from "includes" above:
     the English name must be the same there. "gives" is the same for every package. */
  packagePrices: {
    packages: ["single", "double", "family-1", "family-2", "family-3"],
    services: [
      { name: { en: "Scaling", km: "សម្អាតធ្មេញ", zh: "洗牙" }, price: "$20 - $30" },
      { name: { en: "Filling", km: "ប៉ះធ្មេញ", zh: "补牙" }, price: "$20 - $30" },
      { name: { en: "Sealant", km: "បិតស្រទាប់ការពារធ្មេញស្រុក", zh: "窝沟封闭" }, price: "$20" },
      { name: { en: "Fluoride Application", km: "បន្ថែមសារធាតុក្លុយអរដល់ធ្មេញ", zh: "涂氟" }, price: "$20" },
      { name: { en: "Check Up and Consultation", km: "ពិនិត្យ និងពិគ្រោះជំងឺ", zh: "检查与咨询" }, price: "$10", gives: "Free" },
      { name: { en: "PA. X-ray", km: "ថតហ្វីលតូច", zh: "根尖 X 光（PA）" }, price: "$5", gives: "Free" },
      { name: { en: "Root Canal Treatment", km: "ព្យាបាលរន្ធឬសធ្មេញ", zh: "根管治疗" }, price: "$40 - $120", gives: "10%" },
      { name: { en: "Prosthesis", km: "ស្រោមធ្មេញសិប្បនិម្មិត", zh: "义齿修复" }, price: "$150 - $500", gives: "10%" },
      { name: { en: "Cosmetics", km: "កែសម្ផស្សធ្មេញ", zh: "牙齿美容" }, price: "$20 - $200", gives: "10%" },
      { name: { en: "Surgery", km: "វះកាត់", zh: "手术" }, price: "$120 - $200", gives: "10%" },
      { name: { en: "X-ray", km: "ថតកាំរស្មីអ៊ិច", zh: "X 光" }, price: "$5 - $20", gives: "50%" },
      { name: { en: "CBCT", km: "ថតស្កេន", zh: "CBCT 三维扫描" }, price: "$45", gives: "50%" },
    ],
  },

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
    branchHours: "Operation hour: 8:00AM - 7:00PM", // under each map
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

/* A price list saved in the admin page before it had real prices shows the prices from
   this file. The same for a service saved before it could have a picture on its card.
   After you save a service in the admin page, the website uses only what you saved. */
window.realServices = (services) =>
  services.map((service) => {
    const first = window.SITE.services.find((item) => item.id === service.id);
    if (!first) return service;
    const old = service.prices.every((row) => !row.price && row.count === undefined);
    return {
      ...service,
      picture: service.picture ?? first.picture,
      priceTitle: service.priceTitle ?? first.priceTitle,
      prices: old && service.priceTitle === undefined ? first.prices : service.prices,
    };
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
      // The first Khmer names of the Family packages, when they are still saved, show the new words and 1, 2, 3
      const km = item.name.km?.replace(/^កញ្ចប់គ្រួសារ ([១-៣])$/, (all, digit) => `កញ្ចប់ប៉ាម៉ាក់កូន${"០១២៣".indexOf(digit)}`);
      const name = km ? { ...item.name, km } : item.name;
      return { ...(first && empty ? first : item), name };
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
