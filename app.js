const ROOMS = [
  { key: 'jazz', name: '爵士房', single: 760, multi: 950, maxCats: 2 },
  { key: 'upgrade', name: '爵士升等房', single: 880, multi: 1100, maxCats: 3 },
  { key: 'first', name: '頭等房', single: 1120, multi: 1400, maxCats: 4 },
  { key: 'little_president', name: '小總統房', single: 2000, multi: 2500, maxCats: 6 },
  { key: 'president', name: '大總統房', single: 2560, multi: 3200, maxCats: 7 },
  { key: 'standard', name: '標準房', single: 800, multi: 1000, maxCats: 2 }
];

const ROOM_INVENTORY = [
  { type: 'jazz', name: '爵士房', count: 7, prefix: 'J', color: 'sage' },
  { type: 'upgrade', name: '升等房', count: 7, prefix: 'U', color: 'blue' },
  { type: 'first', name: '頭等房', count: 5, prefix: 'F', color: 'amber' },
  { type: 'little_president', name: '小總統房', count: 1, prefix: 'S', color: 'rose' },
  { type: 'president', name: '大總統房', count: 1, prefix: 'P', color: 'plum' }
];

const HOTEL_ROOMS = ROOM_INVENTORY.flatMap(group =>
  Array.from({ length: group.count }, (_, index) => ({
    id: `${group.prefix}${String(index + 1).padStart(2, '0')}`,
    type: group.type,
    typeName: group.name,
    label: `${group.name} ${String(index + 1).padStart(2, '0')}`,
    color: group.color
  }))
);

const DISCOUNTS = {
  jazz: { N06: [680, 860], N13: [650, 810], N30: [550, 680], N90: [500, 620] },
  upgrade: { N06: [790, 990], N13: [750, 940], N30: [650, 800], N90: [570, 720] },
  first: { N06: [1010, 1260], N13: [960, 1200], N30: [820, 1010], N90: [730, 910] },
  little_president: { N06: [1800, 2250], N13: [1700, 2100], N30: [1600, 1800], N90: [1400, 1600] },
  president: { N06: [2300, 2880], N13: [2150, 2700], N30: [1850, 2300], N90: [1650, 2100] },
  standard: { N06: [720, 900], N13: [680, 850], N30: [570, 710], N90: [520, 650] }
};

const NAVS = {
  customer: [
    ['dashboard', '⌂', '首頁'], ['booking', '◇', '住宿預約'], ['pets', '♡', '我的貓咪'], ['care', '✓', '照護日誌'], ['messages', '✉', '訊息']
  ],
  caregiver: [
    ['dashboard', '⌂', '工作台'], ['reviews', '▣', '預約審核'], ['pricing', '＄', '房價試算'], ['care', '✓', '照護紀錄'], ['messages', '✉', '聯絡飼主'], ['pets', '♡', '住客資料']
  ]
};

const seed = {
  role: 'customer',
  pets: [{ id: 'momo', name: 'Momo', breed: '英國短毛貓', gender: '女生', birthday: '2022-04-18', weight: '4.2', neutered: '是', food: '皇家腸胃配方，早晚各 35g', medicine: '晚餐後益生菌 1 包', notes: '怕吸塵器聲音，喜歡下巴被摸', contact: '林媽媽', contactPhone: '0912-345-678', vet: '安心動物醫院 02-2345-6789' }],
  bookings: [{ id: 1, pet: 'Momo', room: '爵士升等房', checkIn: '2026-06-29', checkOut: '2026-07-03', nights: 4, total: 3520, status: '住宿中' }],
  careLogs: [
    { id: 1, date: '2026-06-30', period: '早上', appetite: '全部吃完', toilet: '尿尿 1 次・便便正常', mood: '放鬆、主動撒嬌', tasks: ['換水', '益生菌'], note: '早上精神很好，巡房時有主動靠過來蹭蹭。', author: '保母 An' },
    { id: 2, date: '2026-06-29', period: '晚上', appetite: '吃了約 8 成', toilet: '尿尿 1 次', mood: '安定', tasks: ['清理貓砂', '梳毛'], note: '第一晚有一點緊張，已躲進喜歡的紙箱休息。', author: '保母 An' }
  ],
  messages: [
    { id: 1, mine: false, type: 'text', content: 'Momo 已經吃完早餐囉！今天很有精神，晚點會再更新照護日誌 😊', time: '09:12' },
    { id: 2, mine: true, type: 'text', content: '太好了，謝謝妳！她今天有吃益生菌嗎？', time: '09:18' },
    { id: 3, mine: false, type: 'text', content: '有的，已經拌在早餐裡全部吃完，也記錄在日誌了。', time: '09:20' }
  ]
};

const stored = localStorage.getItem('mumao-care-data');
let data;
try { data = stored ? { ...structuredClone(seed), ...JSON.parse(stored) } : structuredClone(seed); }
catch { data = structuredClone(seed); }
let currentView = location.hash.slice(1) || 'dashboard';
let calendarAnchor = startOfWeek(localDate());
let selectedReviewId = null;
let selectedReviewRoom = null;
let selectedCareDate = localDate();

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const app = $('#app');

function save() {
  try { localStorage.setItem('mumao-care-data', JSON.stringify(data)); }
  catch { toast('附件較大，本次可預覽但無法永久儲存'); }
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2600);
}

function formatMoney(n) { return `NT$ ${Number(n || 0).toLocaleString('zh-TW')}`; }
function localDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function addDays(dateText, days) {
  const d = new Date(`${dateText}T12:00:00`); d.setDate(d.getDate() + days); return localDate(d);
}
function nightsBetween(a, b) { return Math.max(0, Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000)); }
function tierFor(n) { return n >= 90 ? 'N90' : n >= 30 ? 'N30' : n >= 13 ? 'N13' : n >= 6 ? 'N06' : null; }
function tierLabel(tier) { return ({ N06: '6 晚長住價', N13: '13 晚長住價', N30: '30 晚長住價', N90: '90 晚長住價' })[tier] || '一般房價'; }

function navHTML([id, icon, label]) {
  return `<button class="nav-item ${currentView === id ? 'active' : ''}" data-view="${id}"><span class="nav-icon">${icon}</span><span>${label}</span></button>`;
}

function renderNav() {
  const navs = NAVS[data.role];
  $('#sideNav').innerHTML = navs.map(navHTML).join('');
  $('#mobileNav').innerHTML = navs.map(navHTML).join('');
  $('#roleSelect').value = data.role;
  $('#roleLabel').textContent = data.role === 'customer' ? '我是飼主' : '我是保母';
  $('#sideUserName').textContent = data.role === 'customer' ? '林小夏' : '保母 An';
  $('#sideRole').textContent = data.role === 'customer' ? '飼主帳號' : '照護人員帳號';
}

function setHeading(title, eyebrow = '') {
  $('#pageTitle').textContent = title;
  $('#pageEyebrow').textContent = eyebrow || new Intl.DateTimeFormat('en-US', { weekday: 'long', day: '2-digit', month: 'short' }).format(new Date()).toUpperCase();
}

function activeBooking() { return data.bookings.find(b => b.status === '住宿中') || data.bookings[0]; }
function latestLog() { return data.careLogs[0]; }

function customerDashboard() {
  const stay = activeBooking(); const log = latestLog(); const pet = data.pets[0];
  setHeading('早安，小夏');
  app.innerHTML = `
    <div class="stats">
      <div class="stat"><span class="kicker">目前住宿</span><strong>${stay ? `第 ${Math.max(1, nightsBetween(stay.checkIn, localDate()) + 1)} 天` : '尚未預約'}</strong><em>${stay ? stay.room : '來安排第一次住宿吧'}</em></div>
      <div class="stat"><span class="kicker">最新紀錄</span><strong>${log?.period || '—'}</strong><em>${log ? `${log.date} · ${log.author}` : '等待保母更新'}</em></div>
      <div class="stat"><span class="kicker">未讀訊息</span><strong>1 則</strong><em>來自保母 An</em></div>
    </div>
    <div class="grid-2">
      <div>
        ${stay ? `<div class="card hero-stay"><span class="chip">● 住宿中</span><h2>${pet?.name || stay.pet} 的小旅行</h2><p>${stay.checkIn} — ${stay.checkOut} · ${stay.nights} 晚</p><div class="stay-meta"><span>房型<strong>${stay.room}</strong></span><span>負責保母<strong>An</strong></span><span>退房時間<strong>18:00 前</strong></span></div></div>` : ''}
        <div class="card"><div class="card-head"><div><h2>今日照護動態</h2><p>保母每次完成工作後會即時更新</p></div><button class="text-btn" data-view="care">查看完整日誌 →</button></div>
          <div class="timeline">
            <div class="timeline-item"><span class="time">09:20</span><span class="dot"></span><div class="event"><strong>早餐與保健品完成</strong><p>食慾很好，早餐全部吃完，益生菌也有吃完。</p></div></div>
            <div class="timeline-item"><span class="time">08:50</span><span class="dot"></span><div class="event"><strong>貓砂盆清潔</strong><p>尿尿 1 次、便便正常，已完成清理。</p></div></div>
            <div class="timeline-item"><span class="time">08:40</span><span class="dot"></span><div class="event"><strong>早安巡房</strong><p>Momo 精神很好，有主動靠過來撒嬌。</p></div></div>
          </div>
        </div>
      </div>
      <div>
        <div class="card"><div class="card-head"><div><h2>今日的 ${pet?.name || '貓咪'}</h2><p>最新狀態一目瞭然</p></div><span class="chip orange">狀態良好</span></div>
          <div class="cat-card"><div class="cat-face">🐱</div><div><h3>${pet?.name || '尚未建立'}</h3><p>${pet ? `${pet.breed} · ${pet.weight} kg` : '請先建立貓咪資料'}</p></div></div>
          <div class="status-row"><div class="status-box"><span>◉</span><small>食慾・很好</small></div><div class="status-box"><span>♢</span><small>排泄・正常</small></div><div class="status-box"><span>♡</span><small>精神・放鬆</small></div></div>
        </div>
        <div class="card"><div class="card-head"><div><h2>快速前往</h2><p>常用功能</p></div></div><div class="quick-actions">
          <button class="quick" data-view="messages"><span>✉</span><strong>問保母</strong></button><button class="quick" data-view="care"><span>✓</span><strong>看日誌</strong></button><button class="quick" data-view="pets"><span>♡</span><strong>貓咪資料</strong></button><button class="quick" data-view="booking"><span>◇</span><strong>再預約</strong></button>
        </div></div>
      </div>
    </div>`;
}

function caregiverDashboard() {
  const pet = data.pets[0];
  setHeading('今天也辛苦了，An', 'TODAY · CAREGIVER DESK');
  app.innerHTML = `
    <div class="stats"><div class="stat"><span class="kicker">今日住客</span><strong>4 隻</strong><em>3 間房</em></div><div class="stat"><span class="kicker">待完成紀錄</span><strong>2 筆</strong><em>午間照護</em></div><div class="stat"><span class="kicker">飼主新訊息</span><strong>1 則</strong><em>Momo 的飼主</em></div></div>
    <div class="grid-2"><div class="card"><div class="card-head"><div><h2>今日工作清單</h2><p>依照住宿注意事項安排照護</p></div><span class="chip">完成 6 / 8</span></div>
      <div class="care-record"><div class="care-record-head"><div><h3>07:30 — 早間巡房</h3><div class="mini-tags"><span class="chip">✓ 已完成</span></div></div><button class="text-btn" data-view="care">查看</button></div><p>早餐、換水、清貓砂、早間用藥。</p></div>
      <div class="care-record"><div class="care-record-head"><div><h3>13:30 — 午間巡房</h3><div class="mini-tags"><span class="chip orange">進行中</span></div></div><button class="text-btn" data-view="care">填寫紀錄 →</button></div><p>確認精神狀況、補水與環境整理。</p></div>
      <div class="care-record"><div class="care-record-head"><div><h3>19:00 — 晚間巡房</h3><div class="mini-tags"><span class="chip">尚未開始</span></div></div></div><p>晚餐、保健品、點藥與睡前觀察。</p></div>
    </div><div><div class="card"><div class="card-head"><div><h2>正在照護</h2><p>爵士升等房 · 203</p></div><span class="chip orange">特殊飲食</span></div><div class="cat-card"><div class="cat-face">🐱</div><div><h3>${pet?.name || 'Momo'}</h3><p>${pet?.breed || '英國短毛貓'} · ${pet?.weight || '4.2'} kg</p></div></div><p class="subtle" style="margin:18px 0 14px"><strong>今日注意：</strong>${pet?.notes || '怕生，請溫柔接近。'}</p><button class="btn full" data-view="care">＋ 新增照護紀錄</button></div>
      <div class="card"><div class="card-head"><div><h2>緊急聯絡</h2><p>僅在必要時使用</p></div></div><p style="margin-bottom:5px"><strong>${pet?.contact || '林媽媽'}</strong>　${pet?.contactPhone || '0912-345-678'}</p><p class="subtle">${pet?.vet || '安心動物醫院 02-2345-6789'}</p></div></div></div>`;
}

function startOfWeek(dateText) {
  const date = new Date(`${dateText}T12:00:00`);
  const day = date.getDay() || 7;
  date.setDate(date.getDate() - day + 1);
  return localDate(date);
}

function calendarDates() {
  return Array.from({ length: 7 }, (_, index) => addDays(calendarAnchor, index));
}

function roomTypeFromBooking(booking) {
  if (booking.roomType) return booking.roomType;
  return ROOMS.find(room => room.name === booking.room)?.key ||
    (booking.room?.includes('升等') ? 'upgrade' : booking.room?.includes('爵士') ? 'jazz' : booking.room?.includes('頭等') ? 'first' : booking.room?.includes('小總') ? 'little_president' : booking.room?.includes('大總') ? 'president' : null);
}

function rangesOverlap(startA, endA, startB, endB) {
  return startA <= endB && endA >= startB;
}

function activeHotelBookings() {
  return data.bookings.filter(booking => !['待確認', '已拒絕', '已取消'].includes(booking.status));
}

function ensureRoomAssignments() {
  let changed = false;
  activeHotelBookings().forEach(booking => {
    if (booking.roomId && HOTEL_ROOMS.some(room => room.id === booking.roomId)) return;
    const roomType = roomTypeFromBooking(booking);
    const candidates = HOTEL_ROOMS.filter(room => room.type === roomType);
    const available = candidates.find(room => !activeHotelBookings().some(other =>
      other !== booking && other.roomId === room.id && rangesOverlap(booking.checkIn, booking.checkOut, other.checkIn, other.checkOut)
    ));
    if (available) {
      booking.roomId = available.id;
      booking.roomType = available.type;
      booking.room = available.label;
      booking.cats ||= 1;
      changed = true;
    }
  });
  if (changed) save();
}

function bookingOn(roomId, date) {
  return activeHotelBookings().find(booking => booking.roomId === roomId && date >= booking.checkIn && date <= booking.checkOut);
}

function dayHeader(dateText) {
  const date = new Date(`${dateText}T12:00:00`);
  const weekday = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()];
  return `<span>週${weekday}</span><strong>${date.getMonth() + 1}/${date.getDate()}</strong>`;
}

function roomCalendarHTML() {
  const dates = calendarDates();
  return `<div class="room-calendar-scroll"><div class="room-calendar">
    <div class="calendar-corner">房間</div>
    ${dates.map(date => `<div class="calendar-day ${date === localDate() ? 'today' : ''}">${dayHeader(date)}</div>`).join('')}
    ${HOTEL_ROOMS.map(room => `<div class="calendar-room"><span class="room-dot ${room.color}"></span><strong>${room.id}</strong><small>${room.typeName}</small></div>${dates.map(date => {
      const booking = bookingOn(room.id, date);
      if (booking) return `<div class="calendar-cell occupied ${room.color}"><button class="stay-block" data-booking-id="${booking.id}" title="${escapeHTML(booking.pet)}｜${booking.checkIn}～${booking.checkOut}"><strong>${escapeHTML(booking.pet)}</strong><small>${date === booking.checkOut ? '今日退宿' : `${booking.cats || 1} 隻`}</small></button></div>`;
      return `<div class="calendar-cell"><button class="add-stay" data-add-room="${room.id}" data-add-date="${date}" aria-label="安排 ${room.label} ${date} 入住">＋</button></div>`;
    }).join('')}`).join('')}
  </div></div>`;
}

function stayStatus(booking, today = localDate()) {
  if (booking.checkIn === today) return { key: 'arrival', label: '今日入住' };
  if (booking.checkOut === today) return { key: 'departure', label: '今日退宿' };
  return { key: 'staying', label: '住宿中' };
}

function todayBookingsSorted() {
  const today = localDate();
  const order = Object.fromEntries(ROOM_INVENTORY.map((group, index) => [group.type, index]));
  return activeHotelBookings()
    .filter(booking => today >= booking.checkIn && today <= booking.checkOut)
    .sort((a, b) => (order[a.roomType] ?? 99) - (order[b.roomType] ?? 99) || String(a.roomId).localeCompare(String(b.roomId)));
}

function todayCatCardsHTML() {
  const bookings = todayBookingsSorted();
  if (!bookings.length) return '<div class="today-empty"><span>☾</span><strong>今天沒有住宿貓</strong><small>所有房間都可以安排</small></div>';
  return bookings.map(booking => {
    const status = stayStatus(booking);
    return `<button class="today-cat-card ${status.key}" data-booking-id="${booking.id}"><div class="today-cat-top"><span class="status-pill">${status.label}</span><span>${booking.roomId}</span></div><div class="today-cat-main"><div class="cat-face small">🐱</div><div><h3>${escapeHTML(booking.pet)}</h3><p>${escapeHTML(booking.room)} · ${booking.cats || 1} 隻</p></div></div><div class="today-cat-dates"><span>${booking.checkIn.slice(5).replace('-', '/')} 入住</span><span>${booking.checkOut.slice(5).replace('-', '/')} 退宿</span></div></button>`;
  }).join('');
}

function taskBoardHTML() {
  data.taskChecks ||= {};
  const tasks = [
    ['morning', '早間巡房與早餐', '07:30'],
    ['medicine', '用藥、點藥與保健品確認', '09:00'],
    ['rooms', '房間清潔、換水與貓砂', '13:30'],
    ['evening', '晚間紀錄與飼主回報', '19:00']
  ];
  const completed = tasks.filter(([key]) => data.taskChecks[key]).length;
  return `<section class="card task-board"><div class="card-head"><div><h2>代辦事項</h2><p>完成後請打勾，讓交班更清楚</p></div><span id="taskProgress" class="chip">${completed} / ${tasks.length}</span></div><div class="task-list">${tasks.map(([key, label, time]) => `<label class="task-item ${data.taskChecks[key] ? 'done' : ''}"><input type="checkbox" data-task-key="${key}" ${data.taskChecks[key] ? 'checked' : ''}><span class="task-check">✓</span><span><strong>${label}</strong><small>${time}</small></span></label>`).join('')}</div></section>`;
}

function roomBlueprintHTML(tileRenderer) {
  const tall = roomId => `<div class="blueprint-tall">${tileRenderer(roomId)}</div>`;
  const tile = roomId => `<div>${tileRenderer(roomId)}</div>`;
  return `<div class="room-blueprint"><div class="blueprint-zone blueprint-upper">${tall('S01')}${['F01','F02','F03','F04','F05'].map(tall).join('')}${tile('U07')}${tile('J07')}</div><div class="blueprint-zone blueprint-lower">${tall('P01')}${['J01','J02','J03','J04','J05','J06'].map(tile).join('')}${['U01','U02','U03','U04','U05','U06'].map(tile).join('')}</div></div>`;
}

function dashboardRoomTile(roomId, today) {
  const room = HOTEL_ROOMS.find(item => item.id === roomId);
  const booking = bookingOn(roomId, today);
  if (!booking) return `<button class="map-room empty-room" data-add-room="${roomId}" data-add-date="${today}" aria-label="安排 ${room.label} ${today} 入住"><span>${roomId}</span><strong>＋</strong><small>空房</small></button>`;
  const status = stayStatus(booking, today);
  return `<button class="map-room ${status.key}" data-booking-id="${booking.id}"><span>${roomId}</span><strong>${escapeHTML(booking.pet)}</strong><small>${status.label}</small></button>`;
}

function roomMapHTML() {
  const today = localDate();
  return `<section class="card floor-card"><div class="card-head"><div><h2>房間平面總覽</h2><p>依現場配置排列；點空房 ＋ 安排入住</p></div><div class="map-legend"><span class="legend-arrival">入住</span><span class="legend-departure">退宿</span><span class="legend-staying">住宿中</span></div></div><div class="room-map-scroll">${roomBlueprintHTML(roomId => dashboardRoomTile(roomId, today))}</div></section>`;
}

function roomOverviewDashboard() {
  ensureRoomAssignments();
  const today = localDate();
  const todayBookings = todayBookingsSorted();
  const occupiedRooms = new Set(todayBookings.map(booking => booking.roomId)).size;
  const catsToday = todayBookings.reduce((sum, booking) => sum + Number(booking.cats || 1), 0);
  const dates = calendarDates();
  setHeading('工作台', 'ROOM DESK · CAREGIVER');
  app.innerHTML = `
    <div class="stats room-stats"><div class="stat"><span class="kicker">今日住宿貓</span><strong>${catsToday} 隻</strong><em>${occupiedRooms} 間房使用中</em></div><div class="stat"><span class="kicker">今日空房</span><strong>${HOTEL_ROOMS.length - occupiedRooms} 間</strong><em>全館共 ${HOTEL_ROOMS.length} 間</em></div><div class="stat"><span class="kicker">今日日期</span><strong>${today.slice(5).replace('-', '/')}</strong><em>入住紅 · 退宿綠 · 住宿米</em></div></div>
    <div class="workbench-layout"><main class="workbench-main">${taskBoardHTML()}${roomMapHTML()}</main><aside class="today-cats-panel"><div class="today-panel-head"><div><p class="eyebrow">TODAY'S GUESTS</p><h2>今日住宿貓</h2><small>${today} · 依房型與房號排序</small></div><span class="today-count">${catsToday}</span></div><div class="today-status-legend"><span class="arrival">今日入住</span><span class="departure">今日退宿</span><span class="staying">住宿中</span></div><div class="today-cat-list">${todayCatCardsHTML()}</div></aside></div>
    <details class="card calendar-details"><summary><span><strong>週行事曆</strong><small>${dates[0].slice(5).replace('-', '/')} — ${dates[6].slice(5).replace('-', '/')} · 展開查看未來房況</small></span><b>⌄</b></summary><div class="calendar-details-body"><div class="calendar-toolbar"><p>退宿當天仍為占用，隔天才可安排新貓入住</p><div class="calendar-nav"><button class="btn secondary" type="button" data-calendar-move="-7">‹</button><button class="btn secondary" type="button" data-calendar-today>今天</button><button class="btn secondary" type="button" data-calendar-move="7">›</button></div></div>${roomCalendarHTML()}</div></details>
    <div id="roomModal" class="modal-backdrop" hidden><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="roomModalTitle"><button class="modal-close" type="button" data-close-modal aria-label="關閉">×</button><div id="roomModalBody"></div></div></div>`;
  $$('[data-calendar-move]').forEach(button => button.addEventListener('click', () => { calendarAnchor = addDays(calendarAnchor, Number(button.dataset.calendarMove)); roomOverviewDashboard(); }));
  $('[data-calendar-today]').addEventListener('click', () => { calendarAnchor = startOfWeek(localDate()); roomOverviewDashboard(); });
  $$('[data-add-room]').forEach(button => button.addEventListener('click', () => openStayModal(button.dataset.addRoom, button.dataset.addDate)));
  $$('[data-booking-id]').forEach(button => button.addEventListener('click', () => openBookingDetails(Number(button.dataset.bookingId))));
  $$('[data-task-key]').forEach(input => input.addEventListener('change', () => { data.taskChecks[input.dataset.taskKey] = input.checked; save(); roomOverviewDashboard(); }));
  $('[data-close-modal]').addEventListener('click', closeRoomModal);
  $('#roomModal').addEventListener('click', event => { if (event.target.id === 'roomModal') closeRoomModal(); });
}

function openStayModal(roomId, date) {
  const room = HOTEL_ROOMS.find(item => item.id === roomId);
  const modal = $('#roomModal');
  $('#roomModalBody').innerHTML = `<div class="modal-heading"><span class="room-dot ${room.color}"></span><div><p class="eyebrow">NEW RESERVATION</p><h2 id="roomModalTitle">安排 ${room.label} 入住</h2></div></div><form id="roomStayForm" class="form-grid"><input type="hidden" name="roomId" value="${room.id}"><label class="field"><span>貓咪名字＊</span><input name="pet" list="knownPets" required placeholder="例如：Momo"><datalist id="knownPets">${data.pets.map(pet => `<option value="${escapeHTML(pet.name)}">`).join('')}</datalist></label><label class="field"><span>住宿貓數＊</span><select name="cats">${Array.from({ length: ROOMS.find(item => item.key === room.type)?.maxCats || 1 }, (_, index) => `<option value="${index + 1}">${index + 1} 隻</option>`).join('')}</select></label><label class="field"><span>入住日期＊</span><input type="date" name="checkIn" value="${date}" required></label><label class="field"><span>退宿日期＊</span><input type="date" name="checkOut" value="${addDays(date, 1)}" min="${addDays(date, 1)}" required></label><label class="field"><span>飼主姓名</span><input name="owner" placeholder="聯絡人姓名"></label><label class="field"><span>聯絡電話</span><input name="ownerPhone" type="tel" placeholder="09xx-xxx-xxx"></label><label class="field full"><span>住宿備註</span><textarea name="notes" placeholder="飲食、用藥或房間注意事項"></textarea></label><div id="roomAvailability" class="availability-note full"></div><div class="modal-actions full"><button class="btn secondary" type="button" data-cancel-stay>取消</button><button class="btn" type="submit">確認安排入住</button></div></form>`;
  modal.hidden = false;
  const form = $('#roomStayForm');
  const refresh = () => checkStayAvailability(form);
  form.elements.checkIn.addEventListener('change', () => { form.elements.checkOut.min = addDays(form.elements.checkIn.value, 1); if (form.elements.checkOut.value <= form.elements.checkIn.value) form.elements.checkOut.value = addDays(form.elements.checkIn.value, 1); refresh(); });
  form.elements.checkOut.addEventListener('change', refresh);
  form.addEventListener('submit', saveRoomStay);
  $('[data-cancel-stay]').addEventListener('click', closeRoomModal);
  refresh();
}

function conflictingStay(roomId, checkIn, checkOut) {
  return activeHotelBookings().find(booking => booking.roomId === roomId && rangesOverlap(checkIn, checkOut, booking.checkIn, booking.checkOut));
}

function checkStayAvailability(form) {
  const conflict = conflictingStay(form.elements.roomId.value, form.elements.checkIn.value, form.elements.checkOut.value);
  const note = $('#roomAvailability');
  note.className = `availability-note full ${conflict ? 'conflict' : 'available'}`;
  note.innerHTML = conflict ? `× 日期衝突：${escapeHTML(conflict.pet)} 已預約 ${conflict.checkIn} 至 ${conflict.checkOut}。最早可從 ${addDays(conflict.checkOut, 1)} 入住。` : '✓ 這段期間可以安排入住';
  form.querySelector('[type="submit"]').disabled = Boolean(conflict);
  return !conflict;
}

function saveRoomStay(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!checkStayAvailability(form)) return toast('這間房在所選日期已被占用');
  const values = Object.fromEntries(new FormData(form));
  const room = HOTEL_ROOMS.find(item => item.id === values.roomId);
  data.bookings.unshift({ id: Date.now(), pet: values.pet.trim(), cats: Number(values.cats), roomId: room.id, roomType: room.type, room: room.label, checkIn: values.checkIn, checkOut: values.checkOut, nights: nightsBetween(values.checkIn, values.checkOut), total: 0, status: '已確認', owner: values.owner, ownerPhone: values.ownerPhone, notes: values.notes });
  save();
  closeRoomModal();
  toast(`${values.pet} 已安排入住 ${room.label}`);
  roomOverviewDashboard();
}

function openBookingDetails(id) {
  const booking = data.bookings.find(item => Number(item.id) === id);
  if (!booking) return;
  const modal = $('#roomModal');
  $('#roomModalBody').innerHTML = `<div class="modal-heading"><span class="room-dot ${HOTEL_ROOMS.find(room => room.id === booking.roomId)?.color || 'sage'}"></span><div><p class="eyebrow">ROOM DETAILS</p><h2 id="roomModalTitle">${escapeHTML(booking.pet)} · ${booking.roomId}</h2></div></div><div class="booking-detail-grid"><div><span>房間</span><strong>${escapeHTML(booking.room)}</strong></div><div><span>住宿貓數</span><strong>${booking.cats || 1} 隻</strong></div><div><span>入住</span><strong>${booking.checkIn}</strong></div><div><span>退宿</span><strong>${booking.checkOut}</strong></div><div><span>飼主</span><strong>${escapeHTML(booking.owner || '尚未填寫')}</strong></div><div><span>電話</span><strong>${escapeHTML(booking.ownerPhone || '尚未填寫')}</strong></div></div>${booking.notes ? `<p class="detail-note">${escapeHTML(booking.notes)}</p>` : ''}<p class="availability-note available">此房將於 ${addDays(booking.checkOut, 1)} 重新開放預約</p><div class="modal-actions"><button class="btn secondary" type="button" data-detail-close>關閉</button></div>`;
  modal.hidden = false;
  $('[data-detail-close]').addEventListener('click', closeRoomModal);
}

function closeRoomModal() {
  const modal = $('#roomModal');
  if (modal) modal.hidden = true;
}

function pendingBookings() {
  return data.bookings.filter(booking => booking.status === '待確認');
}

function reviewRoomTile(roomId, booking) {
  const room = HOTEL_ROOMS.find(item => item.id === roomId);
  const requestedType = roomTypeFromBooking(booking);
  if (room.type !== requestedType) return `<button class="review-room incompatible" disabled><span>${roomId}</span><strong>${room.typeName}</strong><small>非指定房型</small></button>`;
  const conflict = activeHotelBookings().find(item => item.roomId === roomId && rangesOverlap(booking.checkIn, booking.checkOut, item.checkIn, item.checkOut));
  if (conflict) return `<button class="review-room unavailable" disabled><span>${roomId}</span><strong>${escapeHTML(conflict.pet)}</strong><small>${conflict.checkOut} 退宿</small></button>`;
  return `<button class="review-room available ${selectedReviewRoom === roomId ? 'selected' : ''}" data-review-room="${roomId}"><span>${roomId}</span><strong>${selectedReviewRoom === roomId ? '✓ 已選擇' : '可安排'}</strong><small>${room.typeName}</small></button>`;
}

function reviewsView() {
  const pending = pendingBookings();
  if (!pending.some(booking => Number(booking.id) === Number(selectedReviewId))) {
    selectedReviewId = pending[0]?.id || null;
    selectedReviewRoom = pending[0]?.roomId || null;
  }
  const booking = pending.find(item => Number(item.id) === Number(selectedReviewId));
  setHeading('預約審核', 'RESERVATION REVIEW');
  app.innerHTML = `<div class="review-stats"><div><span>待處理</span><strong>${pending.length}</strong><small>筆預約申請</small></div><p>選擇預約後，依照住宿日期確認空房並指定實際房號。</p></div><div class="review-layout"><aside class="card review-queue"><div class="card-head"><div><h2>待確認預約</h2><p>依送出順序排列</p></div></div><div class="review-list">${pending.length ? pending.map(item => `<button class="review-request ${Number(item.id) === Number(selectedReviewId) ? 'active' : ''}" data-review-id="${item.id}"><span class="chip orange">待確認</span><strong>${escapeHTML(item.pet)}</strong><small>${item.checkIn} — ${item.checkOut}</small><em>${escapeHTML(item.room)} · ${item.cats || 1} 隻</em></button>`).join('') : '<div class="review-empty"><span>✓</span><strong>預約都處理完了</strong><small>新的申請會顯示在這裡</small></div>'}</div></aside><main>${booking ? reviewDetailHTML(booking) : `<section class="card review-welcome"><span>☾</span><h2>目前沒有待確認預約</h2><p>飼主送出住宿申請後，就能在這裡選房並確認。</p></section>`}</main></div>`;
  $$('[data-review-id]').forEach(button => button.addEventListener('click', () => { selectedReviewId = Number(button.dataset.reviewId); selectedReviewRoom = null; reviewsView(); }));
  $$('[data-review-room]').forEach(button => button.addEventListener('click', () => { selectedReviewRoom = button.dataset.reviewRoom; reviewsView(); }));
  $('[data-approve-review]')?.addEventListener('click', approveReview);
  $('[data-reject-review]')?.addEventListener('click', rejectReview);
}

function reviewDetailHTML(booking) {
  const roomType = roomTypeFromBooking(booking);
  const roomGroup = ROOM_INVENTORY.find(group => group.type === roomType);
  return `<section class="card review-detail"><div class="review-detail-head"><div><span class="chip orange">申請內容</span><h2>${escapeHTML(booking.pet)} 的住宿預約</h2><p>${booking.checkIn} 入住 · ${booking.checkOut} 退宿 · ${booking.nights || nightsBetween(booking.checkIn, booking.checkOut)} 晚</p></div><strong>${formatMoney(booking.total)}</strong></div><div class="review-info-grid"><div><span>申請房型</span><strong>${escapeHTML(booking.room)}</strong></div><div><span>住宿貓數</span><strong>${booking.cats || 1} 隻</strong></div><div><span>訂金 30%</span><strong>${formatMoney(Math.floor((Number(booking.total || 0) * 3 + 5) / 10))}</strong></div><div><span>聯絡人</span><strong>${escapeHTML(booking.owner || '由飼主帳號提供')}</strong></div></div><div class="review-map-head"><div><h3>選擇實際房號</h3><p>${roomGroup ? `僅顯示 ${roomGroup.name} 可用房間；紅色房間已有住宿。` : '此房型尚未設定實際房間，請先調整房型。'}</p></div>${selectedReviewRoom ? `<span class="selected-room-chip">已選 ${selectedReviewRoom}</span>` : '<span class="chip">尚未選房</span>'}</div><div class="review-blueprint-scroll">${roomBlueprintHTML(roomId => reviewRoomTile(roomId, booking))}</div><div class="review-map-legend"><span><i class="review-available-dot"></i>可安排</span><span><i class="review-busy-dot"></i>日期衝突</span><span><i class="review-muted-dot"></i>非指定房型</span></div><div class="review-actions"><button class="btn danger" type="button" data-reject-review>拒絕預約</button><button class="btn" type="button" data-approve-review ${selectedReviewRoom ? '' : 'disabled'}>確認預約並占用房間</button></div></section>`;
}

function approveReview() {
  const booking = data.bookings.find(item => Number(item.id) === Number(selectedReviewId));
  if (!booking || !selectedReviewRoom) return;
  const conflict = activeHotelBookings().find(item => item.roomId === selectedReviewRoom && rangesOverlap(booking.checkIn, booking.checkOut, item.checkIn, item.checkOut));
  if (conflict) return toast('這間房剛好已有預約，請重新選房');
  const room = HOTEL_ROOMS.find(item => item.id === selectedReviewRoom);
  booking.roomId = room.id;
  booking.roomType = room.type;
  booking.room = room.label;
  booking.status = '已確認';
  save();
  toast(`${booking.pet} 的預約已確認，安排 ${room.id}`);
  selectedReviewId = null;
  selectedReviewRoom = null;
  reviewsView();
}

function rejectReview() {
  const booking = data.bookings.find(item => Number(item.id) === Number(selectedReviewId));
  if (!booking) return;
  booking.status = '已拒絕';
  save();
  toast(`${booking.pet} 的預約已拒絕`);
  selectedReviewId = null;
  selectedReviewRoom = null;
  reviewsView();
}

function pricingView() {
  setHeading('房價試算', 'ROOM RATE CALCULATOR');
  const start = localDate();
  const end = addDays(start, 1);
  app.innerHTML = `<div class="pricing-intro"><div><span class="chip">即時計算</span><h2>快速確認住宿費用</h2><p>選擇日期、貓咪數量與房型，自動套用一般房價或長住優惠。</p></div><div class="pricing-formula"><small>計價方式</small><strong>每晚房價 × 住宿晚數</strong><span>退宿日不計住宿費</span></div></div>
  <form id="bookingForm" class="pricing-layout">
    <div><section class="card"><div class="card-head"><div><h2>住宿條件</h2><p>修改欄位後，右側金額會立即更新</p></div></div><div class="form-grid"><label class="field"><span>入住日期</span><input type="date" name="checkIn" value="${start}" required></label><label class="field"><span>退宿日期</span><input type="date" name="checkOut" value="${end}" min="${addDays(start, 1)}" required></label><label class="field full"><span>住宿貓咪數量</span><select name="cats">${[1,2,3,4,5,6,7].map(number => `<option value="${number}">${number} 隻</option>`).join('')}</select></label></div></section>
    <section class="card"><div class="card-head"><div><h2>選擇房型</h2><p>多貓價格適用於 2 隻以上，並受各房型容納上限限制</p></div></div><div class="room-list pricing-rooms">${ROOMS.map((room, index) => `<label class="room-option"><input type="radio" name="room" value="${room.key}" ${index === 0 ? 'checked' : ''}><span><strong>${room.name}</strong><small>最多 ${room.maxCats} 隻 · 單貓 ${formatMoney(room.single)}／晚 · 多貓 ${formatMoney(room.multi)}／晚</small></span><span class="price">${formatMoney(room.single)}</span></label>`).join('')}</div></section></div>
    <aside><section class="card pricing-result"><div class="card-head"><div><h2>費用明細</h2><p id="bookingDateText">1 晚 · 一般房價</p></div></div><div id="priceSummary" class="price-summary"></div><div class="deposit-note"><span>訂金</span><strong>總價的 30%</strong><small>剩餘尾款於入住時支付</small></div></section>
    <section class="card"><div class="card-head"><div><h2>長住優惠級距</h2><p>達到晚數後自動使用優惠房價</p></div></div><div class="tier-list"><span><b>6</b> 晚</span><span><b>13</b> 晚</span><span><b>30</b> 晚</span><span><b>90</b> 晚</span></div><p class="subtle" style="margin:14px 0 0">此頁僅供保母快速報價，不會建立預約或收取款項。</p></section></aside>
  </form>`;
  updateBookingPrice();
  $('#bookingForm').addEventListener('input', updateBookingPrice);
}

function bookingView() {
  setHeading('預約住宿', 'BOOK A COZY STAY');
  const start = addDays(localDate(), 1); const end = addDays(start, 1);
  app.innerHTML = `<form id="bookingForm" class="grid-2">
    <div><div class="card"><div class="card-head"><div><h2>住宿日期與貓咪</h2><p>退房日不計住宿費</p></div></div><div class="form-grid">
      <label class="field"><span>入住日期</span><input type="date" name="checkIn" value="${start}" min="${localDate()}" required></label>
      <label class="field"><span>退房日期</span><input type="date" name="checkOut" value="${end}" min="${addDays(start, 1)}" required></label>
      <label class="field"><span>入住貓咪</span><select name="pet">${data.pets.map(p => `<option>${p.name}</option>`).join('') || '<option>請先建立貓咪</option>'}</select></label>
      <label class="field"><span>貓咪數量</span><select name="cats">${[1,2,3,4,5,6,7].map(n => `<option value="${n}">${n} 隻</option>`).join('')}</select></label>
    </div></div>
    <div class="card"><div class="card-head"><div><h2>選擇房型</h2><p>客人只需選房型；實際房號會由旅宿確認房況後安排</p></div></div><div class="room-list">${ROOMS.map((r, i) => `<label class="room-option"><input type="radio" name="room" value="${r.key}" ${i === 1 ? 'checked' : ''}><span><strong>${r.name}</strong><small>最多 ${r.maxCats} 隻 · 單貓 ${formatMoney(r.single)} 起</small></span><span class="price">${formatMoney(r.single)}</span></label>`).join('')}</div></div></div>
    <div><div class="card" style="position:sticky;top:20px"><div class="card-head"><div><h2>費用試算</h2><p id="bookingDateText">1 晚 · 一般房價</p></div></div><div id="priceSummary" class="price-summary"></div><p class="subtle" style="margin:15px 0">送出後為預約申請，旅宿確認房況後才成立；本雛形不會進行真實付款。</p><button class="btn full" type="submit">送出預約申請</button></div></div>
  </form>`;
  updateBookingPrice();
  $('#bookingForm').addEventListener('input', updateBookingPrice);
  $('#bookingForm').addEventListener('submit', submitBooking);
}

function updateBookingPrice() {
  const form = $('#bookingForm'); if (!form) return;
  const f = new FormData(form); const ci = f.get('checkIn'); let co = f.get('checkOut');
  if (co <= ci) { co = addDays(ci, 1); form.elements.checkOut.value = co; }
  form.elements.checkOut.min = addDays(ci, 1);
  const nights = nightsBetween(ci, co); const cats = Number(f.get('cats')); let room = ROOMS.find(r => r.key === f.get('room')) || ROOMS[0];
  if (cats > room.maxCats) { room = ROOMS.find(r => r.maxCats >= cats) || ROOMS.at(-1); form.elements.room.value = room.key; toast(`已改選可容納 ${cats} 隻貓的房型`); }
  const tier = tierFor(nights); const nightly = tier ? DISCOUNTS[room.key][tier][cats >= 2 ? 1 : 0] : (cats >= 2 ? room.multi : room.single);
  const total = nightly * nights; const deposit = Math.floor((total * 3 + 5) / 10);
  $('#bookingDateText').textContent = `${nights} 晚 · ${tierLabel(tier)}`;
  $('#priceSummary').innerHTML = `<div class="price-line"><span>${room.name} × ${nights} 晚</span><strong>${formatMoney(total)}</strong></div><div class="price-line"><span>每晚房價</span><strong>${formatMoney(nightly)}</strong></div><div class="price-line"><span>訂金 30%</span><strong>${formatMoney(deposit)}</strong></div><div class="price-line"><span>入住時尾款</span><strong>${formatMoney(total - deposit)}</strong></div><div class="price-line total"><span>總計</span><strong>${formatMoney(total)}</strong></div>`;
  form.dataset.total = total; form.dataset.nights = nights; form.dataset.roomName = room.name;
}

function submitBooking(event) {
  event.preventDefault(); const f = new FormData(event.currentTarget);
  if (!data.pets.length) return toast('請先建立至少一隻貓咪資料');
  data.bookings.unshift({ id: Date.now(), pet: f.get('pet'), room: event.currentTarget.dataset.roomName, checkIn: f.get('checkIn'), checkOut: f.get('checkOut'), nights: Number(event.currentTarget.dataset.nights), total: Number(event.currentTarget.dataset.total), status: '待確認' });
  save(); toast('預約申請已送出，等待旅宿確認'); currentView = 'dashboard'; location.hash = currentView; render();
}

function petsView() {
  setHeading(data.role === 'customer' ? '我的貓咪' : '住客資料', 'CAT PROFILE & EMERGENCY INFO');
  app.innerHTML = `<div class="grid-2"><div><div class="card"><div class="card-head"><div><h2>貓咪名片</h2><p>住宿與照護會以這份資料為準</p></div>${data.role === 'customer' ? '<span class="chip">可編輯</span>' : '<span class="chip">飼主提供</span>'}</div><div id="petList">${data.pets.map(p => `<button class="cat-card" data-pet-id="${p.id}" style="width:100%;text-align:left;margin-bottom:10px;cursor:pointer"><div class="cat-face">🐱</div><div><h3>${p.name}</h3><p>${p.breed} · ${p.gender} · ${p.weight} kg</p></div></button>`).join('') || '<div class="empty"><b>還沒有貓咪資料</b>從右側表單建立第一份資料</div>'}</div></div></div><div class="card"><div class="card-head"><div><h2>${data.pets.length ? '編輯基本資料' : '新增貓咪'}</h2><p>＊為住宿必要欄位</p></div></div><form id="petForm" class="form-grid"></form></div></div>`;
  renderPetForm(data.pets[0]);
  $$('[data-pet-id]').forEach(btn => btn.addEventListener('click', () => renderPetForm(data.pets.find(p => p.id === btn.dataset.petId))));
}

function renderPetForm(p = {}) {
  const readOnly = data.role === 'caregiver' ? 'readonly' : '';
  $('#petForm').innerHTML = `<input type="hidden" name="id" value="${p.id || ''}">
    <label class="field"><span>貓咪名字＊</span><input name="name" value="${p.name || ''}" required ${readOnly}></label><label class="field"><span>品種＊</span><input name="breed" value="${p.breed || ''}" required ${readOnly}></label>
    <label class="field"><span>性別</span><select name="gender" ${data.role === 'caregiver' ? 'disabled' : ''}><option ${p.gender === '女生' ? 'selected' : ''}>女生</option><option ${p.gender === '男生' ? 'selected' : ''}>男生</option></select></label><label class="field"><span>生日</span><input type="date" name="birthday" value="${p.birthday || ''}" ${readOnly}></label>
    <label class="field"><span>體重（kg）</span><input type="number" step="0.1" name="weight" value="${p.weight || ''}" ${readOnly}></label><label class="field"><span>是否結紮</span><select name="neutered" ${data.role === 'caregiver' ? 'disabled' : ''}><option ${p.neutered === '是' ? 'selected' : ''}>是</option><option ${p.neutered === '否' ? 'selected' : ''}>否</option></select></label>
    <label class="field full"><span>飲食方式與份量＊</span><textarea name="food" required ${readOnly}>${p.food || ''}</textarea></label><label class="field full"><span>藥物／保健品</span><textarea name="medicine" ${readOnly}>${p.medicine || ''}</textarea></label><label class="field full"><span>個性、禁忌與注意事項</span><textarea name="notes" ${readOnly}>${p.notes || ''}</textarea></label>
    <label class="field"><span>緊急聯絡人＊</span><input name="contact" value="${p.contact || ''}" required ${readOnly}></label><label class="field"><span>聯絡電話＊</span><input type="tel" name="contactPhone" value="${p.contactPhone || ''}" required ${readOnly}></label><label class="field full"><span>常去動物醫院／電話</span><input name="vet" value="${p.vet || ''}" ${readOnly}></label>
    ${data.role === 'customer' ? '<div class="field full"><button class="btn" type="submit">儲存貓咪資料</button></div>' : ''}`;
  if (data.role === 'customer') $('#petForm').addEventListener('submit', savePet);
}

function savePet(event) {
  event.preventDefault(); const obj = Object.fromEntries(new FormData(event.currentTarget)); obj.id ||= `pet-${Date.now()}`;
  const i = data.pets.findIndex(p => p.id === obj.id); i >= 0 ? data.pets[i] = obj : data.pets.push(obj); save(); toast('貓咪資料已儲存'); petsView();
}

function careStayDates() {
  const petName = data.pets[0]?.name || 'Momo';
  const booking = activeHotelBookings().find(item => item.pet === petName && localDate() >= item.checkIn && localDate() <= item.checkOut) || activeHotelBookings().find(item => item.pet === petName);
  const dates = [];
  if (booking) {
    const end = booking.checkOut < localDate() ? booking.checkOut : localDate();
    for (let date = booking.checkIn; date <= end; date = addDays(date, 1)) dates.push(date);
  }
  data.careLogs.forEach(log => { if (!dates.includes(log.date)) dates.push(log.date); });
  return dates.sort((a, b) => b.localeCompare(a));
}

function careDateCardsHTML() {
  const dates = careStayDates();
  return dates.map(date => {
    const count = data.careLogs.filter(log => log.date === date).length;
    const day = new Date(`${date}T12:00:00`);
    const weekday = ['週日','週一','週二','週三','週四','週五','週六'][day.getDay()];
    return `<button class="care-date-card ${selectedCareDate === date ? 'active' : ''}" data-care-date="${date}"><span>${weekday}</span><strong>${date.slice(5).replace('-', '/')}</strong><small>${count ? `${count} 筆紀錄` : '尚無紀錄'}</small></button>`;
  }).join('') || '<div class="empty"><b>尚無住宿日期</b>確認預約後會顯示每日小卡</div>';
}

function careView() {
  const caregiver = data.role === 'caregiver';
  const dates = careStayDates();
  if (!dates.includes(selectedCareDate)) selectedCareDate = dates[0] || localDate();
  const dayLogs = data.careLogs.filter(log => log.date === selectedCareDate);
  setHeading(caregiver ? '照護紀錄' : '照護日誌', caregiver ? 'CARE ROUTINE LOG' : 'MOMO’S DAILY JOURNAL');
  app.innerHTML = `<div class="care-layout"><main>${caregiver ? careFormHTML() : ''}<div class="card"><div class="card-head"><div><h2>${selectedCareDate} 的照護紀錄</h2><p>乾乾、罐罐、便便與尿尿分開記錄</p></div><span class="chip">${dayLogs.length} 筆</span></div><div id="careList">${dayLogs.length ? dayLogs.map(logHTML).join('') : '<div class="empty"><b>這天還沒有照護紀錄</b>保母送出後會顯示在這裡</div>'}</div></div></main><aside><div class="card care-days-card"><div class="card-head"><div><h2>住宿日期</h2><p>點選小卡查看先前紀錄</p></div></div><div class="care-date-list">${careDateCardsHTML()}</div></div><div class="card"><div class="card-head"><div><h2>紀錄內容</h2><p>每天早、中、晚完整追蹤</p></div></div><div class="status-row"><div class="status-box"><span>◉</span><small>乾乾／罐罐</small></div><div class="status-box"><span>♢</span><small>便便／尿尿</small></div><div class="status-box"><span>♡</span><small>精神狀況</small></div></div></div>${!caregiver ? '<div class="card"><button class="btn full" data-view="messages">聯絡保母 An</button></div>' : ''}</aside></div>`;
  if (caregiver) $('#careForm').addEventListener('submit', saveCareLog);
  $$('[data-care-date]').forEach(button => button.addEventListener('click', () => { selectedCareDate = button.dataset.careDate; careView(); }));
}

function careFormHTML() {
  const appetiteOptions = ['全部吃完','吃了約 8 成','吃了約一半','吃少量','未進食','未提供'];
  return `<form id="careForm" class="card"><div class="card-head"><div><h2>照護紀錄</h2><p>完成巡房後再送出給飼主</p></div><span class="chip orange">Momo · ${activeHotelBookings().find(item => item.pet === 'Momo')?.roomId || '待安排'}</span></div><div class="form-grid">
    <label class="field"><span>日期</span><input type="date" name="date" value="${localDate()}" required></label><label class="field"><span>時段</span><select name="period"><option>早上</option><option>中午</option><option>晚上</option></select></label>
    <label class="field full"><span>精神狀況</span><select name="mood"><option>活潑、主動互動</option><option>放鬆、安定</option><option>較安靜</option><option>緊張、躲藏</option><option>需特別留意</option></select></label>
    <div class="field full care-section-label"><span>食慾狀況</span><small>乾乾與罐罐分開記錄</small></div><label class="field"><span>🥣 乾乾</span><select name="dryFood">${appetiteOptions.map(option => `<option>${option}</option>`).join('')}</select></label><label class="field"><span>🥫 罐罐</span><select name="wetFood">${appetiteOptions.map(option => `<option>${option}</option>`).join('')}</select></label>
    <div class="field full care-section-label"><span>上廁所情況</span><small>若有異常請在備註補充顏色、次數與狀況</small></div><label class="field"><span>💩 便便</span><select name="stool"><option>無便便</option><option>正常便</option><option>偏硬</option><option>軟便</option><option>拉肚子</option><option>血便</option><option>黑便</option><option>其他（請寫備註）</option></select></label><label class="field"><span>💧 尿尿</span><select name="urine"><option>無尿尿</option><option>1 次・正常</option><option>2 次・正常</option><option>3 次以上</option><option>尿量偏少</option><option>頻尿</option><option>血尿</option><option>其他（請寫備註）</option></select></label>
    <div class="field full"><span>已完成項目</span><div class="check-grid">${[['💧','換水'],['♢','清理貓砂'],['＋','餵藥'],['◌','點藥'],['◉','保健品'],['⌁','梳毛']].map(([icon,task]) => `<label class="check-card"><input type="checkbox" name="tasks" value="${task}"><b>${icon}</b>${task}</label>`).join('')}</div></div>
    <label class="field full"><span>照護備註與注意事項</span><textarea name="note" placeholder="描述今天觀察到的狀況，讓飼主安心…" required></textarea></label><div class="field full"><button class="btn" type="submit">✓ 儲存並通知飼主</button></div>
  </div></form>`;
}

function logHTML(log) {
  const dryFood = log.dryFood || log.appetite || '未記錄';
  const wetFood = log.wetFood || '未分開記錄';
  const stool = log.stool || log.toilet || '未記錄';
  const urine = log.urine || (log.toilet ? '請見舊紀錄' : '未記錄');
  const abnormal = ['拉肚子','血便','黑便','血尿'].some(value => stool.includes(value) || urine.includes(value));
  return `<article class="care-record ${abnormal ? 'care-alert' : ''}"><div class="care-record-head"><div><h3>${log.period}</h3><div class="mini-tags"><span class="chip">精神：${log.mood}</span>${(log.tasks || []).map(task => `<span class="chip orange">${task}</span>`).join('')}</div></div><small class="subtle">${log.author}</small></div><div class="care-detail-grid"><div><span>乾乾</span><strong>${dryFood}</strong></div><div><span>罐罐</span><strong>${wetFood}</strong></div><div class="${abnormal ? 'abnormal' : ''}"><span>便便</span><strong>${stool}</strong></div><div><span>尿尿</span><strong>${urine}</strong></div></div><p>${log.note}</p></article>`;
}

function saveCareLog(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const date = form.get('date');
  data.careLogs.unshift({ id: Date.now(), date, period: form.get('period'), dryFood: form.get('dryFood'), wetFood: form.get('wetFood'), stool: form.get('stool'), urine: form.get('urine'), mood: form.get('mood'), tasks: form.getAll('tasks'), note: form.get('note'), author: '保母 An' });
  selectedCareDate = date;
  save();
  toast('照護紀錄已送出，飼主會收到通知');
  careView();
}

function messagesView() {
  setHeading(data.role === 'customer' ? '與保母聯絡' : '與飼主聯絡', 'MESSAGES & MEDIA');
  const other = data.role === 'customer' ? '保母 An' : '林小夏（Momo 飼主）';
  app.innerHTML = `<div class="card chat-shell"><aside class="chat-list"><div class="card-head"><div><h2>對話</h2><p>住宿中的聯絡紀錄</p></div></div><div class="chat-person"><div class="tiny-avatar">${data.role === 'customer' ? '安' : '林'}</div><div><strong>${other}</strong><p class="subtle" style="margin:3px 0 0">Momo · 住宿中</p></div></div></aside><section class="chat-main"><header class="chat-head"><div class="tiny-avatar">${data.role === 'customer' ? '安' : '林'}</div><div><strong>${other}</strong><small class="subtle" style="display:block">● 可接收訊息</small></div></header><div id="messages" class="messages">${data.messages.map(messageHTML).join('')}</div><form id="chatForm" class="chat-compose"><label class="file-button" title="傳送照片或影片">＋<input id="mediaInput" type="file" accept="image/*,video/*"></label><input name="message" type="text" placeholder="輸入訊息…" autocomplete="off"><button class="btn" type="submit">傳送</button></form></section></div>`;
  $('#chatForm').addEventListener('submit', sendText);
  $('#mediaInput').addEventListener('change', sendMedia);
  const box = $('#messages'); box.scrollTop = box.scrollHeight;
}

function messageHTML(m) {
  const media = m.type === 'image' ? `<img class="media-preview" src="${m.content}" alt="對話照片">` : m.type === 'video' ? `<video class="media-preview" src="${m.content}" controls></video>` : '';
  return `<div class="bubble ${m.mine ? 'mine' : ''}">${media}${m.type === 'text' ? escapeHTML(m.content) : (m.caption || '已傳送附件')}<small>${m.time}</small></div>`;
}
function escapeHTML(s) { return String(s).replace(/[&<>'"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' })[c]); }
function nowTime() { return new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }); }

function sendText(event) {
  event.preventDefault(); const input = event.currentTarget.elements.message; const text = input.value.trim(); if (!text) return;
  data.messages.push({ id: Date.now(), mine: true, type: 'text', content: text, time: nowTime() }); save(); input.value = ''; messagesView();
}

function sendMedia(event) {
  const file = event.target.files[0]; if (!file) return;
  if (file.size > 8 * 1024 * 1024) return toast('雛形附件上限為 8 MB');
  const reader = new FileReader(); reader.onload = () => { data.messages.push({ id: Date.now(), mine: true, type: file.type.startsWith('video') ? 'video' : 'image', content: reader.result, caption: file.name, time: nowTime() }); save(); messagesView(); toast('附件已加入對話'); }; reader.readAsDataURL(file);
}

function render() {
  if (!NAVS[data.role].some(n => n[0] === currentView)) currentView = 'dashboard';
  renderNav();
  const views = { dashboard: () => data.role === 'customer' ? customerDashboard() : roomOverviewDashboard(), booking: bookingView, reviews: reviewsView, pricing: pricingView, pets: petsView, care: careView, messages: messagesView };
  (views[currentView] || views.dashboard)();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('click', event => {
  const target = event.target.closest('[data-view]'); if (!target) return;
  currentView = target.dataset.view; location.hash = currentView; render();
});
$('#roleSelect').addEventListener('change', event => { data.role = event.target.value; currentView = 'dashboard'; location.hash = currentView; save(); render(); toast(`已切換為${data.role === 'customer' ? '飼主' : '保母'}工作模式`); });
$('#notifyBtn').addEventListener('click', () => toast('Momo 的早間照護紀錄已更新'));
window.addEventListener('hashchange', () => { currentView = location.hash.slice(1) || 'dashboard'; render(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
render();
