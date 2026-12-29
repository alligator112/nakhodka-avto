const PHONE_LINK = "tel:+79147036933";
const PHONE_TEXT = "8 914 703-69-33";
const SMS_NUMBER = "+79147036933";
// Ссылка на мамин профиль в MAX. Если пусто — кнопка «Спросить в MAX» скрыта.
const MAX_LINK = "https://max.ru/u/f9LHodD0cOJmKBGLTE8lXDUSykXb1SczNsx1-aqDhf4wkixvPir5aSOru7w";

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const money = n => n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + " ₽";
// Артикул без пробелов, дефисов и точек — чтобы «KYB 334-505» нашлось как «334505»
const norm = s => String(s).toLowerCase().replace(/[\s\-./]/g, "");

// Иконки разделов (по порядку разделов в каталоге)
const svg = inner => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const ICONS = [
  svg('<path d="M12 2v4M12 14v2M12 20v2"/><rect x="9" y="6" width="6" height="8" rx="1"/><rect x="10" y="16" width="4" height="4" rx="1"/>'),
  svg('<path d="M12 2v3"/><rect x="9.5" y="5" width="5" height="9" rx="1"/><path d="M12 14v3"/><path d="M8 17l8 2.5M8 19.5 16 22"/>'),
  svg('<path d="M7 3h10M7 21h10M7 6l10 2.5L7 11l10 2.5L7 16l10 2.5"/>'),
  svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/>'),
  svg('<path d="M8 4h8l-1 3 2 2-2 2 2 2-2 2 2 2-1 3H8l1-3-2-2 2-2-2-2 2-2-2-2z"/>'),
  svg('<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/><path d="M7.5 12h9"/><path d="M12 9v6"/>'),
  svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7M5 17l5.5-3.5M19 17l-5.5-3.5"/>'),
  svg('<path d="M3 16c4-8 14-8 18 0"/><circle cx="3" cy="16" r="1.5"/><circle cx="21" cy="16" r="1.5"/>'),
  svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M16 5.5a8 8 0 0 1 2.5 6.5"/>'),
  svg('<path d="M4 5h16l-6 7v6l-4 2v-8z"/>'),
  svg('<circle cx="7" cy="12" r="3.5"/><circle cx="17" cy="12" r="3.5"/><path d="M7 8.5h10M7 15.5h10"/>'),
  svg('<rect x="4" y="8" width="16" height="10" rx="2"/><path d="M8 8V5h8v3M2 12h2M20 12h2"/>'),
  svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>'),
  svg('<path d="M9 3h6v3l3 3v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V9l3-3z"/><path d="M6 12h12"/>'),
  svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
  svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h6v6H9z"/>'),
  svg('<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M2 9h2m16 6h2M8 9v6m4-6v6m4-6v6"/>'),
];

// Кнопки «Написать в MAX» на странице появляются, только когда задана ссылка
if (MAX_LINK) document.querySelectorAll("[data-max]").forEach(el => { el.href = MAX_LINK; el.hidden = false; });

// Открыть MAX и положить готовый текст в буфер. Окно открываем сразу, в момент нажатия:
// айфон (Safari) не открывает окно, если сначала ждать копирования (12.11.2026).
// Ответ: true — текст скопирован, false — нет (тогда покажем текст на странице).
function openMaxWith(text) {
  let copying;
  try { copying = navigator.clipboard.writeText(text); } catch (err) { copying = Promise.reject(err); }
  window.open(MAX_LINK, "_blank", "noopener");
  return Promise.resolve(copying).then(() => true, () => false);
}

// «Назад» на телефоне закрывает окно товара или списка, а не уводит с сайта (12.11.2026):
// открыли окно — добавили шаг в историю, закрыли окно — убрали его
// Товар открыт по ссылке (#t=… уже в адресе) — шаг истории не добавляем, при закрытии просто чистим адрес (Н4)
let openedByLink = false;
function historyOpen(dlg, url) {
  if (dlg.dataset.back || openedByLink) history.replaceState({ dlg: dlg.id }, "", url);
  else { history.pushState({ dlg: dlg.id }, "", url); dlg.dataset.back = "1"; }
}
function historyClose(dlg) {
  if (dlg.dataset.back) { delete dlg.dataset.back; history.back(); }
  // Браузер сообщает о закрытии чуть позже: если уже открыто другое окно — его адрес не трогаем
  else if (!document.querySelector("dialog[open]")) history.replaceState(null, "", location.pathname + location.search);
}
// Одно окно сменяет другое (товар → список и обратно) — шаг истории переходит к новому окну
function historyHandOver(from, to) {
  if (from.dataset.back) { delete from.dataset.back; to.dataset.back = "1"; }
}
// Закрыть окно и сразу убрать его шаг из истории — не ждём события «close»: браузер присылает его с задержкой,
// а в фоновой вкладке может не прислать вовсе. Событие «close» остаётся для закрытия клавишей Esc.
function closeDialog(dlg) { if (dlg.open) dlg.close(); historyClose(dlg); }
addEventListener("popstate", () => document.querySelectorAll("dialog[open]").forEach(d => { delete d.dataset.back; closeDialog(d); }));

// Данные из прайсов: словари + строки [раздел, бренд#, артикул, название#, сторона#, применимость#, цена, распродажа, номера]
// Главные разделы приходят сразу, остальные части каталога загружаются по запросу.
// Бренды и стороны приходят целиком в первой части, названия и применимость — дополняются из следующих.
const D = PARTS_DATA;
const PART_CATEGORIES = D.c, PARTS_UPDATED = D.u;
// Для поиска: заглавные и «ё» не важны («щётка» и «щетка» — одно и то же)
const low = s => String(s).toLowerCase().replace(/ё/g, "е");
const L = arr => arr.map(low);
const BRAND_L = L(D.b), SIDE_L = L(D.s), CAT_L = L(D.c);
const NAMES = [], FITS = [], NAME_L = [], FITS_L = [], FITS_U = [];
const MAIN_BRAND = D.b.map(b => /^(kyb|obk)$/i.test(b));

// Место установки (перед/зад, лев/прав) — для пары и аналогов
const placeOf = s => ({ front: /перед/i.test(s), rear: /зад/i.test(s), left: /лев/i.test(s), right: /прав/i.test(s) });
const SIDE_PLACE = D.s.map(placeOf);
// У KYB сторона часто в названии «(FR)» или в применимости «-- FR»: FR — перед прав, RL — зад лев
const CODE_PLACE = { FR: "перед прав", FL: "перед лев", RR: "зад прав", RL: "зад лев" };
const codePlace = re => s => placeOf(CODE_PLACE[(String(s).toUpperCase().match(re) || [])[1]] || "");
const mergePlace = (...ps) => ({ front: ps.some(p => p.front), rear: ps.some(p => p.rear), left: ps.some(p => p.left), right: ps.some(p => p.right) });
const nameRe = codePlace(/\((FR|FL|RR|RL)\)/), fitsRe = codePlace(/--\s*(FR|FL|RR|RL)\b/);
const NAME_PLACE = [], FITS_PLACE = [];

const ITEMS = [];
// Главное в магазине — амортизаторы, стойки и пружины: они первыми, внутри них сначала KYB и OBK
const MAIN_CATS = [0, 1, 2];
const isMainCat = it => MAIN_CATS.includes(it.cat);
let catalogStatus = "idle", oemStatus = "idle";
const pendingParts = [];
const PRICE_CHANGED = "Прайс обновился. Обновите страницу, чтобы получить актуальный каталог.";

// Добавить часть каталога: словари названий и применимости дополняются, товары — в общий список.
// sort=false — для промежуточных частей: сортируем один раз, когда пришла последняя (М32)
function addParts(names, fits, rows, sort = true) {
  names.forEach(n => { NAMES.push(n); NAME_L.push(low(n)); NAME_PLACE.push(mergePlace(placeOf(n), nameRe(n))); });
  fits.forEach(f => {
    const l = low(f);
    FITS.push(f); FITS_L.push(l); FITS_U.push(f.toUpperCase()); FITS_PLACE.push(fitsRe(f));
    FITS_CARS.push([...CARS.filter(c => l.includes(c.toLowerCase())), ...MORE_CARS.filter(([, re]) => re.test(l)).map(([c]) => c)]);
    FITS_USE.push(0);
  });
  rows.forEach(r => {
    const it = {
      i: ITEMS.length, cat: r[0], bi: r[1], brand: D.b[r[1]], article: String(r[2]), ni: r[3], name: NAMES[r[3]],
      si: r[4], side: D.s[r[4]], fi: r[5], fits: FITS[r[5]], price: r[6], sale: r[7] === 1,
      stock: r[10] || null, extra: r[8], extraL: low(r[8]), repl: r[9] || "", art: norm(r[2]), isMain: MAIN_BRAND[r[1]], place: mergePlace(SIDE_PLACE[r[4]], NAME_PLACE[r[3]], FITS_PLACE[r[5]]),
      cars: FITS_CARS[r[5]],
    };
    FITS_USE[it.fi]++;
    ITEMS.push(it);
  });
  if (sort) ITEMS.sort((a, b) => (isMainCat(b) - isMainCat(a)) || (b.isMain - a.isMain) || a.cat - b.cat || Number(!!b.stock) - Number(!!a.stock));
}

// Марки и модели для подбора «марка → модель»
const MODELS = {
  Toyota: ["Corolla", "Camry", "Land Cruiser", "Prado", "RAV4", "Prius", "Caldina", "Mark II", "Yaris", "Vitz", "Carina", "Corona", "Wish", "Hiace", "Ipsum", "Highlander", "Avensis", "Premio", "Allion", "Crown", "Celica", "Hilux", "Noah", "Voxy", "Probox", "Succeed", "Harrier", "Vista", "Estima", "Fielder", "Funcargo", "Fortuner", "Alphard", "Aqua", "Auris", "Chaser", "Cresta", "4Runner"],
  Nissan: ["X-Trail", "Juke", "Almera", "Qashqai", "Primera", "Terrano", "Pathfinder", "Sunny", "Serena", "Murano", "Micra", "Tiida", "Teana", "Patrol", "Maxima", "Leaf", "Wingroad", "Note", "March", "Cube", "Liberty", "Presage", "Bluebird", "Cefiro", "Laurel", "Skyline", "Elgrand"],
  Honda: ["CR-V", "Fit", "HR-V", "Civic", "Jazz", "Accord", "Stream", "Airwave", "Vezel", "Odyssey", "Shuttle", "Freed", "Stepwgn", "Partner", "Orthia"],
  Mazda: ["Demio", "MPV", "CX-5", "CX-7", "Tribute", "Bongo", "Premacy", "Familia", "Atenza", "Axela", "Capella"],
  Mitsubishi: ["Pajero", "Outlander", "Lancer", "Colt", "ASX", "Delica", "Canter", "Airtrek", "RVR", "Galant", "Mirage"],
  Subaru: ["Forester", "Impreza", "Legacy", "Outback", "Justy", "XV"],
  Suzuki: ["Grand Vitara", "Escudo", "Swift", "SX4", "Ignis", "Jimny", "Wagon R"],
  Lexus: ["RX", "ES", "NX", "GX", "GS", "IS", "LX"],
  Daihatsu: ["Terios", "Cuore", "Charade", "Sirion"],
  Isuzu: ["Trooper", "Elf", "Bighorn"],
  Hyundai: ["Creta", "Solaris", "Accent", "Tucson", "Santa Fe", "Elantra", "Getz", "Sonata"],
  Kia: ["Sorento", "Soul", "Venga", "Rio", "Sportage", "Ceed", "Optima"],
};
const CARS = Object.keys(MODELS);
// Другие марки — в выпадающем списке «Другая марка…», без выбора модели (проверка 12.11.2026, М22)
const MORE_CARS = [["Volkswagen", /volkswagen|\bvw\b/], ["BMW", /\bbmw\b/], ["Mercedes-Benz", /mercedes|\bbenz\b/], ["Audi", /\baudi\b/],
  ["Ford", /\bford\b/], ["Renault", /renault/], ["Skoda", /skoda|škoda/], ["Lada", /\blada\b|ваз|\bvaz\b/], ["Opel", /\bopel\b/],
  ["Chevrolet", /chevrolet/], ["Peugeot", /peugeot/], ["Citroen", /citro[eë]n/], ["Volvo", /volvo/], ["Infiniti", /infiniti/],
  ["Daewoo", /daewoo/], ["Seat", /\bseat\b/], ["Acura", /\bacura\b/], ["Chery", /\bchery\b/], ["Geely", /geely/], ["SsangYong", /ssang ?yong/], ["Land Rover", /land ?rover/],
  ["Jeep", /\bjeep\b/], ["Fiat", /\bfiat\b/], ["Porsche", /porsche/], ["Haval", /haval/], ["Great Wall", /great wall/]];
const MORE_NAMES = MORE_CARS.map(([c]) => c);
const ALL_CARS = [...CARS, ...MORE_NAMES];
// Логотипы марок (images/cars): одноцветные, окрашиваются цветом текста кнопки
const CAR_LOGO = { Toyota: "toyota.svg", Nissan: "nissan.svg", Honda: "honda.svg", Mazda: "mazda.svg", Mitsubishi: "mitsubishi.svg",
  Subaru: "subaru.svg", Suzuki: "suzuki.svg", Lexus: "lexus.png", Daihatsu: "daihatsu.png", Isuzu: "isuzu.png", Hyundai: "hyundai.svg", Kia: "kia.svg" };
const carLogo = c => CAR_LOGO[c] ? `<span class="car-logo car-logo--${c.toLowerCase()}" style="--logo:url(images/cars/${CAR_LOGO[c]})" aria-hidden="true"></span>` : "";
// Марки по каждой строке применимости (считаем один раз на уникальную строку) и сколько товаров на строку
const FITS_CARS = [], FITS_USE = [];
addParts(D.n, D.f, D.p); // первая часть — сразу

// Модель ищем отдельным словом: «Fit» не находится в «FITS», а «RX» находится в «RX300»
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Модели, которые в прайсах пишут по-разному: «RAV 4», «MARK 2», «STEP WGN», «LC200» (12.11.2026). Как в seo_stranicy.py
const MODEL_PATTERNS = {
  "RAV4": "RAV ?-?4", "Mark II": "MARK ?-?(II|2)(?![A-Z0-9])", "Stepwgn": "STEP ?-?W(GN|AGON)", "Funcargo": "FUN ?CARGO",
  "Hiace": "HI-?ACE", "4Runner": "4 ?RUNNER", "Bluebird": "BLUE ?BIRD", "Wingroad": "WING ?ROAD",
  "Land Cruiser": "LAND ?CRUISER(?! ?PRADO)|L\\. ?CRUISER(?! ?PRADO)|(^|[^A-Z0-9])LC ?-?(70|80|100|105|120|200|300)(?![0-9])",
};
const modelRe = m => MODEL_PATTERNS[m] ? new RegExp(MODEL_PATTERNS[m])
  : new RegExp("(^|[^A-Z0-9])" + escRe(m.toUpperCase()).replace(/[-\s]/g, "[-\\s]?") + "(?![A-Z])");
// Какие строки применимости подходят модели — считаем, только когда выбрали марку (после догрузки — заново)
let MODEL_FITS = {}, MODEL_COUNT = {};
// В строке применимости другая марка, а своей нет — значит, модель чужая: Honda «Partner» ≠ Peugeot Partner,
// Lexus «GS» ≠ Chrysler GS, Mazda «MPV» ≠ Peugeot 3008 MPV (проверка 12.11.2026, М21). Строки совсем без марки оставляем.
const OTHER_MAKE = /PEUGEOT|CITRO[EË]N|CHRYSLER|DODGE|JEEP|FIAT|RENAULT|OPEL|FORD|CHEVROLET|VOLKSWAGEN|\bVW\b|AUDI|BMW|MERCEDES|SKODA|\bSEAT\b|VOLVO|LADA|DAEWOO|SSANG ?YONG|CHERY|GEELY|GREAT WALL|HAVAL|LIFAN|LAND ROVER|PORSCHE|JAGUAR|CADILLAC|\bGMC\b|HUMMER|LINCOLN|BUICK|SAAB|ALFA ROMEO|LANCIA/;
const MODEL_CAR = {};
Object.entries(MODELS).forEach(([car, list]) => list.forEach(m => { MODEL_CAR[m] = car; }));
function modelData(m) {
  if (!MODEL_FITS[m]) {
    const re = modelRe(m), set = new Set(), car = MODEL_CAR[m];
    let n = 0;
    FITS_U.forEach((f, fi) => {
      if (!f || !re.test(f)) return;
      if (OTHER_MAKE.test(f) && !FITS_CARS[fi].includes(car)) return;
      set.add(fi); n += FITS_USE[fi];
    });
    MODEL_FITS[m] = set; MODEL_COUNT[m] = n;
  }
  return MODEL_FITS[m];
}

const samePlace = (a, b) =>
  (!(a.front || a.rear) || !(b.front || b.rear) || (a.front && b.front) || (a.rear && b.rear)) &&
  (!(a.left || a.right) || !(b.left || b.right) || (a.left && b.left) || (a.right && b.right));
// Коды кузова из применимости (ACV40, GX81, ZRE152…) — по ним ищем аналоги других брендов
const NOT_CODES = /^(2WD|4WD|AWD|4X4|4X2|\d+V|\d+MM|\d+L)$/;
const CODES = [];
const codesOf = fi => CODES[fi] || (CODES[fi] = new Set((FITS_U[fi].match(/[A-Z0-9]+(?:-[A-Z0-9]+)?/g) || [])
  .filter(c => c.length >= 3 && /\d/.test(c) && /[A-Z]/.test(c) && !NOT_CODES.test(c))));
// Применимость без пометок стороны («-- FR», «LH»), чтобы левая и правая совпали
const BASE = [];
const baseOf = fi => BASE[fi] ?? (BASE[fi] = FITS_U[fi].replace(/--\s*(FR|FL|RR|RL|F|R)\b/g, "").replace(/\b(LH|RH|LEFT|RIGHT|FRONT|REAR)\b/g, "").replace(/\s+/g, " ").trim());

const PAGE = 30;
const state = { cat: null, car: "", model: "", brand: "", sale: false, query: "", shown: PAGE };
const CAR_KEY = "ap-car";
function rememberCar() {
  try { state.car ? localStorage.setItem(CAR_KEY, JSON.stringify({ car: state.car, model: state.model })) : localStorage.removeItem(CAR_KEY); } catch { /* без памяти */ }
}

const $ = id => document.getElementById(id);
const grid = $("productGrid"), count = $("catalogCount"), empty = $("emptyState"), moreBtn = $("moreBtn");
const retryCatalog = $("retryCatalog");
const wideCatalog = matchMedia("(min-width: 901px)");
$("filterPanel").open = wideCatalog.matches;
wideCatalog.addEventListener("change", event => { $("filterPanel").open = event.matches; });
const searchInput = $("searchInput"), brandInput = $("brandInput");
// Итоговые цифры всего каталога приходят в первой части — показываем их сразу
const SALE_COUNT = D.sale ?? ITEMS.filter(it => it.sale).length;

// Цифры в шапке
document.querySelectorAll("[data-total]").forEach(el => el.textContent = (D.total ?? ITEMS.length).toLocaleString("ru-RU"));
// «75 941 позиция» — склоняем слово (проверка 17.11.2026, М3)
const posWord = n => n % 10 === 1 && n % 100 !== 11 ? "позиция" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "позиции" : "позиций";
document.querySelectorAll("[data-total-word]").forEach(el => el.textContent = posWord(D.total ?? ITEMS.length));
const BRANDS_LEFT = (D.brands ?? D.b.length) - 2;
document.querySelectorAll("[data-brands]").forEach(el => el.textContent = BRANDS_LEFT);
// «252 бренда», «251 бренд», «255 брендов»
const brandWord = n => n % 10 === 1 && n % 100 !== 11 ? "бренд" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "бренда" : "брендов";
document.querySelectorAll("[data-brands-word]").forEach(el => el.textContent = brandWord(BRANDS_LEFT));
document.querySelectorAll("[data-updated]").forEach(el => el.textContent = PARTS_UPDATED);

// Бренды в выпадающем списке: KYB и OBK первыми, дальше по количеству (после догрузки — пересчёт)
let brandCount = {}, brandOrder = [];
function countBrands() {
  brandCount = {};
  ITEMS.forEach(it => { if (!it.brand) return; brandCount[it.brand] = (brandCount[it.brand] || 0) + 1; });
  brandOrder = Object.keys(brandCount).sort((a, b) =>
    (/^(kyb|obk)$/i.test(b) - /^(kyb|obk)$/i.test(a)) || brandCount[b] - brandCount[a]);
}
countBrands();

// Подсказки при вводе: список под полем, выбор пальцем или мышкой
function suggest(input, list, getItems, onPick) {
  let items = [];
  const show = () => {
    items = getItems(input.value.trim().toLowerCase());
    list.innerHTML = items.map((it, n) => `<button type="button" class="suggest__item" data-n="${n}">
      ${it.group ? `<small class="suggest__group">${escapeHtml(it.group)}</small>` : ""}
      <span>${escapeHtml(it.label)}</span>${it.count != null ? `<small>${it.count.toLocaleString("ru-RU")}</small>` : ""}</button>`).join("");
    list.hidden = !items.length;
  };
  input.addEventListener("input", show);
  input.addEventListener("focus", show);
  // mousedown срабатывает раньше, чем поле теряет фокус, — выбор не теряется
  list.addEventListener("mousedown", e => e.preventDefault());
  list.addEventListener("click", e => {
    const b = e.target.closest("[data-n]");
    if (!b) return;
    list.hidden = true;
    onPick(items[Number(b.dataset.n)]);
  });
  input.addEventListener("blur", () => setTimeout(() => { list.hidden = true; }, 150));
  input.addEventListener("keydown", e => { if (e.key === "Escape") list.hidden = true; });
  return show;
}

// Бренд: вводите часть названия — сайт предлагает подходящие (KYB и OBK первыми)
const showBrandSuggestions = suggest(brandInput, $("brandList"), q => {
  const inCat = catInfo().brands; // только бренды, которые есть в выбранном разделе
  const found = brandOrder.filter(b => inCat[b] && (!q || b.toLowerCase().includes(q)))
    .sort((a, b) => (q ? (b.toLowerCase().startsWith(q) - a.toLowerCase().startsWith(q)) : 0));
  return [{ label: "Все бренды", value: "" }, ...found.slice(0, 40).map(b => ({ label: b, value: b, count: inCat[b] }))];
}, it => {
  state.brand = it.value;
  brandInput.value = it.value;
  brandInput.blur();
  reset();
});
brandInput.addEventListener("focus", () => {
  if (!MAIN_CATS.includes(state.cat) && catalogStatus === "idle") {
    loadRest();
    render();
  }
});
brandInput.addEventListener("search", () => { if (!brandInput.value && state.brand) { state.brand = ""; reset(); } });

// Каждое слово запроса должно найтись хоть где-то: бренд, артикул, название, сторона, машина, номера.
// Название раздела больше не участвует: иначе «шаровая» находила весь раздел «Рычаги, сайлентблоки, шаровые» (М15).
// a.n — слово без дефисов и точек: «340-010» находит артикул 340010 («KYB 340-010»).
// a.re — короткие слова из букв (до 3) ищем только с начала слова: «лк» не находится внутри «втуЛКа» (М16).
function has(s, a) { return a.re ? a.re.test(s) : s.includes(a.w); }
// Название без дефисов и пробелов — для вязкости масла: «5w30» находит «5W-30» и наоборот (Н2)
const NAME_N = [];
const nameN = ni => NAME_N[ni] ?? (NAME_N[ni] = norm(NAME_L[ni]));
function hasWord(it, a) {
  return has(NAME_L[it.ni], a) || has(BRAND_L[it.bi], a) || it.art.includes(a.w) || has(FITS_L[it.fi], a) ||
    has(SIDE_L[it.si], a) || has(it.extraL, a) ||
    (a.visc && nameN(it.ni).includes(a.n)) ||
    (a.n.length >= 3 && a.n !== a.w && (it.art.includes(a.n) || it.extraL.includes(a.n)));
}
const altOf = w => ({ w, n: norm(w), visc: /^\d{1,2}w-?\d{1,2}$/.test(w), re: /^[a-zа-я]{1,3}$/.test(w) ? new RegExp("(^|[^a-zа-я0-9])" + w) : null });
// «Стойка» и «амортизатор» покупатели говорят про одно и то же: в этих двух разделах это синонимы.
// В опорах и пыльниках тоже: «опора стойки» = «опора амортизатора» (Н1) — если в запросе есть ещё слово
const SHOCK = /^(амортизатор|аморт|стойк|стоек)/;
const SHOCK_CATS = [0, 1];
const SHOCK_NEAR = [3, 4];
const shockOk = (it, many) => SHOCK_CATS.includes(it.cat) || (many && SHOCK_NEAR.includes(it.cat) && /стойк|амортиз/.test(NAME_L[it.ni]));

function filtered(ignoreFilters = false) {
  const terms = searchTerms(state.query) // русские названия машин и брендов — ru-search.js
    .map(alts => ({ shock: alts.some(w => SHOCK.test(w)), alts: alts.map(altOf) }));
  const compact = norm(state.query);
  const modelSet = !ignoreFilters && state.model ? modelData(state.model) : null;
  const list = ITEMS.filter(it => {
    if (!ignoreFilters) {
      if (state.cat !== null && it.cat !== state.cat) return false;
      if (state.sale && !it.sale) return false;
      if (modelSet) { if (!modelSet.has(it.fi)) return false; }
      else if (state.car && !it.cars.includes(state.car)) return false;
      if (state.brand && it.brand !== state.brand) return false;
    }
    if (!terms.length) return true;
    return terms.every(t => (t.shock && shockOk(it, terms.length > 1)) || t.alts.some(a => hasWord(it, a))) ||
      (compact.length >= 3 && (it.art.includes(compact) || it.extraL.includes(compact)));
  });
  if (!terms.length) return list;
  // Сначала товары, у которых название начинается с искомого слова («Диск тормозной» раньше «Колодки … дисковые»),
  // потом те, где слов запроса в названии больше; внутри — прежний порядок (М16)
  const shockStart = /^(амортизатор|стойк)/;
  const rank = it => {
    const name = NAME_L[it.ni];
    const starts = terms.some(t => (t.shock && shockStart.test(name)) || t.alts.some(a => a.w.length >= 3 && name.startsWith(a.w)));
    const inName = terms.reduce((s, t) => s + (t.alts.some(a => has(name, a)) ? 1 : 0), 0);
    return (starts ? 100 : 0) + inName;
  };
  return list.map((it, i) => [it, rank(it), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]);
}

// «Наличие уточнять» — или, если в прайсе номер снят и заменён, серая плашка с новым номером
const STOCK_TEXT = "Наличие уточнять";
const stockLabel = it => it.stock ? "В наличии по Фарпосту" : STOCK_TEXT;
const priceLabel = price => price == null ? "Уточнить цену" : money(price);
const displayArticle = it => it.stock ? it.stock.article : it.article;
const stockBadge = it => it.repl
  ? `<span class="badge badge--repl">Заменён на ${escapeHtml(it.repl)}</span>`
  : `<span class="badge">${stockLabel(it)}</span>`;
// Вычисляем модель один раз для всей выдачи, в том числе при «Показать ещё».
function fitPattern() {
  if (!state.query && !state.model) return null;
  const words = searchTerms(state.query).flat();
  const model = state.model || ALL_MODELS.find(x => words.includes(x.model.toLowerCase()))?.model;
  return model ? modelRe(model) : null;
}
function matchingFit(it, pattern) {
  if (!it.fits || !pattern) return "";
  // Объёмы двигателей часто перечислены через запятую внутри одной модели.
  return it.fits.split(/;|,(?=\s*[A-Za-zА-Яа-я])/).find(f => pattern.test(f.toUpperCase()))?.trim() || "";
}

function card(it, pattern) {
  const photo = it.stock?.photo;
  const productHref = (window.TOVAR_LINKS || {})[it.brand + "~" + it.article];
  return `
  <article class="card part" data-i="${it.i}" tabindex="0">
    <div class="part__top">
      ${photo ? `<img class="part__photo" src="${escapeHtml(photo)}" alt="${escapeHtml(it.name)}" loading="lazy" decoding="async">` : it.cat === 16 ? "" : `<span class="part__icon">${ICONS[it.cat]}</span>`}
      ${it.brand ? `<span class="part__brand${it.isMain ? " part__brand--main" : ""}">${escapeHtml(it.brand)}</span>` : ""}
    </div>
    ${displayArticle(it) ? `<div class="part__article">${escapeHtml(displayArticle(it))}</div>` : ""}
    <h3 class="card__name">${escapeHtml(it.name)}${it.side ? ` <span class="part__side">${escapeHtml(it.side)}</span>` : ""}</h3>
    ${it.fits ? `<p class="part__fits">${escapeHtml(matchingFit(it, pattern) || it.fits)}</p>` : ""}
    <div class="part__badges">${stockBadge(it)}${it.sale ? '<span class="badge badge--sale">Распродажа</span>' : ""}</div>
    <div class="card__price">${priceLabel(it.price)}</div>
    ${productHref ? `<a class="part__ask" style="text-decoration:none" href="${escapeHtml(productHref)}">Подробнее о товаре</a>` : ""}
    ${MAX_LINK ? `<button type="button" class="part__ask" data-ask="${it.i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C7 3 3 6.6 3 11c0 2.4 1.2 4.6 3.1 6L5 21l4.3-2.3c.9.2 1.8.3 2.7.3 5 0 9-3.6 9-8s-4-8-9-8z"/></svg>${it.stock ? (it.price == null ? "Уточнить цену в MAX" : "Спросить в MAX") : "Уточнить в MAX"}</button>` : ""}
  </article>`;
}

// Что есть в выбранном разделе (и распродаже): марки, бренды, модели — чтобы не предлагать пустые фильтры
const CAT_INFO = new Map();
function catInfo() {
  const key = state.cat + "|" + state.sale;
  if (!CAT_INFO.has(key)) {
    const items = ITEMS.filter(it => (state.cat === null || it.cat === state.cat) && (!state.sale || it.sale));
    const cars = new Set(), brands = {};
    items.forEach(it => { it.cars.forEach(c => cars.add(c)); brands[it.brand] = (brands[it.brand] || 0) + 1; });
    CAT_INFO.set(key, { items, cars, brands, models: {} });
  }
  return CAT_INFO.get(key);
}

function renderChips(complete) {
  $("categoryChips").innerHTML =
    `<button class="chip ${state.cat === null && !state.sale ? "is-active" : ""}" data-cat="">Все разделы</button>` +
    (SALE_COUNT ? `<button class="chip chip--sale ${state.sale ? "is-active" : ""}" data-sale>Распродажа (${SALE_COUNT})</button>` : "") +
    PART_CATEGORIES.map((c, n) => !c ? "" : `<button class="chip${MAIN_CATS.includes(n) ? " chip--main" : ""} ${state.cat === n ? "is-active" : ""}" data-cat="${n}">${escapeHtml(c)}</button>`).join("");
  // Марки, модели и бренд — только те, что есть в выбранном разделе; иначе выбор сбрасывается
  const info = catInfo();
  const cars = CARS.filter(c => info.cars.has(c));
  const others = MORE_NAMES.filter(c => info.cars.has(c));
  if (complete && state.car && !cars.includes(state.car) && !others.includes(state.car)) { state.car = ""; state.model = ""; }
  if (complete && state.brand && !info.brands[state.brand]) state.brand = "";
  $("carChips").hidden = !cars.length && !others.length;
  $("carChips").innerHTML = `<span class="chips__label">Машина:</span>` +
    ["", ...cars].map(c => `<button class="chip chip--small chip--car ${state.car === c ? "is-active" : ""}" data-car="${c}">${carLogo(c)}${c || "Любая"}</button>`).join("") +
    (others.length ? `<select class="chip chip--small chip--select${others.includes(state.car) ? " is-active" : ""}" data-car-other aria-label="Другая марка">
      <option value="">Другая марка…</option>${others.map(c => `<option value="${c}"${state.car === c ? " selected" : ""}>${c}</option>`).join("")}</select>` : "");
  const modelCount = m => info.models[m] ?? (info.models[m] = info.items.filter(it => modelData(m).has(it.fi)).length);
  const models = state.car && MODELS[state.car] ? MODELS[state.car].filter(m => modelCount(m) > 0) : [];
  if (complete && state.model && !models.includes(state.model)) state.model = "";
  $("modelRow").hidden = !models.length;
  $("modelSelect").innerHTML = `<option value="">Все модели ${state.car}</option>` +
    models.map(m => `<option value="${m}"${state.model === m ? " selected" : ""}>${m} (${modelCount(m)})</option>`).join("");
  if (document.activeElement !== brandInput) brandInput.value = state.brand;
}

function render() {
  const full = catalogStatus === "ready";
  const complete = full || MAIN_CATS.includes(state.cat);
  renderChips(complete);
  const list = filtered();
  const filters = [state.sale && "Распродажа", PART_CATEGORIES[state.cat], state.car, state.model, state.brand].filter(Boolean);
  $("filterSummary").hidden = !filters.length;
  $("filterSummary").querySelector("span").textContent = filters.join(" · ");
  const needsAlternatives = !list.length && state.query.trim() !== "" && filters.length > 0;
  const preview = state.cat === null && !state.sale && !state.car && !state.brand && !state.query.trim();
  const wantsOem = !list.length && oemStatus !== "ready" &&
    state.query.split(/\s+/).some(w => /\d/.test(w) && norm(w).length >= 6);
  const key = partKeyFromHash();
  if (catalogStatus === "idle" && (needsAlternatives || (!complete && !preview) || wantsOem || (key && !BY_KEY.has(key)))) loadRest();
  if (full && wantsOem && oemStatus === "idle") loadOem();
  const oemState = wantsOem ? oemStatus : "idle";
  const stale = catalogStatus === "stale" || oemState === "stale";
  const failure = stale ? PRICE_CHANGED
    : catalogStatus === "error" ? "Не удалось загрузить весь каталог."
    : oemState === "error" ? "Не удалось загрузить оригинальные номера." : "";
  const waiting = catalogStatus === "loading" ? "Загружаем весь каталог…"
    : oemState === "loading" ? "Ищем по всем оригинальным номерам…" : "";
  const total = preview && !full ? D.total ?? list.length : list.length;
  $("catalogTitle").textContent = (state.sale ? "Распродажа" : state.cat === null ? (state.query.trim() ? "Результаты поиска" : "Все запчасти") : PART_CATEGORIES[state.cat]) +
    (state.model ? ` для ${state.car} ${state.model}` : state.car ? ` для ${state.car}` : "");
  count.textContent = [total ? `Найдено: ${total.toLocaleString("ru-RU")}` : "", failure || waiting].filter(Boolean).join(" · ");
  empty.hidden = !failure && (list.length > 0 || Boolean(waiting));
  retryCatalog.hidden = !failure;
  retryCatalog.textContent = stale ? "Обновить страницу" : "Повторить загрузку";
  $("emptyTitle").textContent = failure ? "Результаты поиска могут быть неполными." : "Ничего не нашлось.";
  if (!empty.hidden) renderEmptyAsk();
  const alternatives = needsAlternatives && full && !waiting && !failure ? filtered(true) : [];
  $("otherResults").hidden = !alternatives.length;
  if (alternatives.length) count.textContent = "В выбранных фильтрах нет совпадений";
  if (alternatives.length) {
    empty.hidden = true;
    $("otherMessage").textContent = `По запросу «${state.query.trim()}» во всём каталоге найдено ${alternatives.length.toLocaleString("ru-RU")} ${posWord(alternatives.length)}.`;
    $("showAll").textContent = "Показать все " + alternatives.length.toLocaleString("ru-RU");
  }
  const visible = alternatives.length ? alternatives.slice(0, 3) : list.slice(0, state.shown);
  const pattern = fitPattern();
  grid.innerHTML = visible.map(it => card(it, pattern)).join("");
  const left = total - state.shown;
  moreBtn.hidden = left <= 0;
  moreBtn.disabled = state.shown >= list.length && !full;
  moreBtn.textContent = `Показать ещё (${left.toLocaleString("ru-RU")})`;
}

function retryLoading() {
  if (catalogStatus === "stale" || oemStatus === "stale") { location.reload(); return; }
  if (catalogStatus === "error") loadRest(true);
  else loadOem(true);
  render();
  renderList();
}
retryCatalog.addEventListener("click", retryLoading);

// Ничего не нашлось: кнопка MAX сама готовит сообщение с тем, что человек искал
const emptyAsk = () => `Здравствуйте! Ищу на сайте «Амортизаторы-Пружины»: ${state.query.trim()}. Есть такое? Номер кузова моей машины: `;
function renderEmptyAsk() {
  const b = $("emptyMax");
  const q = state.query.trim();
  b.hidden = !MAX_LINK || !q;
  b.textContent = `Спросить в MAX: «${q.length > 30 ? q.slice(0, 30) + "…" : q}»`;
  $("emptyTip").hidden = true;
  empty.querySelector("a[data-max]").hidden = !MAX_LINK || !!q;
}
$("emptyMax").addEventListener("click", async () => {
  const tip = $("emptyTip");
  tip.textContent = await openMaxWith(emptyAsk()) ? "Текст скопирован — вставьте его в чат MAX и отправьте." : "Напишите в MAX: " + emptyAsk();
  tip.hidden = false;
});

const reset = () => { state.shown = PAGE; render(); };
const toCatalog = () => $("catalog").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
function clearFilters() {
  Object.assign(state, { cat: null, sale: false, car: "", model: "", brand: "" });
  rememberCar();
  reset();
  toCatalog();
}
$("showAll").addEventListener("click", clearFilters);
$("clearFilters").addEventListener("click", clearFilters);

// Плитки разделов на первом экране
let catCount = PART_CATEGORIES.map((_, n) => ITEMS.filter(it => it.cat === n).length);
// Главные разделы — большие карточки с брендами, остальное — обычные плитки ниже
const topBrands = n => {
  const c = {};
  ITEMS.forEach(it => { if (it.cat === n) c[it.brand] = (c[it.brand] || 0) + 1; });
  const order = Object.keys(c).sort((a, b) => (/^(kyb|obk)$/i.test(b) - /^(kyb|obk)$/i.test(a)) || c[b] - c[a]);
  return order.slice(0, 3).join(", ");
};
// Фото разделов (деталь без фона, images/cat/NN.webp); где фото нет — значок
// Порядок должен совпадать с CAT_SLUGS в заметки/seo_stranicy.py
const CAT_SLUGS = ["amortizatory", "stoyki", "pruzhiny", "opory", "pylniki", "rychagi", "rulevoe", "stabilizator",
  "tormoza", "filtry", "remni", "dvigatel", "stupicy", "masla", "elektrika", "prochee", "radiatory"];
const CAT_PHOTOS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16];
const tileMedia = n => CAT_PHOTOS.includes(n)
  ? `<span class="tile__media"><img src="images/cat/${n === 16 ? "16-tile" : String(n).padStart(2, "0")}.webp" alt="${escapeHtml(PART_CATEGORIES[n])}" width="520" height="520" loading="lazy"></span>`
  : `<span class="tile__media"><span class="tile__icon">${ICONS[n]}</span></span>`;
const tile = n => `
  <button class="tile" data-cat="${n}">
    ${tileMedia(n)}
    <span>${escapeHtml(PART_CATEGORIES[n])}</span>
  </button>`;
$("tiles").innerHTML = `
  <h2 class="tiles__label">Наша специализация</h2>
  <div class="tiles__main">${MAIN_CATS.map(n => `
    <button class="tile tile--main" data-cat="${n}">
      <span class="tile__thumb${n === 2 ? " tile__thumb--photo" : ""}"><img src="images/cat/${String(n).padStart(2, "0")}.webp" alt="${escapeHtml(PART_CATEGORIES[n])}" width="520" height="520"></span>
      <span class="tile--main__text">
        <span class="tile--main__title">${escapeHtml(PART_CATEGORIES[n])}</span>
        <span class="tile--main__brands">${escapeHtml(topBrands(n))}</span>
        <span class="tile--main__count">${catCount[n].toLocaleString("ru-RU")} ${posWord(catCount[n])} →</span>
      </span>
    </button>`).join("")}</div>
  <p class="tiles__label tiles__label--other">Другие запчасти</p>
  <div class="tiles__other">${PART_CATEGORIES.map((_, n) => n).filter(n => PART_CATEGORIES[n] && !MAIN_CATS.includes(n)).sort((a, b) => Number(CAT_SLUGS[a] === "prochee") - Number(CAT_SLUGS[b] === "prochee")).map(tile).join("")}</div>`;
$("tiles").addEventListener("click", e => {
  const t = e.target.closest(".tile");
  if (!t) return;
  setQuery("");
  $("filterPanel").open = true;
  state.brand = "";
  state.cat = Number(t.dataset.cat);
  state.sale = false;
  reset();
  toCatalog();
});

$("categoryChips").addEventListener("click", e => {
  if (e.target.closest("[data-sale]")) { state.sale = !state.sale; state.cat = null; reset(); return; }
  const b = e.target.closest("[data-cat]");
  if (!b) return;
  state.cat = b.dataset.cat === "" ? null : Number(b.dataset.cat);
  state.sale = false;
  reset();
});
$("carChips").addEventListener("click", e => {
  const b = e.target.closest("[data-car]");
  if (!b) return;
  state.car = b.dataset.car;
  state.model = "";
  rememberCar();
  reset();
});
$("carChips").addEventListener("change", e => {
  if (!e.target.matches("[data-car-other]")) return;
  state.car = e.target.value;
  state.model = "";
  rememberCar();
  reset();
});
$("modelSelect").addEventListener("change", e => { state.model = e.target.value; rememberCar(); reset(); });
brandInput.addEventListener("input", () => { if (!brandInput.value && state.brand) { state.brand = ""; reset(); } });

// Главный поиск: подсказки — разделы, бренды и машины, которые подходят к введённому
const ALL_MODELS = CARS.flatMap(c => MODELS[c].map(m => ({ car: c, model: m })));
suggest(searchInput, $("searchList"), q => {
  if (q.length < 2) return [];
  const out = [];
  // По-русски: «кам» подсказывает Camry, «тойот» — Toyota, «каяб» — KYB
  const ru = new Set(ruGuess(q).map(norm));
  const fits = s => s.toLowerCase().startsWith(q) || ru.has(norm(s));
  PART_CATEGORIES.forEach((c, n) => {
    if (c.toLowerCase().includes(q)) out.push({ group: "Раздел", label: c, count: catalogStatus === "ready" || MAIN_CATS.includes(n) ? catCount[n] : undefined, cat: n });
  });
  brandOrder.filter(fits).slice(0, 4)
    .forEach(b => out.push({ group: "Бренд", label: b, count: brandCount[b], brand: b }));
  CARS.filter(fits).forEach(c => out.push({ group: "Марка", label: c, car: c }));
  ALL_MODELS.filter(x => fits(x.model)).slice(0, 4)
    .forEach(x => out.push({ group: "Машина", label: `${x.car} ${x.model}`, car: x.car, model: x.model }));
  return out.slice(0, 8);
}, it => {
  // Выбор из подсказки — новый поиск: старые фильтры сбрасываем, ставим только выбранный
  clearTimeout(typing);
  Object.assign(state, { cat: null, car: "", model: "", brand: "", sale: false });
  if (it.cat != null) state.cat = it.cat;
  if (it.brand) state.brand = it.brand;
  if (it.car) { state.car = it.car; state.model = it.model || ""; }
  rememberCar();
  setQuery("");
  searchInput.blur();
  reset();
  toCatalog();
});

let typing;
function setQuery(value) {
  clearTimeout(typing);
  searchInput.value = $("resultsQuery").value = state.query = value;
  $("searchList").hidden = true;
}
for (const input of [searchInput, $("resultsQuery")]) {
  input.form.addEventListener("submit", e => {
    e.preventDefault();
    setQuery(input.value);
    if (!wideCatalog.matches) $("filterPanel").open = false;
    input.blur();
    reset();
    toCatalog();
  });
  input.addEventListener("input", () => {
    clearTimeout(typing);
    const other = input === searchInput ? $("resultsQuery") : searchInput;
    other.value = input.value;
    typing = setTimeout(() => { state.query = input.value; reset(); }, 250);
  });
}
document.querySelectorAll("[data-example]").forEach(button => button.addEventListener("click", () => {
  setQuery(button.textContent);
  $("searchForm").requestSubmit();
}));
moreBtn.addEventListener("click", () => {
  const was = grid.children.length;
  state.shown += PAGE;
  if (state.cat === null && catalogStatus === "idle") loadRest();
  render();
  // Уже показанные карточки не анимируем заново — появляются только новые
  [...grid.children].slice(0, was).forEach(c => { c.style.animation = "none"; });
});

// Окно товара
const modal = $("productModal"), modalBody = $("modalBody");
let currentPart = null;
const byIndex = i => ITEMS.find(x => x.i === i);
function openPart(i) {
  const it = byIndex(i);
  if (!it) return;
  currentPart = i;
  const match = matchingFit(it, fitPattern());
  const rows = [
    ["Раздел", PART_CATEGORIES[it.cat]], ["Бренд", it.brand], ["Артикул", displayArticle(it)],
    ["Установка", it.side], ["Подходит", it.fits],
    ["Номера замен", it.extra.split(" ").filter(Boolean).join(", ")],
  ].filter(([, v]) => v);
  modalBody.innerHTML = `
    <div class="modal__body">
      <div class="part-code">${escapeHtml([it.brand, displayArticle(it)].filter(Boolean).join(" · "))}</div>
      <h2>${escapeHtml([it.name, it.side].filter(Boolean).join(" "))}</h2>
      <div class="modal__price">${priceLabel(it.price)}${it.sale ? ' <span class="badge badge--sale">Распродажа</span>' : ""}</div>
      <p class="modal__note">${stockBadge(it)} ${it.stock ? `<a href="${escapeHtml(it.stock.url)}" target="_blank" rel="noopener">Объявление на Фарпосте</a>` : it.repl ? `Номер снят, вместо него — ${escapeHtml(it.repl)}. Уточним наличие нового.` : `Цена по прайсу от ${PARTS_UPDATED}.`}</p>
      <div class="ask">
        ${MAX_LINK ? `<button class="btn btn--accent" data-ask-max>Проверить по кузову в MAX</button>` : ""}
        <button class="btn btn--list${inList(it) ? " is-added" : ""}" data-list>${listBtnText(it)}</button>
      </div>
      <p class="ask__tip" id="askTip" hidden></p>
      ${match ? `<p class="model-match">В описании есть <b>${escapeHtml(match.trim())}</b></p>` : ""}
      <p class="modal__hint">Для проверки совместимости пришлите полный номер кузова.</p>
      ${it.stock?.photo ? `<div class="modal__img modal__img--product"><img src="${escapeHtml(it.stock.photo)}" alt="${escapeHtml(it.name)}"></div>` : ""}
      <details class="compatibility"><summary>Характеристики, модели и замены</summary>
        <table class="specs">${rows.map(([k, v]) => `<tr><td>${k}</td><td>${escapeHtml(v)}</td></tr>`).join("")}</table>
      </details>
      ${pairBlock(it)}
      <p>Отправляем по России, до ТК — 300 ₽.</p>
      <div class="ask">
        <a class="btn btn--call btn--big" href="${PHONE_LINK}">Позвонить: ${PHONE_TEXT}</a>
        <a class="btn btn--ghost" href="sms:${SMS_NUMBER}?&body=${encodeURIComponent(askText(it))}">Спросить по СМС</a>
        ${displayArticle(it) ? `<button class="btn btn--ghost" data-copy>Скопировать артикул</button>` : ""}
        <button class="btn btn--ghost" data-share>Поделиться ссылкой на товар</button>
      </div>
      <div data-related-parts>${partRelations(it)}</div>
    </div>`;
  historyOpen(modal, "#t=" + encodeURIComponent(partKey(it)));
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  if (it.fits && catalogStatus === "idle") loadRest();
}

function partRelations(it) {
  return `
    ${related(it.cat === 2 ? "С пружинами обычно берут" : "С амортизатором обычно берут", companions(it), "Опоры, пыльники и отбойники для той же машины — их удобно поменять за один раз. Подойдёт ли точно, сверим по номеру кузова.")}
    ${related("Для этой же машины", sameCar(it), "Тот же бренд и та же машина — например, вторая сторона, чтобы поменять парой.")}
    ${related("Аналоги других брендов", analogs(it), "Подобраны по коду кузова и месту установки. Точную совместимость сверим по телефону.")}`;
}

// Своя ссылка у каждого товара: бренд + артикул (не меняются при обновлении прайса)
const partKey = it => it.brand + "~" + it.article;
const BY_KEY = new Map();
const indexKeys = () => ITEMS.forEach(it => BY_KEY.set(partKey(it), it));
indexKeys();
function partKeyFromHash() {
  const m = location.hash.match(/^#t=(.+)/);
  try { return m ? decodeURIComponent(m[1]) : ""; } catch { return ""; }
}
function openFromLink() {
  const it = BY_KEY.get(partKeyFromHash());
  if (it) { openedByLink = !modal.open; openPart(it.i); openedByLink = false; }
}
// Окно закрыли — убираем товар из адреса страницы (и шаг из истории)
modal.addEventListener("close", () => historyClose(modal));

// Амортизаторы, стойки и пружины меняют парой: показываем цену за пару и вторую сторону
const PAIR_CATS = { 0: "Амортизаторы", 1: "Стойки", 2: "Пружины" };
// Сверяем описание серии без обозначений левой/правой стороны.
const pairName = name => low(name).replace(/(^|[^а-яa-z0-9])(?:лев(?:ая|ый|ое)?|прав(?:ая|ый|ое)?|lh|rh|fl|fr|rl|rr)(?![а-яa-z0-9])/gi, "$1").replace(/[().,\s]+/g, " ").trim();
const packedPair = it => /комплект|набор|парой|пара|2\s*(?:шт|штук)/i.test(it.name);
const bothSides = it => /(?:прав\s*\/\s*лев|лев\s*\/\s*прав|прав,\s*лев|лев,\s*прав)(?![а-я])/i.test(it.side);
function pairOf(it) {
  const p = it.place, base = baseOf(it.fi);
  if (!base || p.left === p.right || p.front === p.rear || it.repl || packedPair(it)) return null;
  const name = pairName(it.name);
  const group = ITEMS.filter(x => x.bi === it.bi && x.cat === it.cat && baseOf(x.fi) === base &&
    x.place.front === p.front && x.place.rear === p.rear && x.place.left !== x.place.right &&
    !x.repl && !packedPair(x) && pairName(x.name) === name);
  return group.length === 2 ? group.find(x => x.place.left !== p.left) || null : null;
}
function pairBlock(it) {
  const what = PAIR_CATS[it.cat];
  if (!what) return "";
  const other = pairOf(it);
  if (other) return `<div class="pair">
      <p><b>${what} меняют парой</b> — левый и правый на одной оси.</p>
      <p>Вторая сторона: <button class="pair__link" data-open="${other.i}">${escapeHtml(other.brand)} ${escapeHtml(other.article)}</button>
        ${other.side ? `<span class="part__side">${escapeHtml(other.side)}</span>` : ""} — ${money(other.price)}</p>
      <p class="pair__sum">Цена за пару: <b>${money(it.price + other.price)}</b></p>
      <button class="btn btn--ghost" data-list-pair="${other.i}">Добавить пару в список</button>
    </div>`;
  if (!bothSides(it) || packedPair(it) || it.repl) return `<div class="pair">
      <p>Уточним по номеру кузова, какие артикулы нужны на обе стороны.</p>
      ${MAX_LINK ? '<button class="btn btn--max" data-ask-pair>Подобрать пару в MAX</button><p class="ask__tip" data-pair-tip hidden></p>' : `<a class="btn btn--call" href="${PHONE_LINK}">Позвонить для подбора пары</a>`}</div>`;
  return `<div class="pair">
      <p><b>${what} меняют парой</b> — на обе стороны одной оси.</p>
      <p class="pair__sum">Цена за пару (2 шт.): <b>${money(it.price * 2)}</b></p>
      <button class="btn btn--ghost" data-list-two>Добавить 2 шт. в список</button>
    </div>`;
}

// Список запроса: клиент собирает детали и одним сообщением отправляет маме.
// Хранится только в браузере клиента (бренд, артикул, количество).
const LIST_KEY = "ap-list";
let wish = [];
try { wish = JSON.parse(localStorage.getItem(LIST_KEY)) || []; } catch { wish = []; }
// Пока каталог не догрузился, товары из других разделов ещё не известны — их не выбрасываем, а ждём
wish = wish.filter(w => w && typeof w.k === "string" && w.q > 0);
const inList = it => wish.find(w => w.k === partKey(it));
const listBtnText = it => inList(it) ? "✓ В списке — открыть список" : "Добавить в список запроса";
function saveList() {
  try { localStorage.setItem(LIST_KEY, JSON.stringify(wish)); } catch { /* приватный режим — список живёт до закрытия страницы */ }
  renderList();
}
function addToList(it, q = 1) {
  const w = inList(it);
  if (w) w.q = Math.max(w.q, q); else wish.push({ k: partKey(it), q });
  saveList();
}
const listModal = $("listModal"), listBody = $("listBody"), listFab = $("listFab");
const listIncomplete = () => wish.some(w => !BY_KEY.has(w.k));
const listRows = () => wish.map(w => ({ ...w, it: BY_KEY.get(w.k) })).filter(r => r.it); // ещё не догруженные — пока не показываем
const bodyRequest = $("body-request"), bodyRequestForm = $("bodyRequestForm"), bodyRequestStatus = $("bodyRequestStatus");
const includeList = bodyRequestForm.elements.includeList;
if (location.hash === "#body-request") bodyRequest.open = true;
window.addEventListener("hashchange", () => { if (location.hash === "#body-request") bodyRequest.open = true; });
bodyRequestForm.querySelector("[type=submit]").hidden = !MAX_LINK;
includeList.addEventListener("change", () => {
  if (includeList.checked && listIncomplete() && catalogStatus === "idle") loadRest();
});
bodyRequestForm.addEventListener("input", () => { bodyRequestStatus.textContent = ""; });
bodyRequestForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!MAX_LINK) return;
  const { body, part, axle, side } = bodyRequestForm.elements;
  if (includeList.checked && listIncomplete()) {
    bodyRequestStatus.textContent = catalogStatus === "loading"
      ? "Дождитесь загрузки списка или снимите отметку, чтобы продолжить."
      : "Откройте список запроса, чтобы повторить загрузку, или снимите отметку.";
    return;
  }
  const articles = includeList.checked ? listRows().map(({ it, q }) =>
    [it.brand, displayArticle(it), `× ${q}`].filter(Boolean).join(" ")) : [];
  const message = [
    "Здравствуйте! Помогите, пожалуйста, подобрать запчасти.",
    "Номер кузова: " + body.value.trim().toUpperCase(),
    "Деталь: " + part.value.trim(),
    axle.value && "Ось: " + axle.value.toLowerCase(),
    side.value && "Сторона: " + side.value.toLowerCase(),
    articles.length && "Артикулы из списка: " + articles.join(", "),
  ].filter(Boolean).join("\n");
  bodyRequestStatus.textContent = await openMaxWith(message)
    ? "Запрос скопирован. Вставьте его в чат MAX и отправьте."
    : "Скопируйте текст и вставьте его в чат MAX.\n\n" + message;
});
const listTotal = () => {
  const rows = listRows();
  if (!rows.some(r => r.it.price == null)) return money(rows.reduce((s, r) => s + r.it.price * r.q, 0));
  const known = rows.reduce((s, r) => r.it.price == null ? s : s + r.it.price * r.q, 0);
  return known ? money(known) + " + товары без цены" : "Уточнить цену";
};
function listText() {
  const lines = listRows().map((r, n) => `${n + 1}. ${[r.it.brand, displayArticle(r.it), r.it.name].filter(Boolean).join(" ")}${r.it.side ? " (" + r.it.side + ")" : ""} — ${r.q} шт. · ${priceLabel(r.it.price)}`);
  return `Здравствуйте! Хочу заказать / уточнить наличие:\n${lines.join("\n")}\nИтого по сайту: ${listTotal()}\nНомер кузова моей машины: \nСписок с сайта «Амортизаторы-Пружины».`;
}
// Сколько товаров выпало из списка, потому что их нет в новом прайсе — говорим об этом, а не молча убираем (М40)
let listGone = 0;
const goneNote = () => listGone
  ? `<p class="related__hint">${listGone === 1 ? "Одного товара" : `${listGone} товаров`} из вашего списка нет в новом прайсе — мы убрали ${listGone === 1 ? "его" : "их"}. Подберём замену: напишите в MAX или позвоните.</p>`
  : "";
function renderList() {
  const n = wish.reduce((s, w) => s + w.q, 0);
  $("bodyRequestList").hidden = !wish.length;
  if (!wish.length) includeList.checked = false;
  listFab.hidden = !wish.length;
  $("listCount").textContent = n;
  if (!listModal.open) return;
  if (!wish.length) {
    listBody.innerHTML = `<h2>Список запроса</h2>${goneNote()}<p class="list__empty">Список пуст. Откройте товар и нажмите «Добавить в список запроса».</p>`;
    return;
  }
  const pending = listIncomplete();
  const failed = catalogStatus === "error" || catalogStatus === "stale";
  listBody.innerHTML = `
    <h2>Список запроса</h2>${goneNote()}
    <p class="related__hint" role="status">${pending
      ? failed ? "Не удалось загрузить все позиции списка." : "Загружаем сохранённые позиции…"
      : "Отправьте список в MAX или по СМС — проверим наличие и ответим."}</p>
    <div class="list">${listRows().map(r => `
      <div class="list__row">
        <button class="list__name" data-open-part="${r.it.i}"><b>${escapeHtml([r.it.brand, displayArticle(r.it)].filter(Boolean).join(" "))}</b>
          <span>${escapeHtml(r.it.name)}${r.it.side ? ` <span class="part__side">${escapeHtml(r.it.side)}</span>` : ""}</span></button>
        <div class="list__qty">
          <button data-minus="${escapeHtml(r.k)}" aria-label="Меньше">−</button><span>${r.q}</span><button data-plus="${escapeHtml(r.k)}" aria-label="Больше">+</button>
        </div>
        <span class="list__price">${priceLabel(r.it.price == null ? null : r.it.price * r.q)}</span>
        <button class="list__del" data-del="${escapeHtml(r.k)}" aria-label="Убрать из списка">×</button>
      </div>`).join("")}
    </div>
    ${pending ? "" : `<p class="list__total">Итого: <b>${listTotal()}</b></p>`}
    <div class="ask">
      ${pending ? failed ? `<button class="btn btn--ghost" data-list-retry>${catalogStatus === "stale" ? "Обновить страницу" : "Повторить загрузку"}</button>` : "" : `
        ${MAX_LINK ? `<button class="btn btn--max btn--big" data-list-max>Отправить список в MAX</button>` : ""}
        <a class="btn btn--ghost" href="sms:${SMS_NUMBER}?&body=${encodeURIComponent(listText())}">Отправить по СМС</a>
        <button class="btn btn--ghost" data-list-copy>Скопировать список</button>`}
      <a class="btn btn--call" href="${PHONE_LINK}">Позвонить: ${PHONE_TEXT}</a>
      <button class="btn btn--ghost list__clear" data-list-clear>Очистить список</button>
    </div>
    <p class="ask__tip" id="listTip" hidden></p>`;
}
function openList() {
  if (modal.open) { historyHandOver(modal, listModal); closeDialog(modal); }
  listModal.showModal();
  historyOpen(listModal, location.pathname + location.search);
  if (listIncomplete() && catalogStatus === "idle") loadRest();
  renderList();
}
listFab.addEventListener("click", openList);
listModal.addEventListener("close", () => historyClose(listModal));
$("listClose").addEventListener("click", () => closeDialog(listModal));
listModal.addEventListener("click", async e => {
  if (e.target === listModal) { closeDialog(listModal); return; }
  const t = e.target.closest("button");
  if (!t) return;
  const find = k => wish.find(w => w.k === k);
  if ("listRetry" in t.dataset) retryLoading();
  else if (t.dataset.plus) { find(t.dataset.plus).q++; saveList(); }
  else if (t.dataset.minus) { const w = find(t.dataset.minus); if (w.q > 1) { w.q--; saveList(); } }
  else if (t.dataset.del) { wish = wish.filter(w => w.k !== t.dataset.del); saveList(); }
  else if (t.dataset.openPart) { historyHandOver(listModal, modal); closeDialog(listModal); openPart(Number(t.dataset.openPart)); }
  else if ("listClear" in t.dataset) { if (confirm("Очистить список?")) { wish = []; saveList(); } }
  else if ("listMax" in t.dataset) {
    const tip = $("listTip");
    tip.textContent = await openMaxWith(listText()) ? "Список скопирован — вставьте его в чат MAX." : listText();
    tip.hidden = false;
  }
  else if ("listCopy" in t.dataset) {
    const tip = $("listTip");
    try { await navigator.clipboard.writeText(listText()); tip.textContent = "Список скопирован."; }
    catch { tip.textContent = listText(); }
    tip.hidden = false;
  }
});
renderList();

// Текст вопроса маме — сразу с брендом, артикулом и названием
const askText = it => it.stock ? `Здравствуйте! Подскажите актуальные цену и наличие: ${it.name}. Объявление: ${it.stock.url} Номер кузова моей машины: ` : `Здравствуйте! Есть в наличии ${it.brand} ${it.article} — ${it.name}${it.side ? " (" + it.side + ")" : ""}? Нашёл на сайте «Амортизаторы-Пружины». Номер кузова моей машины: `;

// Для той же машины: тот же бренд и та же применимость (пара, пружины, опоры…)
function sameCar(it) {
  if (!it.fits) return [];
  const base = baseOf(it.fi);
  return ITEMS.filter(x => x !== it && x.bi === it.bi && x.fits && (x.fi === it.fi || baseOf(x.fi) === base))
    .sort((a, b) => a.cat - b.cat || a.price - b.price).slice(0, 6);
}

// «С этим обычно берут»: к амортизатору, стойке или пружине — опоры и пыльники с отбойниками
// любого бренда для той же машины (общий код кузова) и того же места (перед/зад).
const WITH_CATS = { 0: [3, 4], 1: [3, 4], 2: [3, 4] };
const WITH_NAME = { 3: /опор|подшипник|втулк[аи] амортизатора/i, 4: /пыльник|отбойник/i };
const WITH_SKIP = /панар|стабилизатор|рычаг|полиуретан/i;
// Сначала совпадение по коду кузова (точнее), если кода в прайсе нет — по марке и модели.
const MODEL_RE = {};
const carModels = it => (it.cars || []).flatMap(car => (MODELS[car] || []).filter(m => (MODEL_RE[m] ||= modelRe(m)).test(FITS_U[it.fi])));
function companions(it) {
  const want = WITH_CATS[it.cat];
  if (!want || !it.fits) return [];
  const mine = codesOf(it.fi);
  const fitSets = carModels(it).map(m => modelData(m));
  if (!mine.size && !fitSets.length) return [];
  const score = x => [...codesOf(x.fi)].some(c => mine.has(c)) ? 2 : fitSets.some(s => s.has(x.fi)) ? 1 : 0;
  const out = [];
  for (const cat of want) {
    out.push(...ITEMS.filter(x => x.cat === cat && x.fits && samePlace(x.place, it.place) && WITH_NAME[cat].test(x.name) && !WITH_SKIP.test(x.name))
      .map(x => [x, score(x)]).filter(([, s]) => s)
      .sort(([a, sa], [b, sb]) => sb - sa || !!b.isMain - !!a.isMain || a.price - b.price)
      .slice(0, 3).map(([x]) => x));
  }
  return out;
}

// Аналоги: другой бренд, тот же раздел и место установки, общий код кузова
function analogs(it) {
  if (!it.fits) return [];
  const mine = codesOf(it.fi);
  if (!mine.size) return [];
  return ITEMS.filter(x => x.bi !== it.bi && x.cat === it.cat && x.fits && samePlace(x.place, it.place) && [...codesOf(x.fi)].some(c => mine.has(c)))
    .sort((a, b) => a.price - b.price).slice(0, 6);
}

function related(title, list, hint) {
  if (!list.length) return "";
  return `<section class="related">
    <h3>${title}</h3>
    <p class="related__hint">${hint}</p>
    ${list.map(x => `<button class="related__item" data-open="${x.i}">
      <span><b>${escapeHtml([x.brand, displayArticle(x)].filter(Boolean).join(" "))}</b> · ${escapeHtml(x.name)}${x.side ? ` <span class="part__side">${escapeHtml(x.side)}</span>` : ""}</span>
      <span class="related__price">${priceLabel(x.price)}</span>
    </button>`).join("")}
  </section>`;
}

modalBody.addEventListener("click", async e => {
  const open = e.target.closest("[data-open]");
  if (open) { openPart(Number(open.dataset.open)); return; }
  const it = byIndex(currentPart);
  const tip = $("askTip");
  const listBtn = modalBody.querySelector("[data-list]");
  const added = text => { tip.textContent = text; tip.hidden = false; listBtn.textContent = listBtnText(it); listBtn.classList.add("is-added"); };
  if (e.target.closest("[data-list]")) {
    if (inList(it)) { openList(); return; }
    addToList(it);
    added("Добавлено в список. Список доступен в шапке сайта.");
  }
  const pairBtn = e.target.closest("[data-list-pair]");
  if (pairBtn) {
    addToList(it);
    addToList(byIndex(Number(pairBtn.dataset.listPair)));
    added("Пара добавлена в список.");
  }
  if (e.target.closest("[data-list-two]")) {
    addToList(it, 2);
    added("2 шт. добавлены в список.");
  }
  if (e.target.closest("[data-share]")) {
    const url = location.href, title = `${it.brand} ${it.article} — ${it.name}`;
    if (navigator.share) {
      try { await navigator.share({ title, url }); return; } catch (err) { if (err.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); tip.textContent = "Ссылка на товар скопирована — отправьте её в MAX или СМС."; }
    catch { tip.textContent = url; }
    tip.hidden = false;
  }
  if (e.target.closest("[data-copy]")) {
    try { await navigator.clipboard.writeText(displayArticle(it)); tip.textContent = `Артикул ${displayArticle(it)} скопирован.`; }
    catch { tip.textContent = `Артикул: ${displayArticle(it)}`; }
    tip.hidden = false;
  }
  if (e.target.closest("[data-ask-pair]")) {
    const message = `Здравствуйте! Подберите, пожалуйста, пару к детали ${it.brand} ${it.article} — ${it.name}. Какие артикулы нужны и сколько стоят обе стороны? Номер кузова моей машины: `;
    const pairTip = modal.querySelector("[data-pair-tip]");
    pairTip.textContent = await openMaxWith(message) ? "Вставьте текст в чат MAX и допишите номер кузова." : message;
    pairTip.hidden = false;
    return;
  }
  if (e.target.closest("[data-ask-max]")) {
    tip.textContent = await openMaxWith(askText(it)) ? "Текст вопроса скопирован — вставьте его в чат MAX." : askText(it);
    tip.hidden = false;
  }
  if (!tip.hidden && e.target.closest("[data-copy], [data-share], [data-list-two], [data-list-pair]")) tip.scrollIntoView({block:"nearest"});
});
grid.addEventListener("click", async e => {
  if (e.target.closest("a")) return;
  const ask = e.target.closest("[data-ask]");
  if (ask) {
    const it = byIndex(Number(ask.dataset.ask));
    const message = askText(it);
    const copied = await openMaxWith(message);
    const tip = document.createElement("p");
    tip.className = "ask__tip";
    tip.setAttribute("role", "status");
    tip.textContent = copied ? "Текст скопирован — вставьте в MAX" : message;
    ask.parentElement.querySelector(".ask__tip")?.remove();
    ask.after(tip);
    return;
  }
  if (e.target.closest(".ask__tip")) return;
  const c = e.target.closest(".card[data-i]");
  if (c) openPart(Number(c.dataset.i));
});
grid.addEventListener("keydown", e => {
  const c = e.target.closest(".card[data-i]");
  if (c && e.target === c && e.key === "Enter") openPart(Number(c.dataset.i));
});
$("modalClose").addEventListener("click", () => closeDialog(modal));
modal.addEventListener("click", e => { if (e.target === modal) closeDialog(modal); });

// Пришли со страницы раздела или марки (?razdel=amortizatory&marka=Toyota&model=Camry) — сразу ставим фильтры
const params = new URLSearchParams(location.search);
const fromSlug = CAT_SLUGS.indexOf(params.get("razdel"));
if (fromSlug >= 0 && PART_CATEGORIES[fromSlug]) state.cat = fromSlug;
if (ALL_CARS.includes(params.get("marka"))) {
  state.car = params.get("marka");
  if ((MODELS[state.car] || []).includes(params.get("model"))) state.model = params.get("model");
}

// Машина покупателя запоминается в его браузере: в следующий раз каталог сразу для неё
if (!params.has("razdel") && !params.has("marka")) {
  try {
    const saved = JSON.parse(localStorage.getItem(CAR_KEY) || "null");
    if (saved && ALL_CARS.includes(saved.car)) {
      state.car = saved.car;
      if ((MODELS[saved.car] || []).includes(saved.model)) state.model = saved.model;
    }
  } catch { /* приватный режим — просто без памяти */ }
}

render();
openFromLink();
window.addEventListener("hashchange", () => {
  const key = partKeyFromHash();
  if (catalogStatus === "idle" && key && !BY_KEY.has(key)) render();
  else openFromLink();
});

// «Сейчас открыто / закрыто» — по времени Находки (UTC+10). Мама работает каждый день, без выходных (13.11.2026).
const HOURS = { open: 10, close: 15, days: [0, 1, 2, 3, 4, 5, 6] };
const DAY_NAMES = ["в воскресенье", "в понедельник", "во вторник", "в среду", "в четверг", "в пятницу", "в субботу"];
function openStatus() {
  const now = new Date(Date.now() + 10 * 3600e3); // часы Находки в UTC-полях
  const day = now.getUTCDay(), h = now.getUTCHours() + now.getUTCMinutes() / 60;
  if (HOURS.days.includes(day) && h >= HOURS.open && h < HOURS.close) return [true, `Сейчас открыто · до ${HOURS.close}:00`];
  let add = HOURS.days.includes(day) && h < HOURS.open ? 0 : 1;
  while (!HOURS.days.includes((day + add) % 7) && add < 7) add++;
  const when = add === 0 ? "сегодня" : add === 1 ? "завтра" : DAY_NAMES[(day + add) % 7];
  return [false, `Откроемся ${when} в ${HOURS.open}:00`];
}
function showOpenStatus() {
  const [open, text] = openStatus();
  document.querySelectorAll("[data-open-status]").forEach(el => { el.textContent = text; el.classList.toggle("is-open", open); el.hidden = false; });
}
showOpenStatus();
setInterval(showOpenStatus, 60 * 1000);

function readCatalogFile(file, callback, retry) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const query = new URLSearchParams({ v: D.v || "" });
    if (retry) query.set("retry", Date.now());
    script.src = `data/${file}.js?${query}`;
    let data;
    window[callback] = value => { data = value; };
    const cleanup = () => { delete window[callback]; script.remove(); };
    script.onload = () => {
      cleanup();
      if (data) resolve(data);
      else reject(new Error("Файл каталога не передал данные."));
    };
    script.onerror = () => {
      cleanup();
      reject(new Error("Не удалось загрузить файл каталога."));
    };
    document.body.append(script);
  });
}

async function loadRest(retry = false) {
  if (catalogStatus !== "idle" && !(retry && catalogStatus === "error")) return;
  catalogStatus = "loading";
  const expected = D.chunks ?? 1;
  try {
    // Части используют общий порядок словарей. До полной загрузки работаем с первой частью.
    while (pendingParts.length < expected) {
      const i = pendingParts.length + 1;
      const chunk = await readCatalogFile(`parts-${i + 1}`, "addPartsChunk", retry);
      if (chunk.v && chunk.v !== D.v) throw new Error(PRICE_CHANGED);
      if ((chunk.i ?? 1) !== i || (chunk.of ?? 1) !== expected ||
          ![chunk.n, chunk.f, chunk.p].every(Array.isArray)) throw new Error("Неверная часть каталога.");
      pendingParts.push(chunk);
      retry = false;
    }
    if (D.total != null && D.p.length + pendingParts.reduce((total, chunk) => total + chunk.p.length, 0) !== D.total) {
      pendingParts.length = 0;
      throw new Error("Количество товаров не совпадает с прайсом.");
    }
  } catch (error) {
    catalogStatus = error.message === PRICE_CHANGED ? "stale" : "error";
    render();
    renderList();
    return;
  }
  pendingParts.forEach((chunk, i) => addParts(chunk.n, chunk.f, chunk.p, i === expected - 1));
  pendingParts.length = 0;
  catalogStatus = "ready";
  MODEL_FITS = {}; MODEL_COUNT = {}; CAT_INFO.clear();
  catCount = PART_CATEGORIES.map((_, n) => ITEMS.filter(it => it.cat === n).length);
  countBrands(); indexKeys();
  const was = wish.length;
  wish = wish.filter(w => BY_KEY.has(w.k)); listGone = was - wish.length; saveList(); // теперь ясно, каких товаров из списка больше нет
  render();
  if (document.activeElement === brandInput) showBrandSuggestions();
  [...grid.children].forEach(c => { c.style.animation = "none"; }); // без повторной анимации уже видимых карточек
  if (modal.open) modalBody.querySelector("[data-related-parts]").innerHTML = partRelations(byIndex(currentPart));
  else if (!listModal.open) openFromLink();
}

// Дополнительные оригинальные номера (М19): грузим, только если поиск по номеру ничего не нашёл
async function loadOem(retry = false) {
  if (oemStatus !== "idle" && !(retry && oemStatus === "error")) return;
  oemStatus = "loading";
  try {
    const data = await readCatalogFile("oem", "addOemNumbers", retry);
    if (data.v !== D.v) throw new Error(PRICE_CHANGED);
    const byI = new Map(ITEMS.map(it => [it.i, it]));
    Object.entries(data.m).forEach(([k, codes]) => { const it = byI.get(+k); if (it) it.extraL += " " + low(codes); });
    oemStatus = "ready";
  } catch (error) {
    oemStatus = error.message === PRICE_CHANGED ? "stale" : "error";
  }
  render();
}

// Шапка с анимацией белая только над светлым каталогом; над тёмным верхом и тёмным низом — снова тёмная
const header = document.querySelector(".header");
const lightFrom = document.getElementById("catalog"), darkFrom = document.querySelector(".stats");
if (header && lightFrom && darkFrom) {
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = header.offsetHeight;
    header.classList.toggle("header--light", lightFrom.getBoundingClientRect().top < y && darkFrom.getBoundingClientRect().top > y);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();
}

// Анимация: блоки ниже каталога плавно появляются при прокрутке (как на папином сайте)
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".stats__item, .request__box, .reviews-block__score, .reviews-block__item, .terms h2, .terms__check, .terms__item, .about h2, .about__photo, .about__item, .footer__grid > div")
    .forEach((el, n) => { el.classList.add("reveal"); el.style.setProperty("--d", (n % 4) * 70 + "ms"); io.observe(el); });
}

// Частые вопросы → разметка FAQPage для Яндекса и Google (собираем из самого блока, чтобы текст всегда совпадал)
(() => {
  const items = [...document.querySelectorAll(".faq__item")];
  if (!items.length) return;
  const ld = document.createElement("script");
  ld.type = "application/ld+json";
  ld.textContent = JSON.stringify({
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: items.map(d => ({ "@type": "Question", name: d.querySelector("summary").textContent.trim(),
      acceptedAnswer: { "@type": "Answer", text: d.querySelector(".faq__answer").textContent.replace(/\s+/g, " ").trim() } })),
  });
  document.head.appendChild(ld);
})();
