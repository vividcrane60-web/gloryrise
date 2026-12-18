var SB_URL = 'https://' + 'ojjheoassmvfnbrgxomh.supabase.co';
var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9qamhlb2Fzc212Zm5icmd4b21oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MjgzOTksImV4cCI6MjExMzEwNDM5OX0.PLIZzWGmPCqZZaSAW9FIkGUyp40e4rGJZKyXig0ZTtg';
var AMP = String.fromCharCode(38);

var allVideos = new Array();
var allLikes = new Array();
var allDislikes = new Array();
var allSubs = new Array();
var allLater = new Array();
var allPlaylists = new Array();

var currentSection = 'home';
var filterAuthor = null;
var activePlaylistId = null;
var chSubTab = 'videos';
var chipFilter = '';
var currentWatchId = null;
var editTargetId = null;
var plTargetVideoId = null;
var shortIndex = 0;
var viewedSession = new Set();
var busyButtons = new Set();

function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}

function openModal(id) { document.getElementById(id).style.display = 'block'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }

function getAuth() {
  try { return JSON.parse(localStorage.getItem('gr_user')); } catch(e) { return null; }
}

function getChannelMeta(nick) {
  try {
    var allMeta = JSON.parse(localStorage.getItem('gr_ch_meta') || '{}');
    return allMeta[nick] || { bio: 'Официальный канал игрока сервера GloryRise.', color: 'linear-gradient(120deg, #9f1239, #e11d48, #d97706)' };
  } catch(e) {
    return { bio: 'Игрок сервера GloryRise.', color: 'linear-gradient(120deg, #9f1239, #e11d48, #d97706)' };
  }
}

function saveChannelMeta(nick, bio, color) {
  var allMeta = {};
  try { allMeta = JSON.parse(localStorage.getItem('gr_ch_meta') || '{}'); } catch(e) {}
  allMeta[nick] = { bio: bio, color: color };
  localStorage.setItem('gr_ch_meta', JSON.stringify(allMeta));
}

function buildShell() {
  document.body.innerHTML = '';

  var hdr = el('header', 'yt-header');
  var top = el('div', 'yt-top');

  var logo = el('a', 'yt-logo');
  logo.onclick = function(){ setSection('home'); };
  var badge = el('span', 'yt-play-badge'); badge.appendChild(el('span', 'yt-play-tri')); logo.appendChild(badge);
  logo.appendChild(document.createTextNode(' 🎄 Glory'));
  logo.appendChild(el('span', null, 'Tube'));
  top.appendChild(logo);

  var sWrap = el('div', 'yt-search-wrap');
  var sInp = el('input', 'yt-search-inp');
  sInp.id = 'search-inp'; sInp.type = 'text'; sInp.placeholder = 'Поиск видео, каналов или режимов...';
  sInp.oninput = function(){ renderGrid(); };
  var sBtn = el('button', 'yt-search-btn', '🔍');
  sBtn.onclick = function(){ renderGrid(); };
  sWrap.appendChild(sInp); sWrap.appendChild(sBtn);
  top.appendChild(sWrap);

  var rightBar = el('div');
  rightBar.style.display = 'flex'; rightBar.style.alignItems = 'center'; rightBar.style.gap = '10px'; rightBar.style.flexWrap = 'wrap';

  var bell = el('button', 'bell-btn', '🔔');
  bell.onclick = toggleNotif;
  var dot = el('span', 'bell-dot', '0'); dot.id = 'bell-dot';
  bell.appendChild(dot);
  rightBar.appendChild(bell);

  var uStat = el('span', null, 'Гость');
  uStat.id = 'user-status'; uStat.style.fontSize = '13px'; uStat.style.color = 'var(--muted)';
  rightBar.appendChild(uStat);

  var upBtn = el('button', 'btn', '+ Создать');
  upBtn.id = 'upload-open-btn'; upBtn.style.display = 'none'; upBtn.style.padding = '9px 15px';
  upBtn.onclick = function(){ openModal('upload-modal'); };
  rightBar.appendChild(upBtn);

  var authBtn = el('button', 'btn btn-out', 'Войти');
  authBtn.id = 'auth-open-btn'; authBtn.style.padding = '9px 15px';
  authBtn.onclick = function(){ openModal('auth-modal'); };
  rightBar.appendChild(authBtn);

  var outBtn = el('button', 'btn btn-out', 'Выйти');
  outBtn.id = 'logout-btn'; outBtn.style.display = 'none'; outBtn.style.padding = '9px 13px';
  outBtn.onclick = logout;
  rightBar.appendChild(outBtn);

  top.appendChild(rightBar);
  hdr.appendChild(top);

  var nDrop = el('div', 'notif-drop'); nDrop.id = 'notif-drop';
  hdr.appendChild(nDrop);

  var gar = el('div', 'garland');
  for (var i = 0; i < 16; i++) gar.appendChild(el('span', 'bulb'));
  hdr.appendChild(gar);
  document.body.appendChild(hdr);

  var layout = el('div', 'yt-layout');
  var side = el('aside', 'yt-sidebar');

  function addNav(id, label, sec) {
    var b = el('button', 'sb-item' + (sec === 'home' ? ' active' : ''), label);
    b.id = id;
    b.onclick = function(){ setSection(sec); };
    side.appendChild(b);
  }
  addNav('nav-home', '🏠 Главная', 'home');
  addNav('nav-shorts', '⚡ Shorts', 'shorts');
  addNav('nav-subsfeed', '📺 Подписки', 'subsfeed');
  addNav('nav-popular', '🔥 В тренде', 'popular');
  side.appendChild(el('div', 'sb-div'));
  side.appendChild(el('div', 'sb-title', 'Вы >'));
  addNav('nav-my', '👤 Мой канал', 'my');
  addNav('nav-studio', '📊 Творческая студия', 'studio');
  addNav('nav-hist', '🕒 История', 'hist');
  addNav('nav-later', '⏰ Смотреть позже', 'later');
  addNav('nav-liked', '❤️ Понравившиеся', 'liked');
  addNav('nav-playlists', '📂 Мои плейлисты', 'playlists');
  side.appendChild(el('div', 'sb-div'));
  side.appendChild(el('div', 'sb-title', 'Мои подписки'));
  var subBox = el('div', null, 'Нет подписок');
  subBox.id = 'subs-sidebar'; subBox.style.fontSize = '13px'; subBox.style.color = 'var(--muted)'; subBox.style.padding = '4px 14px';
  side.appendChild(subBox);
  side.appendChild(el('div', 'sb-div'));
  side.appendChild(el('div', 'sb-title', 'Сервер GloryRise'));

  function addLink(href, label) {
    var a = el('a', 'sb-item', label);
    a.href = href;
    side.appendChild(a);
  }
  addLink('index.html', '🏰 Портал сервера');
  addLink('donate.html', '💎 Донат-магазин');
  addLink('connect.html?mode=GloryTube', '🎮 IP: anotherworld...');
  layout.appendChild(side);

  var main = el('main', 'yt-content');

  var chips = el('div', 'chips-row'); chips.id = 'chips-bar';
  var chipData = new Array(
    new Array('', 'Все'),
    new Array('Зомби против людей', 'Зомби против людей'),
    new Array('Битва замков', 'Битва замков'),
    new Array('FFA', 'FFA Арена'),
    new Array('Ивенты', 'Ивенты GloryRise')
  );
  chipData.forEach(function(pair, idx){
    var c = el('button', 'chip' + (idx === 0 ? ' active' : ''), pair[1]);
    c.onclick = function(){ setChip(pair[0], c); };
    chips.appendChild(c);
  });
  main.appendChild(chips);

  var dynamicTop = el('div'); dynamicTop.id = 'dynamic-top';
  main.appendChild(dynamicTop);

  // Shorts Player
  var shWrap = el('div', 'shorts-player-wrap'); shWrap.id = 'shorts-wrap';
  var shFrame = el('div', 'shorts-frame');
  var shVid = el('video'); shVid.id = 'sh-player'; shVid.controls = true; shVid.playsInline = true; shVid.loop = true;
var shOv = el('div', 'shorts-overlay');
var shAuth = el('div', null, '@Автор'); shAuth.id = 'sh-author'; shAuth.style.fontWeight = '800'; shAuth.style.color = '#fbbf24'; shAuth.style.cursor = 'pointer';
var shTit = el('div', null, 'Shorts'); shTit.id = 'sh-title'; shTit.style.fontSize = '14px'; shTit.style.margin = '4px 0 10px';
var shActs = el('div'); shActs.id = 'sh-actions'; shActs.style.display = 'flex'; shActs.style.gap = '8px'; shActs.style.flexWrap = 'wrap';
shOv.appendChild(shAuth); shOv.appendChild(shTit); shOv.appendChild(shActs);
var shDrawer = el('div', 'shorts-drawer'); shDrawer.id = 'sh-drawer';
var shDHead = el('div', 'shorts-drawer-head');
var shDTit = el('span', null, '💬 Комментарии к Short'); shDTit.id = 'sh-drawer-title';
var shDClose = el('button', 'act-btn', '✕'); shDClose.style.padding = '3px 9px';
shDClose.onclick = function(){ shDrawer.style.display = 'none'; };
shDHead.appendChild(shDTit); shDHead.appendChild(shDClose);

var shDList = el('div', 'shorts-drawer-list'); shDList.id = 'sh-drawer-list';
var shDForm = el('div', 'shorts-drawer-form');
var shDInp = el('input', 'inp'); shDInp.id = 'sh-drawer-inp'; shDInp.type = 'text'; shDInp.style.margin = '0'; shDInp.placeholder = 'Комментарий к Short...';
var shDSend = el('button', 'btn', '➤'); shDSend.id = 'sh-drawer-send'; shDSend.style.padding = '8px 14px';
shDForm.appendChild(shDInp); shDForm.appendChild(shDSend);

shDrawer.appendChild(shDHead); shDrawer.appendChild(shDList); shDrawer.appendChild(shDForm);
shFrame.appendChild(shVid); shFrame.appendChild(shOv); shFrame.appendChild(shDrawer);
shWrap.appendChild(shFrame);
var shNav = el('div'); shNav.style.display = 'flex'; shNav.style.justifyContent = 'center'; shNav.style.gap = '14px'; shNav.style.marginTop = '14px';
var prevB = el('button', 'btn btn-out', '⬆️ Предыдущий'); prevB.onclick = function(){ stepShort(-1); };
var nextB = el('button', 'btn', '⬇️ Следующий'); nextB.onclick = function(){ stepShort(1); };
shNav.appendChild(prevB); shNav.appendChild(nextB);
shWrap.appendChild(shNav);
main.appendChild(shWrap);
// Watch Page
var wWrap = el('div', 'watch-wrap'); wWrap.id = 'watch-wrap';
var wLeft = el('div');
var backB = el('button', 'btn btn-out', '← Назад к ленте'); backB.style.marginBottom = '12px'; backB.style.padding = '7px 14px';
backB.onclick = closeWatch;
wLeft.appendChild(backB);
var wVid = el('video', 'watch-player'); wVid.id = 'w-player'; wVid.controls = true; wVid.playsInline = true;
wLeft.appendChild(wVid);
var wTit = el('h2', 'watch-title', 'Видео'); wTit.id = 'w-title';
wLeft.appendChild(wTit);
var wBar = el('div', 'watch-bar');
var wChannel = el('div'); wChannel.style.display = 'flex'; wChannel.style.alignItems = 'center'; wChannel.style.gap = '12px';
var wAva = el('div', 'yt-ava', 'G'); wAva.id = 'w-ava';
var wMetaWrap = el('div');
var wAuth = el('div', null, '@Автор'); wAuth.id = 'w-author'; wAuth.style.fontWeight = '800'; wAuth.style.color = '#fbbf24'; wAuth.style.cursor = 'pointer';
var wMeta = el('div', null, '0 просм.'); wMeta.id = 'w-meta'; wMeta.style.fontSize = '12px'; wMeta.style.color = 'var(--muted)';
wMetaWrap.appendChild(wAuth); wMetaWrap.appendChild(wMeta);
var wSubSlot = el('div'); wSubSlot.id = 'w-sub-slot';
wChannel.appendChild(wAva); wChannel.appendChild(wMetaWrap); wChannel.appendChild(wSubSlot);
var wBtns = el('div'); wBtns.id = 'w-buttons'; wBtns.style.display = 'flex'; wBtns.style.gap = '8px'; wBtns.style.flexWrap = 'wrap';
wBar.appendChild(wChannel); wBar.appendChild(wBtns);
wLeft.appendChild(wBar);
var wDesc = el('div', 'desc-box', 'Описание отсутствует.'); wDesc.id = 'w-desc';
wLeft.appendChild(wDesc);
var cCard = el('div', 'card'); cCard.style.padding = '18px';
var cH4 = el('h4', null, '💬 Комментарии (');
cH4.style.marginBottom = '10px';
var cCnt = el('span', null, '0'); cCnt.id = 'w-comm-count';
cH4.appendChild(cCnt); cH4.appendChild(document.createTextNode(')'));
cCard.appendChild(cH4);
var cRow = el('div'); cRow.style.display = 'flex'; cRow.style.gap = '8px'; cRow.style.marginBottom = '14px';
var cInp = el('input', 'inp'); cInp.id = 'w-comm-inp'; cInp.type = 'text'; cInp.style.margin = '0'; cInp.placeholder = 'Оставьте комментарий...';
var cSend = el('button', 'btn', 'Отправить'); cSend.id = 'w-comm-send';
cRow.appendChild(cInp); cRow.appendChild(cSend);
cCard.appendChild(cRow);
var cList = el('div'); cList.id = 'w-comm-list';
cCard.appendChild(cList);
wLeft.appendChild(cCard);
var wRight = el('div');
var rH4 = el('h4', null, '🎬 Следующие видео'); rH4.style.marginBottom = '12px'; rH4.style.color = '#fbbf24';
var rList = el('div'); rList.id = 'rec-list';
wRight.appendChild(rH4); wRight.appendChild(rList);
wWrap.appendChild(wLeft); wWrap.appendChild(wRight);
main.appendChild(wWrap);
var mainArea = el('div'); mainArea.id = 'main-area';
main.appendChild(mainArea);
layout.appendChild(main);
document.body.appendChild(layout);
buildModals();
}
function buildModals() {
var m1 = el('div', 'modal'); m1.id = 'auth-modal';
var b1 = el('div', 'modal-box');
b1.appendChild(el('h3', null, 'Аккаунт GloryTube'));
var p1 = el('p', null, 'Создай канал, подписывайся на игроков и выкладывай ролики!');
p1.style.fontSize = '13px'; p1.style.color = 'var(--muted)'; p1.style.margin = '6px 0 12px';
b1.appendChild(p1);
b1.appendChild(el('label', null, 'Никнейм в игре:'));
var iNick = el('input', 'inp'); iNick.id = 'reg-nick'; iNick.type = 'text'; iNick.placeholder = 'Например: RAZZY';
b1.appendChild(iNick);
b1.appendChild(el('label', null, 'Пароль (минимум 6 символов):'));
var iPass = el('input', 'inp'); iPass.id = 'reg-pass'; iPass.type = 'password'; iPass.placeholder = '••••••';
b1.appendChild(iPass);
var row1 = el('div'); row1.style.display = 'flex'; row1.style.gap = '10px';
var regB = el('button', 'btn', 'Регистрация'); regB.style.flex = '1'; regB.onclick = signUp;
var logB = el('button', 'btn btn-out', 'Войти'); logB.style.flex = '1'; logB.onclick = signIn;
row1.appendChild(regB); row1.appendChild(logB);
b1.appendChild(row1);
var cl1 = el('button', 'btn btn-out', 'Закрыть'); cl1.style.width = '100%'; cl1.style.marginTop = '10px'; cl1.onclick = function(){ closeModal('auth-modal'); };
b1.appendChild(cl1);
m1.appendChild(b1); document.body.appendChild(m1);
var m2 = el('div', 'modal'); m2.id = 'upload-modal';
var b2 = el('div', 'modal-box');
b2.appendChild(el('h3', null, 'Загрузить на GloryTube'));
b2.appendChild(el('label', null, 'Название видео:'));
var vTit = el('input', 'inp'); vTit.id = 'vid-title'; vTit.type = 'text'; vTit.placeholder = 'Затащил 1 в 4 на Битве Замков!';
b2.appendChild(vTit);
b2.appendChild(el('label', null, 'Описание видео:'));
var vDesc = el('textarea', 'inp'); vDesc.id = 'vid-desc'; vDesc.rows = 3; vDesc.placeholder = 'Расскажи о моменте...';
b2.appendChild(vDesc);
b2.appendChild(el('label', null, 'Категория / Режим:'));
var vCat = el('select', 'inp'); vCat.id = 'vid-cat';
new Array('Зомби против людей', 'Битва замков', 'FFA', 'Ивенты', 'Общее').forEach(function(opt){
var o = el('option', null, opt); o.value = opt; vCat.appendChild(o);
});
b2.appendChild(vCat);
var chkLbl = el('label'); chkLbl.style.display = 'flex'; chkLbl.style.alignItems = 'center'; chkLbl.style.gap = '8px'; chkLbl.style.fontSize = '13px'; chkLbl.style.marginBottom = '12px'; chkLbl.style.cursor = 'pointer';
var chk = el('input'); chk.id = 'vid-is-short'; chk.type = 'checkbox';
chkLbl.appendChild(chk); chkLbl.appendChild(document.createTextNode('⚡ Выложить как вертикальный Short'));
b2.appendChild(chkLbl);
b2.appendChild(el('label', null, 'Файл видео (.mp4 / .webm, до 50 МБ):'));
var vFile = el('input', 'inp'); vFile.id = 'vid-file'; vFile.type = 'file'; vFile.accept = 'video/mp4,video/webm';
b2.appendChild(vFile);
var pubB = el('button', 'btn', 'Опубликовать'); pubB.id = 'pub-btn'; pubB.style.width = '100%'; pubB.onclick = uploadVideo;
b2.appendChild(pubB);
var cl2 = el('button', 'btn btn-out', 'Отмена'); cl2.style.width = '100%'; cl2.style.marginTop = '10px'; cl2.onclick = function(){ closeModal('upload-modal'); };
b2.appendChild(cl2);
m2.appendChild(b2); document.body.appendChild(m2);
var m3 = el('div', 'modal'); m3.id = 'edit-modal';
var b3 = el('div', 'modal-box');
b3.appendChild(el('h3', null, 'Редактировать видео'));
b3.appendChild(el('label', null, 'Новое название:'));
var eTit = el('input', 'inp'); eTit.id = 'edit-title'; eTit.type = 'text';
b3.appendChild(eTit);
b3.appendChild(el('label', null, 'Новое описание:'));
var eDesc = el('textarea', 'inp'); eDesc.id = 'edit-desc'; eDesc.rows = 3;
b3.appendChild(eDesc);
var svB = el('button', 'btn', 'Сохранить изменения'); svB.style.width = '100%'; svB.onclick = saveEditVideo;
b3.appendChild(svB);
var cl3 = el('button', 'btn btn-out', 'Отмена'); cl3.style.width = '100%'; cl3.style.marginTop = '10px'; cl3.onclick = function(){ closeModal('edit-modal'); };
b3.appendChild(cl3);
m3.appendChild(b3); document.body.appendChild(m3);
var m4 = el('div', 'modal'); m4.id = 'pl-modal';
var b4 = el('div', 'modal-box');
b4.appendChild(el('h3', null, 'Добавить в плейлист'));
var plList = el('div'); plList.id = 'pl-select-list'; plList.style.margin = '12px 0';
b4.appendChild(plList);
var plInp = el('input', 'inp'); plInp.id = 'new-pl-name'; plInp.type = 'text'; plInp.placeholder = 'Название нового плейлиста...';
b4.appendChild(plInp);
var plAdd = el('button', 'btn', '+ Создать плейлист и добавить'); plAdd.style.width = '100%'; plAdd.onclick = createPlaylistAndAdd;
b4.appendChild(plAdd);
var cl4 = el('button', 'btn btn-out', 'Закрыть'); cl4.style.width = '100%'; cl4.style.marginTop = '10px'; cl4.onclick = function(){ closeModal('pl-modal'); };
b4.appendChild(cl4);
m4.appendChild(b4); document.body.appendChild(m4);
// 5. Настройка вида канала
var m5 = el('div', 'modal'); m5.id = 'ch-edit-modal';
var b5 = el('div', 'modal-box');
b5.appendChild(el('h3', null, 'Настройка канала'));
b5.appendChild(el('label', null, 'Описание канала (О себе):'));
var chBio = el('textarea', 'inp'); chBio.id = 'ch-bio-inp'; chBio.rows = 3;
b5.appendChild(chBio);
b5.appendChild(el('label', null, 'Цвет шапки канала:'));
var chCol = el('select', 'inp'); chCol.id = 'ch-col-inp';
var cols = new Array(
new Array('linear-gradient(120deg, #9f1239, #e11d48, #d97706)', 'Рубиново-золотой (GloryRise)'),
new Array('linear-gradient(120deg, #1e1b4b, #4338ca, #0ea5e9)', 'Ночной мороз (Синий)'),
new Array('linear-gradient(120deg, #064e3b, #059669, #fbbf24)', 'Новогодняя ель (Изумрудный)')
);
cols.forEach(function(c){ var o = el('option', null, c[1]); o.value = c[0]; chCol.appendChild(o); });
b5.appendChild(chCol);
var svCh = el('button', 'btn', 'Сохранить оформление'); svCh.style.width = '100%';
svCh.onclick = function(){
var u = getAuth();
if (u) saveChannelMeta(u.nick, chBio.value.trim(), chCol.value);
closeModal('ch-edit-modal');
renderGrid();
};
b5.appendChild(svCh);
var cl5 = el('button', 'btn btn-out', 'Отмена'); cl5.style.width = '100%'; cl5.style.marginTop = '10px'; cl5.onclick = function(){ closeModal('ch-edit-modal'); };
b5.appendChild(cl5);
m5.appendChild(b5); document.body.appendChild(m5);
}
function updateUI() {
var u = getAuth();
if (u && u.token) {
var st = document.getElementById('user-status');
st.textContent = '@' + u.nick;
st.style.color = '#fbbf24';
st.style.fontWeight = '800';
document.getElementById('auth-open-btn').style.display = 'none';
document.getElementById('upload-open-btn').style.display = 'inline-block';
document.getElementById('logout-btn').style.display = 'inline-block';
}
}
async function signUp() {
var nick = document.getElementById('reg-nick').value.trim();
var password = document.getElementById('reg-pass').value;
if (nick.length < 3 || password.length < 6) return alert('Введи ник (от 3 букв) и пароль (минимум 6 символов)!');
var cleanNick = nick.toLowerCase().replace(/[^a-z0-9_]/g, '') || ('user' + Date.now());
var email = cleanNick + '@gloryrise.ru';
try {
var res = await fetch(SB_URL + '/auth/v1/signup', {
method: 'POST',
headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json' },
body: JSON.stringify({ email: email, password: password, data: { nick: nick } })
});
var data = await res.json();
if (!res.ok) {
var m = (data.message || data.msg || '').toLowerCase();
if (m.indexOf('already') !== -1) return alert('Этот ник уже занят! Выбери другой или нажми «Войти».');
return alert('Ошибка: ' + (data.message || data.msg || 'Не удалось создать аккаунт'));
}
if (data.access_token) {
localStorage.setItem('gr_user', JSON.stringify({ token: data.access_token, nick: nick }));
closeModal('auth-modal');
updateUI();
await loadAllData();
} else {
alert('Аккаунт создан! Нажми «Войти».');
}
} catch (e) { alert('Ошибка сети: ' + e.message); }
}
async function signIn() {
var nick = document.getElementById('reg-nick').value.trim();
var password = document.getElementById('reg-pass').value;
if (!nick || !password) return alert('Введи ник и пароль!');
var cleanNick = nick.toLowerCase().replace(/[^a-z0-9_]/g, '');
var email = cleanNick + '@gloryrise.ru';
try {
var res = await fetch(SB_URL + '/auth/v1/token?grant_type=password', {
method: 'POST',
headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json' },
body: JSON.stringify({ email: email, password: password })
});
var data = await res.json();
if (!res.ok) return alert('Неверный ник или пароль!');
var realNick = (data.user && data.user.user_metadata && data.user.user_metadata.nick) ? data.user.user_metadata.nick : nick;
localStorage.setItem('gr_user', JSON.stringify({ token: data.access_token, nick: realNick }));
closeModal('auth-modal');
updateUI();
await loadAllData();
} catch (e) { alert('Ошибка сети: ' + e.message); }
}
function logout() {
localStorage.removeItem('gr_user');
location.reload();
}
async function uploadVideo() {
var u = getAuth();
if (!u || !u.token) return alert('Сначала войди в аккаунт!');
var title = document.getElementById('vid-title').value.trim() || 'Клип с сервера GloryRise';
var desc = document.getElementById('vid-desc').value.trim();
var cat = document.getElementById('vid-cat').value;
var isShort = document.getElementById('vid-is-short').checked;
var fileInput = document.getElementById('vid-file');
var file = fileInput.files.item(0);
if (!file) return alert('Выбери видеофайл!');
if (file.size > 52428800) return alert('Файл больше 50 МБ!');
var btn = document.getElementById('pub-btn');
btn.textContent = 'Загрузка...'; btn.disabled = true;
try {
var safeName = Date.now() + '' + file.name.replace(/[^a-zA-Z0-9.-]/g, '');
var upRes = await fetch(SB_URL + '/storage/v1/object/videos/' + safeName, {
method: 'POST',
headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': file.type || 'video/mp4' },
body: file
});
if (!upRes.ok) { var errTxt = await upRes.text(); throw new Error('Ошибка облака: ' + errTxt); }
var publicUrl = SB_URL + '/storage/v1/object/public/videos/' + safeName;
var dbRes = await fetch(SB_URL + '/rest/v1/shorts', {
method: 'POST',
headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
body: JSON.stringify({ author: u.nick, title: title, description: desc, category: cat, is_short: isShort, video_url: publicUrl, likes: 0, views: 0 })
});
if (!dbRes.ok) throw new Error('Не удалось сохранить запись в базу');
closeModal('upload-modal');
document.getElementById('vid-title').value = '';
document.getElementById('vid-desc').value = '';
fileInput.value = '';
await loadAllData();
} catch (e) {
alert('Ошибка: ' + e.message);
} finally {
btn.textContent = 'Опубликовать'; btn.disabled = false;
}
}
function openEditModal(v) {
editTargetId = v.id;
document.getElementById('edit-title').value = v.title || '';
document.getElementById('edit-desc').value = v.description || '';
openModal('edit-modal');
}
async function saveEditVideo() {
if (!editTargetId) return;
var title = document.getElementById('edit-title').value.trim();
var desc = document.getElementById('edit-desc').value.trim();
if (!title) return alert('Название не может быть пустым!');
await fetch(SB_URL + '/rest/v1/shorts?id=eq.' + editTargetId, {
method: 'PATCH',
headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json' },
body: JSON.stringify({ title: title, description: desc })
});
closeModal('edit-modal');
await loadAllData();
if (currentWatchId === editTargetId) openWatch(editTargetId, true);
}
async function deleteVideo(id, videoUrl) {
  if (!confirm('Точно удалить это видео навсегда?')) return;
  try {
    var res = await fetch(SB_URL + '/rest/v1/shorts?id=eq.' + id, {
      method: 'DELETE',
      headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Prefer': 'return=representation' }
    });
    if (!res.ok) {
      var errTxt = await res.text();
      return alert('Не удалось удалить видео из базы: ' + errTxt);
    }

    var fileName = videoUrl ? videoUrl.split('/').pop() : '';
    if (fileName) {
      await fetch(SB_URL + '/storage/v1/object/videos/' + fileName, {
        method: 'DELETE',
        headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY }
      });
    }

    allVideos = allVideos.filter(function(v){ return v.id !== id; });
    if (currentWatchId === id) closeWatch();
    else renderGrid();
  } catch (e) {
    alert('Ошибка сети при удалении: ' + e.message);
  }
}
function spawnCategoryBurst(btnEl, catName) {
  if (!btnEl) return;
  btnEl.classList.remove('like-pop');
  void btnEl.offsetWidth;
  btnEl.classList.add('like-pop');

  var rect = btnEl.getBoundingClientRect();
  var cx = rect.left + rect.width / 2;
  var cy = rect.top + rect.height / 2;

  var c = (catName || '').toLowerCase();
  var icons = new Array('❤️', '✨', '🎄', '🔥');
  if (c.indexOf('замк') !== -1) icons = new Array('🏰', '⚔️', '🛡️', '👑');
  else if (c.indexOf('зомби') !== -1) icons = new Array('🧟‍♂️', '☣️', '🧪', '💀');
  else if (c.indexOf('ffa') !== -1) icons = new Array('⚔️', '🔥', '💥', '🏆');
  else if (c.indexOf('ивент') !== -1) icons = new Array('🎁', '🎄', '✨', '🎆');

  for (var i = 0; i < 10; i++) {
    var p = document.createElement('div');
    p.className = 'burst-particle';
    p.textContent = icons[i % icons.length];
    p.style.left = cx + 'px';
    p.style.top = cy + 'px';
    var angle = (Math.PI * 2 * i) / 10 + (Math.random() * 0.4 - 0.2);
    var dist = 55 + Math.random() * 65;
    p.style.setProperty('--tx', Math.round(Math.cos(angle) * dist) + 'px');
    p.style.setProperty('--ty', Math.round(Math.sin(angle) * dist - 35) + 'px');
    p.style.setProperty('--rot', Math.round(Math.random() * 90 - 45) + 'deg');
    document.body.appendChild(p);
    (function(node){ setTimeout(function(){ if (node.parentNode) node.parentNode.removeChild(node); }, 900); })(p);
  }
}

async function toggleReaction(videoId, type, btnEl) {
  var u = getAuth();
  if (!u || !u.nick) { openModal('auth-modal'); return alert('Войди в аккаунт, чтобы оценивать видео!'); }
  var lockKey = type + '_' + videoId;
  if (busyButtons.has(lockKey)) return;
  busyButtons.add(lockKey);

  var isLike = type === 'like';
  var table = isLike ? 'video_likes' : 'video_dislikes';
  var oppTable = isLike ? 'video_dislikes' : 'video_likes';
  var arr = isLike ? allLikes : allDislikes;
  var oppArr = isLike ? allDislikes : allLikes;
  var exists = arr.some(function(x){ return x.video_id === videoId && x.user_nick === u.nick; });

  // 1. Мгновенно обновляем счётчик на экране (Optimistic UI) и запускаем анимацию
  if (exists) {
    if (isLike) allLikes = allLikes.filter(function(x){ return !(x.video_id === videoId && x.user_nick === u.nick); });
    else allDislikes = allDislikes.filter(function(x){ return !(x.video_id === videoId && x.user_nick === u.nick); });
  } else {
    if (isLike) {
      allDislikes = allDislikes.filter(function(x){ return !(x.video_id === videoId && x.user_nick === u.nick); });
      allLikes.push({ video_id: videoId, user_nick: u.nick });
      var vidObj = allVideos.find(function(v){ return v.id === videoId; });
      spawnCategoryBurst(btnEl, vidObj ? (vidObj.category + ' ' + vidObj.title) : '');
    } else {
      allLikes = allLikes.filter(function(x){ return !(x.video_id === videoId && x.user_nick === u.nick); });
      allDislikes.push({ video_id: videoId, user_nick: u.nick });
    }
  }

  if (currentWatchId === videoId) openWatch(videoId, true);
  if (currentSection === 'shorts') renderShortsPlayer();

  // 2. В фоне отправляем изменение в базу данных Supabase
  try {
    if (exists) {
      await fetch(SB_URL + '/rest/v1/' + table + '?video_id=eq.' + videoId + AMP + 'user_nick=eq.' + encodeURIComponent(u.nick), {
        method: 'DELETE', headers: { 'apikey': SB_KEY }
      });
    } else {
      await fetch(SB_URL + '/rest/v1/' + oppTable + '?video_id=eq.' + videoId + AMP + 'user_nick=eq.' + encodeURIComponent(u.nick), {
        method: 'DELETE', headers: { 'apikey': SB_KEY }
      });
      await fetch(SB_URL + '/rest/v1/' + table, {
        method: 'POST',
        headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body: JSON.stringify({ video_id: videoId, user_nick: u.nick })
      });
    }
  } finally {
    busyButtons.delete(lockKey);
  }
}
async function toggleWatchLater(videoId) {
var u = getAuth();
if (!u || !u.nick) { openModal('auth-modal'); return alert('Войди в аккаунт!'); }
var exists = allLater.some(function(x){ return x.video_id === videoId && x.user_nick === u.nick; });
if (exists) {
await fetch(SB_URL + '/rest/v1/watch_later?video_id=eq.' + videoId + AMP + 'user_nick=eq.' + encodeURIComponent(u.nick), {
method: 'DELETE', headers: { 'apikey': SB_KEY }
});
} else {
await fetch(SB_URL + '/rest/v1/watch_later', {
method: 'POST',
headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
body: JSON.stringify({ video_id: videoId, user_nick: u.nick })
});
}
await loadAllData();
if (currentWatchId === videoId) openWatch(videoId, true);
}
function openPlaylistModal(videoId) {
var u = getAuth();
if (!u || !u.nick) { openModal('auth-modal'); return alert('Войди в аккаунт, чтобы создавать плейлисты!'); }
plTargetVideoId = videoId;
var box = document.getElementById('pl-select-list');
box.innerHTML = '';
var myPls = allPlaylists.filter(function(p){ return p.user_nick === u.nick; });
if (myPls.length === 0) {
box.textContent = 'У тебя пока нет плейлистов. Создай первый ниже!';
box.style.fontSize = '13px';
box.style.color = 'var(--muted)';
} else {
myPls.forEach(function(pl){
var ids = Array.isArray(pl.video_ids) ? pl.video_ids : new Array();
var has = ids.indexOf(videoId) !== -1;
var btn = el('button', 'sb-item', (has ? '✓ ' : '+ ') + pl.title + ' (' + ids.length + ')');
btn.onclick = async function(){
var nextIds = has ? ids.filter(function(x){ return x !== videoId; }) : ids.concat(new Array(videoId));
await fetch(SB_URL + '/rest/v1/playlists?id=eq.' + pl.id, {
method: 'PATCH',
headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json' },
body: JSON.stringify({ video_ids: nextIds })
});
await loadAllData();
openPlaylistModal(videoId);
};
box.appendChild(btn);
});
}
openModal('pl-modal');
}
async function createPlaylistAndAdd() {
var u = getAuth();
var name = document.getElementById('new-pl-name').value.trim();
if (!name || !u) return alert('Введи название плейлиста!');
document.getElementById('new-pl-name').value = '';
await fetch(SB_URL + '/rest/v1/playlists', {
method: 'POST',
headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
body: JSON.stringify({ user_nick: u.nick, title: name, video_ids: new Array(plTargetVideoId) })
});
await loadAllData();
openPlaylistModal(plTargetVideoId);
}
async function toggleSubscribe(channelNick) {
var u = getAuth();
if (!u || !u.nick) { openModal('auth-modal'); return alert('Войди в аккаунт, чтобы подписываться на каналы!'); }
if (u.nick === channelNick) return alert('Нельзя подписаться на свой канал!');
var lockKey = 'sub_' + channelNick;
if (busyButtons.has(lockKey)) return;
busyButtons.add(lockKey);
try {
var isSubbed = allSubs.some(function(s){ return s.channel_nick === channelNick && s.subscriber_nick === u.nick; });
if (isSubbed) {
await fetch(SB_URL + '/rest/v1/subscriptions?channel_nick=eq.' + encodeURIComponent(channelNick) + AMP + 'subscriber_nick=eq.' + encodeURIComponent(u.nick), {
method: 'DELETE', headers: { 'apikey': SB_KEY }
});
} else {
await fetch(SB_URL + '/rest/v1/subscriptions', {
method: 'POST',
headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
body: JSON.stringify({ channel_nick: channelNick, subscriber_nick: u.nick })
});
}
await loadAllData();
if (currentWatchId) openWatch(currentWatchId, true);
} finally {
busyButtons.delete(lockKey);
}
}
async function loadComments(videoId, targetMode) {
  var isShortMode = targetMode === 'short';
  var listEl = document.getElementById(isShortMode ? 'sh-drawer-list' : 'w-comm-list');
  if (!listEl) return;
  listEl.textContent = 'Загрузка комментариев...';
  var res = await fetch(SB_URL + '/rest/v1/comments?video_id=eq.' + videoId + AMP + 'order=created_at.asc', { headers: { 'apikey': SB_KEY } });
  var data = await res.json();
  listEl.innerHTML = '';
  var cnt = Array.isArray(data) ? data.length : 0;

  if (isShortMode) {
    var dTit = document.getElementById('sh-drawer-title');
    if (dTit) dTit.textContent = '💬 Комментарии (' + cnt + ')';
  } else {
    var wCnt = document.getElementById('w-comm-count');
    if (wCnt) wCnt.textContent = cnt;
  }

  if (cnt === 0) {
    var empty = el('div', null, 'Комментариев пока нет. Оставь первый отзыв!');
    empty.style.color = 'var(--muted)'; empty.style.padding = '10px 0';
    listEl.appendChild(empty);
    return;
  }

  data.forEach(function(c){
    if (isShortMode) {
      var bub = el('div', 'shorts-comm-bubble');
      var b = el('b', null, '@' + c.author + ' ');
      b.style.color = '#fbbf24';
      bub.appendChild(b);
      bub.appendChild(document.createTextNode(c.text));
      listEl.appendChild(bub);
    } else {
      var row = el('div', 'yt-comm-row');
      row.appendChild(el('div', 'yt-comm-ava', (c.author || 'U').charAt(0)));
      var body = el('div');
      var head = el('div');
      var auth = el('b', null, '@' + c.author); auth.style.color = '#fbbf24'; auth.style.fontSize = '13px';
      var dt = el('span', null, ' • ' + new Date(c.created_at).toLocaleDateString('ru-RU'));
      dt.style.fontSize = '11px'; dt.style.color = 'var(--muted)';
      head.appendChild(auth); head.appendChild(dt);
      var txt = el('div', null, c.text); txt.style.marginTop = '3px'; txt.style.fontSize = '14px';
      body.appendChild(head); body.appendChild(txt);
      row.appendChild(body);
      listEl.appendChild(row);
    }
  });
}
function recordViewAndHistory(videoId) {
var v = allVideos.find(function(x){ return x.id === videoId; });
if (!v) return 0;
var hist = new Array();
try {
var raw = localStorage.getItem('gr_history');
if (raw) hist = JSON.parse(raw);
} catch(e) {}
hist = new Array(videoId).concat(hist.filter(function(x){ return x !== videoId; })).slice(0, 50);
localStorage.setItem('gr_history', JSON.stringify(hist));
var nextViews = v.views || 0;
if (!viewedSession.has(videoId)) {
viewedSession.add(videoId);
nextViews += 1;
v.views = nextViews;
fetch(SB_URL + '/rest/v1/shorts?id=eq.' + videoId, {
method: 'PATCH',
headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json' },
body: JSON.stringify({ views: nextViews })
});
}
return nextViews;
}
function openWatch(videoId, keepTime) {
var v = allVideos.find(function(item){ return item.id === videoId; });
if (!v) return;
currentWatchId = videoId;
document.getElementById('main-area').style.display = 'none';
document.getElementById('dynamic-top').innerHTML = '';
document.getElementById('shorts-wrap').style.display = 'none';
document.getElementById('chips-bar').style.display = 'none';
document.getElementById('watch-wrap').style.display = 'grid';
var player = document.getElementById('w-player');
if (!keepTime) {
player.src = v.video_url;
player.play().catch(function(){});
}
var nextViews = recordViewAndHistory(videoId);
var u = getAuth();
var isOwner = u && u.nick === v.author;
var dateStr = new Date(v.created_at).toLocaleDateString('ru-RU');
var likesCount = allLikes.filter(function(l){ return l.video_id === v.id; }).length;
var dislikesCount = allDislikes.filter(function(d){ return d.video_id === v.id; }).length;
var isLiked = u && allLikes.some(function(l){ return l.video_id === v.id && l.user_nick === u.nick; });
var isDisliked = u && allDislikes.some(function(d){ return d.video_id === v.id && d.user_nick === u.nick; });
var isSaved = u && allLater.some(function(w){ return w.video_id === v.id && w.user_nick === u.nick; });
var subsCount = allSubs.filter(function(s){ return s.channel_nick === v.author; }).length;
var isSubbed = u && allSubs.some(function(s){ return s.channel_nick === v.author && s.subscriber_nick === u.nick; });
document.getElementById('w-title').textContent = v.title;
document.getElementById('w-ava').textContent = v.author.charAt(0);
var authEl = document.getElementById('w-author');
authEl.textContent = '@' + v.author + ' (' + subsCount + ' подп.)';
authEl.onclick = function(){ closeWatch(); setSection('channel', v.author); };
document.getElementById('w-meta').textContent = nextViews + ' просм. • ' + dateStr + ' • Категория: ' + (v.category || 'Общее');
document.getElementById('w-desc').textContent = v.description ? v.description : 'Автор не добавил описание к этому ролику.';
var subSlot = document.getElementById('w-sub-slot');
subSlot.innerHTML = '';
if (!isOwner) {
var sBtn = el('button', isSubbed ? 'btn btn-out' : 'btn', isSubbed ? '✓ Вы подписаны' : 'Подписаться');
sBtn.style.padding = '8px 15px';
sBtn.onclick = function(){ toggleSubscribe(v.author); };
subSlot.appendChild(sBtn);
}
var btnSlot = document.getElementById('w-buttons');
btnSlot.innerHTML = '';
var lBtn = el('button', 'act-btn', '👍 ' + likesCount);
if (isLiked) { lBtn.style.background = 'var(--red)'; lBtn.style.borderColor = 'var(--red)'; }
lBtn.onclick = function(){ toggleReaction(v.id, 'like', this); };
btnSlot.appendChild(lBtn);
var dBtn = el('button', 'act-btn', '👎 ' + dislikesCount);
if (isDisliked) { dBtn.style.background = '#3f3f46'; dBtn.style.borderColor = '#a1a1aa'; }
dBtn.onclick = function(){ toggleReaction(v.id, 'dislike', this); };
btnSlot.appendChild(dBtn);
var laterBtn = el('button', 'act-btn', isSaved ? '✓ В списке' : '⏰ Смотреть позже');
laterBtn.onclick = function(){ toggleWatchLater(v.id); };
btnSlot.appendChild(laterBtn);
var plBtn = el('button', 'act-btn', '📂 В плейлист');
plBtn.onclick = function(){ openPlaylistModal(v.id); };
btnSlot.appendChild(plBtn);
var shBtn = el('button', 'act-btn', '🔗 Поделиться');
shBtn.onclick = function(){
var link = location.origin + location.pathname + '?v=' + v.id;
navigator.clipboard.writeText(link);
shBtn.textContent = '✓ Ссылка скопирована!';
setTimeout(function(){ shBtn.textContent = '🔗 Поделиться'; }, 2000);
};
btnSlot.appendChild(shBtn);
if (isOwner) {
var editBtn = el('button', 'act-btn', '✏️ Изменить');
editBtn.onclick = function(){ openEditModal(v); };
btnSlot.appendChild(editBtn);
var delBtn = el('button', 'act-btn del-btn', '🗑️ Удалить');
delBtn.onclick = function(){ deleteVideo(v.id, v.video_url); };
btnSlot.appendChild(delBtn);
}
var recList = document.getElementById('rec-list');
recList.innerHTML = '';
allVideos.filter(function(item){ return item.id !== v.id; }).slice(0, 8).forEach(function(rv){
var rc = el('div', 'rec-card');
rc.onclick = function(){ openWatch(rv.id, false); };
var rt = el('div', 'rec-thumb');
var rvid = el('video');
rvid.src = rv.video_url + '#t=0.5';
rvid.muted = true;
rvid.preload = 'metadata';
rt.appendChild(rvid);
rc.appendChild(rt);
var rinfo = el('div');
var rtit = el('div', null, rv.title);
rtit.style.fontWeight = '800'; rtit.style.fontSize = '13px'; rtit.style.marginBottom = '4px';
var rauth = el('div', null, '@' + rv.author);
rauth.style.fontSize = '12px'; rauth.style.color = '#fbbf24';
var rmeta = el('div', null, (rv.views || 0) + ' просм.');
rmeta.style.fontSize = '11px'; rmeta.style.color = 'var(--muted)';
rinfo.appendChild(rtit); rinfo.appendChild(rauth); rinfo.appendChild(rmeta);
rc.appendChild(rinfo);
recList.appendChild(rc);
});
document.getElementById('w-comm-send').onclick = async function(){
var curU = getAuth();
if (!curU) return alert('Войди в аккаунт, чтобы комментировать!');
var inp = document.getElementById('w-comm-inp');
var txt = inp.value.trim();
if (!txt) return;
inp.value = '';
await fetch(SB_URL + '/rest/v1/comments', {
method: 'POST',
headers: { 'apikey': SB_KEY, 'Content-Type': 'application/json' },
body: JSON.stringify({ video_id: v.id, author: curU.nick, text: txt })
});
loadComments(v.id);
};
if (!keepTime) loadComments(v.id);
}
function closeWatch() {
currentWatchId = null;
var player = document.getElementById('w-player');
player.pause();
player.src = '';
  document.getElementById('watch-wrap').style.display = 'none';
  var mArea = document.getElementById('main-area');
  var shW = document.getElementById('shorts-wrap');
  mArea.classList.remove('tab-animate'); shW.classList.remove('tab-animate');
  void mArea.offsetWidth;
  mArea.classList.add('tab-animate'); shW.classList.add('tab-animate');
if (currentSection === 'shorts') {
document.getElementById('shorts-wrap').style.display = 'block';
renderShortsPlayer();
} else {
document.getElementById('main-area').style.display = 'block';
document.getElementById('chips-bar').style.display = 'flex';
renderGrid();
}
}
function renderShortsPlayer() {
var shortsList = allVideos.filter(function(v){ return v.is_short; });
if (shortsList.length === 0) shortsList = allVideos.slice();
var wrap = document.getElementById('shorts-wrap');
if (shortsList.length === 0) {
wrap.style.display = 'none';
document.getElementById('main-area').style.display = 'block';
showEmpty(document.getElementById('main-area'), 'Shorts пока нет', 'Загрузите первое вертикальное видео через кнопку «+ Создать»!');
return;
}
if (shortIndex < 0) shortIndex = shortsList.length - 1;
if (shortIndex >= shortsList.length) shortIndex = 0;
var v = shortsList[shortIndex];
var u = getAuth();
var likesCount = allLikes.filter(function(l){ return l.video_id === v.id; }).length;
var isLiked = u && allLikes.some(function(l){ return l.video_id === v.id && l.user_nick === u.nick; });
var sp = document.getElementById('sh-player');
if (sp.src !== v.video_url) {
sp.src = v.video_url;
sp.play().catch(function(){});
}
recordViewAndHistory(v.id);
var authEl = document.getElementById('sh-author');
authEl.textContent = '@' + v.author;
authEl.onclick = function(){ sp.pause(); setSection('channel', v.author); };
document.getElementById('sh-title').textContent = v.title;
var acts = document.getElementById('sh-actions');
acts.innerHTML = '';
var lBtn = el('button', 'act-btn', '👍 ' + likesCount);
if (isLiked) { lBtn.style.background = 'var(--red)'; lBtn.style.borderColor = 'var(--red)'; }
lBtn.onclick = function(){ toggleReaction(v.id, 'like', this); };
acts.appendChild(lBtn);
var openFull = el('button', 'act-btn', '💬 Комментарии / Подробнее');
openFull.onclick = function(){ sp.pause(); openWatch(v.id, false); };
acts.appendChild(openFull);
}
function stepShort(dir) { var dr = document.getElementById('sh-drawer'); if (dr) dr.style.display = 'none';
shortIndex += dir;
renderShortsPlayer();
}
function setSection(sec, extra) {
document.getElementById('w-player').pause();
document.getElementById('sh-player').pause();
currentWatchId = null;
currentSection = sec;
filterAuthor = (sec === 'channel') ? extra : null;
activePlaylistId = (sec === 'playlist_view') ? extra : null;
chSubTab = 'videos';
document.querySelectorAll('.sb-item').forEach(function(b){ b.classList.remove('active'); });
var navEl = document.getElementById('nav-' + sec);
if (navEl) navEl.classList.add('active');
  document.getElementById('watch-wrap').style.display = 'none';
  var mArea = document.getElementById('main-area');
  var shW = document.getElementById('shorts-wrap');
  mArea.classList.remove('tab-animate'); shW.classList.remove('tab-animate');
  void mArea.offsetWidth;
  mArea.classList.add('tab-animate'); shW.classList.add('tab-animate');
if (sec === 'shorts') {
document.getElementById('main-area').style.display = 'none';
document.getElementById('dynamic-top').innerHTML = '';
document.getElementById('chips-bar').style.display = 'none';
document.getElementById('shorts-wrap').style.display = 'block';
renderShortsPlayer();
} else {
document.getElementById('shorts-wrap').style.display = 'none';
document.getElementById('main-area').style.display = 'block';
document.getElementById('chips-bar').style.display = (sec === 'home' || sec === 'popular') ? 'flex' : 'none';
renderGrid();
}
}
function setChip(val, btn) {
chipFilter = val.toLowerCase();
document.querySelectorAll('.chip').forEach(function(c){ c.classList.remove('active'); });
if (btn) btn.classList.add('active');
renderGrid();
}
function toggleNotif() {
var drop = document.getElementById('notif-drop');
if (drop.style.display === 'block') { drop.style.display = 'none'; return; }
drop.style.display = 'block';
var u = getAuth();
drop.innerHTML = '';
var head = el('div', null, '🔔 Уведомления GloryTube');
head.style.fontWeight = '800'; head.style.color = '#fbbf24'; head.style.marginBottom = '8px';
drop.appendChild(head);
if (!u) {
drop.appendChild(el('div', null, 'Войдите в аккаунт, чтобы получать уведомления.'));
return;
}
var mySubNicks = allSubs.filter(function(s){ return s.subscriber_nick === u.nick; }).map(function(s){ return s.channel_nick; });
var subVids = allVideos.filter(function(v){ return mySubNicks.indexOf(v.author) !== -1; }).slice(0, 5);
if (subVids.length === 0) {
drop.appendChild(el('div', null, 'Новых уведомлений пока нет. Подпишитесь на авторов!'));
return;
}
subVids.forEach(function(v){
var item = el('div', null, '🎬 @' + v.author + ' выложил: ' + v.title);
item.style.padding = '7px 0'; item.style.borderBottom = '1px solid rgba(255,255,255,0.08)';
item.style.fontSize = '13px'; item.style.cursor = 'pointer';
item.onclick = function(){ drop.style.display = 'none'; openWatch(v.id, false); };
drop.appendChild(item);
});
}
function renderSidebarSubs() {
var box = document.getElementById('subs-sidebar');
var u = getAuth();
if (!u) { box.textContent = 'Войдите в аккаунт'; return; }
var mySubs = allSubs.filter(function(s){ return s.subscriber_nick === u.nick; });
if (mySubs.length === 0) { box.textContent = 'Нет подписок'; return; }
box.innerHTML = '';
mySubs.forEach(function(s){
var b = el('button', 'sb-item', '📺 @' + s.channel_nick);
b.onclick = function(){ setSection('channel', s.channel_nick); };
box.appendChild(b);
});
}
function showEmpty(container, titleText, descText) {
container.innerHTML = '';
var card = el('div', 'card');
card.appendChild(el('h3', null, titleText));
var p = el('p', null, descText);
p.style.marginTop = '8px';
card.appendChild(p);
container.appendChild(card);
}
function buildVideoCard(v, badgeRank) {
var likesCount = allLikes.filter(function(l){ return l.video_id === v.id; }).length;
var dateStr = new Date(v.created_at).toLocaleDateString('ru-RU');
var card = el('div', 'yt-card');
card.onclick = function(){ openWatch(v.id, false); };
var thumb = el('div', 'yt-thumb');
var vid = el('video');
vid.src = v.video_url + '#t=0.5';
vid.muted = true;
vid.preload = 'metadata';
thumb.appendChild(vid);
var badgeTxt = badgeRank ? ('🔥 #' + badgeRank + ' В тренде') : (v.is_short ? '⚡ SHORT' : '▶ Смотреть');
thumb.appendChild(el('span', 'yt-dur', badgeTxt));
card.appendChild(thumb);
var body = el('div', 'yt-cbody');
body.appendChild(el('div', 'yt-ava', v.author.charAt(0)));
var info = el('div');
info.appendChild(el('div', 'yt-vtitle', v.title));
var auth = el('div', 'yt-vauthor', '@' + v.author);
auth.onclick = function(e){ e.stopPropagation(); setSection('channel', v.author); };
info.appendChild(auth);
info.appendChild(el('div', 'yt-vmeta', (v.views || 0) + ' просм. • 👍 ' + likesCount + ' • ' + dateStr));
body.appendChild(info);
card.appendChild(body);
return card;
}
function renderChannelHero(nick, isOwn) {
var topBox = document.getElementById('dynamic-top');
topBox.innerHTML = '';
var u = getAuth();
var meta = getChannelMeta(nick);
var chVideos = allVideos.filter(function(v){ return v.author === nick; });
var totalViews = chVideos.reduce(function(s, v){ return s + (v.views || 0); }, 0);
var subsCount = allSubs.filter(function(s){ return s.channel_nick === nick; }).length;
var isSubbed = u && allSubs.some(function(s){ return s.channel_nick === nick && s.subscriber_nick === u.nick; });
var hero = el('div', 'ch-hero');
var cover = el('div', 'ch-cover');
cover.style.background = meta.color;
hero.appendChild(cover);
var hRow = el('div', 'ch-head-row');
var leftSide = el('div');
leftSide.style.display = 'flex'; leftSide.style.alignItems = 'flex-end'; leftSide.style.gap = '16px'; leftSide.style.flexWrap = 'wrap';
leftSide.appendChild(el('div', 'ch-big-ava', nick.charAt(0)));
var titles = el('div');
var h2 = el('h2', null, nick); h2.style.fontSize = '26px'; h2.style.fontWeight = '900';
var subInfo = el('div', null, '@' + nick.toLowerCase() + ' • ' + subsCount + ' подписчиков • ' + chVideos.length + ' видео • ' + totalViews + ' просмотров');
subInfo.style.fontSize = '13px'; subInfo.style.color = '#fde68a'; subInfo.style.marginTop = '3px';
titles.appendChild(h2); titles.appendChild(subInfo);
leftSide.appendChild(titles);
hRow.appendChild(leftSide);
var rightSide = el('div');
rightSide.style.display = 'flex'; rightSide.style.gap = '10px'; rightSide.style.flexWrap = 'wrap';
if (isOwn) {
var editChB = el('button', 'btn btn-out', '⚙️ Настроить вид канала');
editChB.onclick = function(){
document.getElementById('ch-bio-inp').value = meta.bio;
document.getElementById('ch-col-inp').value = meta.color;
openModal('ch-edit-modal');
};
var upB = el('button', 'btn', '+ Загрузить видео');
upB.onclick = function(){ openModal('upload-modal'); };
rightSide.appendChild(editChB); rightSide.appendChild(upB);
} else {
var subB = el('button', isSubbed ? 'btn btn-out' : 'btn', isSubbed ? '✓ Вы подписаны' : 'Подписаться');
subB.onclick = function(){ toggleSubscribe(nick); };
rightSide.appendChild(subB);
}
hRow.appendChild(rightSide);
hero.appendChild(hRow);
// Вкладки внутри канала как в YouTube
var tabs = el('div', 'ch-tabs');
var tDefs = new Array(
new Array('videos', '🎬 Видео'),
new Array('shorts', '⚡ Shorts'),
new Array('playlists', '📂 Плейлисты'),
new Array('about', 'ℹ️ О канале')
);
tDefs.forEach(function(td){
var tb = el('button', 'ch-tab-btn' + (chSubTab === td[0] ? ' active' : ''), td[1]);
tb.onclick = function(){ chSubTab = td[0]; renderGrid(); };
tabs.appendChild(tb);
});
hero.appendChild(tabs);
topBox.appendChild(hero);
}
function renderGrid() {
var area = document.getElementById('main-area');
var topBox = document.getElementById('dynamic-top');
var query = document.getElementById('search-inp').value.toLowerCase().trim();
var u = getAuth();
topBox.innerHTML = '';
area.innerHTML = '';
// 1. Творческая студия (GloryTube Studio)
if (currentSection === 'studio') {
if (!u) return showEmpty(area, 'Войдите в аккаунт', 'Чтобы открыть Творческую студию, войдите в свой профиль.');
var myVids = allVideos.filter(function(v){ return v.author === u.nick; });
var tViews = myVids.reduce(function(s, v){ return s + (v.views || 0); }, 0);
var tLikes = allLikes.filter(function(l){ return myVids.some(function(v){ return v.id === l.video_id; }); }).length;
var tSubs = allSubs.filter(function(s){ return s.channel_nick === u.nick; }).length;
var stTitle = el('h2', null, '📊 Творческая студия @' + u.nick);
stTitle.style.marginBottom = '16px';
area.appendChild(stTitle);
var statsRow = el('div', 'studio-stats');
var cardsData = new Array(
new Array('Подписчики', tSubs),
new Array('Всего просмотров', tViews),
new Array('Всего лайков', tLikes),
new Array('Опубликовано видео', myVids.length)
);
cardsData.forEach(function(cd){
var sc = el('div', 'st-card');
var lbl = el('div', null, cd[0]); lbl.style.fontSize = '13px'; lbl.style.color = 'var(--muted)';
sc.appendChild(lbl);
sc.appendChild(el('div', 'st-num', String(cd[1])));
statsRow.appendChild(sc);
});
area.appendChild(statsRow);
var listTitle = el('h3', null, 'Контент канала');
listTitle.style.marginBottom = '12px';
area.appendChild(listTitle);
if (myVids.length === 0) return showEmpty(area, 'У вас пока нет видео', 'Нажмите «+ Создать» в правом верхнем углу и выложите первый ролик!');
myVids.forEach(function(v){
var vLikes = allLikes.filter(function(l){ return l.video_id === v.id; }).length;
var row = el('div', 'studio-row');
var info = el('div');
var tit = el('div', null, (v.is_short ? '⚡ ' : '🎬 ') + v.title); tit.style.fontWeight = '800';
var sub = el('div', null, 'Категория: ' + (v.category || 'Общее') + ' • 👁️ ' + (v.views || 0) + ' • 👍 ' + vLikes);
sub.style.fontSize = '12px'; sub.style.color = 'var(--muted)';
info.appendChild(tit); info.appendChild(sub);
row.appendChild(info);
var btns = el('div'); btns.style.display = 'flex'; btns.style.gap = '8px'; btns.style.flexWrap = 'wrap';
var watchB = el('button', 'act-btn', '▶ Смотреть'); watchB.onclick = function(){ openWatch(v.id, false); };
var editB = el('button', 'act-btn', '✏️ Изменить'); editB.onclick = function(){ openEditModal(v); };
var delB = el('button', 'act-btn del-btn', '🗑️ Удалить'); delB.onclick = function(){ deleteVideo(v.id, v.video_url); };
btns.appendChild(watchB); btns.appendChild(editB); btns.appendChild(delB);
row.appendChild(btns);
area.appendChild(row);
});
return;
}
// 2. Плейлисты пользователя
if (currentSection === 'playlists') {
if (!u) return showEmpty(area, 'Войдите в аккаунт', 'Чтобы создавать свои плейлисты, войдите в профиль.');
var myPls = allPlaylists.filter(function(p){ return p.user_nick === u.nick; });
var h2p = el('h2', null, '📂 Мои плейлисты (' + myPls.length + ')'); h2p.style.marginBottom = '16px';
area.appendChild(h2p);
if (myPls.length === 0) return showEmpty(area, 'Плейлистов пока нет', 'Откройте любое видео и нажмите «📂 В плейлист», чтобы создать подборку!');
var pGrid = el('div', 'yt-grid');
myPls.forEach(function(pl){
var ids = Array.isArray(pl.video_ids) ? pl.video_ids : new Array();
var card = el('div', 'card');
card.appendChild(el('span', 'tag', 'Плейлист • ' + ids.length + ' видео'));
card.appendChild(el('h3', null, pl.title));
var openB = el('button', 'btn', 'Открыть плейлист');
openB.onclick = function(){ setSection('playlist_view', pl.id); };
card.appendChild(openB);
pGrid.appendChild(card);
});
area.appendChild(pGrid);
return;
}
// 3. Мой канал или Канал другого автора (с шапкой и вкладками как в YouTube)
if (currentSection === 'my' || (currentSection === 'channel' && filterAuthor)) {
var targetNick = (currentSection === 'my') ? (u ? u.nick : null) : filterAuthor;
if (!targetNick) return showEmpty(area, 'Войдите в аккаунт', 'Чтобы открыть свой канал, нажмите «Войти».');
renderChannelHero(targetNick, u && u.nick === targetNick);
if (chSubTab === 'about') {
var meta = getChannelMeta(targetNick);
var chV = allVideos.filter(function(v){ return v.author === targetNick; });
var tV = chV.reduce(function(s, v){ return s + (v.views || 0); }, 0);
var card = el('div', 'card');
card.appendChild(el('h3', null, 'Описание канала @' + targetNick));
var pDesc = el('p', null, meta.bio); pDesc.style.margin = '10px 0';
card.appendChild(pDesc);
card.appendChild(el('div', null, '📊 Статистика: ' + tV + ' просмотров • ' + chV.length + ' загруженных роликов'));
area.appendChild(card);
return;
}
if (chSubTab === 'playlists') {
var uPls = allPlaylists.filter(function(p){ return p.user_nick === targetNick; });
if (uPls.length === 0) return showEmpty(area, 'У канала пока нет открытых плейлистов', 'Автор ещё не создал ни одной подборки.');
var pg = el('div', 'yt-grid');
uPls.forEach(function(pl){
var ids = Array.isArray(pl.video_ids) ? pl.video_ids : new Array();
var card = el('div', 'card');
card.appendChild(el('span', 'tag', 'Плейлист • ' + ids.length + ' видео'));
card.appendChild(el('h3', null, pl.title));
var openB = el('button', 'btn', 'Открыть'); openB.onclick = function(){ setSection('playlist_view', pl.id); };
card.appendChild(openB);
pg.appendChild(card);
});
area.appendChild(pg);
return;
}
var chList = allVideos.filter(function(v){
return v.author === targetNick && (chSubTab === 'shorts' ? v.is_short : !v.is_short);
});
if (chList.length === 0) return showEmpty(area, 'В этой вкладке пока пусто', 'Автор ещё не загрузил ролики в этот раздел.');
var cg = el('div', 'yt-grid');
chList.forEach(function(v){ cg.appendChild(buildVideoCard(v, null)); });
area.appendChild(cg);
return;
}
// 4. Подписки (с кружочками каналов сверху как в YouTube)
if (currentSection === 'subsfeed') {
if (!u) return showEmpty(area, 'Войдите в аккаунт', 'Чтобы видеть ленту подписок, войдите в профиль.');
var subNicks = allSubs.filter(function(s){ return s.subscriber_nick === u.nick; }).map(function(s){ return s.channel_nick; });
if (subNicks.length > 0) {
var strip = el('div', 'subs-strip');
subNicks.forEach(function(sn){
var item = el('div', 'sub-circle');
item.onclick = function(){ setSection('channel', sn); };
item.appendChild(el('div', 'yt-ava', sn.charAt(0)));
var nm = el('span', null, sn); nm.style.fontSize = '12px'; nm.style.fontWeight = '700';
item.appendChild(nm);
strip.appendChild(item);
});
topBox.appendChild(strip);
}
var subList = allVideos.filter(function(v){ return subNicks.indexOf(v.author) !== -1; });
if (subList.length === 0) return showEmpty(area, 'Новых видео от подписок нет', 'Подпишитесь на авторов, чтобы следить за их роликами!');
var sg = el('div', 'yt-grid');
subList.forEach(function(v){ sg.appendChild(buildVideoCard(v, null)); });
area.appendChild(sg);
return;
}
// 5. История, Смотреть позже, Понравившиеся, В тренде, Плейлист
var list = allVideos.slice();
if (currentSection === 'popular') {
list.sort(function(a, b){ return (b.views || 0) - (a.views || 0); });
var trTitle = el('h2', null, '🔥 В тренде на GloryRise'); trTitle.style.marginBottom = '16px';
topBox.appendChild(trTitle);
var tg = el('div', 'yt-grid');
list.forEach(function(v, idx){ tg.appendChild(buildVideoCard(v, idx < 3 ? (idx + 1) : null)); });
area.appendChild(tg);
return;
}
if (currentSection === 'hist') {
var hist = new Array();
try { var raw = localStorage.getItem('gr_history'); if (raw) hist = JSON.parse(raw); } catch(e) {}
list = hist.map(function(id){ return allVideos.find(function(v){ return v.id === id; }); }).filter(Boolean);
var hRow = el('div'); hRow.style.display = 'flex'; hRow.style.justifyContent = 'space-between'; hRow.style.alignItems = 'center'; hRow.style.marginBottom = '16px';
hRow.appendChild(el('h2', null, '🕒 История просмотров (' + list.length + ')'));
var clrB = el('button', 'btn btn-out', 'Очистить историю'); clrB.onclick = function(){ localStorage.removeItem('gr_history'); renderGrid(); };
hRow.appendChild(clrB);
topBox.appendChild(hRow);
if (list.length === 0) return showEmpty(area, 'История просмотров пуста', 'Посмотрите любое видео, и оно появится здесь.');
var hg = el('div', 'yt-grid');
list.forEach(function(v){ hg.appendChild(buildVideoCard(v, null)); });
area.appendChild(hg);
return;
}
if (currentSection === 'later') {
if (!u) return showEmpty(area, 'Войдите в аккаунт', 'Чтобы пользоваться списком «Смотреть позже», войдите в профиль.');
var laterIds = allLater.filter(function(w){ return w.user_nick === u.nick; }).map(function(w){ return w.video_id; });
list = list.filter(function(v){ return laterIds.indexOf(v.id) !== -1; });
var lTitle = el('h2', null, '⏰ Смотреть позже (' + list.length + ')'); lTitle.style.marginBottom = '16px';
topBox.appendChild(lTitle);
if (list.length === 0) return showEmpty(area, 'Список пуст', 'Нажмите «⏰ Смотреть позже» под любым видео, чтобы сохранить его.');
var lg = el('div', 'yt-grid');
list.forEach(function(v){ lg.appendChild(buildVideoCard(v, null)); });
area.appendChild(lg);
return;
}
if (currentSection === 'liked') {
if (!u) return showEmpty(area, 'Войдите в аккаунт', 'Чтобы видеть понравившиеся видео, войдите в профиль.');
var likedIds = allLikes.filter(function(l){ return l.user_nick === u.nick; }).map(function(l){ return l.video_id; });
list = list.filter(function(v){ return likedIds.indexOf(v.id) !== -1; });
var lkTitle = el('h2', null, '❤️ Понравившиеся видео (' + list.length + ')'); lkTitle.style.marginBottom = '16px';
topBox.appendChild(lkTitle);
if (list.length === 0) return showEmpty(area, 'Нет понравившихся видео', 'Ставьте 👍 понравившимся роликам игроков.');
var lkg = el('div', 'yt-grid');
list.forEach(function(v){ lkg.appendChild(buildVideoCard(v, null)); });
area.appendChild(lkg);
return;
}
if (currentSection === 'playlist_view' && activePlaylistId) {
var plObj = allPlaylists.find(function(p){ return p.id === activePlaylistId; });
var plIds = (plObj && Array.isArray(plObj.video_ids)) ? plObj.video_ids : new Array();
list = list.filter(function(v){ return plIds.indexOf(v.id) !== -1; });
var plTitle = el('h2', null, '📂 Плейлист: ' + (plObj ? plObj.title : '')); plTitle.style.marginBottom = '16px';
topBox.appendChild(plTitle);
if (list.length === 0) return showEmpty(area, 'Плейлист пуст', 'Добавьте видео в этот плейлист при просмотре.');
var plg = el('div', 'yt-grid');
list.forEach(function(v){ plg.appendChild(buildVideoCard(v, null)); });
area.appendChild(plg);
return;
}
// 6. Главная страница (Обычные видео + Полка вертикальных Shorts как на YouTube)
if (chipFilter) {
list = list.filter(function(v){
return (v.category || '').toLowerCase().indexOf(chipFilter) !== -1 || (v.title || '').toLowerCase().indexOf(chipFilter) !== -1;
});
}
if (query) {
list = list.filter(function(v){
return (v.title || '').toLowerCase().indexOf(query) !== -1 || (v.author || '').toLowerCase().indexOf(query) !== -1;
});
}
if (list.length === 0) return showEmpty(area, 'Видео пока нету', 'Нажмите «+ Создать» в правом верхнем углу и загрузите первый ролик на GloryTube!');
var regularVids = list.filter(function(v){ return !v.is_short; });
var shortVids = list.filter(function(v){ return v.is_short; });
if (regularVids.length > 0) {
var mainGrid = el('div', 'yt-grid');
regularVids.forEach(function(v){ mainGrid.appendChild(buildVideoCard(v, null)); });
area.appendChild(mainGrid);
}
if (shortVids.length > 0) {
var shHead = el('div', 'shorts-shelf-title', '⚡ Shorts');
area.appendChild(shHead);
var shGrid = el('div', 'shorts-shelf-grid');
shortVids.forEach(function(sv, idx){
var sc = el('div', 'short-v-card');
sc.onclick = function(){ shortIndex = idx; setSection('shorts'); };
var st = el('div', 'short-v-thumb');
var vEl = el('video'); vEl.src = sv.video_url + '#t=0.5'; vEl.muted = true; vEl.preload = 'metadata';
st.appendChild(vEl);
sc.appendChild(st);
var sInfo = el('div', 'short-v-info');
var sTit = el('div', null, sv.title); sTit.style.fontWeight = '800'; sTit.style.fontSize = '14px';
var sMet = el('div', null, '@' + sv.author + ' • ' + (sv.views || 0) + ' просм.'); sMet.style.fontSize = '12px'; sMet.style.color = '#fbbf24'; sMet.style.marginTop = '4px';
sInfo.appendChild(sTit); sInfo.appendChild(sMet);
sc.appendChild(sInfo);
shGrid.appendChild(sc);
});
area.appendChild(shGrid);
}
}
async function loadAllData() {
try {
var r1 = await fetch(SB_URL + '/rest/v1/shorts?select=' + AMP + 'order=created_at.desc', { headers: { 'apikey': SB_KEY } });
var r2 = await fetch(SB_URL + '/rest/v1/video_likes?select=', { headers: { 'apikey': SB_KEY } });
var r3 = await fetch(SB_URL + '/rest/v1/video_dislikes?select=', { headers: { 'apikey': SB_KEY } });
var r4 = await fetch(SB_URL + '/rest/v1/subscriptions?select=', { headers: { 'apikey': SB_KEY } });
var r5 = await fetch(SB_URL + '/rest/v1/watch_later?select=', { headers: { 'apikey': SB_KEY } });
var r6 = await fetch(SB_URL + '/rest/v1/playlists?select=', { headers: { 'apikey': SB_KEY } });
var d1 = await r1.json(); var d2 = await r2.json(); var d3 = await r3.json();
var d4 = await r4.json(); var d5 = await r5.json(); var d6 = await r6.json();
allVideos = Array.isArray(d1) ? d1 : new Array();
allLikes = Array.isArray(d2) ? d2 : new Array();
allDislikes = Array.isArray(d3) ? d3 : new Array();
allSubs = Array.isArray(d4) ? d4 : new Array();
allLater = Array.isArray(d5) ? d5 : new Array();
allPlaylists = Array.isArray(d6) ? d6 : new Array();
var u = getAuth();
if (u) {
var mySubNicks = allSubs.filter(function(s){ return s.subscriber_nick === u.nick; }).map(function(s){ return s.channel_nick; });
var cnt = allVideos.filter(function(v){ return mySubNicks.indexOf(v.author) !== -1; }).length;
var dot = document.getElementById('bell-dot');
if (cnt > 0) { dot.style.display = 'inline-block'; dot.textContent = cnt; }
}
} catch (e) {
allVideos = new Array(); allLikes = new Array(); allDislikes = new Array();
allSubs = new Array(); allLater = new Array(); allPlaylists = new Array();
}
renderSidebarSubs();
renderGrid();
var urlParams = new URLSearchParams(location.search);
var vidParam = parseInt(urlParams.get('v'));
if (vidParam && !currentWatchId) openWatch(vidParam, false);
}
buildShell();
updateUI();
loadAllData();