// Rewrites the static copies of the groups data in index.html (weekly list + JSON-LD)
// from the GROUPS array in its <script>. Run after every change to GROUPS: node sync.mjs
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert";

const file = new URL("index.html", import.meta.url);
let html = readFileSync(file, "utf8");

const src = html.match(/const PHONE = [\s\S]*?\n\];\n(?=const WA)/);
assert(src, "data block (PHONE..GROUPS) not found in index.html");
const { PHONE, DAYNAMES, HALLS, GROUPS } = new Function(src[0] + "return { PHONE, DAYNAMES, HALLS, GROUPS };")();
assert(GROUPS.length && GROUPS.every((g) => HALLS[g.hall] && g.days.length && g.hours && g.price.length), "bad GROUPS entry");

const dayText = (g) => { const n = g.days.map((d) => DAYNAMES[d]); return n.length > 2 ? n.join(", ") : n.join(" ו"); };

const week = "<h3>כל האימונים בשבוע</h3><dl>" +
  Object.entries(HALLS).map(([id, name]) => `<dt>${name}</dt>` +
    GROUPS.filter((g) => g.hall === id).map((g) => `<dd><span>${g.name}</span><span>${dayText(g)}, ${g.hours}</span></dd>`).join("")).join("") + "</dl>";

const url = "https://shahar1987.github.io/kvutzot/";
const venues = {
  shear: ["shear-yashuv", "טניס שולחן בשאר ישוב", "טאו מאמן את קבוצת המתחילים ושחר את קבוצת המתקדמים. שחקנים שכבר התאמנו במועדון אחר מוזמנים להתייעץ עם שחר על בחירת הרמה. בימי ראשון בבוקר מתקיים גם אימון מנצחי פרקינסון."],
  korazim: ["ramat-korazim", "חוג טניס שולחן ברמת כורזים", "באולם הספורט של בית הספר ברמת כורזים דניאל מאמן ילדים מתחילים אחר הצהריים ובוגרים בערב. גם מי שחוזרים לשחק אחרי הפסקה מוזמנים לתאם אימון. בימי ליגה כדאי לוודא את השעה לפני היציאה."],
  dafna: ["dafna", "טניס שולחן למבוגרים ולסטודנטים בדפנה", "מחפשים אימון אחרי הלימודים או העבודה? דור מאמן את קבוצת הערב בקיבוץ דפנה. לסטודנטים יש מחיר מסובסד. לבירור התעריף ולתיאום אימון ניסיון חינם פנו לשחר."],
};
const social = {"פייסבוק":"https://www.facebook.com/TTCMH/", "אינסטגרם":"https://www.instagram.com/ttcmhr/"};
const pathFor = id => venues[id][0] + ".html";
const mapUrl = "https://maps.google.com/maps?cid=17129206314363809555";
const guides = {
  kids: {
    file: "ping-pong-kids.html",
    title: "חוג פינג פונג לילדים בגליל העליון",
    intro: "בשאר ישוב וברמת כורזים אפשר להתחיל לשחק טניס שולחן גם בלי ניסיון קודם. השוו את ימי האימון, משך המפגש והמחיר החודשי לפני שתבחרו איפה לנסות.",
    advice: `<h2>איך בוחרים קבוצה לאימון הראשון?</h2>
<p>אם הילד או הילדה שיחקו רק בהפסקות בבית הספר, ספרו לשחר מה הם כבר יודעים לעשות. למשל, האם הם מצליחים להחזיר כמה כדורים ברצף? כך קל יותר להסביר למאמן מה הם כבר מכירים ומה ירצו ללמוד.</p>
<h2>מה כדאי לבדוק לפני שנרשמים?</h2>
<p>לפני שקונים מחבט, בררו עם המאמן איזה ציוד להביא לאימון הניסיון. בסוף האימון שאלו את הילדים מה הם נהנו לתרגל ואם ירצו לחזור. כדאי גם לבדוק שזמן האיסוף מתאים לשגרת המשפחה.</p>
<p>כבר התאמנתם במסגרת קבועה? אפשר לברר עם שחר אם מתאימה לכם <a href="${pathFor("shear")}">קבוצת המתקדמים בשאר ישוב</a>.</p>`,
    request: "אימון ניסיון לילדים",
  },
  adults: {
    file: "table-tennis-adults.html",
    title: "טניס שולחן למבוגרים ולסטודנטים בגליל העליון",
    intro: "מחפשים אימון פינג פונג אחרי העבודה או הלימודים? השוו בין קבוצות הערב ברמת כורזים ובקיבוץ דפנה לפי המאמן, הימים והמחיר.",
    advice: `<h2>חוזרים לשחק אחרי הפסקה?</h2>
<p>כשפונים לשחר, כדאי לציין מתי שיחקתם לאחרונה ואם שיחקתם בעיקר עם חברים או במסגרת תחרותית. כך אפשר לברר מראש איזו קבוצה מתאימה לקצב שלכם.</p>
<h2>איך מתאמים אימון לצד הלימודים?</h2>
<p>בקיבוץ דפנה מוצע מחיר מסובסד לסטודנטים. שאלו את שחר מה התעריף ואיך מקבלים את הסבסוד. אם שעות הלימודים משתנות, בררו גם באיזה יום אפשר להגיע לניסיון. ברמת כורזים מומלץ לוודא את שעת האימון בימי ליגה.</p>`,
    request: "אימון ניסיון בקבוצת ערב",
  },
};
const guideLinks = Object.values(guides).map(g => `<a href="${g.file}">${g.title}</a>`).join(" ");
const ld = {
  "@id": url + "#club",
  sameAs: Object.values(social),
  "@context": "https://schema.org",
  "@type": "SportsClub",
  name: 'מועדון טניס שולחן מבואות החרמון ע"ש רוני גלבוע',
  description: "חוגי טניס שולחן לילדים, לבוגרים ולמתמודדים עם פרקינסון בגליל העליון. אימון ניסיון חינם.",
  url, telephone: "+" + PHONE, image: url + "og.jpg", logo: url + "img/logo_club.png",
  sport: "טניס שולחן", areaServed: "הגליל העליון",
  address: { "@type": "PostalAddress", addressRegion: "הגליל העליון", addressCountry: "IL" },
  location: Object.entries(HALLS).map(([id,name]) => ({ "@type": "Place", name, url: url + pathFor(id), ...(id === "shear" && { name: "אולם דורית, שאר ישוב", hasMap: mapUrl }) })),
  makesOffer: GROUPS.map((g) => ({
    "@type": "Offer",
    name: `${g.name}, ${HALLS[g.hall]}`,
    description: `ימי ${dayText(g)}, ${g.hours}. מאמן: ${g.coach}. ${g.price.join("; ")}.`,
    // groups without a listed price (e.g. subsidized students) get no price field
    ...(g.price.some((p) => parseInt(p, 10) > 0) && { price: Math.min(...g.price.map((p) => parseInt(p, 10)).filter((n) => n > 0)), priceCurrency: "ILS" }),
  })),
};

const put = (name, body) => {
  const re = new RegExp(`(<!--${name}-->)[\\s\\S]*?(<!--/${name}-->)`);
  assert(re.test(html), `marker ${name} missing`);
  html = html.replace(re, (_, a, b) => a + body + b);
};
put("week", week);
put("guides", guideLinks);
put("venues", Object.entries(HALLS).map(([id,name]) => `<a href="${pathFor(id)}">${name}</a>`).join(" "));
put("social", Object.entries(social).map(([name,href]) => `<a rel="me" href="${href}">${name}</a>`).join(" "));
put("ld", `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`);
writeFileSync(file, html);
console.log(`synced ${GROUPS.length} groups`);

// Keep the static venue pages and sitemap in sync with the public schedule.
const pages = Object.entries(HALLS).map(([id,name]) => {
  const [,title,intro] = venues[id];
  return {
    file: pathFor(id), title, intro,
    request: "אימון ניסיון בטניס שולחן ב" + name,
    groups: GROUPS.filter(g => g.hall === id),
    advice: id === "shear" ? `<p><a href="${mapUrl}">ניווט לאולם דורית בשאר ישוב במפות Google</a></p>` : "",
  };
});
for (const [who,guide] of Object.entries(guides)) {
  pages.push({ ...guide, groups: GROUPS.filter(g => g.who === who), compare: true });
}
for (const {file,title,intro,groups,request,advice,compare} of pages) {
  const canonical = url + file;
  const message = encodeURIComponent("שלום שחר, אשמח לתאם " + request);
  const related = pages.filter(p => p.file !== file && p.groups.some(g => groups.includes(g)));
  const crumbs = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [ [url, "כל הקבוצות"], [canonical, title] ].map(([item,name],i) =>
      ({ "@type":"ListItem", position:i+1, name, item })),
  };
  const cards = groups.map(g => `
    <article>
      <h2>${compare ? `<a href="${pathFor(g.hall)}">${HALLS[g.hall]}</a>` : g.name} · המאמן ${g.coach}</h2>
      <strong>${dayText(g)} · <bdi dir="ltr">${g.hours}</bdi></strong>
      <p>${g.price.join(" · ")}</p>
    </article>`).join("");
  assert(cards);
  writeFileSync(new URL(file, import.meta.url), `<!doctype html>
<!-- Generated by node sync.mjs -->
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | מבואות החרמון</title>
<link rel="canonical" href="${canonical}">
<link rel="icon" href="icon.png">
<meta name="description" content="${title} במועדון מבואות החרמון. ${compare ? "השוו שעות, מחירים ומאמנים ובחרו קבוצה לאימון ניסיון חינם." : "ימי אימון, שעות ומחירים. תאמו אימון ניסיון חינם עם שחר."}">
<script type="application/ld+json">${JSON.stringify(crumbs)}</script>
<meta property="og:title" content="${title} | מבואות החרמון">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${url}og.jpg">
<meta property="og:type" content="website">
<style>
body{margin:auto;max-width:680px;padding:24px 18px;background:#f3f1e8;color:#262b12;font:18px/1.55 system-ui,Arial,sans-serif}
header,nav{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
header{justify-content:space-between;border-bottom:2px solid #cfd8ab;padding-bottom:12px}
a,h1,h2{color:#3d4617}a{text-underline-offset:4px}
h1{font-size:clamp(29px,6vw,42px);line-height:1.2;margin:12px 0}
article{background:white;border-radius:18px;padding:16px 20px;margin:12px 0;border-inline-start:6px solid #a8bb43}
h2{font-size:21px;margin:0 0 6px}article p{margin:4px 0 0}
nav{margin:20px 0}.cta{background:#3d4617;color:white;font-weight:bold;text-decoration:none;padding:12px 18px;border-radius:14px}
</style>
</head>
<body>
<header><a href="./">לכל הקבוצות בגליל העליון</a><img width="74" src="img/logo_club.png" alt="סמל המועדון"></header>
<main>
<p>מועדון טניס שולחן מבואות החרמון ע״ש רוני גלבוע</p>
<h1>${title}</h1>
<p>${intro}</p>
${cards}
<nav aria-label="תיאום עם שחר">
<a class="cta" href="https://wa.me/${PHONE}?text=${message}">לתיאום אימון ניסיון חינם בוואטסאפ</a>
<a href="tel:+${PHONE}">שחר · <bdi dir="ltr">050-4999149</bdi></a>
</nav>
<p>לפני ההגעה יש לתאם עם שחר. ההרשמה והתשלום דרך המתנ״ס.</p>
${advice}
<nav aria-label="מידע נוסף על הקבוצות">${related.map(p => `<a href="${p.file}">${p.title}</a>`).join(" ")}</nav>
</main>
</body>
</html>
`);
}
writeFileSync(new URL("sitemap.xml", import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...pages.map(p => p.file)].map(path => "  <url><loc>" + url + path + "</loc></url>").join("\n")}
</urlset>
`);
