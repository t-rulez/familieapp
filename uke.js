// ─── Ukeoversikt – egen, minimal side for iPad-visning ─────────────────────
// Gjenbruker samme innlogging/backend som hovedappen, men viser kun
// AI-genererte ukesdata i tabellform. Ingen av de andre fanene lastes her.

const API_URL = localStorage.getItem('api_url') || 'https://familieapp-backend.up.railway.app';

const PEOPLE = ['Gustav', 'Rasmus', 'Kristin', 'Truls'];

// Enkle, stiliserte avatar-ikoner (ikke bilder av de faktiske personene) –
// farge/kjennetegn gjenkjennelige: Rasmus=bøttehatt, Gustav=caps,
// Kristin=hestehale+solbriller, Truls=skallet+skjegg+solbriller.
const AVATARS = {
  Rasmus: `<svg width="34" height="34" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#E8F1FA"/>
    <circle cx="32" cy="36" r="16" fill="#F4C9A0"/>
    <path d="M14 30 a18 14 0 0 1 36 0 z" fill="#1E3A5F"/>
    <rect x="12" y="28" width="40" height="6" rx="3" fill="#1E3A5F"/>
    <circle cx="26" cy="38" r="2" fill="#2A2A28"/><circle cx="38" cy="38" r="2" fill="#2A2A28"/>
    <path d="M26 46 q6 5 12 0" stroke="#2A2A28" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  Gustav: `<svg width="34" height="34" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#E9F4EE"/>
    <circle cx="32" cy="37" r="16" fill="#F4C9A0"/>
    <path d="M15 29 Q32 7 49 29 L49 31 Q32 20 15 31 Z" fill="#B33B2E"/>
    <ellipse cx="45" cy="29" rx="9" ry="4" fill="#B33B2E" transform="rotate(-8 45 29)"/>
    <circle cx="32" cy="18" r="3" fill="#F2F2EE"/>
    <circle cx="26" cy="39" r="2" fill="#2A2A28"/><circle cx="38" cy="39" r="2" fill="#2A2A28"/>
    <path d="M26 47 q6 4 12 0" stroke="#2A2A28" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  Kristin: `<svg width="34" height="34" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#FBEEE8"/>
    <path d="M44 24 q6 10 2 22 l-6 -2 q4 -10 -2 -18 Z" fill="#E8C468"/>
    <circle cx="31" cy="34" r="15" fill="#F6D2A8"/>
    <path d="M16 30 Q31 12 46 28 Q40 20 31 20 Q20 20 16 30Z" fill="#E8C468"/>
    <rect x="18" y="16" width="10" height="6" rx="3" fill="#2A2A28"/>
    <rect x="32" y="16" width="10" height="6" rx="3" fill="#2A2A28"/>
    <rect x="27" y="18" width="6" height="2" fill="#2A2A28"/>
    <circle cx="25" cy="35" r="2" fill="#2A2A28"/><circle cx="36" cy="35" r="2" fill="#2A2A28"/>
    <path d="M24 43 q7 5 14 0" stroke="#2A2A28" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  Truls: `<svg width="34" height="34" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#F1EAF7"/>
    <circle cx="32" cy="36" r="16" fill="#F2C49B"/>
    <ellipse cx="32" cy="24" rx="15" ry="10" fill="#F2C49B"/>
    <rect x="18" y="35" width="28" height="7" rx="3.5" fill="#2A2A28"/>
    <circle cx="25" cy="38" r="5" fill="none" stroke="#2A2A28" stroke-width="2"/>
    <circle cx="39" cy="38" r="5" fill="none" stroke="#2A2A28" stroke-width="2"/>
    <path d="M24 48 q8 4 16 0 q-2 4 -8 4 q-6 0 -8 -4Z" fill="#C9955E"/>
    <path d="M24 49 q8 3 16 0" stroke="#2A2A28" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`
};

let weekOffset = 0; // 0 = denne uken, 1 = neste uke

// Fargetema (gjelder først og fremst Tabell-visningen - se egne CSS-blokker i
// uke.html). Rent CSS-drevet: vi bytter bare en klasse på <body>, selve
// render-funksjonene under er helt uendret uansett valgt tema.
const THEME_KEY = 'uke_theme';
const THEMES = ['standard', 'spring', 'aurora', 'hostglod', 'vinterfrost', 'controlroom'];
function getTheme() {
  const v = localStorage.getItem(THEME_KEY);
  return THEMES.includes(v) ? v : 'standard';
}
function setTheme(v) {
  if (!THEMES.includes(v)) v = 'standard';
  localStorage.setItem(THEME_KEY, v);
  THEMES.forEach(t => document.body.classList.remove(`theme-${t}`));
  if (v !== 'standard') document.body.classList.add(`theme-${v}`);
  const sel = document.getElementById('theme-switch');
  if (sel) sel.value = v;
}
document.getElementById('theme-switch').addEventListener('change', (e) => setTheme(e.target.value));
setTheme(getTheme());

// Tekststørrelse for ukeplanen (A−/A+). Skalerer alle tekst-størrelser i planen
// via CSS-variabelen --fs. Lagres per enhet i localStorage.
const FONT_KEY = 'uke_font_scale';
const FONT_MIN = 0.8, FONT_MAX = 1.6, FONT_STEP = 0.1;
function getFontScale() {
  const v = parseFloat(localStorage.getItem(FONT_KEY));
  return Number.isFinite(v) ? Math.min(FONT_MAX, Math.max(FONT_MIN, v)) : 1;
}
function setFontScale(v) {
  v = Math.round(Math.min(FONT_MAX, Math.max(FONT_MIN, v)) * 10) / 10;
  try { localStorage.setItem(FONT_KEY, String(v)); } catch (e) {}
  document.documentElement.style.setProperty('--fs', v);
  document.getElementById('btn-font-down').disabled = v <= FONT_MIN;
  document.getElementById('btn-font-up').disabled = v >= FONT_MAX;
  if (document.querySelector('#table-wrap table')) layoutTable();
}
document.getElementById('btn-font-down').addEventListener('click', () => setFontScale(getFontScale() - FONT_STEP));
document.getElementById('btn-font-up').addEventListener('click', () => setFontScale(getFontScale() + FONT_STEP));
setFontScale(getFontScale());

function getToken() { return localStorage.getItem('auth_token'); }
function saveAuth(token, user) {
  localStorage.setItem('auth_token', token);
  localStorage.setItem('auth_user', JSON.stringify(user));
}
function logout() {
  localStorage.removeItem('auth_token');
  showLogin();
}

async function apiFetch(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (res.status === 401) { logout(); throw new Error('Ikke autentisert'); }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Feil: ${res.status}`);
  }
  return res.json();
}

function showLogin() {
  document.getElementById('screen-login').style.display = 'flex';
  document.getElementById('screen-app').style.display = 'none';
}
function showApp() {
  document.getElementById('screen-login').style.display = 'none';
  document.getElementById('screen-app').style.display = 'flex';
}

document.getElementById('btn-login').addEventListener('click', async () => {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const errEl = document.getElementById('auth-error');
  const btn = document.getElementById('btn-login');
  if (!email || !password) { errEl.textContent = 'Fyll inn e-post og passord'; return; }
  try {
    btn.textContent = 'Logger inn...';
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    saveAuth(data.token, data.user);
    errEl.textContent = '';
    await loadWeek();
    initHeating();
  } catch (e) {
    errEl.textContent = e.message || 'Innlogging feilet';
  } finally {
    btn.textContent = 'Logg inn';
  }
});

// Henter ut klokkeslett (HH:MM) fra et stikkord, f.eks "⚽ 18:00 Fotball" -> "18:00".
// Brukes til sortering og til å justere aktiviteter på samme tidspunkt horisontalt på
// tvers av personer. Formatet skal være "<emoji> <HH:MM> <aktivitet>", så vi leter kun
// i starten av teksten (rett etter emojien) - ellers kan vi plukke opp et tilfeldig
// klokkeslett-lignende tall lenger ute i selve aktivitetsteksten (varighet, resultat
// e.l.), som er roten til at sorteringen innimellom har virket "tilfeldig". Godtar
// både kolon og punktum som skilletegn, samt "kl 19" uten minutter.
function extractTimeKey(text) {
  const head = (text || '').slice(0, 14);
  let m = head.match(/([01]?\d|2[0-3])[:.]([0-5]\d)/);
  if (m) return `${m[1].padStart(2, '0')}:${m[2]}`;
  m = head.match(/\bkl\.?\s*([01]?\d|2[0-3])\b(?!\s*[:.]\d)/i);
  if (m) return `${m[1].padStart(2, '0')}:00`;
  return null;
}

function timeToMinutes(timeKey) {
  if (!timeKey) return null;
  const [h, m] = timeKey.split(':').map(Number);
  return h * 60 + m;
}

const ALIGN_BUCKET_MIN = 30; // "omtrent likt klokkeslett" = samme halvtimes-bøtte

function bucketOf(timeKey) {
  const mins = timeToMinutes(timeKey);
  if (mins === null) return null;
  return Math.floor(mins / ALIGN_BUCKET_MIN) * ALIGN_BUCKET_MIN;
}

// Henter "annet"-listen (fritid/avtaler, ikke skole) for én person/dag - trygt mot
// både ny ({skole,annet}) og eventuell gammel (flat liste) datastruktur fra backend.
function annetOf(day, p) {
  const entry = day.people && day.people[p];
  if (!entry) return [];
  if (Array.isArray(entry)) return entry; // gammelt format
  return Array.isArray(entry.annet) ? entry.annet : [];
}

function skoleOf(day, p) {
  const entry = day.people && day.people[p];
  if (!entry || Array.isArray(entry)) return [];
  return Array.isArray(entry.skole) ? entry.skole : [];
}

// Bygger underrader for én dag: én rad for hver halvtimes-bøtte som faktisk deles av
// 2+ personer (slik at omtrent like klokkeslett - f.eks 17:00 og 17:15 - alignes
// horisontalt), pluss én "rest"-rad til slutt for alt annet (unike tidspunkt og
// stikkord uten kjent tid). Stikkordene er alltid sortert kronologisk i hver celle.
// Merk: kun "annet" (fritid/avtaler) går gjennom denne logikken - "skole" vises for
// seg selv øverst i cellen, uavhengig av rad-oppdelingen her.
function buildDayRows(day) {
  // timeKey brukes til å plassere stikkordet i riktig tidsrad. Et stikkord UTEN
  // klokkeslett som kommer rett etter et tidfestet stikkord hos samme person, er en
  // tilleggslinje til den aktiviteten (f.eks. '🚗 Kjører m/N' eller '🛂 Husk pass'
  // under '🤸 17:00 Adrenalin'). Det arver derfor aktivitetens tid, slik at det havner
  // i samme rad, rett under, i stedet for i rest-raden nederst. Bare plasseringen
  // påvirkes - teksten vises uendret, uten klokkeslett.
  const entries = [];
  for (const p of PEOPLE) {
    const items = annetOf(day, p);
    let prevKey = null;
    for (const text of items) {
      // Linjer som starter med '+' er merket av backend som tilleggslinjer: de
      // arver alltid forrige linjes plassering (også når aktiviteten selv ikke har
      // klokkeslett). Uten merket arver en linje uten tid plasseringen bare hvis
      // forrige linje har tid (eldre svar fra backend, før merket fantes).
      const own = isExtraLine(text) ? null : extractTimeKey(text);
      const timeKey = own !== null ? own : prevKey;
      entries.push({ person: p, text, timeKey });
      prevKey = timeKey;
    }
  }
  if (entries.length === 0) {
    return [{ cells: Object.fromEntries(PEOPLE.map(p => [p, []])) }];
  }

  // Sorter kronologisk (kjente tidspunkt stigende, deretter stikkord uten tid).
  entries.sort((a, b) => {
    const ta = timeToMinutes(a.timeKey), tb = timeToMinutes(b.timeKey);
    if (ta === null && tb === null) return 0;
    if (ta === null) return 1;
    if (tb === null) return -1;
    return ta - tb;
  });

  // VIKTIG: én rad PER TIDSBØTTE (uansett om den deles av 2+ personer eller bare
  // har kjent tid for én person) - ikke bare bøtter som faktisk deles, pluss én
  // felles "rest"-rad for alt annet. Den gamle modellen samlet ALLE bøtter med kun
  // 1 person i én enkelt delt "rest"-rad, og ga den raden én sorteringsnøkkel basert
  // på det tidligste tidspunktet BLANT ALLE PERSONER i raden - det førte til at en
  // persons SENE, unike tidspunkt (f.eks. Kristin kl 20:00) kunne "låne" en tidlig
  // plassering i tabellen bare fordi en ANNEN person (f.eks. Truls kl 14:00) også
  // hadde noe unikt i samme rest-rad. Med én rad per bøtte oppstår aldri denne
  // sammenblandingen - hver rads sorteringsnøkkel er alltid bøttens eget tidspunkt.
  const bucketsSeen = new Set();
  for (const e of entries) {
    const b = bucketOf(e.timeKey);
    if (b !== null) bucketsSeen.add(b);
  }
  const sortedBuckets = Array.from(bucketsSeen).sort((a, b) => a - b);

  const rows = [];
  for (const bucket of sortedBuckets) {
    const cells = Object.fromEntries(PEOPLE.map(p => [p, []]));
    for (const e of entries) {
      if (bucketOf(e.timeKey) === bucket) cells[e.person].push(e.text);
    }
    rows.push({ cells });
  }

  // Stikkord helt UTEN kjent tidspunkt har ingenting å sorteres kronologisk etter -
  // disse samles i én felles rad til slutt, etter alle tidfestede rader.
  const noTimeCells = Object.fromEntries(PEOPLE.map(p => [p, []]));
  let hasNoTime = false;
  for (const e of entries) {
    if (bucketOf(e.timeKey) !== null) continue;
    noTimeCells[e.person].push(e.text);
    hasNoTime = true;
  }
  if (hasNoTime || rows.length === 0) {
    rows.push({ cells: noTimeCells });
  }

  return rows;
}

// Sant hvis aktivitetene i DENNE raden/cellen starter kl 16 eller senere - da skal de
// plasseres nederst i cellen i stedet for øverst, som en enkel visuell indikasjon på at
// det er en sen aktivitet (cellen har ledig høyde å spille på pga distributeExtraHeight).
// Går på det tidligste kjente klokkeslettet blant stikkordene i raden - gjelder uansett
// om det er ett eller flere stikkord. Stikkord uten kjent tid teller ikke med i vurderingen;
// hvis INGEN av stikkordene har kjent tid, pushes de ikke (vi vet ikke om det er sent).
function shouldPushBottom(items) {
  if (!items || items.length === 0) return false;
  const mins = items.map(t => timeToMinutes(extractTimeKey(t))).filter(m => m !== null);
  if (mins.length === 0) return false;
  return Math.min(...mins) >= 16 * 60;
}

// Oppdaterer uke-tittel/undertittel og frem/tilbake-knappene - felles for alle tre
// layoutene, uavhengig av hvilken som er valgt.
function updateWeekHeader(data) {
  const titleEl = document.getElementById('week-title');
  const subEl = document.getElementById('week-sub');

  const start = new Date(data.week_start);
  const end = new Date(data.week_end);
  const fmt = d => d.toLocaleDateString('no-NO', { day: 'numeric', month: 'short' });
  titleEl.textContent = weekOffset === 0 ? 'Denne uken' : 'Neste uke';
  const weekNrSuffix = data.week_number ? ` (uke ${data.week_number})` : '';
  subEl.textContent = `${fmt(start)} – ${fmt(end)}${weekNrSuffix}`;

  document.getElementById('btn-prev-week').disabled = (weekOffset <= 0);
  document.getElementById('btn-next-week').disabled = (weekOffset >= 1);
}

function renderTable(data) {
  let html = '<table><thead><tr><th>Dag</th>';
  for (const p of PEOPLE) {
    html += `<th class="col-${p.toLowerCase()}"><div class="person-head">${AVATARS[p]}<span class="name">${p}</span></div></th>`;
  }
  html += '</tr></thead><tbody>';

  const dayList = data.days;
  dayList.forEach((day, dayIdx) => {
    const d = new Date(day.date);
    const dateLabel = d.toLocaleDateString('no-NO', { day: 'numeric', month: 'short' });
    const rows = buildDayRows(day);
    rows.forEach((row, idx) => {
      const isLast = idx === rows.length - 1;
      const classes = [
        day.is_today ? 'today' : '',
        idx === 0 ? 'day-start' : '',
        isLast ? 'day-end' : '',
        ['lørdag', 'søndag'].includes((day.day || '').toLowerCase()) ? 'weekend' : '',
        (idx === 0 && (day.day || '').toLowerCase() === 'lørdag') ? 'weekend-start' : ''
      ].filter(Boolean).join(' ');
      html += `<tr class="${classes}">`;
      if (idx === 0) {
        // Vær hentes separat (/weather/week) og legges inn her hvis det finnes
        // for datoen. Dager uten lagret vær får ingen linje i det hele tatt,
        // slik at kolonnen ikke blir høyere enn nødvendig.
        const w = weatherByDate[day.date];
        const weatherHtml = (w && w.emoji)
          ? `<span class="weather"><span class="weather-icon">${w.emoji}</span>${w.temp_max !== null && w.temp_max !== undefined ? `<span>${w.temp_max}°</span>` : ''}</span>`
          : '';
        // Dagkolonnen strekker seg over ALLE dagens underrader (rowspan). Før sto den
        // bare i første underrad, og tvang da den raden til å bli minst like høy som
        // dag + dato + vær. Med mange ulike klokkeslett (mange tynne underrader) ga det
        // store tomrom, og tabellen måtte krympes kraftig. Nå deler dagkolonnen høyde
        // med alle dagens rader.
        html += `<td class="day-col" rowspan="${rows.length}">${shortDay(day.day)}<span class="date">${dateLabel}</span>${weatherHtml}</td>`;
      }
      for (const p of PEOPLE) {
        const items = row.cells[p];
        // Skole vises kun i dagens FØRSTE rad (ikke gjentatt på hver underrad av dagen),
        // som en egen, liten, grå/kursiv blokk øverst - adskilt fra fritid/avtaler. Resten
        // av cellen (.content) tar all gjenværende plass, slik at push-bottom fortsatt
        // virker riktig selv når det også står et skole-stikkord over.
        const skoleItems = idx === 0 ? skoleOf(day, p) : [];
        const skoleHtml = skoleItems.length
          ? `<div class="skole-items">${skoleItems.map(i => `<div class="skole-item">${displayText(i)}</div>`).join('')}</div>`
          : '';
        const pushBottom = shouldPushBottom(items) ? ' push-bottom' : '';
        const contentHtml = (!items || items.length === 0)
          ? ''
          : items.map(itemHtml).join('');
        html += `<td class="col-${p.toLowerCase()}" data-person="${p}">` +
          `<div class="td-inner">${skoleHtml}<div class="content${pushBottom}">${contentHtml}</div></div>` +
          '</td>';
      }
      html += '</tr>';
    });
    // Luft MELLOM dager (ikke mellom underrader av samme dag) - en egen, tom
    // rad med litt høyde, slik at hver dag framstår som ÉN avrundet blokk selv
    // når den består av flere underrader (se CSS: kun første/siste underrad i
    // en dag får avrundede hjørner, ikke hver enkelt rad).
    if (dayIdx < dayList.length - 1) {
      html += `<tr class="day-gap" aria-hidden="true"><td colspan="${PEOPLE.length + 1}"></td></tr>`;
    }
  });
  html += '</tbody></table>';

  document.getElementById('table-wrap').innerHTML = html;
  layoutTable();
}
// Fordeler ledig plass i #table-wrap jevnt per DAG (ikke per rad), slik at hver
// dag utgjør en fast andel (1/7) av skjermen og ukesoversikten til sammen fyller
// 100% av høyden - uansett om en dag har én eller flere underrader. Ekstra plass
// settes som en eksplisitt HØYDE på <tr> (ikke padding), slik at innholdet i hver
// celle (.cell-inner, height:100%) faktisk får den ekstra plassen å jobbe med -
// det er det som gjør at "push-bottom" (kveldsaktivitet nederst i cellen) virker.
// En veldig innholdsrik uke strekkes ikke, men presses heller aldri sammen.
function distributeExtraHeight() {
  const wrap = document.getElementById('table-wrap');
  const table = wrap.querySelector('table');
  if (!table) return;
  const thead = table.querySelector('thead');
  const tbody = table.querySelector('tbody');
  if (!thead || !tbody) return;
  table.style.setProperty('--inv', '1'); // mål alltid uten kompensasjon fra forrige krymping

  // "day-gap"-radene (luften MELLOM dager, se renderTable) skal ha en fast,
  // liten høyde satt i CSS - de skal aldri regnes med i eller selv få noe av den
  // ekstra, utstrakte høyden som fordeles på de virkelige innholdsradene under.
  const rows = Array.from(tbody.querySelectorAll('tr:not(.day-gap)'));

  rows.forEach(tr => {
    tr.style.height = '';
    Array.from(tr.children).forEach(td => { td.style.height = ''; });
  }); // nullstill fra forrige måling/visning

  const available = wrap.clientHeight;
  const theadHeight = thead.getBoundingClientRect().height;
  const bodyAvailable = available - theadHeight;
  const naturalBodyHeight = tbody.getBoundingClientRect().height;
  const extra = bodyAvailable - naturalBodyHeight;
  if (extra <= 0) return; // uken er for innholdsrik til å strekkes - la den heller gå marginalt over

  const groups = [];
  let current = null;
  rows.forEach(tr => {
    if (tr.classList.contains('day-start') || !current) {
      current = [];
      groups.push(current);
    }
    current.push(tr);
  });
  if (groups.length === 0) return;

  const extraPerDay = extra / groups.length;
  groups.forEach(groupRows => {
    const extraPerRow = extraPerDay / groupRows.length;
    groupRows.forEach(tr => {
      const natural = tr.getBoundingClientRect().height;
      const h = `${natural + extraPerRow}px`;
      tr.style.height = h;
      // Prosent-høyde (.cell-inner{height:100%}) løses kun hvis høyden står direkte
      // på <td> selv - en høyde satt kun på <tr> regnes ikke som "eksplisitt" av
      // nettleseren for dette formålet, selv om cellen faktisk tegnes like høy.
      // Dagkolonnen (rowspan) spenner over flere rader og skal ikke låses til én av dem.
      Array.from(tr.children).forEach(td => { if (td.rowSpan === 1) td.style.height = h; });
    });
  });
}

// Presser hele tabellen ned i den høyden #table-wrap faktisk har å gå på, slik at
// siden ALDRI scroller - selv en uke som er for innholdsrik til å få plass i sin
// naturlige størrelse (der distributeExtraHeight() over bevisst lar den gå over)
// skal likevel alltid vises i sin helhet på ÉN skjerm. Virker som et komplement til
// distributeExtraHeight(): den strekker tabellen når det er ledig plass, denne
// krymper den (med CSS transform:scale) når det IKKE er det. Bredden kompenseres
// samtidig (width:100/scale%) slik at tabellen fortsatt fyller hele bredden visuelt
// etter at den er skalert ned - kun høyden "spares inn". På mobil (<=620px) krympes
// det bare ned til MOBILE_MIN_SCALE så teksten ikke blir uleselig liten - trenger
// uken mer plass enn det, scroller tabellen vertikalt i stedet.
const MOBILE_MIN_SCALE = 0.6;
function fitTableToScreen() {
  const wrap = document.getElementById('table-wrap');
  const table = wrap.querySelector('table');
  if (!table) return;

  // Nullstill fra forrige måling/visning før vi måler naturlig høyde på nytt.
  table.style.transform = '';
  table.style.transformOrigin = '';
  table.style.width = '';
  table.style.setProperty('--inv', '1'); // se kommentaren ved table{} i uke.html
  table.style.marginBottom = '';
  wrap.style.overflowY = '';

  const isMobile = window.matchMedia('(max-width: 620px)').matches;
  const available = wrap.clientHeight;
  const natural = table.getBoundingClientRect().height;
  if (available > 0 && natural > available + 0.5) {
    // Når tabellen gjøres bredere (width:100/scale%) brytes tekst over færre
    // linjer (mobil) og den blir lavere. Vi binærsøker derfor etter STØRSTE skala
    // der (høyde ved den bredden) × skala fortsatt får plass, i stedet for å
    // krympe mer enn nødvendig. Uten tekstbryting (iPad/PC) gir dette samme svar
    // som før: available / natural.
    table.style.transformOrigin = 'top left';
    const fits = sc => {
      table.style.width = `${100 / sc}%`;
      table.style.setProperty('--inv', String(1 / sc));
      return table.offsetHeight * sc <= available + 0.5;
    };
    // Nedre grense: på mobil MOBILE_MIN_SCALE (ellers blir teksten for liten -
    // da scroller vi heller), ellers available/natural som alltid får plass.
    let lo = isMobile ? MOBILE_MIN_SCALE : available / natural;
    let hi = 1;
    // available/natural er målt UTEN --inv-kompensasjonen. Med kompensasjonen blir
    // radene litt høyere, så grensen holder ikke alltid. På iPad/PC skal tabellen
    // ALLTID få plass, så senk grensen gradvis til den gjør det.
    if (!isMobile) {
      while (!fits(lo) && lo > 0.3) lo *= 0.92;
    }
    if (!fits(lo)) {
      wrap.style.overflowY = 'auto'; // passer ikke engang på nedre grense
    } else {
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid; else hi = mid;
      }
    }
    const scale = lo;
    table.style.width = `${100 / scale}%`;
    table.style.setProperty('--inv', String(1 / scale));
    table.style.transform = `scale(${scale})`;
    // transform påvirker ikke layout-høyden, så uten dette ville en scrollbar
    // tabell (mobil) fått tomrom under seg tilsvarende det som ble "spart inn".
    if (wrap.style.overflowY === 'auto') {
      table.style.marginBottom = `${-table.offsetHeight * (1 - scale)}px`;
    }
  }
}

// Kjører begge mekanismene i riktig rekkefølge: først strekk (hvis ledig plass),
// deretter krymp-til-skjerm (hvis fortsatt for mye innhold etter det).
// iOS-hjemskjerm-app (navigator.standalone) med black-translucent statuslinje:
// siden dekker HELE skjermen, men iOS regner 100dvh som skjermen minus
// statuslinjen - da ble det et tomt felt nederst. Vi setter derfor høyden
// eksplisitt til skjermhøyden (iOS oppgir alltid screen-mål i stående retning,
// så vi bytter selv ved liggende). I vanlig nettleser brukes 100dvh som før.
function setAppHeight() {
  if (!navigator.standalone) return;
  const landscape = window.matchMedia('(orientation: landscape)').matches;
  const h = landscape ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
  document.documentElement.style.setProperty('--app-h', `${h}px`);
}
setAppHeight();

function layoutTable() {
  setAppHeight();
  distributeExtraHeight();
  fitTableToScreen();
}

let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(layoutTable, 150);
});
window.addEventListener('orientationchange', () => setTimeout(layoutTable, 250));
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => layoutTable());
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// Korte dagnavn (3 bokstaver) - dag-kolonnen er smal, og fulle navn som "Torsdag"
// brytes da stygt midt i ordet uten bindestrek.
const DAY_SHORT = { mandag:'Man', tirsdag:'Tir', onsdag:'Ons', torsdag:'Tor', fredag:'Fre', lørdag:'Lør', søndag:'Søn' };
function shortDay(s) { return DAY_SHORT[(s || '').toLowerCase()] || capitalize(s); }
// Forkorter familienavn til forbokstav INNI selve stikkord-teksten (f.eks. "Kristin
// trening" -> "K trening", "Truls innebandy" -> "T innebandy") - ikke i kolonne-/
// kort-overskrifter, der navnet allerede er det eneste som identifiserer hvem raden/
// kortet gjelder. Bruker rett og slett forbokstaven i hvert navn i PEOPLE (ikke noe
// hentet fra familieprofilen) - de fire navnene starter alltid på fire ulike
// bokstaver, så dette er trygt uansett hva slags kallenavn som ellers er definert.
// Kun hele ord byttes ut (ordgrense), slik at f.eks. "Kristins" eller et navn som
// tilfeldigvis inngår i et annet ord ikke treffes feilaktig.
function abbreviateNames(text) {
  let result = text || '';
  for (const p of PEOPLE) {
    result = result.replace(new RegExp(`\\b${p}\\b`, 'g'), p.charAt(0));
  }
  return result;
}

function displayText(s) {
  return escapeHtml(abbreviateNames(s));
}

// Som displayText, men med det første klokkeslettet (f.eks. "17:50") i et eget
// <span class="t"> slik at det kan vises i fet skrift med like brede siffer.
function displayItemText(s) {
  return displayText(s).replace(/(\d{1,2}:\d{2})/, '<span class="t">$1</span>');
}

// Tilleggslinjer (praktisk info om en aktivitet, f.eks. '+🚗 Kjører m/N' eller
// '+🛂 Husk pass') merkes av backend med '+' først. Merket vises aldri. Linjen får
// samme dempede skrift som skole-/lekselinjene.
function isExtraLine(s) { return /^\s*\+/.test(s || ''); }
function stripExtraMark(s) { return (s || '').replace(/^\s*\+\s*/, ''); }
function itemHtml(s) {
  return isExtraLine(s)
    ? `<div class="item extra">${displayText(stripExtraMark(s))}</div>`
    : `<div class="item">${displayItemText(s)}</div>`;
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

function renderStatus(msg, isError) {
  document.getElementById('table-wrap').innerHTML =
    `<div id="status" class="${isError ? 'error' : ''}">${msg}</div>`;
}

// Vær per dato (ISO-dato -> {emoji, temp_max}). Fylles av loadWeather().
let weatherByDate = {};
let lastWeekData = null;

async function loadWeather() {
  // Egen henting, helt utenom AI-en: ren data fra MET Norway, ingen tokens.
  // Feiler den, skal resten av ukeoversikten fortsatt vises som normalt.
  try {
    const data = await apiFetch(`/weather/week?week_offset=${weekOffset}`);
    const map = {};
    for (const d of (data.days || [])) map[d.date] = d;
    weatherByDate = map;
    // Tabellen kan allerede være tegnet (været kommer gjerne etterpå) - tegn
    // den da på nytt så ikonene kommer med.
    if (lastWeekData) renderTable(lastWeekData);
  } catch (e) {
    /* Vær er en bonus, ikke kritisk - ignoreres i stillhet */
  }
}

async function loadWeek(forceRefresh = false) {
  showApp();
  renderStatus('Henter ukeoversikt...');
  const btn = document.getElementById('btn-refresh');
  btn.disabled = true;
  btn.textContent = 'Henter...';
  try {
    const params = new URLSearchParams({ week_offset: String(weekOffset) });
    if (forceRefresh) params.set('refresh', 'true');
    const data = await apiFetch(`/ai/week-overview?${params.toString()}`);
    lastWeekData = data;
    updateWeekHeader(data);
    renderTable(data);
    loadWeather();
  } catch (e) {
    renderStatus(e.message || 'Klarte ikke å hente ukeoversikt', true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Oppdater';
  }
}

document.getElementById('btn-refresh').addEventListener('click', () => loadWeek(true));

document.getElementById('btn-prev-week').addEventListener('click', () => {
  if (weekOffset <= 0) return;
  weekOffset -= 1;
  loadWeek();
});
document.getElementById('btn-next-week').addEventListener('click', () => {
  if (weekOffset >= 1) return;
  weekOffset += 1;
  loadWeek();
});

// ─── Automatisk oppdatering ─────────────────────────────────────────────────
// Oppdaterer ukesoversikten (med tvungent AI-kall, refresh=true) på faste
// klokkeslett hver dag: 07, 16, 18, 20, 22 - med 12:00 i TILLEGG på lørdag og
// søndag. iPad-en er ment å stå fremme hele tiden, så dette holder visningen
// fersk uten at noen må trykke "Oppdater" manuelt, samtidig som AI-bruken er
// begrenset til noen få faste tidspunkt per dag i stedet for å poll-oppdatere
// kontinuerlig. Gjelder kun mens siden faktisk er åpen i nettleseren/PWA-en
// (ingen bakgrunns-oppdatering når appen er lukket eller iPad-en i dvale).
const AUTO_REFRESH_HOURS_WEEKDAY = [7, 16, 18, 20, 22];
const AUTO_REFRESH_HOURS_WEEKEND = [7, 12, 16, 18, 20, 22]; // lørdag(6)/søndag(0): 12:00 i tillegg

function nextAutoRefreshTime() {
  const now = new Date();
  for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const hours = isWeekend ? AUTO_REFRESH_HOURS_WEEKEND : AUTO_REFRESH_HOURS_WEEKDAY;
    for (const h of hours) {
      const candidate = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, 0, 0, 0);
      if (candidate > now) return candidate;
    }
  }
  return new Date(now.getTime() + 2 * 60 * 60 * 1000); // skal i praksis aldri nås
}

let autoRefreshTimer = null;
function scheduleAutoRefresh() {
  if (autoRefreshTimer) clearTimeout(autoRefreshTimer);
  const ms = nextAutoRefreshTime().getTime() - Date.now();
  autoRefreshTimer = setTimeout(() => {
    if (getToken()) loadWeek(true);
    scheduleAutoRefresh();
  }, ms);
}
scheduleAutoRefresh();

// ─── Varmestyring (home-control, via backend-proxy) ──────────────────────────
// Henter/setter varmenivå (1-5) gjennom /heating/* på familieapp-backend, som
// igjen videresender til home-control-tjenesten. Ingen sanntid/push der, så vi
// poller GET /heating/level jevnlig (hvert 45. sekund). PUT sendes KUN når
// brukeren slipper slideren ('change', ikke 'input'), aldri løpende under drag -
// Adax tåler bare én skriving per ca. 30 sekund.
const HEAT_COLORS = { 1: '#6FA8DC', 2: '#4FBF8B', 3: '#E8C547', 4: '#E8974B', 5: '#E85D4B' };
let heatPollTimer = null;
let heatAvailable = true; // settes til false hvis backend sier varmestyring ikke er konfigurert

function heatSetVisual(level) {
  const panel = document.getElementById('heating-panel');
  const slider = document.getElementById('heat-slider');
  const num = document.getElementById('heat-num');
  slider.value = level;
  num.textContent = level;
  panel.style.setProperty('--heat-color', HEAT_COLORS[level] || HEAT_COLORS[3]);
}

async function heatRefreshLevel() {
  try {
    const data = await apiFetch('/heating/level');
    if (typeof data.level === 'number') heatSetVisual(data.level);
    document.getElementById('heating-panel').hidden = false;
    heatAvailable = true;
  } catch (e) {
    // Varmestyring ikke konfigurert, eller home-control utilgjengelig - skjul
    // panelet heller enn å vise en halvferdig/feilende kontroll.
    heatAvailable = false;
    document.getElementById('heating-panel').hidden = true;
  }
}

// Lite SVG wifi-ikon med diagonal strek (rødt) - vises i stedet for flamme-ikonet
// når en ovn er frakoblet (online:false). Bygget som eget SVG i stedet for en
// tekst-emoji, siden det ikke finnes noen standard "wifi med strek over"-emoji i
// Unicode - dette garanterer identisk, skarpt utseende på alle enheter.
const HEAT_OFFLINE_ICON = '<svg class="heat-offline-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M5 12.5a11 11 0 0 1 14 0"/>' +
  '<path d="M8.5 16a6 6 0 0 1 7 0"/>' +
  '<circle cx="12" cy="19" r="1.1" fill="currentColor" stroke="none"/>' +
  '<line x1="3" y1="3" x2="21" y2="21"/>' +
  '</svg>';

// Henter romtemperaturer fra home-control (romnavn + nåværende temp + et lite
// varmeikon som viser om ovnen varmer akkurat nå - ingen mål/status utover det).
// Svaret er {"devices": [...], "errors": {...}} - vi bruker kun devices-listen.
// Romnavn: "room" er visningsnavnet, men Mill-ovner kan ha tom "room" (ikke
// koblet til et rom) - da faller vi tilbake til "name" (ovnens eget navn) i
// stedet for å vise en tom etikett. Varmer-status: extra.is_heating (målt for
// Mill, estimert ut fra forbruk - og dermed litt forsinket/upresis - for Adax
// og MELCloud). Frakoblet (online:false): gradtallet vises grått og flamme-
// ikonet erstattes med det røde wifi-med-strek-ikonet, uansett is_heating siden
// status uansett er ukjent når ovnen ikke svarer.
async function heatRefreshDevices() {
  if (!heatAvailable) return;
  try {
    const data = await apiFetch('/heating/devices');
    const list = Array.isArray(data.devices) ? data.devices : [];
    const html = list.map(d => {
      const isOffline = d.online === false;
      let t = '–';
      if (isOffline) {
        t = 0; // Vis 0 (ikke siste kjente temp) når frakoblet - signaliserer tydeligere at verdien ikke er til å stole på.
      } else if (typeof d.current_temp === 'number') {
        t = Math.round(d.current_temp);
      }
      const label = d.room || d.name || '';
      const isHeating = !!(d.extra && d.extra.is_heating);
      const tempClass = isOffline ? ' offline' : '';
      const statusIcon = isOffline ? HEAT_OFFLINE_ICON : `<span class="heat-flame${isHeating ? ' on' : ''}">🔥</span>`;
      return `<div class="heat-device"><div class="heat-device-name">${escapeHtml(label)}</div>` +
        `<div class="heat-device-row"><span class="heat-device-temp${tempClass}">${t}°</span>` +
        `${statusIcon}</div></div>`;
    }).join('');
    document.getElementById('heat-devices').innerHTML = html;
  } catch (e) {
    // Valgfritt - stillferdig ignorert hvis det feiler.
  }
}

async function heatRefreshTimerBadge() {
  if (!heatAvailable) return;
  try {
    const data = await apiFetch('/heating/timers');
    const statusEl = document.getElementById('heat-status');
    if (data && data.enabled) statusEl.textContent = 'Timer på';
    else statusEl.textContent = '';
  } catch (e) {
    // Valgfritt - stillferdig ignorert hvis det feiler.
  }
}

function scheduleHeatPoll() {
  if (heatPollTimer) clearInterval(heatPollTimer);
  heatPollTimer = setInterval(() => {
    if (!getToken()) return;
    heatRefreshLevel();
    heatRefreshTimerBadge();
    heatRefreshDevices();
  }, 45000);
}

const heatSlider = document.getElementById('heat-slider');
heatSlider.addEventListener('input', () => {
  // Kun visuell oppdatering mens man drar - ingen nettverkskall her.
  const level = parseInt(heatSlider.value, 10);
  document.getElementById('heat-num').textContent = level;
  document.getElementById('heating-panel').style.setProperty('--heat-color', HEAT_COLORS[level] || HEAT_COLORS[3]);
});
heatSlider.addEventListener('change', async () => {
  const level = parseInt(heatSlider.value, 10);
  const statusEl = document.getElementById('heat-status');
  statusEl.textContent = 'Sender...';
  try {
    await apiFetch('/heating/level', { method: 'PUT', body: JSON.stringify({ level }) });
    // "Sendt", ikke "Ferdig" - Mill/MELCloud bekrefter raskt, men Adax kan bruke
    // opptil 10 minutter på å faktisk endre seg fysisk hos ovnen.
    statusEl.textContent = 'Sendt';
    setTimeout(() => { if (statusEl.textContent === 'Sendt') heatRefreshTimerBadge(); }, 4000);
  } catch (e) {
    statusEl.textContent = 'Feil - prøv igjen';
  }
});

// ─── Bredere berøringsområde for varme-slideren ──────────────────────────────
// Hele .heat-track-feltet (ikke bare den lille knappen) tar imot trykk og dra: nivået
// regnes ut fra fingerens posisjon langs slideren (loddrett på iPad, vannrett på mobil).
// Selve <input type="range"> har pointer-events:none i CSS, så den ikke slåss med dette.
// Som før sendes 'input' (bare visuelt) mens man drar, og 'change' (PUT til ovnene)
// først når fingeren slippes - og bare hvis nivået faktisk ble endret (Adax tåler bare
// én skriving per 30 sekunder).
(function initHeatTrackTouch() {
  const track = document.querySelector('.heat-track');
  if (!track) return;
  const THUMB_R = 18; // halv knappestørrelse (36 px)
  let dragging = false, startLevel = null;

  function levelAt(ev) {
    const r = heatSlider.getBoundingClientRect();
    const min = Number(heatSlider.min) || 1, max = Number(heatSlider.max) || 5;
    const vertical = r.height > r.width;
    const len = (vertical ? r.height : r.width) - 2 * THUMB_R;
    const pos = vertical ? (r.bottom - THUMB_R - ev.clientY) : (ev.clientX - r.left - THUMB_R);
    const f = Math.min(1, Math.max(0, pos / len));
    return Math.round(min + f * (max - min));
  }
  function apply(level) {
    if (String(level) === heatSlider.value) return;
    heatSlider.value = level;
    heatSlider.dispatchEvent(new Event('input'));
  }
  track.addEventListener('pointerdown', (ev) => {
    dragging = true;
    startLevel = heatSlider.value;
    try { track.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    apply(levelAt(ev));
    ev.preventDefault();
  });
  track.addEventListener('pointermove', (ev) => {
    if (dragging) apply(levelAt(ev));
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    if (heatSlider.value !== startLevel) heatSlider.dispatchEvent(new Event('change'));
  };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
})();

function initHeating() {
  heatRefreshLevel();
  heatRefreshTimerBadge();
  heatRefreshDevices();
  scheduleHeatPoll();
}
if (getToken()) initHeating();

// ─── Start ────────────────────────────────────────────────────────────────

if (getToken()) {
  loadWeek();
} else {
  showLogin();
}
