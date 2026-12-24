'use strict';

/* ══════════════════════════════════════════════════════════════
   当圣诞的晚钟响起 · 交互脚本
   ──────────────────────────────────────────────────────────────
   页面结构：
   · cover / map / quiet / paint / tree 五个场景
   · 弹窗 panel 里承载 故事、来信、散步、热饮、明信片
   · canvas #snow 雪与星光；canvas #ink 手绘星轨
   ══════════════════════════════════════════════════════════════ */

/* ── 小工具 ── */
const $ = s => document.querySelector(s);
const el = id => document.getElementById(id);
const rand = (min, max) => min + Math.random() * (max - min);
const icon = id => '<svg class="i" aria-hidden="true"><use href="#' + id + '"/></svg>';

/* ── 常驻 DOM ── */
const panel = el('panel');
const frame = el('frame');
const stage = el('stage');
const land = el('land');
const music = el('music');
const chime = el('chime');
const snowCanvas = el('snow');
const inkCanvas = el('ink');
const skyCtx = snowCanvas.getContext('2d');
const inkCtx = inkCanvas.getContext('2d');

const portrait = matchMedia('(max-aspect-ratio: 9/10)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ── 小镇数据 ── */
/* 地图图钉：[id, 标题, 图标, 桌面 x, 桌面 y, 竖屏 x, 竖屏 y]（均为场景比例） */
const PINS = [
  ['clock', '听晚钟', 'clock', .202, .295, .215, .43],
  ['cat', '布偶邮差', 'paw', .191, .616, .235, .652],
  ['art', '星光画室', 'draw', .725, .392, .782, .43],
  ['walk', '雪夜漫步', 'street', .50, .806, .582, .81],
  ['cafe', '热饮小铺', 'cocoa', .65, .65, .788, .664],
  ['music', '音乐小屋', 'note', .414, .522, .496, .533],
];

/* 橱窗灯串：[桌面 x, 桌面 y, 竖屏 x, 竖屏 y] */
const LAMPS = [
  [.813, .28, .75, .533], [.852, .315, .85, .552], [.826, .37, .78, .588],
  [.804, .435, .836, .607], [.874, .457, .731, .612], [.826, .51, .77, .637],
  [.895, .549, .868, .636], [.785, .58, .702, .665], [.832, .637, .793, .666],
  [.89, .68, .92, .71], [.737, .708, .631, .725], [.787, .74, .67, .7],
  [.872, .774, .829, .725],
];

/* 画里可以直接点的地方：[去处, 桌面 x, y, 宽, 高, 竖屏 x, y, 宽, 高] */
const LANDMARKS = [
  ['letter', .252, .88, .05, .05, .345, .788, .074, .026],
  ['cat', .18, .76, .065, .155, .205, .736, .085, .08],
  ['clock', .20, .278, .047, .151, .22, .49, .055, .079],
  ['star', .836, .196, .05, .09, .8, .48, .066, .045],
  ['cafe', .052, .596, .06, .139, .056, .65, .085, .069],
  ['walk', .493, .834, .13, .119, .57, .803, .15, .093],
  ['art', .84, .525, .093, .258, .799, .62, .115, .091],
];

/* 布偶猫与钟楼的故事：[配图序号, 标题, 正文, 选项, 附加画面] */
const STORIES = {
  cat: [0, '布偶邮差，送信中',
    '“请问是青灯吗？有一封你的信。”<br>布偶猫把爪子按在信封上，一脸认真。鼻尖还顶着一片雪花。',
    [['替它拂掉雪花', 'pat'], ['直接读信', 'letter']]],
  pat: [1, '签收成功 ^ω^',
    '啪嗒，落下一枚梅花印。屋檐下，一颗红蓝小球吊在细细的蛛丝上。',
    [['拆开信', 'letter'], ['再摸一下', 'purr']], 'parcel'],
  purr: [1, '呼噜，呼噜……',
    '它把额头往你掌心里送了送，又低头去拱画本。',
    [['去画室', 'art'], ['先读信', 'letter']]],
  clock: [2, '晚钟 · 19:26',
    '钟楼的指针停在了这一分钟。要让它再响一次吗？',
    [['敲响晚钟', 'rewind'], ['回到小镇', 'map']]],
  art: [3, '青灯的画室',
    '画本翻到了第三十九页。布偶猫坐得笔直，蝴蝶结倒是歪了。',
    [['拿起画笔', 'paint'], ['回到小镇', 'map']]],
};

/* 挂在猫身边的红蓝小球（pat 画面） */
const PARCEL = '<svg class="drops" viewBox="0 0 100 128" aria-hidden="true"><path d="M50-15V59" stroke="white" stroke-width="1.4"/><path d="M50 12L36-4M50 24L68-2M50 6L60-5" stroke="#fff" stroke-width="1.2" fill="none"/><circle cx="50" cy="54" r="6.5" stroke="#f6c888" stroke-width="3" fill="none"/><circle cx="50" cy="90" r="33" fill="#1248a3" stroke="#ffc772" stroke-width="2"/><path d="M50 57a33 33 0 0 1 0 66q14-19-1-33t1-33" fill="#cc2539"/><g fill="none" stroke="#fff" stroke-width="1.2" opacity=".95"><path d="M50 58v64M18 90h64M27 67l46 46M27 113l46-46"/><path d="M50 66Q52 75 67 73Q65 86 74 90Q65 93 67 107Q54 105 50 114Q46 105 33 107Q35 94 26 90Q35 86 33 73Q47 75 50 66ZM50 76Q52 82 60 80Q59 88 64 90Q59 93 60 100Q52 99 50 104Q48 99 40 100Q41 93 36 90Q41 87 40 80Q47 82 50 76"/></g><circle cx="37" cy="71" r="5" fill="#fff" opacity=".55"/></svg>';

/* 信纸右上角的邮戳 */
const POSTMARK = '<svg class="mark" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#a64e39" stroke-width="1.7"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="42"/><path d="M13 39H87M13 59H87M50 12v22M39 23h22M42 15l16 16M42 31l16-16M28 77h9m26 0h9"/></g><g text-anchor="middle" font-family="Georgia,serif" fill="#a64e39"><text x="50" y="54" font-size="14.5">24 DEC</text><text x="50" y="72" font-size="13">2026</text><text x="50" y="87" font-size="11">✦</text></g></svg>';

/* 写给青灯的信 */
const LETTER = '<article class="page">' + POSTMARK +
  ' <h2 id="heading">写给青灯</h2>' +
  ' <p>圣诞快乐！</p>' +
  ' <p>有点好奇，你画完一张画，会不会忍不住再点开一次，放大看看自己最得意的那一小块？</p>' +
  ' <p>回想起今年的一些日子，好像也是这样。散步时聊过的话题、一起吃过的美食😋，还有那些原本我一窍不通，现在居然也能聊上几句的乙游，都是些挺有意思的小事。</p>' +
  ' <p>跟你东一句西一句地聊着，一个原本很普通的晚上，也能过得挺开心。有时候话题跳得太远，都忘了最开始在聊些什么。</p>' +
  ' <p>看到一些有趣的东西，也会想，这个好像可以分享给你。</p>' +
  ' <p>如果快乐也能像画画一样，一笔一笔地积攒起来，那今年的画布上，应该已经留下了不少好看的颜色。</p>' +
  ' <p>做了这么一座小镇，里面藏了一些小细节，希望你逛得开心。</p>' +
  ' <p>希望新的一年，你喜欢的作品不要烂尾，想买的东西恰好有货，偶尔想睡个懒觉的时候，也刚好没什么事情要忙，也可以遇见更多有趣的人与有趣的事。</p>' +
  ' <p>愿你有好多画完了还想再看一眼的画，也有好多过完了还想再过一遍的日子。</p>' +
  ' <p>当然，普普通通的日子也很好。吃点喜欢的东西，做点喜欢的事，晚上躺在床上，觉得今天过得还不错。</p>' +
  ' <p>希望这样的日子，你以后可以遇见很多很多。</p>' +
  ' <p class="sign"><span>SZY</span><small>2026.12.24</small></p>' +
  ' <button class="fold" data-act="map">收好这封信</button>' +
  '</article>';

/* 雪夜小铺的菜单 */
const MENU = [
  { title: '热奶茶', name: '猫爪奶茶', snack: '猫爪饼干', ticket: '夜宵券' },
  { title: '热可可', name: '雪顶可可', snack: '巧克力', ticket: 'Re:0 续杯券' },
];

/* 圣诞树挂饰：[名字, 提示, 亮色, 主色, 暗色, 桌面 x, 桌面 y, 竖屏 x, 竖屏 y] */
const DECORATIONS = [
  ['薄荷音符', '《太陽系デスコ》送来一颗薄荷星', '#62eee0', '#008176', '#003743', .837, .361, .801, .556],
  ['格纹蝴蝶结', '和小猫围巾上的蝴蝶结是同款', '#dcb3ff', '#8e53a6', '#39285a', .804, .49, .739, .609],
  ['蛛丝彩球', '一位好邻居刚刚从树顶荡了过去', '#ff9476', '#bd253a', '#520929', .88, .552, .856, .64],
  ['猫爪印', '一枚刚刚从雪地里捡来的小爪印', '#ffda94', '#ce792e', '#80341d', .82, .666, .729, .691],
];

/* 三张唱片仅作封套陈列，八音盒沿用小镇本身的背景音乐。 */
const SLEEVES = [
  { name: '太陽系デスコ', by: 'ナユタン星人 / 初音ミク', image: 'assets/solar.webp', tint: '#a84231', alt: '一颗笑着的太阳，身边绕着小行星' },
  { name: '幽霊東京', by: 'Ayase', image: 'assets/tokyo.webp', tint: '#51317c', alt: '透明伞下，霓虹倒映在深夜的雨里' },
  { name: 'DAYBREAK FRONTLINE', by: 'Orangestar / IA', image: 'assets/dawn.webp', tint: '#525a91', alt: '蓝色小卡车驶向晨光里的地平线' },
];

/* ── 运行状态 ── */
const state = {
  page: 'cover',
  W: 0, H: 0, lw: 0, lh: 0,
  playing: false,
  resetAt: -1e5,
  toastTimer: 0,
  signed: false,
  drink: 0,
  sleeve: 0,
  lastCardURL: null,
};

/* 弹窗打开前的焦点，关闭后归还 */
let prevFocus = null;

/* ══════════════════════════════════════════════════════════════
   场景切换、提示与声音
   ══════════════════════════════════════════════════════════════ */

function say(message, duration = 2300) {
  clearTimeout(state.toastTimer);
  const toast = el('toast');
  toast.textContent = message;
  toast.classList.add('show');
  state.toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

function clearToast() {
  const toast = el('toast');
  toast.classList.remove('show');
  toast.textContent = '';
}

function go(dest) {
  stage.style.cursor = '';
  if (panel.open) panel.close();
  state.page = dest;
  document.body.dataset.page = dest;
  for (const name of ['cover', 'map', 'paint', 'tree']) el(name).hidden = name !== dest;
  el('return').hidden = dest !== 'quiet';
  el('home').hidden = dest === 'cover';
  el('afterbell').hidden = dest !== 'quiet';
  if (dest === 'paint') $('.painttip').style.opacity = strokes.length ? 0 : 1;
  clearToast();
}

function updateBoxButton() {
  const btn = el('musicBox');
  if (!btn) return;
  btn.textContent = state.playing ? '暂停八音盒' : '听小镇八音盒';
  btn.setAttribute('aria-pressed', String(state.playing));
}

function soundUI(on) {

  state.playing = on;
  updateBoxButton();
  el('sound').setAttribute('aria-pressed', String(on));
  el('sound').setAttribute('aria-label', on ? '关闭声音' : '开启音乐和钟声');
}

music.volume = .7;
chime.volume = .86;

el('sound').onclick = () => {
  if (state.playing) {
    music.pause();
    chime.pause();
    soundUI(false);
    say('已关闭声音', 1350);
  } else {
    soundUI(true);
    music.play()
      .then(() => { if (state.playing) say('正在播放 · 初雪八音盒', 1700); })
      .catch(() => {
        if (state.playing) {
          soundUI(false);
          if (el('musicBox') && panel.open) el('musicBox').textContent = '重试八音盒';
          else say('音乐暂时没能响起，请再点一次');
        }
      });
  }
};

function bell() {
  chime.currentTime = 0;
  chime.play().catch(() => say('轻点音符，再听一次晚钟吧'));
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    music.pause();
    chime.pause();
  } else if (state.playing) {
    music.play().catch(() => soundUI(false));
  }
});

/* ══════════════════════════════════════════════════════════════
   弹窗
   ══════════════════════════════════════════════════════════════ */

if (!panel.close) {
  panel.close = () => {
    panel.removeAttribute('open');
    panel.dispatchEvent(new Event('close'));
  };
}

function openDialog() {
  if (!panel.open) {
    prevFocus = document.activeElement;
    if (panel.showModal) panel.showModal();
    else panel.setAttribute('open', '');
  }
  panel.scrollTop = 0;
  frame.scrollTop = 0;
  const heading = el('heading');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

panel.addEventListener('click', e => {
  if (e.target !== panel) return;
  const r = panel.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
});

panel.addEventListener('close', () => {
  if ((state.page === 'cover' || state.page === 'map') && prevFocus && prevFocus.offsetParent !== null) {
    prevFocus.focus({ preventScroll: true });
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !panel.open && state.page !== 'cover') {
    go(state.page === 'map' ? 'cover' : 'map');
  }
});

/* ══════════════════════════════════════════════════════════════
   故事与来信
   ══════════════════════════════════════════════════════════════ */

function openStory(id) {
  panel.className = id === 'letter' ? 'paper' : '';
  if (id === 'walk') return visitLane();
  if (id === 'cafe') return teaShop();
  if (id === 'music') return recordShelf();
  if (id === 'globe') return snowGlobe();
  if (id === 'letter') {
    frame.innerHTML = LETTER;
    if (state.signed) {
      $('.sign').insertAdjacentHTML('afterbegin', '<span class="stamp">' + icon('paw') + '</span>');
    }
  } else {
    const [pic, title, content, choices, extra = ''] = STORIES[id];
    const imageStyle = 'class="still" style="--picture:' + (pic % 2) * 100 + '% ' + Math.floor(pic / 2) * 100 + '%"';
    const isCat = id === 'cat' || id === 'pat';
    const picture = isCat
      ? '<button ' + imageStyle + ' aria-label="' + (id === 'cat' ? '拂掉鼻尖的雪花' : '再摸摸猫') + '" data-act="' + (id === 'cat' ? 'pat' : 'purr') + '">' + (extra === 'parcel' ? PARCEL : '') + '</button>'
      : '<div ' + imageStyle + ' aria-hidden="true"></div>';
    frame.innerHTML = picture +
      '<div class="story"><h2 id="heading">' + title + '</h2><p>' + content + '</p>' +
      '<div class="choices">' + choices.map(([label, to]) => '<button data-act="' + to + '">' + label + '</button>').join('') + '</div></div>';
  }
  openDialog();
}

frame.addEventListener('click', e => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const next = btn.dataset.act;
  if (next === 'rewind') {
    go('quiet');
    bell();
    state.resetAt = performance.now();
    el('afterbell').innerHTML = '<div class="time">19:26</div><p>愿你喜欢的每个故事，<br>都能再多一篇番外。</p>';
    setTimeout(() => { if (state.page === 'quiet') starShower(); }, 1750);
  } else if (next === 'window') {
    frostedGlass();
  } else if (next === 'edit') {
    panel.close();
  } else if (next === 'paint' || next === 'map') {
    go(next);
  } else {
    if (next === 'pat') state.signed = true;
    openStory(next);
  }
});

/* ══════════════════════════════════════════════════════════════
   雪、星光与手绘星轨
   ══════════════════════════════════════════════════════════════ */

let flakes = [];
let stars = [];
let bits = [];
let strokes = [];
let pen = null;
let inkColor = '#6fffe7';
let inkQueued = false;
let onFrame = null;   /* 由挂饰模块挂上的“每帧附加绘制” */

function sparkle(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x + r * .06, y - r * .1, x + r * .72, y);
  g.quadraticCurveTo(x + r * .1, y + r * .04, x, y + r);
  g.quadraticCurveTo(x - r * .1, y + r * .03, x - r * .72, y);
  g.quadraticCurveTo(x - r * .06, y - r * .15, x, y - r);
  g.fill();
}

/* ── 手绘星轨 ── */
function paintStroke(line) {
  const pts = line.p;
  inkCtx.save();
  inkCtx.strokeStyle = line.c;
  inkCtx.shadowColor = line.c;
  inkCtx.shadowBlur = 9;
  inkCtx.lineCap = 'round';
  inkCtx.lineJoin = 'round';
  inkCtx.lineWidth = 2.2;
  inkCtx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const x = pts[i][0] * state.W, y = pts[i][1] * state.H;
    if (!i) inkCtx.moveTo(x, y);
    else inkCtx.lineTo(x, y);
  }
  inkCtx.stroke();
  for (let j = 0; j < pts.length; j += 13) {
    sparkle(inkCtx, pts[j][0] * state.W, pts[j][1] * state.H, j ? 4.8 : 9, line.c);
  }
  inkCtx.restore();
}

function redrawInk() {
  inkCtx.clearRect(0, 0, state.W, state.H);
  strokes.forEach(paintStroke);
  el('undo').disabled = el('clear').disabled = !strokes.length;
}

inkCanvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || state.page !== 'paint') return;
  inkCanvas.setPointerCapture(e.pointerId);
  pen = { c: inkColor, p: [[e.clientX / state.W, e.clientY / state.H]] };
  strokes.push(pen);
  if (strokes.length > 480) strokes.shift();
  $('.painttip').style.opacity = 0;
  redrawInk();
});

inkCanvas.addEventListener('pointermove', e => {
  if (!e.isPrimary || !pen || state.page !== 'paint') return;
  const pts = pen.p, prev = pts[pts.length - 1];
  if (Math.hypot(e.clientX - prev[0] * state.W, e.clientY - prev[1] * state.H) < 3) return;
  pts.push([e.clientX / state.W, e.clientY / state.H]);
  if (!inkQueued) {
    inkQueued = true;
    requestAnimationFrame(() => { redrawInk(); inkQueued = false; });
  }
});

const liftPen = () => { pen = null; };
inkCanvas.addEventListener('lostpointercapture', liftPen);
inkCanvas.addEventListener('pointerup', liftPen);
inkCanvas.addEventListener('pointercancel', liftPen);

document.querySelectorAll('.swatch').forEach(sw => {
  sw.style.setProperty('--tone', sw.dataset.color);
  sw.onclick = () => {
    inkColor = sw.dataset.color;
    document.querySelectorAll('.swatch').forEach(other => {
      other.classList.remove('selected');
      other.setAttribute('aria-pressed', 'false');
    });
    sw.classList.add('selected');
    sw.setAttribute('aria-pressed', 'true');
  };
});

el('undo').onclick = () => {
  pen = null;
  strokes.pop();
  redrawInk();
  if (!strokes.length) $('.painttip').style.opacity = 1;
};

el('clear').onclick = () => {
  pen = null;
  strokes = [];
  redrawInk();
  $('.painttip').style.opacity = 1;
};

/* ── 布局：场景尺寸、图钉、灯串、粒子 ── */
function layout() {
  const W = state.W = stage.clientWidth;
  const H = state.H = stage.clientHeight;
  const port = portrait.matches;

  const lw = state.lw = port
    ? Math.min(1.17 * W, Math.max(W, H * .46))
    : Math.min(1.29 * W, Math.max(W, 1.69 * H));
  const lh = state.lh = port
    ? Math.max(H, Math.min(1.14 * H, W / .56))
    : Math.max(H, Math.min(1.18 * H, W / 1.95));

  land.style.width = lw + 'px';
  land.style.height = lh + 'px';

  pinButtons.forEach((btn, i) => {
    const p = PINS[i];
    const id = p[0];
    let left = W / 2 + lw * (p[port ? 5 : 3] - .5);
    let top = H / 2 + lh * (p[port ? 6 : 4] - .5);
    const margin = port ? 58 : 72;

    if (port && id === 'walk') { top = H * (H <= 610 ? .803 : .812); left = W * .61; }
    if (port && H < 720 && id === 'cat') top = H * .655;
    if (port && H < 720 && id === 'clock') top = H * .421;
    if (port && H < 720 && id === 'art') top = H * .421;
    if (!port && H < 560 && id === 'walk') { top = H * .74; left = W * .455; }
    if (!port && H < 560 && id === 'cafe') { top = H * .68; left = W * .712; }
    if (!port && H < 560 && id === 'art') { top = Math.max(122, H * .31); left = W * .69; }
    if (id === 'cat' && port) { left += W * .008; top -= H * .011; }
    if (H < 560 && !port && id === 'clock') { left += 24; top = Math.max(122, top); }
    if (H < 560 && !port && id === 'cat') { top -= 8; left += W * .04; }
    if (!port && H < 560 && id === 'music') { top = H * .50; left = W * .36; }

    btn.style.left = Math.max(margin, Math.min(W - margin, left)) + 'px';
    btn.style.top = top + 'px';
  });

  bulbs.forEach((b, i) => {
    b.style.left = LAMPS[i][port ? 2 : 0] * 100 + '%';
    b.style.top = LAMPS[i][port ? 3 : 1] * 100 + '%';
  });

  const dpr = Math.min(devicePixelRatio || 1, 2);
  for (const g of [skyCtx, inkCtx]) {
    g.canvas.width = W * dpr;
    g.canvas.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  redrawInk();

  flakes = Array.from({ length: Math.min(260, Math.max(80, W * H / 6200)) }, () => {
    const z = Math.random() ** 2;
    return { x: rand(0, W), y: rand(0, H), r: .5 + z * 1.95, s: 15 + 35 * z, a: rand(.23, .88), phase: rand(0, 6.28), z };
  });
  stars = Array.from({ length: 39 }, () => ({
    x: rand(.06, .94) * W,
    y: rand(.025, port ? .47 : .55) * H,
    r: rand(1.6, 6.4),
    phase: rand(0, 6.28),
  }));

  if (calm.matches) drawFrame(performance.now(), 0);
}

/* ── 星光雨（钟声回响 / 点击树梢 / 挂好挂饰时） ── */
function starShower() {
  if (calm.matches) return;
  for (let i = 0; i < 39; i++) {
    bits.push({
      x: rand(state.W * .08, state.W * .92),
      y: rand(-120, 0),
      speed: rand(80, 220),
      a: rand(0, 6.28),
      r: rand(4, 13),
      color: ['#fff3b4', '#fff6eb', '#afeef6', '#e5bfff'][i % 4],
    });
  }
}

function drawFrame(t, dt) {
  const W = state.W, H = state.H;
  skyCtx.clearRect(0, 0, W, H);
  const elapsed = t - state.resetAt;

  if (onFrame) onFrame(skyCtx);

  /* 敲响晚钟的瞬间：雪先被吸上去，再轻轻落回 */
  const speed = state.page !== 'quiet' ? 1 : elapsed < 1700 ? -5.6 : elapsed < 3750 ? 2.55 : 1;

  for (const s of stars) {
    skyCtx.globalAlpha = .16 + .57 * (.5 + Math.sin(t / 1100 + s.phase) * .5);
    sparkle(skyCtx, s.x, s.y, s.r, '#ffeac2');
  }

  skyCtx.fillStyle = '#fffcf8';
  for (const f of flakes) {
    f.y += f.s * dt * speed;
    f.x += dt * (6 + Math.sin(t / 1650 + f.phase) * 12) * speed;
    if (f.y > H + 6) f.y = -5;
    if (f.y < -6) f.y = H + 5;
    if (f.x > W + 5) f.x = -4;
    if (f.x < -5) f.x = W + 4;
    skyCtx.globalAlpha = f.a * (.78 + .21 * Math.cos(f.phase + t / 830));
    skyCtx.beginPath();
    skyCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    skyCtx.fill();
    if (f.r > 1.8) {
      skyCtx.globalAlpha = .105;
      skyCtx.beginPath();
      skyCtx.arc(f.x, f.y, f.r * 1.8, 0, Math.PI * 2);
      skyCtx.fill();
    }
  }

  if (bits.length) {
    for (const p of bits) {
      p.y += p.speed * dt;
      p.x += Math.sin(t / 370 + p.a) * dt * 29;
      skyCtx.globalAlpha = .64 + .35 * Math.sin(t / 240 + p.a);
      sparkle(skyCtx, p.x, p.y, p.r, p.color);
    }
    bits = bits.filter(p => p.y < H + 20);
  }
  skyCtx.globalAlpha = 1;
}

let lastTick = 0;
function tick(t) {
  if (!calm.matches && t - lastTick > 26) {
    drawFrame(t, Math.min(.06, (t - lastTick) / 1000));
    lastTick = t;
  }
  requestAnimationFrame(tick);
}

/* ══════════════════════════════════════════════════════════════
   画里的热点（封面上也能直接点）
   ══════════════════════════════════════════════════════════════ */

function landmarkAt(e) {
  if ((state.page !== 'cover' && state.page !== 'map') || panel.open || e.target.closest('button')) return null;
  const dx = (e.clientX - state.W * .5) / state.lw + .5;
  const dy = (e.clientY - state.H * .5) / state.lh + .5;
  const k = portrait.matches ? 5 : 1;
  for (const a of LANDMARKS) {
    if (Math.abs(dx - a[k]) < Math.max(a[k + 2], 18 / state.lw) && Math.abs(dy - a[k + 1]) < Math.max(a[k + 3], 18 / state.lh)) return a[0];
  }
  return null;
}

stage.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && state.page !== 'paint') stage.style.cursor = landmarkAt(e) ? 'pointer' : '';
});

stage.addEventListener('click', e => {
  const dest = landmarkAt(e);
  if (dest === 'star') {
    starShower();
    say('✦  39 颗星星，从树梢落下来了  ✦');
  } else if (dest) {
    openStory(dest);
  }
});

/* ══════════════════════════════════════════════════════════════
   把当前的画室画面做成一张可以带走的明信片
   ══════════════════════════════════════════════════════════════ */

async function makePostcard() {
  const image = el('town');
  try {
    if (!image.complete) await image.decode();
    await document.fonts.ready;
    if (state.page !== 'paint') return;

    const W = state.W, H = state.H, lw = state.lw, lh = state.lh;
    const s = Math.min(3, 2100 / Math.max(W, H));
    const paper = document.createElement('canvas');
    const iw = Math.round(W * s);
    const ih = Math.round(H * s);
    const pad = Math.round(Math.min(iw, ih) * .022);
    const foot = Math.round(Math.min(iw, ih) * .115);
    const w = paper.width = iw + 2 * pad;
    paper.height = ih + foot + 2 * pad;
    const g = paper.getContext('2d');

    g.fillStyle = '#fcf0d9';
    g.fillRect(0, 0, w, paper.height);

    const x = (w - pad * 2) / W;
    g.save();
    g.translate(pad, pad);
    g.scale(x, s);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();

    /* 雪夜小镇 */
    g.drawImage(image, (W - lw) / 2, (H - lh) / 2, lw, lh);

    /* 钟楼表盘（重新画一遍，保证清晰） */
    const dial = el('clockFace').getBoundingClientRect();
    g.save();
    g.translate(dial.x + dial.width / 2, dial.y + dial.height / 2);
    g.scale(dial.width / 100, dial.height / 100);
    g.fillStyle = '#ffd27b';
    g.strokeStyle = '#824421';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(0, 0, 47, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    for (let i = 0; i < 12; i++) {
      g.beginPath();
      g.moveTo(0, 36);
      g.lineTo(0, 43);
      g.stroke();
      g.rotate(Math.PI / 6);
    }
    g.strokeStyle = '#583016';
    g.lineWidth = 4.8;
    g.beginPath();
    g.moveTo(-19, 19);
    g.lineTo(0, 0);
    g.lineTo(14, 31);
    g.stroke();
    g.restore();

    /* 雪与星轨 */
    g.drawImage(snowCanvas, 0, 0, W, H);
    g.drawImage(inkCanvas, 0, 0, W, H);
    g.restore();

    /* 底边的题字 */
    g.fillStyle = '#693f29';
    g.textBaseline = 'middle';
    g.font = Math.round(foot * .35) + 'px Winter, serif';
    g.fillText('青灯的平安夜', pad * 1.35, ih + pad + foot * .62);
    g.font = 'italic ' + Math.round(foot * .39) + 'px Noel, Georgia, serif';
    g.textAlign = 'right';
    g.fillText('December 24  ·  19:26', w - pad * 1.35, ih + pad + foot * .62);

    const data = paper.toDataURL('image/jpeg', .94);
    if (data === 'data:,') throw Error('canvas');

    panel.className = 'preview';
    frame.innerHTML = '<div class="card"><h2 id="heading">青灯的明信片</h2><img id="print" alt="布偶猫和你画的星空"><p>手机上也可以长按明信片保存</p><div class="choices"><a id="saveCard" download="青灯的平安夜.jpg">保存图片</a><button data-act="edit">接着画</button><button data-act="map">回小镇</button></div></div>';

    if (state.lastCardURL) {
      URL.revokeObjectURL(state.lastCardURL);
      state.lastCardURL = null;
    }
    const card = el('print'), save = el('saveCard');
    card.src = data;
    save.href = data;
    if (paper.toBlob && URL.createObjectURL) {
      paper.toBlob(blob => {
        if (!blob || !save.isConnected) return;
        state.lastCardURL = URL.createObjectURL(blob);
        save.href = state.lastCardURL;
      }, 'image/jpeg', .94);
    }
    save.addEventListener('click', () => {
      const note = frame.querySelector('.card p');
      if (note) note.textContent = matchMedia('(pointer: coarse)').matches
        ? '若未弹出下载，请长按上方图片保存'
        : '也可以右键点击图片，选择「图片另存为」';
    });
    openDialog();
  } catch (err) {
    say('暂时无法生成图片，画还在。请再试一次。');
  }
}

/* ══════════════════════════════════════════════════════════════
   雪夜漫步 · 起雾的窗 · 热饮小铺
   ══════════════════════════════════════════════════════════════ */

const lanePicture = (n, alt, child = '') =>
  '<div class="still outing" data-view="' + n + '" role="img" aria-label="' + alt + '">' + child + '</div>';
const actBtn = (next, label) => '<button data-act="' + next + '">' + label + '</button>';
const homeStop = actBtn('map', '回到小镇');

function visitLane() {
  // 路牌出现时预载橱窗，水雾始终由下一屏的画布单独绘制。
  const display = new Image();
  display.src = 'assets/window.webp';
  frame.innerHTML = lanePicture(0, '红围巾的布偶猫回头等在雪地里',
    '<span class="signpost"><span>星期五小路</span><small>FRIDAY LANE</small></span>') +
    '<div class="story"><h2 id="heading">雪夜漫步</h2><p class="center">一串小爪印，拐进了亮灯的那条街。</p>' +
    '<div class="choices">' + actBtn('window', '跟着脚印走') + homeStop + '</div></div>';
  openDialog();
}

function recordShelf() {
  const arrow = '<svg viewBox="0 0 24 24" class="i" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg>';
  frame.innerHTML = '<section class="story cabinet">' +
    '<h2 id="heading">音乐小屋</h2><small class="label">✦　NOËL RECORDS　✦</small>' +
    '<div class="shelf"><button class="flip" id="backRecord" aria-label="上一张封面">' + arrow + '</button>' +
    '<button class="case" aria-label="翻到下一张唱片" id="jacket"><span class="vinyl"></span><span class="cover-print"><img id="sleeveArt" alt="" draggable="false"></span></button>' +
    '<button class="flip" id="nextRecord" aria-label="下一张封面">' + arrow + '</button></div>' +
    '<div class="albumText" aria-live="polite" aria-atomic="true"><b id="trackName"></b><span id="artistName"></span></div>' +
    '<div class="thumbnails" role="group" aria-label="选一张封面">' +
    SLEEVES.map((s,i) => '<button data-album="' + i + '" aria-label="' + s.name + '"><img alt="" src="' + s.image + '" draggable="false"></button>').join('') +
    '</div><div class="choices"><button id="musicBox"></button>' + homeStop + '</div></section>';
  const jacket = el('jacket'), art = el('sleeveArt');
  const buttons = Array.from(frame.querySelectorAll('[data-album]'));
  function choose(n) {
    const prev = state.sleeve;
    const i = state.sleeve = (n + SLEEVES.length) % SLEEVES.length;
    const entry = SLEEVES[i];
    frame.querySelector('.cabinet').style.setProperty('--tint',entry.tint);
    art.alt = entry.alt;
    art.src = entry.image;
    el('trackName').textContent = entry.name;
    el('artistName').textContent = entry.by;
    buttons.forEach((b, idx) => b.setAttribute('aria-pressed', String(i === idx)));
    if (prev !== i && !calm.matches && jacket.animate) {
      jacket.animate([{opacity:.52,transform:'translateY(-5px) rotate(-3deg)'},{opacity:1,transform:'none'}], {duration:300,easing:'ease-out'});
    }
  }
  el('backRecord').onclick = () => choose(state.sleeve - 1);
  el('nextRecord').onclick = () => choose(state.sleeve + 1);
  buttons.forEach((b,i) => b.onclick = () => choose(i));
  let start = null, swiped = false;
  jacket.onpointerdown = e => {
    if (!e.isPrimary) return;
    swiped = false;
    start = e.clientX;
    jacket.setPointerCapture(e.pointerId);
  };
  jacket.onpointercancel = () => { start = null; };
  jacket.onpointerup = e => {
    if (start === null || !e.isPrimary) return;
    const dx = e.clientX - start;
    start = null;
    if (Math.abs(dx) < 32) return;
    swiped = true;
    choose(state.sleeve + (dx < 0 ? 1 : -1));
  };
  jacket.onclick = e => { if (!swiped || !e.detail) choose(state.sleeve + 1); swiped = false; };
  frame.querySelector('.cabinet').onkeydown = e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    choose(state.sleeve + (e.key === 'ArrowRight' ? 1 : -1));
  };
  el('musicBox').onclick = () => el('sound').click();
  updateBoxButton();
  choose(state.sleeve);
  openDialog();
}

function frostedGlass() {
  frame.innerHTML = '<div class="showcase"><img id="displayToy" class="shop-art" alt="" src="assets/window.webp" draggable="false">' +
    '<canvas id="mist" width="720" height="480" aria-hidden="true"></canvas></div>' +
    '<div class="story pane"><h2 id="heading">街角的橱窗</h2><p class="center">用手指擦一擦玻璃上的雾。</p>' +
    '<div class="choices"><button id="sweep">一口气擦亮</button>' + homeStop + '</div></div>';
  openDialog();

  const surface = el('mist');
  const g = surface.getContext('2d');

  /* 先画一层起雾的玻璃：底色、暖光、冰晶、边缘的窗花 */
  const frost = g.createLinearGradient(0, 0, 0, 480);
  frost.addColorStop(0, '#b6c7eb');
  frost.addColorStop(.5, '#839bbd');
  frost.addColorStop(1, '#e6c1a0');
  g.fillStyle = frost;
  g.fillRect(0, 0, 720, 480);

  for (let i = 0; i < 45; i++) {
    const x = rand(0, 720), y = rand(100, 398), r = rand(25, 98);
    const glow = g.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, ['#ffbf9170', '#ffeac7a6', '#fff4b558', '#c9e5ff70', '#e2adf679'][i % 5]);
    glow.addColorStop(1, '#ffffff00');
    g.fillStyle = glow;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  g.fillStyle = '#ffffff63';
  for (let n = 0; n < 3200; n++) {
    const x = Math.random() * 720, y = Math.random() * 480;
    g.beginPath();
    g.arc(x, y, rand(.15, n % 25 === 0 ? 3 : 1.15), 0, Math.PI * 2);
    g.fill();
  }

  for (let n = 0; n < 47; n++) {
    const x = rand(0, 720), y = n % 2 ? rand(-25, 50) : rand(420, 505);
    g.save();
    g.translate(x, y);
    g.rotate(rand(0, 3));
    const r = rand(7, 28);
    g.beginPath();
    for (let j = 0; j < 6; j++) {
      g.moveTo(0, 0);
      g.lineTo(0, r);
      g.moveTo(-r / 5, r * .48);
      g.lineTo(0, r * .69);
      g.lineTo(r / 5, r * .48);
      g.rotate(Math.PI / 3);
    }
    g.strokeStyle = '#f7fcff91';
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();
  }

  let lastPoint = null, finished = false, activeId = null;
  const visited = new Set();

  function reveal() {
    if (finished) return;
    finished = true;
    surface.classList.add('clear');
    const display = el('displayToy');
    display.alt = '白裙银冠的初音未来手办，裙边是一圈钟面刻度';
    const pane = frame.querySelector('.pane');
    pane.innerHTML = '<h2 id="heading">橱窗里的 Miku</h2><div class="choices">' + actBtn('cafe', '去喝点热的') + homeStop + '</div>';
    if (!display.complete) pane.setAttribute('aria-busy','true');
    const loaded = () => pane.removeAttribute('aria-busy');
    const failed = () => {
      if (!display.isConnected) return;
      loaded();
      const retry = document.createElement('button');
      retry.textContent = '重新加载橱窗';
      retry.onclick = () => {
        retry.remove();
        display.src = 'assets/window.webp';
      };
      pane.querySelector('.choices').prepend(retry);
    };
    display.onload = loaded;
    display.onerror = failed;
    if (display.complete && !display.naturalWidth) failed();
    const heading = el('heading');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  function wipe(e) {
    if (finished) return;
    const b = surface.getBoundingClientRect();
    const x = (e.clientX - b.left) * 720 / b.width;
    const y = (e.clientY - b.top) * 480 / b.height;
    const [ox, oy] = lastPoint || [x, y];
    const steps = Math.min(70, Math.max(1, Math.ceil(Math.hypot(x - ox, y - oy) / 12)));
    g.globalCompositeOperation = 'destination-out';
    for (let j = 1; j <= steps; j++) {
      const u = ox + (x - ox) * j / steps;
      const v = oy + (y - oy) * j / steps;
      const stroke = g.createRadialGradient(u, v, 40, u, v, 71);
      stroke.addColorStop(0, '#000');
      stroke.addColorStop(1, '#0000');
      g.fillStyle = stroke;
      g.fillRect(u - 72, v - 72, 144, 144);
      for (let l = -2; l <= 2; l++) {
        for (let k = -2; k <= 2; k++) {
          const a = Math.floor(u / 24) + k, c = Math.floor(v / 24) + l;
          if (k * k + l * l < 6 && a >= 0 && a < 30 && c >= 0 && c < 20) visited.add(c * 30 + a);
        }
      }
    }
    lastPoint = [x, y];
    if (visited.size >= 110) reveal();
  }

  surface.addEventListener('pointerdown', e => {
    if (!e.isPrimary || finished) return;
    activeId = e.pointerId;
    surface.setPointerCapture(activeId);
    lastPoint = null;
    wipe(e);
  });
  surface.addEventListener('pointermove', e => { if (activeId === e.pointerId) wipe(e); });
  const stop = () => { lastPoint = null; activeId = null; };
  surface.addEventListener('lostpointercapture', stop);
  surface.addEventListener('pointerup', stop);
  surface.addEventListener('pointercancel', stop);

  el('sweep').onclick = reveal;
}

const counter = () => '<div class="counter">' +
  lanePicture(state.drink + 2, '热饮', '<div class="aroma"><i></i><i></i><i></i></div>') +
  '<button class="trinket" data-act="globe" aria-label="看看柜台上的水晶球"><img src="assets/globe.webp" alt=""><span aria-hidden="true">✦</span></button></div>';

function teaShop() {
  frame.innerHTML = counter() +
    '<div class="story tea"><h2 id="heading">热饮小铺</h2><div class="flavors" role="group" aria-label="选一杯热饮">' +
    MENU.map((d, i) => '<button data-cup="' + i + '">' + d.title + '</button>').join('') + '</div>' +
    '<p class="center" id="pair" aria-live="polite"></p><div class="choices"><button id="order">就要这杯</button>' + homeStop + '</div></div>';

  const pic = frame.querySelector('.outing');
  const cupButtons = Array.from(frame.querySelectorAll('[data-cup]'));
  function pour(i) {
    state.drink = i;
    const item = MENU[i];
    pic.dataset.view = i + 2;
    pic.setAttribute('aria-label', item.name + '和' + item.snack);
    cupButtons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    el('pair').textContent = item.name + '　＋　' + item.snack;
  }
  cupButtons.forEach((b, i) => { b.onclick = () => pour(i); });
  pour(state.drink);
  el('order').onclick = receipt;
  openDialog();
}

function receipt() {
  const item = MENU[state.drink], side = state.drink ? 'B' : 'A';
  frame.innerHTML = counter() +
    '<div class="story served"><h2 id="heading">青灯，取餐啦</h2><div class="receipt">' +
    '<div class="scan"><span>雪夜小铺</span><span>№ 0039 · ' + side + '</span></div>' +
    '<div class="orderLine"><span>' + item.name + ' × 1</span><span>赠 ' + item.snack + '</span></div>' +
    '<div class="orderLine"><span>平安夜特供</span><span>实付　0 雪花</span></div>' +
    '<div class="coupon">' + icon('paw') + item.ticket + '<em>SZY</em></div></div>' +
    '<div class="choices"><button id="chooseAgain">换一杯</button>' + homeStop + '</div></div>';
  frame.querySelector('.outing').setAttribute('aria-label', item.name + '和' + item.snack);
  el('chooseAgain').onclick = () => { state.drink = 1 - state.drink; teaShop(); };
  openDialog();
}

function snowGlobe() {
  const fromSlip = !!el('chooseAgain');
  frame.innerHTML = '<button id="globe" aria-label="摇一摇水晶球"><img src="assets/globe.webp" alt="雪花落在一只盛着黄鱼面的青花小碗旁，窗外是上海的夜景" draggable="false">' +
    '<span class="flurry" aria-hidden="true"></span></button><div class="story globe-caption"><h2 id="heading">黄鱼面水晶球</h2>' +
    '<div class="choices"><button id="shake">摇一摇</button><button id="counterBack">回到小铺</button></div></div>';
  const globe = el('globe'), flurry = globe.querySelector('.flurry');
  const shake = () => {
    flurry.replaceChildren();
    if (calm.matches) {
      globe.classList.toggle('sparkle');
      el('shake').textContent = globe.classList.contains('sparkle') ? '熄灯' : '点灯';
      return;
    }
    if (globe.animate) globe.animate([{transform:'rotate(0)'},{transform:'rotate(-3deg)'},{transform:'rotate(3deg)'},{transform:'rotate(-2deg)'},{transform:'rotate(0)'}], {duration:430});
    const flakes = document.createDocumentFragment();
    for (let i = 0; i < 95; i++) {
      const dot = document.createElement('i');
      dot.style.cssText = 'left:' + rand(3,97) + '%;--size:' + rand(1,4) + 'px;--drift:' + rand(-30,30) + 'px;animation-delay:' + rand(-1.6,.6) + 's;animation-duration:' + rand(2.4,4.9) + 's';
      flakes.appendChild(dot);
    }
    flurry.appendChild(flakes);
  };
  if (calm.matches) {
    el('shake').textContent = '点灯';
    globe.setAttribute('aria-label','开关水晶球的灯');
  }
  globe.onclick = el('shake').onclick = shake;
  el('counterBack').onclick = fromSlip ? receipt : teaShop;
  openDialog();
  if (!calm.matches) shake();
}

/* ══════════════════════════════════════════════════════════════
   装点圣诞树
   ══════════════════════════════════════════════════════════════ */

function paintBauble(i) {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 230;
  const c = canvas.getContext('2d');
  c.scale(2, 2);
  c.translate(48, 68);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  const oval = (x, y, rx, ry, fill, rotation = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    c.fill();
  };
  const path = (d, fill, stroke, lw = 2) => {
    const p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(p); }
  };

  const light = DECORATIONS[i][2], base = DECORATIONS[i][3], shadow = DECORATIONS[i][4];
  const ivory = '#fff5d5';

  /* 挂钩与金属帽 */
  path('M0-70V-50M0-50C-9-50-7-60 0-60C7-60 9-50 0-50', null, '#ffdc8b', 2.5);
  path('M-10-40V-50H10V-40Z', '#ffc85d', '#fff3b5');
  path('M-5-48V-44M0-48V-44M5-48V-44', null, '#9d501a');

  /* 球体 */
  const gleam = c.createRadialGradient(-15, -24, 1, 3, 1, 51);
  gleam.addColorStop(0, light);
  gleam.addColorStop(.52, base);
  gleam.addColorStop(.8, shadow);
  gleam.addColorStop(1, light);
  c.shadowColor = '#200605aa';
  c.shadowBlur = 9;
  c.shadowOffsetY = 5;
  oval(0, 0, 42, 42, gleam);
  c.shadowColor = 'transparent';
  c.strokeStyle = '#ffe39d';
  c.lineWidth = 2.4;
  c.stroke();

  if (i === 0) {
    /* 薄荷音符 */
    path('M-7 13V-15L19-21V6', null, ivory, 5.5);
    path('M-7-14L19-20V-11L-7-5Z', ivory);
    oval(-14, 14, 10, 7, ivory, -.55);
    oval(12, 8, 10, 7, ivory, -.55);
  } else if (i === 1) {
    /* 格纹蝴蝶结 */
    path('M-4 4L-20 28L-9 24L-6 32L1 6L7 32L11 24L20 28L5 4Z', '#eab3f0', ivory, 1);
    const wings = 'M0-3Q-34-33-27 8Q-27 19 0 3Q27 19 27 8Q34-33 0-3Z';
    path(wings, '#d19ae9', ivory, 2.5);
    c.save();
    c.clip(new Path2D(wings));
    for (let j = -24; j < 28; j += 10) path('M' + j + ' -22v38M-33 ' + j + 'h66', null, '#fff0f7b9', 4);
    c.restore();
    oval(0, 0, 6, 7, ivory);
  } else if (i === 2) {
    /* 蛛丝彩球 */
    c.save();
    c.clip(new Path2D('M-39 0A39 39 0 1 0 39 0A39 39 0 1 0-39 0'));
    path('M-48-48H0Q14-22 0 0Q-14 22 0 48H-48Z', '#134f91');
    for (let k = 0; k < 8; k++) {
      path('M0 0V-40M0-18Q3-10 12.7-12.7M0-31Q6-16 22-22', null, ivory, 2);
      c.rotate(Math.PI / 4);
    }
    c.restore();
    oval(0, 0, 4, 4, ivory);
  } else {
    /* 猫爪印 */
    path('M-17 12Q-9-2 0 0Q9-2 17 12C28 35 6 22 0 22C-6 22-28 35-17 12Z', ivory);
    for (const j of [-1, 1]) {
      oval(j * 8, -14, 6.2, 8.4, ivory, j * .22);
      oval(j * 22, -4, 5.9, 7, ivory, j * .52);
    }
  }

  oval(-18, -26, 11, 4, '#fffef6a8', -.57);
  return canvas;
}

const treeSet = new Set();
const baubles = DECORATIONS.map((item, i) => {
  const img = paintBauble(i);
  const btn = document.createElement('button');
  btn.setAttribute('aria-label', item[0]);
  btn.setAttribute('aria-pressed', 'false');
  img.setAttribute('aria-hidden', 'true');
  btn.appendChild(img);
  el('hooks').appendChild(btn);

  btn.onclick = () => {
    if (treeSet.has(i)) {
      treeSet.delete(i);
      el('treeHint').textContent = '收好了「' + item[0] + '」';
    } else {
      treeSet.add(i);
      el('treeHint').textContent = item[1];
    }
    btn.setAttribute('aria-pressed', String(treeSet.has(i)));
    if (calm.matches) drawFrame(performance.now(), 0);
  };
  return img;
});

onFrame = g => {
  if (!treeSet.size) return;
  const phone = portrait.matches;
  const W = state.W, H = state.H, lw = state.lw, lh = state.lh;
  const size = phone ? Math.min(W * .088, H * .046, 52) : Math.min(W * .032, H * .065, 58);
  g.save();
  for (const k of treeSet) {
    const item = DECORATIONS[k];
    const x = W * .5 + lw * (item[phone ? 7 : 5] - .5);
    const y = H * .5 + lh * (item[phone ? 8 : 6] - .5);
    const shine = g.createRadialGradient(x, y, 0, x, y, size * .96);
    shine.addColorStop(0, '#ffffbac9');
    shine.addColorStop(.5, '#ffd54a40');
    shine.addColorStop(1, '#ffcf7900');
    g.fillStyle = shine;
    g.fillRect(x - size, y - size, size * 2, size * 2);
    g.drawImage(baubles[k], x - .5 * size, y - size * 68 / 96, size, size * 115 / 96);
  }
  g.restore();
};

el('decorate').onclick = () => {
  el('treeHint').textContent = '点一下挂上，再点一下取下';
  go('tree');
};

el('finishTree').onclick = () => {
  if (!treeSet.size) { go('map'); return; }
  starShower();
  go('map');
  say('挂好啦，去星光画室把它画进明信片吧', 2700);
};

/* ══════════════════════════════════════════════════════════════
   启动：生成地图上的图钉、灯串与表盘刻度，接上按钮
   ══════════════════════════════════════════════════════════════ */

const pinButtons = PINS.map(([id, title, iconId]) => {
  const btn = document.createElement('button');
  btn.className = 'pin';
  btn.id = 'pin-' + id;
  btn.innerHTML = '<span>' + icon(iconId) + title + '</span>';
  btn.onclick = () => openStory(id);
  el('spots').appendChild(btn);
  return btn;
});

const bulbs = LAMPS.map((lamp, i) => {
  const b = document.createElement('i');
  b.className = 'lamp';
  b.style.animationDuration = 2 + i % 5 * .68 + 's';
  b.style.animationDelay = -i * .85 + 's';
  el('lights').appendChild(b);
  return b;
});

for (let i = 0; i < 12; i++) {
  el('ticks').insertAdjacentHTML('beforeend', '<path stroke="#793b1d" stroke-width="2" d="M50 6v9" transform="rotate(' + i * 30 + ' 50 50)"/>');
}

el('enter').onclick = () => go('map');
el('letter').onclick = () => openStory('letter');
el('read').onclick = () => openStory('letter');
el('home').onclick = () => go('cover');
el('date').onclick = () => openStory('clock');
el('return').onclick = () => go('map');
el('done').onclick = makePostcard;
$('.x').onclick = () => panel.close();

window.addEventListener('resize', layout);

go('cover');
layout();
requestAnimationFrame(tick);
