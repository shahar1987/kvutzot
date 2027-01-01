import { protect } from "./policy.mjs";
import { clubPages } from "./club.mjs";
// Rewrites the static copies of the groups data in index.html (weekly list + JSON-LD)
// from the GROUPS array in its <script>. Run after every change to GROUPS: node sync.mjs
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert";
import { createHash } from "node:crypto";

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
  korazim: ["ramat-korazim", "חוג טניס שולחן ברמת כורזים", `בימי ${dayText(GROUPS.find(g => g.hall === "korazim"))} דניאל מאמן ילדים מתחילים אחר הצהריים ובוגרים בערב באולם הספורט של בית הספר ברמת כורזים. גם מי שחוזרים לשחק אחרי הפסקה מוזמנים לתאם אימון. בימי ליגה כדאי לוודא את השעה לפני היציאה.`],
  dafna: ["dafna", "טניס שולחן בדפנה למבוגרים ולסטודנטים", `מחפשים אימון אחרי הלימודים או העבודה? דור מאמן את קבוצת הערב בקיבוץ דפנה בימי ${dayText(GROUPS.find(g => g.hall === "dafna"))}. לסטודנטים יש מחיר מסובסד. לבירור התעריף ולתיאום אימון ניסיון חינם פנו לשחר.`],
};
const schoolMap = "https://www.waze.com/he/live-map/directions/%D7%91%D7%99%D7%AA-%D7%A1%D7%A4%D7%A8-%D7%A8%D7%9E%D7%AA-%D7%9B%D7%95%D7%A8%D7%96%D7%99%D7%9D-%D7%91%D7%99%D7%AA-%D7%A1%D7%A4%D7%A8-%D7%90%D7%96%D7%95%D7%A8%D7%99-%D7%A8%D7%9E%D7%AA-%D7%9B%D7%95%D7%A8%D7%96%D7%99%D7%9D-%D7%90%D7%9C%D7%99%D7%A4%D7%9C%D7%98?to=place.w.23265609.232983774.102439";
const localVenues = {
  korazim: {
    name: "אולם הספורט של בית הספר רמת כורזים",
    directions: "ב־Waze בית הספר מופיע באזור אליפלט. הקישור מוביל לבית הספר. לפני ההגעה הראשונה בקשו משחר את הכניסה המתאימה לאולם.",
    map: schoolMap, mapText: "ניווט לבית הספר ב־Waze",
  },
  dafna: {
    name: "אולם הספורט בקיבוץ דפנה",
    directions: "לתיאום הגעה ראשונה בקשו משחר את נקודת המפגש והנחיות הכניסה לאולם בקיבוץ.",
    map: "https://wa.me/" + PHONE + "?text=" + encodeURIComponent("שלום שחר, אפשר לקבל מיקום והנחיות הגעה לאולם הספורט בקיבוץ דפנה?"),
    mapText: "בקשת מיקום האולם בוואטסאפ",
  },
};
const hallOrder = [...Object.keys(localVenues), ...Object.keys(HALLS).filter(id => !localVenues[id])];
const social = {"פייסבוק":"https://www.facebook.com/TTCMH/", "אינסטגרם":"https://www.instagram.com/ttcmhr/"};
const pathFor = id => venues[id][0] + ".html";
const mapUrl = "https://maps.google.com/maps?cid=17129206314363809555";
const guides = {
  kids: {
    file: "ping-pong-kids.html",
    title: "חוג פינג פונג לילדים בגליל העליון",
    intro: "בשאר ישוב וברמת כורזים אפשר להתחיל לשחק טניס שולחן גם בלי ניסיון קודם. השוו את ימי האימון, משך המפגש והמחיר החודשי לפני שתבחרו איפה לנסות.",
    advice: `<h2>משווים חוגי ספורט לילדים בגליל העליון?</h2>
<p>בשני האולמות החוג מתחיל באותה שעה, אבל משך המפגש שונה. השוו את שעות הסיום ובדקו אם ילדיכם מעדיפים מפגש קצר יותר או יותר זמן ליד השולחן.</p>
<section id="research" aria-labelledby="research-heading">
<h2 id="research-heading">מה ילדים יכולים ללמוד מטניס שולחן? ארבעה מקורות להורים</h2>
<p>כדי להחזיר כדור, ילדים צריכים לעקוב אחריו במבט, להזיז את הרגליים ולכוון את המחבט בזמן. חוקרים בדקו אילו מהמיומנויות האלה משתפרות בעקבות אימונים, ואיך אפשר למדוד את השינוי.</p>
<h3>שליטה בכדור בגיל הגן</h3>
<p>בניסוי בסין חילקו באקראי 104 ילדים בני 3–6 לשתי קבוצות. במשך 12 שבועות השתתפו 52 מהם בפעילויות מותאמות של טניס שולחן שלוש פעמים בשבוע. בסיום הם השיגו תוצאות טובות יותר מקבוצת הביקורת במבחני תנועה ושליטה בחפצים, למשל חבטה בכדור נייח וגלגול כדור. גיל המשתתפים במחקר אינו קובע את גיל הקבלה לחוג.</p>
<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7967545/">הניסוי המלא בילדי גן (2021)</a>
<h3>תיאום עין־יד ומהירות תגובה</h3>
<p>במחקר שהשתתפו בו 312 ילדים בני 8–14, זמן אימון ממושך יותר היה קשור לתגובה מהירה יותר ולתיאום עין־יד טוב יותר. ייתכן שגורמים נוספים השפיעו על התוצאות, ולכן אי אפשר לייחס את כל ההבדל לאימונים.</p>
<a href="https://pubmed.ncbi.nlm.nih.gov/41103466/">המחקר בילדים בגיל בית הספר (2025)</a>
<h3>תכנון ושליטה בתגובה אצל ילדים עם הפרעת קשב</h3>
<p>במחקר קטן ב־32 ילדים עם ADHD השתתפו שתי קבוצות בתוכנית אימונים בת 12 שבועות, כל אחת בתורה. אחרי האימונים השתפרו בשתיהן מדדים של תפקודים ניהוליים, מיומנויות שעוזרות לתכנן פעולה ולשלוט בתגובה. המחקר לא מוכיח שיפור בציונים או בריכוז בכיתה. פעילות ספורטיבית אינה תחליף לטיפול מקצועי.</p>
<a href="https://pubmed.ncbi.nlm.nih.gov/27344348/">המחקר של פאן ועמיתיו (2016)</a>
<h3>מה עולה ממכלול המחקרים?</h3>
<p>סקירה משנת 2024 בחנה 12 מחקרים בילדים ובבני נוער. החוקרים מצאו עדויות לתועלת בתחומי התנועה, הקואורדינציה והתפקודים הניהוליים. גיל המשתתפים, צורכיהם והיקף האימון השתנו ממחקר למחקר. עדיין לא ברור מה התדירות המתאימה לכל ילד או אם טניס שולחן עדיף על ענפי ספורט אחרים.</p>
<a href="https://pubmed.ncbi.nlm.nih.gov/39201898/">סקירת המחקרים על טניס שולחן לילדים ולנוער (2024)</a>
<p><strong>מה אפשר לבדוק באימון?</strong> בחרו עם הילד מטרה קטנה, כמו להחזיר שלושה כדורים ברצף. אחרי כמה מפגשים בדקו יחד מה נעשה קל יותר, איזה תרגיל היה מהנה ומה ירצה לנסות בפעם הבאה.</p>
</section>
<h2>תרגיל פינג פונג ראשון בבית</h2>
<p>הניחו כוס פלסטיק בקצה שולחן וגלגלו כדור לעברה בתורות. אחרי שלוש פגיעות הזיזו אותה הצידה. נסו לכוון את הכדור בעדינות כך שיגיע בדיוק לכוס. אפשר לשחק יחד ולספור כמה פעמים הצלחתם כצוות.</p>
<h2>מאיזה גיל מתחילים לשחק טניס שולחן?</h2>
<p>אין גיל אחד שמתאים לכולם. נסו בבית לגלגל כדור קטן זה לזה על שולחן. האם הילד עוקב אחרי הכדור, מחכה לתורו ורוצה לנסות שוב? אלה סימנים שכדאי לנסות משחק מודרך. לבירור גיל הקבלה לקבוצה מסוימת מסרו לשחר את גיל הילד לפני ההגעה.</p>
<h2>מה כדאי לראות באימון הניסיון?</h2>
<p>בדקו כמה זמן ייקח להגיע אחרי הלימודים ומתי תספיקו לחזור הביתה. באימון עצמו שימו לב כמה זמן הילדה או הילד משחקים בפועל, איך המאמן מסביר תרגיל חדש ומה קורה כשמפספסים כדור. בדרך הביתה שאלו איזה תרגיל היו רוצים לנסות שוב.</p>
<h2>טניס או טניס שולחן?</h2>
<p>בטניס רצים על מגרש כדי להגיע לכדור ומשתמשים במחבט גדול יותר. בטניס שולחן המרחק בין השחקנים קצר, והתנועה כוללת צעדים קטנים ושינוי מהיר של זווית המחבט. אם הילדים מתלבטים, נסו את שני הענפים ובדקו באיזה מהם נהנו להתאמן. אצלנו משחקים טניס שולחן באולם.</p>
<h2>איך בוחרים קבוצה לאימון הראשון?</h2>
<p>אם הילד או הילדה שיחקו רק בהפסקות בבית הספר, ספרו לשחר מה הם כבר יודעים לעשות. למשל, האם הם מצליחים להחזיר כמה כדורים ברצף? כך קל יותר להסביר למאמן מה הם כבר מכירים ומה ירצו ללמוד.</p>
<h2>מה כדאי לבדוק לפני שנרשמים?</h2>
<p>בררו עם המאמן איזה ציוד להביא לאימון הניסיון. אם מתלבטים מה לקנות, ראו <a href="first-racket.html">איך בוחרים מחבט ראשון לילדים</a>. בסוף האימון שאלו את הילדים מה הם נהנו לתרגל ואם ירצו לחזור. כדאי גם לבדוק שזמן האיסוף מתאים לשגרת המשפחה.</p>
<p>כבר התאמנתם במסגרת קבועה? אפשר לברר עם שחר אם מתאימה לכם <a href="${pathFor("shear")}">קבוצת המתקדמים בשאר ישוב</a>.</p>`,
    request: "אימון ניסיון לילדים",
  },
  adults: {
    file: "table-tennis-adults.html",
    title: "טניס שולחן למבוגרים ולסטודנטים בגליל העליון",
    intro: "מחפשים אימון פינג פונג אחרי העבודה או הלימודים? השוו בין קבוצות הערב ברמת כורזים ובקיבוץ דפנה לפי המאמן, הימים והמחיר.",
    advice: `<h2>איך משלבים פעילות ספורטיבית בשגרת הלימודים והעבודה בצפון?</h2>
<p>בחרו ערב שבו תוכלו להגיע בקביעות גם בשבוע עמוס. בדקו את הדרך חזרה אחרי האימון, במיוחד אם אתם תלויים בתחבורה ציבורית. מי שנוח להם להתחיל מוקדם יותר יכולים לבדוק את רמת כורזים. למי שמסיימים ללמוד מאוחר כדאי לבדוק את הקבוצה בדפנה.</p>
<h2>חוזרים לשחק אחרי הפסקה?</h2>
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
  location: Object.entries(HALLS).map(([id,name]) => ({ "@type": "Place", "@id": url + pathFor(id) + "#venue", name: localVenues[id]?.name ?? name, url: url + pathFor(id), ...(id === "shear" && { name: "אולם דורית, שאר ישוב", hasMap: mapUrl }), ...(id === "korazim" && {hasMap: schoolMap}) })),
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
const articles = clubPages(GROUPS, HALLS, pathFor, mapUrl);
const link = p => `<a href="${p.file}">${p.title}</a>`;
const learn = new Set(["first-drills.html","singles-rules.html","first-racket.html"]);
put("club", articles.filter(a => !learn.has(a.file)).map(link).join(" "));
put("learn", articles.filter(a => learn.has(a.file)).map(link).join(" "));
put("week", week);
put("guides", guideLinks);
put("quick", hallOrder.map(id => `<a href="${pathFor(id)}">${HALLS[id]}</a>`).join(" "));
put("venues", hallOrder.map(id => {
  const name = HALLS[id];
  const list = GROUPS.filter(g => g.hall === id).map(g =>
    `<span>${g.name} · ${dayText(g)}</span>`).join("");
  return `<a href="${pathFor(id)}"><strong>טניס שולחן ב${name}</strong>${list}</a>`;
}).join("\n"));
put("social", Object.entries(social).map(([name,href]) => `<a rel="me" href="${href}">${name}</a>`).join(" "));
put("ld", `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`);
writeFileSync(file, protect(html, url));
console.log(`synced ${GROUPS.length} groups`);

// Keep the static venue pages and sitemap in sync with the public schedule.
const session = (hall, who) => {
  const g = GROUPS.find(g => g.hall === hall && g.who === who);
  assert(g, `Missing group ${hall}/${who}`);
  return `${dayText(g)} בשעות ${g.hours}`;
};
const kidsAtSchool = session("korazim", "kids");
const adultsAtSchool = session("korazim", "adults");
const students = session("dafna", "adults");
const snippets = {
  "dafna.html": `טניס שולחן בקיבוץ דפנה עם דור, ${students}. אימוני ערב למבוגרים, מחיר מסובסד לסטודנטים ואימון ניסיון חינם. לתיאום עם שחר בוואטסאפ.`,
  "ramat-korazim.html": `חוג טניס שולחן עם דניאל באולם בית הספר ברמת כורזים. ילדים מתחילים בימי ${kidsAtSchool}. בוגרים בימי ${adultsAtSchool}. אימון ניסיון חינם.`,
  "ping-pong-kids.html": "משווים חוגי ספורט לילדים בגליל העליון? בדקו איפה ומתי מתקיימים אימוני פינג פונג בשאר ישוב וברמת כורזים, כמה עולה החוג ואיך מתאמים אימון ניסיון חינם.",
};
const venueInfo = {
  shear: `<h2>איזו קבוצה מתאימה לי באולם דורית?</h2>
<p>לילדים שזאת ההתנסות הראשונה שלהם מומלץ להתחיל אצל טאו. אם כבר התאמנתם בקבוצה, ספרו לשחר כמה זמן שיחקתם ובאילו תחרויות השתתפתם, כדי לבדוק התאמה לאימון המתקדמים. אפשר לקרוא גם על <a href="teams.html">המסלול התחרותי וקבוצות הליגה</a>.</p>
<p>למפגש של יום ראשון בבוקר יש מסגרת נפרדת. ב<a href="parkinson.html">עמוד מנצחי פרקינסון</a> תמצאו את פרטי המפגש ומה כדאי לברר מראש.</p>
<p><a href="${mapUrl}">ניווט לאולם דורית בשאר ישוב במפות Google</a></p>`,
  korazim: `<h2>לאיזה אימון להגיע ברמת כורזים?</h2>
<p>ילדים שמגלים את המשחק לראשונה יכולים להתנסות בקבוצת המתחילים. למבוגרים שמכירים פינג פונג מהבית ורוצים לחזור לשחק בקבוצה יש אימון ערב באותו אולם. הורים שרוצים להתאמן בעצמם יכולים להשוות את שעות שתי הקבוצות ולבדוק אם אימון הערב מתאים להם.</p>
<figure class="venue-photo"><img loading="lazy" src="img/g_korazim_hall.webp" alt="שולחנות המשחק באולם הספורט של בית הספר ברמת כורזים"><figcaption>אולם האימונים ברמת כורזים</figcaption></figure>
<h2>מה כדאי לברר לפני שקונים מחבט?</h2>
<p>שאלו אם אפשר להתנסות במחבט באימון הראשון. אחרי שתנסו להחזיר כדור קצר וארוך, בקשו מדניאל לעזור לכם <a href="first-racket.html">לבחור מחבט ראשון</a> שנוח להחזיק ושמאפשר לשלוט בעוצמת החבטה.</p>
<h2>מה עושים אחרי קבוצת המתחילים?</h2>
<p>אם הילדים כבר משחקים ברצף, התייעצו עם דניאל על המשך האימונים. קבוצת המתקדמים עם שחר מתאמנת <a href="shear-yashuv.html">באולם דורית בשאר ישוב</a>. לקראת חופשות אפשר לברר בנפרד על <a href="camps.html">מחנות האימונים של המועדון</a>.</p>
<h2>הטורניר של רוני ברמת כורזים</h2>
<p>באוגוסט 2022 ארגנו המועדון ו<a href="roni-gilboa.html">רוני גלבוע ז״ל</a> ברמת כורזים טורניר למתמודדים עם פרקינסון. כיום <a href="parkinson.html">קבוצת מנצחי פרקינסון</a> נפגשת בשאר ישוב.</p>`,
  dafna: `<h2>אימון פינג פונג אחרי הלימודים בקיבוץ דפנה</h2>
<p>מגיעים מקריית שמונה או מתל חי? האימון מתקיים בקיבוץ דפנה. בדקו איך חוזרים הביתה בסיום האימון. אם שעת הסיום מאוחרת לכם, אפשר להשוות עם <a href="ramat-korazim.html">קבוצת הערב ברמת כורזים</a>.</p>
<h2>איך מבררים את המחיר לסטודנטים?</h2>
<p>ציינו בפנייה שאתם סטודנטים ובקשו את המחיר לאחר הסבסוד, את תנאי הזכאות ואת פרטי ההרשמה במתנ״ס.</p>
<h2>אפשר להצטרף גם בלי להיות סטודנט?</h2>
<p>כן. דור מאמן בדפנה מבוגרים וסטודנטים באותה קבוצה. אם אתם חוזרים לשחק אחרי הפסקה, ספרו לשחר מתי שיחקתם לאחרונה כדי לתאם אימון ניסיון.</p>
<h2>איך בוחרים בין אימון ערב למשחק תחרותי?</h2>
<p>אם המטרה היא לחזור לשחק אחרי הלימודים או העבודה, התחילו באימון עם דור בדפנה. אם שיחקתם בעבר בליגה, ציינו זאת בפנייה ושאלו על <a href="teams.html">קבוצות הליגה של המועדון</a>. אפשר גם <a href="coaches.html">להכיר את המאמנים לפי קבוצה ואולם</a>.</p>
<p>האימונים בדפנה הם חלק מ<a href="club.html">מועדון מבואות החרמון שפועל מאז 2017</a>.</p>`,
};
const pages = Object.entries(HALLS).map(([id,name]) => {
  const [,title,intro] = venues[id];
  return {
    file: pathFor(id), title, intro, local: localVenues[id],
    request: "אימון ניסיון בטניס שולחן ב" + name,
    groups: GROUPS.filter(g => g.hall === id),
    advice: venueInfo[id],
  };
});
for (const [who,guide] of Object.entries(guides)) {
  pages.push({ ...guide, groups: GROUPS.filter(g => g.who === who), compare: true });
}
pages.push(...articles);
const hubCards = hallOrder.map(hall => {
  const schedule = GROUPS.filter(g => g.hall === hall).map(g => {
    const group = g.who === "kids" ? "ילדים מתחילים" : g.name;
    return `<p>${group} עם ${g.coach}<br>${dayText(g)} · <bdi dir="ltr">${g.hours}</bdi></p>`;
  }).join("");
  return [venues[hall][0], HALLS[hall], schedule, "לתיאום אימון ב" + HALLS[hall]];
});
hubCards.push(["review","איך היה באימון?","<p>נשמח לשמוע על החוויה שלכם.</p>","לכתיבת ביקורת בגוגל"]);
const directory = [
  ["בחירת קבוצה וצוות האימון",["ping-pong-kids","table-tennis-adults","coaches","parkinson","teams","camps"]],
  ["מדריכים לשחקנים",["first-drills","singles-rules","first-racket"]],
  ["המועדון וההנצחה",["club","roni-gilboa"]]
].map(([heading, ids]) => {
  const items = ids.map(id => {
    const page = pages.find(p => p.file === id + ".html");
    assert(page, "Unknown directory page " + id);
    return `<li><a href="${page.file}">${page.title}</a></li>`;
  });
  return `<section><h2>${heading}</h2><ul>${items.join("")}</ul></section>`;
}).join("");
pages.push({
  file:"links.html", title:"אימוני טניס שולחן לפי אולם · שעות וקישורים לשיתוף",
  intro:"בחרו קבוצה ברמת כורזים, בדפנה או בשאר ישוב ותאמו אימון ניסיון חינם. לשיתוף פרטי האולם סרקו את קוד ה־QR שליד שמו.",
  request:"אימון ניסיון בטניס שולחן",
  body:hubCards.map(([id,heading,info,label]) => {
    const href = id === "review" ? "https://search.google.com/local/writereview?placeid=ChIJ9_WWzLG9HhURE28IdGMqt-0" : id + ".html";
    return `<section class="hub" id="${id}"><div><h2>${heading}</h2>${info}<a href="${href}">${label}</a></div><img width="146" src="img/qr-${id}.svg" alt="קוד לשיתוף · ${heading}"></section>`;
  }).join("") + "<p>קישורים לשירותים חיצוניים נפתחים בלשונית נפרדת או באפליקציה המתאימה.</p>" + directory
});
// Keep opt-in behavior in one source: the already-reviewed homepage consent block.
const consentScript = html.match(/\/\/ Analytics is optional[\s\S]*?(?=addEventListener\("resize", placeThumb\);)/)?.[0];
const consentPanel = html.match(/<section class="ckbar" id="privacy-panel"[\s\S]*?<\/section>/)?.[0];
assert(consentScript && consentPanel, "Homepage consent implementation missing");
function venueAnalytics(canonical, title, venue) {
  return consentScript
    .slice(0, consentScript.indexOf('addEventListener("click",(e)=>{'))
    .replace('const CANONICAL_PAGE = "' + url + '";', 'const CANONICAL_PAGE = ' + JSON.stringify(canonical) + ';')
    .replaceAll('page_title:"טניס שולחן במבואות החרמון"', 'page_title:' + JSON.stringify(title))
    + `addEventListener("click",(e)=>{
      if(consent!=="yes" || !analyticsStarted) return;
      const a=e.target?.closest?.("a[data-contact-kind]");
      if(!a) return;
      const k=a.dataset.contactKind;
      if(k==="directions") { gtag("event","click_directions_${venue}",{send_to:GA_ID}); return; }
      if(k!=="phone" && k!=="whatsapp") return;
      const event="click_"+k;
      // Location count is a subset of generic CTA count. Never send href, text or phone.
      gtag("event",event,{send_to:GA_ID});
      gtag("event",event+"_${venue}",{send_to:GA_ID});
    });`;
}
for (const {file,title,intro,groups=[],request,advice="",compare,links=[],body="",memorial,local} of pages) {
  const description = snippets[file] ?? (body ? intro : title + " במועדון מבואות החרמון. " + (compare ? "השוו שעות, מחירים ומאמנים ובחרו קבוצה לאימון ניסיון חינם." : "ימי אימון, שעות ומחירים. תאמו אימון ניסיון חינם עם שחר."));
  const label = file === "camps.html" ? "לבירור על המחנה בוואטסאפ" : "לתיאום אימון ניסיון חינם בוואטסאפ";
  const canonical = url + file;
  const venue = local === localVenues.korazim ? "korazim" : local === localVenues.dafna ? "dafna" : null;
  const analytics = venue ? venueAnalytics(canonical, title, venue) : "";
  const scriptHash = analytics ? "'sha256-" + createHash("sha256").update(analytics).digest("base64") + "'" : "";
  const analyticsPolicy = analytics ? `script-src ${scriptHash} https://www.googletagmanager.com; script-src-attr 'none'; connect-src https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com; ` : "";
  const analyticsImage = analytics ? " https://www.googletagmanager.com https://*.google-analytics.com" : "";
  const message = encodeURIComponent(request ? "שלום שחר, אשמח " + (file === "camps.html" ? "לקבל " : "לתאם ") + request : "שלום שחר, אשמח לפרטים על " + title);
  const related = pages.filter(p => p.file !== file && (links.includes(p.file) || p.links?.includes(file) || p.groups?.some(g => groups.includes(g))));
  const crumbs = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [ [url, "כל הקבוצות"], [canonical, title] ].map(([item,name],i) =>
      ({ "@type":"ListItem", position:i+1, name, item })),
  };
  if (local) {
    const place = { "@type": "Place", "@id": canonical + "#venue", name: local.name, url: canonical, ...(venue==="korazim" && {hasMap:schoolMap}) };
    // Describe the training service without claiming a separate business address.
    crumbs.isPartOf = {
      "@type":"WebPage", "@id":canonical, name:title, description,
      mainEntity: {
        "@type":"Service", "@id":canonical + "#service", name:title, serviceType:"אימוני טניס שולחן",
        provider:{"@type":"SportsClub","@id":ld["@id"],name:ld.name,url,telephone:ld.telephone},
        availableChannel:{"@type":"ServiceChannel",serviceLocation:place,serviceUrl:canonical},
        offers:groups.map(g => ld.makesOffer[GROUPS.indexOf(g)]),
      },
    };
  }
  const signup = g => {
    if (!local) return "";
    const audience = g.who === "kids" ? "ילדים מתחילים" : g.name;
    const text = `שלום שחר, אשמח לתאם אימון ניסיון חינם לקבוצת ${audience} ב${HALLS[g.hall]} עם ${g.coach}. אפשר לקבל גם את מיקום הכניסה לאולם?`;
    return `<a class="cta trial" data-contact-kind="whatsapp" href="https://wa.me/${PHONE}?text=${encodeURIComponent(text)}">אימון ניסיון חינם · ${audience}</a>`;
  };
  const cards = groups.map(g => `
    <article>
      <h2>${compare ? `<a href="${pathFor(g.hall)}">${HALLS[g.hall]}</a>` : g.name} · המאמן ${g.coach}</h2>
      <strong>${dayText(g)} · <bdi dir="ltr">${g.hours}</bdi></strong>
      <p>${g.price.join(" · ")}</p>${signup(g)}
    </article>`).join("");
  assert(cards || body);
  writeFileSync(new URL(file, import.meta.url), protect(`<!doctype html>
<!-- Generated by node sync.mjs -->
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'${analyticsImage}; ${analyticsPolicy}style-src 'none'; style-src-attr 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}${local === localVenues.korazim ? " לילדים ולבוגרים" : ""} | מבואות החרמון</title>
<link rel="canonical" href="${canonical}">
<link rel="icon" href="img/logo_club.png">
<meta name="description" content="${description}">
<meta property="og:description" content="${description}">
<meta property="og:locale" content="he_IL">
<meta property="og:site_name" content="מועדון טניס שולחן מבואות החרמון ע״ש רוני גלבוע">
<script type="application/ld+json">${JSON.stringify(crumbs)}</script>
<meta property="og:title" content="${title} | מבואות החרמון">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${url}${memorial ? "img/logo_one.png" : local === localVenues.korazim ? "img/g_korazim_hall.webp" : "og.jpg"}">
<meta property="og:type" content="website">
<style>
.venue-photo{margin:18px 0}.venue-photo img{width:100%;border-radius:16px}
.hub{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px;background:#fff;border-radius:18px;margin:16px 0;flex-wrap:wrap}
.hub p{margin:6px 0}.hub img{width:146px;max-width:100%;image-rendering:pixelated}
.hub:target{outline:3px solid #64742e}
@media print{.hub{break-inside:avoid}.hub img{width:115px}body:has(.hub) footer,body:has(.hub) nav{display:none}}
body{margin:auto;max-width:680px;padding:24px 18px;background:#f3f1e8;color:#262b12;font:18px/1.55 system-ui,Arial,sans-serif}
header,nav{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
header{justify-content:space-between;border-bottom:2px solid #cfd8ab;padding-bottom:12px}
a,h1,h2{color:#3d4617}a{text-underline-offset:4px}
h1{font-size:clamp(29px,6vw,42px);line-height:1.2;margin:12px 0}
article{background:white;border-radius:18px;padding:16px 20px;margin:12px 0;border-inline-start:6px solid #a8bb43}
h2{font-size:21px;margin:0 0 6px}article p{margin:4px 0 0}
nav{margin:20px 0}.cta{background:#3d4617;color:white;font-weight:bold;text-decoration:none;padding:12px 18px;border-radius:14px}
main>h2{margin-top:28px}
.links{border-top:1px solid #cfd8ab;padding-top:16px;font-size:16px}
.memory{background:#faf9f3;line-height:1.8}
.memory main{max-width:600px;margin:auto}
.memory h1,.memory main>p:first-child{text-align:center}
.memory h1{margin:12px 0 28px}
.memory h2{font-size:23px}
.memory main>p{margin:12px 0}
.memory .mark{display:block;width:132px;margin:26px auto 8px}
.memory .lead{font-size:20px;border-inline-start:3px solid #a8bb43;padding-inline-start:16px}${local ? `\n.trial{display:inline-block;margin-top:14px;font-size:16px}
.arrival{border-block:1px solid #cfd8ab;padding:18px 0}
.arrival p{margin:8px 0}
.ckbar{background:white;padding:12px;border:1px solid #cfd8ab;border-radius:12px;margin-bottom:16px}.ckbar[hidden]{display:none}.ckbar button,#privacy-settings{font:inherit;margin:4px;padding:6px 10px}
.arrival nav{margin:10px 0 0}
.arrival a{font-weight:600}
article .cta:hover{background:#536029}` : ""}
</style>
</head>
<body class="${memorial ? "memory" : "club"}">
${analytics ? consentPanel + "\n" : ""}<header><a href="./">מועדון מבואות החרמון · כל הקבוצות</a><img width="74" src="img/logo_club.png" alt="סמל המועדון"></header>
<main>
<p>מועדון טניס שולחן מבואות החרמון ע״ש רוני גלבוע</p>
${memorial ? '<img class="mark" src="img/logo_one.png" alt="כוחו של האחד">' : ""}
<h1>${title}</h1>
<p class="lead">${intro}</p>${file === "ping-pong-kids.html" ? '\n<p><a href="#research">מה המחקרים אומרים על טניס שולחן לילדים?</a></p>' : ""}
${cards}
${body}
${memorial ? "" : local ? `<section class="arrival">
<h2>איך מגיעים? ${local.name}</h2>
<p>${local.directions}</p>
<nav aria-label="הגעה ותיאום"><a data-contact-kind="directions" href="${local.map}">${local.mapText}</a>
<a data-contact-kind="phone" href="tel:+${PHONE}">שחר · <bdi dir="ltr">050-4999149</bdi></a></nav>
<p>לתיאום אימון ניסיון לחצו על הקבוצה הרצויה ושלחו את ההודעה בוואטסאפ. ההרשמה והתשלום דרך המתנ״ס.</p>
</section>` : `<nav aria-label="תיאום עם שחר">
<a class="cta" href="https://wa.me/${PHONE}?text=${message}">${label}</a>
<a href="tel:+${PHONE}">שחר · <bdi dir="ltr">050-4999149</bdi></a>
</nav>
${body ? "" : "<p>לפני ההגעה יש לתאם עם שחר. ההרשמה והתשלום דרך המתנ״ס.</p>"}`}
${advice}
${related.length ? `<nav class="links" aria-label="מידע נוסף">${related.map(p => `<a href="${p.file}">${p.title}</a>`).join(" ")}</nav>` : ""}
</main>
<footer>${analytics ? '<button type="button" id="privacy-settings" aria-controls="privacy-panel">הגדרות פרטיות</button>' : ""}<nav class="links" aria-label="המועדון ברשת"><a href="https://www.instagram.com/ttcmhr/">אינסטגרם</a><a href="https://www.facebook.com/TTCMH/">פייסבוק</a><a href="links.html">קישורי המועדון</a><a href="./">לוח הקבוצות</a></nav></footer>
${analytics ? "<script>" + analytics + "</script>\n" : ""}</body>
</html>
`, url));
}
// Only record verified dates of substantive edits, never the build time.
const modified = new Map([
  ["ramat-korazim.html","2026-12-28"], ["dafna.html","2026-12-28"],
  ["shear-yashuv.html","2026-12-28"], ["links.html","2027-01-01"],
  ["first-racket.html","2027-01-01"], ["ping-pong-kids.html","2027-01-01"]
]);
const paths = ["", ...pages.map(p => p.file)];
assert.equal(new Set(paths).size, paths.length);
for (const path of paths.slice(1)) {
  assert(html.includes(`href="${path}"`), "Missing home link to " + path);
  const page = readFileSync(new URL(path, import.meta.url), "utf8");
  assert(page.includes(`rel="canonical" href="${url}${path}"`), "Wrong canonical for " + path);
  assert(!/<meta[^>]+noindex/i.test(page), "Excluded from indexing: " + path);
}
writeFileSync(new URL("sitemap.xml", import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(path => "  <url><loc>" + url + path + "</loc>" +
  (modified.has(path) ? "<lastmod>" + modified.get(path) + "</lastmod>" : "") + "</url>").join("\n")}
</urlset>
`);
