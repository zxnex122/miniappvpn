
// Mini App «Pila VPN». Данные (баланс, тарифы, подписки) бот передаёт в адресе, оплата и покупка остаются в боте.
const tg = window.Telegram && Telegram.WebApp;
const $ = (s, r = document) => r.querySelector(s);
const nf = new Intl.NumberFormat("ru-RU");
const buzz = (k = "light") => { try { tg.HapticFeedback.impactOccurred(k); } catch (e) {} };
const good = () => { try { tg.HapticFeedback.notificationOccurred("success"); } catch (e) {} };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const PLAT = { ios: "iPhone", android: "Android", windows: "Windows", macos: "macOS" };
const APPS = { Happ: "https://www.happ.su", v2RayTun: "https://v2raytun.com", Hiddify: "https://hiddify.com" };
const CLIENTS = { ios: ["Happ", "v2RayTun", "Hiddify"], android: ["Happ", "v2RayTun", "Hiddify"], windows: ["Happ", "Hiddify"], macos: ["Happ", "Hiddify"] };
const STEPS = ["Установите приложение из списка ниже.", "Нажмите «Подключить в Happ» или «Подключить в Incy», либо скопируйте ссылку.", "Если приложение не открылось: «+» → «Импорт из буфера обмена».", "Выберите сервер и включите подключение."];

function load() {
  const search = new URLSearchParams(location.search);
  const hashQuery = location.hash.includes("?")
    ? new URLSearchParams(location.hash.slice(location.hash.indexOf("?") + 1))
    : new URLSearchParams(location.hash.replace(/^#/, ""));

  if (search.has("demo") || hashQuery.has("demo")) return demo();

  const encoded = search.get("d") || hashQuery.get("d");
  if (!encoded) return null;

  try {
    let b = encoded.replace(/-/g, "+").replace(/_/g, "/");
    b += "=".repeat((4 - (b.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(b), c => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder("utf-8").decode(bytes));

    if (!data || typeof data !== "object" || !Array.isArray(data.tariffs) || !Array.isArray(data.subs)) {
      throw new Error("Некорректный формат данных кабинета");
    }

    return data;
  } catch (e) {
    console.error("Pila VPN: не удалось прочитать данные Mini App:", e);
    return null;
  }
}

function demo() {
  const t = Math.floor(Date.now() / 1000);
  return { v: 2, brand: "Pila VPN", support: "@support", t, bot: "your_bot", bal: 1101.5, top: { min: 50, max: 50000, amts: [100, 200, 500, 700] },
    tariffs: [{ k: "1m", n: "1 месяц", d: 30, p: 99, p0: 99, s: 50 }, { k: "2m", n: "2 месяца", d: 60, p: 170, p0: 170, s: 190 }, { k: "life", n: "Навсегда", d: 0, p: 700, p0: 700, s: 350 }],
    subs: [{ id: 1, title: "№1", exp: t + 389 * 86400, used: 12.4, limit: 0, link: "https://example.com/sub/demo" }] };
}

const S = load();
let tab = "home", subIdx = 0;
let plat = { ios: "ios", android: "android", tdesktop: "windows", macos: "macos" }[tg && tg.platform] || "android";

function go(code) {
  buzz();
  const url = `https://t.me/${S.bot}?start=go_${code}`;
  if (tg) { tg.openTelegramLink(url); setTimeout(() => tg.close(), 350); } else window.open(url, "_blank");
}

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("on");
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 1800);
}

function sub() {
  const s = (S.subs || [])[subIdx] || null;
  if (!s) return { st: "none" };
  const left = s.exp ? s.exp - S.t : 0;
  const st = !s.exp ? "off" : left > 18250 * 86400 ? "life" : left > 0 ? "on" : "off";
  return { ...s, st, days: Math.max(0, Math.floor(left / 86400)) };
}

const date = ts => new Date(ts * 1000).toLocaleDateString("ru-RU", { day: "2-digit", month: "long", year: "numeric" });
const rub = n => `${nf.format(Math.round(n))} ₽`;

function head() {
  const u = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || {};
  const name = u.first_name || "Гость";
  const av = u.photo_url ? `style="background-image:url('${esc(u.photo_url)}')"` : "";
  return `<div class="top"><div class="logo">${esc(S.brand || "Pila")} <b>VPN</b></div><div class="me">${esc(name)}<i ${av}>${u.photo_url ? "" : esc(name[0])}</i></div></div>`;
}

function home() {
  const [int, dec] = S.bal.toFixed(2).split(".");
  const s = sub();
  const lab = { on: ["Активна", "on"], life: ["Навсегда", "on"], off: ["Не активна", "off"], none: ["Не оформлена", "off"] }[s.st];
  const rows = [`<div class="row"><span>Подписка</span><span class="pill ${lab[1]}">${lab[0]}</span></div>`];
  if (s.exp && s.st !== "life") rows.push(`<div class="row"><span>Действует до</span><b>${date(s.exp)}</b></div>`);
  if (s.st === "on") rows.push(`<div class="row"><span>Осталось</span><b>${s.days} дн.</b></div>`);
  if (s.limit > 0) rows.push(`<div class="row"><span>Трафик</span><b>${(+s.used || 0).toFixed(1)} / ${s.limit} ГБ</b></div>`);
  else if (s.used) rows.push(`<div class="row"><span>Трафик</span><b>${(+s.used).toFixed(1)} ГБ</b></div>`);
  return head() + `<section class="card bal"><small>Баланс</small><div class="amt"><sup>₽</sup>${nf.format(+int)}<i>.${dec}</i></div></section>
  <div class="tiles">
    <button class="tile" id="t-top"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><span>Пополнить</span></button>
    <button class="tile" id="t-plans"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg><span>Тарифы</span></button>
    <button class="tile" id="t-help"><svg viewBox="0 0 24 24"><path d="M5 5h14v10H9l-4 4z"/></svg><span>Поддержка</span></button>
  </div><section class="card list">${rows.join("")}</section>`;
}

function plans() {
  const items = (S.tariffs || []).map(t => {
    const lack = S.bal < t.p ? `<div class="note">Не хватает ${rub(t.p - S.bal)}. Сначала пополните баланс.</div>` : "";
    const old = t.p0 > t.p ? `<s>${rub(t.p0)}</s>` : "";
    return `<section class="card"><div class="plan"><div><h3>${esc(t.n)}</h3><span class="dim">${t.d ? t.d + " дн." : "без срока"} · ${t.s} ⭐</span></div>
      <div class="pr">${rub(t.p)}${old}</div></div>${lack}<button class="btn w" data-buy="${esc(t.k)}">Оформить</button></section>`;
  }).join("");
  return head() + `<h2>Тарифы</h2>` + (items || `<div class="empty"><h3>Тарифов пока нет</h3>Загляните позже.</div>`);
}

function link() {
  const subs = S.subs || [];
  if (!subs.length || !subs[subIdx].link) return head() + `<div class="empty card"><h3>Ссылки пока нет</h3>Оформите подписку, и она появится здесь.<button class="btn w" id="t-plans">Выбрать тариф</button></div>`;
  const s = subs[subIdx];
  const pick = subs.length > 1 ? `<div class="seg">${subs.map((x, i) => `<button data-sub="${i}" class="${i === subIdx ? "on" : ""}">${esc(x.title)}</button>`).join("")}</div>` : "";
  const seg = `<div class="seg">${Object.keys(PLAT).map(k => `<button data-plat="${k}" class="${k === plat ? "on" : ""}">${PLAT[k]}</button>`).join("")}</div>`;
  return head() + `<h2>Подключение</h2>${pick}<section class="card"><div class="link">${esc(s.link)}</div>
    <div class="two"><button class="btn" data-open="happ://add/${esc(s.link)}">Подключить в Happ</button><button class="btn" data-open="incy://add/${esc(s.link)}">Подключить в Incy</button></div>
    <button class="btn alt w" id="copy">Скопировать ссылку</button></section>
    ${seg}<section class="card"><ol>${STEPS.map(x => `<li>${x}</li>`).join("")}</ol>
    <div class="apps">${CLIENTS[plat].map(n => `<a href="${APPS[n]}" target="_blank">${n}</a>`).join("")}</div></section>`;
}

function topup() {
  const t = S.top || { min: 50, max: 50000, amts: [100, 200, 500, 700] };
  let amt = t.amts[1] || t.amts[0] || 100;
  const sh = $("#sheet");
  sh.hidden = false;
  sh.innerHTML = `<div class="sh"><h2>Пополнение баланса</h2><input id="amt" inputmode="numeric" value="${amt}"><div class="chips">${t.amts.map(a => `<button data-a="${a}">${a} ₽</button>`).join("")}</div>
    <div class="dim">От ${t.min} до ${nf.format(t.max)} ₽. Способ оплаты выберете в боте.</div><button class="btn w" id="pay">Перейти к оплате</button></div>`;
  const inp = $("#amt");
  sh.onclick = e => {
    if (e.target === sh) sh.hidden = true;
    const a = e.target.dataset.a; if (a) { inp.value = a; buzz(); }
    if (e.target.id === "pay") {
      const v = parseInt(inp.value, 10);
      if (!(v >= t.min && v <= t.max)) { try { tg.HapticFeedback.notificationOccurred("error"); } catch (x) {} return toast(`Сумма от ${t.min} до ${t.max} ₽`); }
      go("top_" + v);
    }
  };
}

function copy(text) {
  const done = () => { good(); toast("Ссылка скопирована"); };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => fallback());
  else fallback();
  function fallback() { const a = document.createElement("textarea"); a.value = text; document.body.append(a); a.select(); try { document.execCommand("copy"); done(); } catch (e) { toast("Не получилось скопировать"); } a.remove(); }
}

function openApp(url) {
  copy((S.subs[subIdx] || {}).link || "");
  try { tg.openLink(url); } catch (e) { location.href = url; }
}

function render() {
  if (!S) {
    $("#view").innerHTML = `<div class="empty"><h3>Откройте кабинет из бота</h3>Нажмите «Личный кабинет» в меню бота.</div>`;
    return;
  }
  $("#view").innerHTML = { home, plans, link }[tab]();
  document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
}

function setTab(t) { tab = t; buzz(); render(); scrollTo(0, 0); }

document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.tab) return setTab(b.dataset.tab);
  if (b.id === "t-top") { buzz(); return topup(); }
  if (b.id === "t-plans") return setTab("plans");
  if (b.id === "t-help") {
    const u = (S.support || "").replace(/^@/, ""); buzz();
    return u ? (tg ? tg.openTelegramLink("https://t.me/" + u) : window.open("https://t.me/" + u)) : go("support");
  }
  if (b.dataset.buy) return go("buyt_" + b.dataset.buy);
  if (b.dataset.sub) { subIdx = +b.dataset.sub; return render(); }
  if (b.dataset.plat) { plat = b.dataset.plat; buzz(); return render(); }
  if (b.id === "copy") return copy(S.subs[subIdx].link);
  if (b.dataset.open) return openApp(b.dataset.open);
});

if (tg) { tg.ready(); tg.expand(); try { tg.setHeaderColor("#161618"); tg.setBackgroundColor("#161618"); tg.disableVerticalSwipes(); } catch (e) {} }
render();
