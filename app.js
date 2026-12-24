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
  ['walk', '雪夜散步', 'street', .50, .806, .575, .81],
  ['cafe', '热饮小铺', 'cocoa', .65, .65, .532, .541],
  ['music', '音乐小屋', 'note', .415, .60, .20, .745],
  ['philo', '哲学咖啡馆', 'book', .575, .355, .46, .345],
  ['game', '游戏收藏室', 'pad', .345, .72, .30, .715],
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
    '它眯起眼睛，举起肉垫，啪嗒，替你盖了个章。一颗红蓝小球在它身边晃呀晃。<br>“刚才风把信吹上了屋顶。幸好有位好邻居，咻的一下，用蛛丝接住了它。”',
    [['拆开信', 'letter'], ['再摸一下', 'purr']], 'parcel'],
  purr: [1, '呼噜，呼噜……',
    '它用额头蹭蹭你的手，把紫色格纹蝴蝶结蹭歪了。<br>“今天的信送完了。接下来，我可以陪你画一会儿画吗？”',
    [['去画室', 'art'], ['先读信', 'letter']]],
  clock: [2, '晚钟 · 19:26',
    '以前听到「晚钟」这两个字，我大概只会想到钟声。现在，居然会先想到尼古拉。<br>所以给这里的钟挑时间时，答案一下就有了。',
    [['敲响晚钟', 'rewind'], ['回到小镇', 'map']]],
  art: [3, '青灯的画室',
    '布偶猫翻开画本，坐到了第三十九页。<br>“今天我当模特。只要把我的蝴蝶结画得可爱一点就好，歪一点也行。”<br>窗外那片夜空，刚好够你画一张圣诞明信片。',
    [['拿起画笔', 'paint'], ['看看画架边的纸条', 'noteart'], ['回到小镇', 'map']]],
  noteart: [3, '画架边的小纸条',
    '画架边夹着一张对折的小纸条，上面抄着十月十九日你说过的话：<br>「美工也强。」「这配色排版是 AI 的吗？」「美商极高啊。」「简约大气。」<br>—— 那天你刚看完我做的数模入门资料。',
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
  { title: '热奶茶', name: '猫爪奶茶', snack: '猫爪饼干', desc: '一杯热奶茶，配一块刚出炉的猫爪饼干。', note: '上次的夜宵，谢谢啦。<br>今天这杯我请。' },
  { title: '热可可', name: '雪顶可可', snack: '巧克力', desc: '可可里浮着一只棉花糖小猫，还附赠两颗巧克力。', note: '你推荐的《Re:0》，我最近开始看啦。<br>先别剧透啊！' },
];

/* 圣诞树挂饰：[名字, 提示, 亮色, 主色, 暗色, 桌面 x, 桌面 y, 竖屏 x, 竖屏 y] */
const DECORATIONS = [
  ['薄荷音符', '《太陽系デスコ》送来一颗薄荷星', '#62eee0', '#008176', '#003743', .837, .361, .801, .556],
  ['格纹蝴蝶结', '和小猫围巾上的蝴蝶结是同款', '#dcb3ff', '#8e53a6', '#39285a', .804, .49, .739, .609],
  ['蛛丝彩球', '一位好邻居刚刚从树顶荡了过去', '#ff9476', '#bd253a', '#520929', .88, .552, .856, .64],
  ['猫爪印', '一枚刚刚从雪地里捡来的小爪印', '#ffda94', '#ce792e', '#80341d', .82, .666, .729, .691],
];

/* ── 小镇里的记忆 ──
   都是「我」想对「你」说的话，来自真实的聊天与相处。
   编号只记在手账里，便于追溯：
   MEM 共同经历 / INT 兴趣与偏好 / PHI 观念与哲学 / FRAG 聊天碎片 / DAY 日常 */
const MEMORIES = {
  'MEM-001': {
    from: '圣诞钟楼', title: '晚钟',
    body: '好结局文笔最好，坏结局非常带感，good 结局好幸福。<br>—— 愿你喜欢的故事，都能再多一篇番外。',
  },
  'MEM-002': {
    from: '音乐小屋', title: '草坪音乐节',
    body: '草坪音乐节必须狠狠凑热闹；没有手环，就去外场。<br>—— 愿明年的热闹，你也都在场。',
  },
  'PHI-001': {
    from: '哲学咖啡馆', title: '猪粮',
    body: '「痛苦的猪」也需要猪粮。<br>今日推荐：善用大众点评，把胃袋填满——思考的事，吃饱再说。',
  },
  'PHI-002': {
    from: '哲学咖啡馆', title: '若为自由故',
    body: '「生命诚可贵，爱情价更高，若为自由故，两者皆可抛。」<br>—— 愿每一段关系，都留有余地，自由又长远。',
  },
  'PHI-003': {
    from: '哲学咖啡馆', title: '善意与边界',
    body: '尼古拉也犯过错：以为为但丁好，却没问过但丁的想法。<br>每个人都有自己的世界——愿你的世界，永远由你自己做主。',
  },
  'FRAG-001': {
    from: '哲学咖啡馆', title: '带感',
    body: '健康的恋爱固然重要，但是畸形的恋爱着实精彩。<br>—— 放心，这句只有你我知道。',
  },
  'INT-001': {
    from: '游戏收藏室', title: '无脑小甜饼',
    body: '《现充生活》：无脑小甜饼，平平淡淡的恋爱日常，最适合入坑。<br>最喜欢谁？「小孩子才做选择。」',
  },
  'FRAG-002': {
    from: '游戏收藏室', title: '年下是一种感觉',
    body: '年下是一种感觉；傲娇，砸锅卖铁也要娶回家。<br>—— 祝你新的一年，见一个爱一个，个个都不踩雷。',
  },
  'INT-002': {
    from: '游戏收藏室', title: '至此，艺术已成',
    body: '游戏其实也是一门艺术：好的剧情、人设、美术，缺一不可。<br>至此，艺术已成。',
  },
  'INT-003': {
    from: '游戏收藏室', title: '两盒旧卡带',
    body: '目前也就玩了 DDLC 和《魔女的夜宴》。<br>其他的？全靠解说。',
  },
  'INT-004': {
    from: '音乐小屋', title: '周杰伦',
    body: '网易云听不了周杰伦——这就是你不卸载 QQ 音乐的原因。<br>有些歌，值得多留一个 App。',
  },
  'FRAG-003': {
    from: '音乐小屋', title: '太有品了',
    body: '看完我的歌单，你只说了三句：我靠，太有品了，可以可以。<br>—— 从此我歌单的品味，由你认证。',
  },
  'INT-005': {
    from: '音乐小屋', title: '断眉',
    body: '断眉在上海开演唱会的那晚，你说：断眉的歌确实好听。<br>—— 下次有想听的现场，就去听。',
  },
  'FRAG-004': {
    from: '热饮小铺', title: '冰淇淋红茶',
    body: '当你觉得自己烦的时候，想想冰淇淋红茶。<br>—— 隐藏菜单第一款：烦的时候，就点它。',
  },
  'FRAG-005': {
    from: '雪夜散步', title: '小心钱包，小心胃袋',
    body: '「小心钱包。」「小心胃袋。」<br>—— 去夜市之前，两句都要听。',
  },
  'FRAG-006': {
    from: '雪夜散步', title: '可爱捏',
    body: '豁然堂那边猫很多。<br>见到可爱的东西，要大声说：可爱捏。',
  },
  'DAY-001': {
    from: '雪夜散步', title: '烤红薯',
    body: '烤红薯太自律了，吓哭了。<br>—— 但真的太好吃了😭 路过就买一个吧。',
  },
  'DAY-002': {
    from: '热饮小铺', title: '黄鱼面',
    body: '「一定要找个机会去吃一下黄鱼面。」「好像一年没吃了。」<br>—— 隐藏菜单第二款：下次叫我。',
  },
  'FRAG-007': {
    from: '星光画室', title: '美商极高',
    body: '「美工也强，这配色排版是 AI 的吗，美商极高啊，简约大气。」<br>—— 十月十九日，画架边的小纸条。',
  },
};

/* 可以进去坐坐的三个房间 */
const ROOMS = {
  philo: {
    icon: 'book', title: '哲学咖啡馆', sub: 'PHILO CAFÉ · 睡前抽一张',
    intro: '靠窗的桌上摊着四张问题卡片，背面朝上。随便抽一张吧——没有标准答案，只是今晚的一点小想法。',
    items: [['问题一', '快乐的猪，还是痛苦的苏格拉底？', 'PHI-001'], ['问题二', '喜欢一个人，该是什么样子？', 'PHI-002'], ['问题三', '健康的恋爱，还是「带感」的恋爱？', 'FRAG-001'], ['问题四', '「为你好」，就可以替你做决定吗？', 'PHI-003']],
    next: ['music', '去隔壁的音乐小屋'],
  },
  game: {
    icon: 'pad', title: '游戏收藏室', sub: 'GAME ROOM · 四个神秘抽屉',
    intro: '玻璃柜下面有四格抽屉，每一格都贴着「随便拉开看看」。选一格吧。',
    items: [['第一格', '卡带《现充生活》', 'INT-001'], ['第二格', '手写的属性图鉴', 'FRAG-002'], ['第三格', '一只小相框', 'INT-002'], ['第四格', '角落的旧卡带', 'INT-003']],
    next: ['philo', '去隔壁的哲学咖啡馆'],
  },
  music: {
    icon: 'note', title: '音乐小屋', sub: 'MUSIC ROOM · 会唱歌的旧音乐盒',
    intro: '唱片架旁摆着一只旧音乐盒，旁边压着四张没署名的便签。给音乐盒上紧发条听听看，或者挑一张便签。',
    box: true,
    items: [['唱片', '周杰伦', 'INT-004'], ['歌单', '「太有品了」', 'FRAG-003'], ['唱片', '断眉', 'INT-005'], ['灯牌', '草坪音乐节', 'MEM-002']],
    next: ['game', '去隔壁的游戏收藏室'],
  },
};

/* 旧音乐盒：用振荡器唱一小段《Jingle Bells》（公有领域旋律） */
let audioCtx = null;
const MELODY = [['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', .5], ['E5', 4], ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5], ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2]];
const NOTE = { C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };
function playMusicBox() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = audioCtx || new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const unit = .21;
    let t = audioCtx.currentTime + .05;
    for (const [n, d] of MELODY) {
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = NOTE[n];
      gain.gain.setValueAtTime(.0001, t);
      gain.gain.exponentialRampToValueAtTime(.2, t + .02);
      gain.gain.exponentialRampToValueAtTime(.0001, t + d * unit * .92);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + d * unit);
      t += d * unit;
    }
  } catch (e) {}
}

/* 星期五小路旁的三盏路灯：[灯下的小标题, 记忆编号] */
const LANE_LAMPS = [
  ['夜市的方向', 'FRAG-005'],
  ['校园的角落', 'FRAG-006'],
  ['热乎的甜', 'DAY-001'],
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
  lastCardURL: null,
};

/* ── 小镇手账：发现过的记忆会记进来（存在本机浏览器里） ── */
const JOURNAL_KEY = 'noel-town-journal';
const found = (() => {
  try {
    const v = JSON.parse(localStorage.getItem(JOURNAL_KEY) || '[]');
    return new Set(Array.isArray(v) ? v.filter(c => MEMORIES[c]) : []);
  } catch (e) { return new Set(); }
})();

function addMemory(code) {
  if (!MEMORIES[code] || found.has(code)) return false;
  found.add(code);
  try { localStorage.setItem(JOURNAL_KEY, JSON.stringify([...found])); } catch (e) {}
  return true;
}

function find(code) {
  if (!MEMORIES[code]) return '';
  const isNew = addMemory(code);
  return '<small class="jotted">✎ ' + (isNew ? '已记入手账' : '这一页早就在手账里了') + ' · ' + code + '</small>';
}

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
  el('journal').hidden = dest !== 'map';
  if (dest === 'paint') $('.painttip').style.opacity = strokes.length ? 0 : 1;
  clearToast();
}

function soundUI(on) {
  state.playing = on;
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
          say('音乐暂时没能响起，请再点一次');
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
  if (id === 'walk' || id === 'cafe' || ROOMS[id]) {
    visit(id);
    return;
  }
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
    if (id === 'noteart') frame.querySelector('.story p').insertAdjacentHTML('beforeend', find('FRAG-007'));
  }
  openDialog();
}

/* 小镇手账：把一路遇到的话收在一起，没遇到的先空着 */
function openJournal() {
  panel.className = 'journal';
  const list = Object.keys(MEMORIES).filter(c => found.has(c));
  const entries = list.length
    ? '<div class="entries">' + list.map(c => '<article class="entry"><small>' + c + ' · ' + MEMORIES[c].from + '</small><h3>' + MEMORIES[c].title + '</h3><p>' + MEMORIES[c].body + '</p></article>').join('') + '</div>'
    : '<div class="empty">' + icon('paw') + '<p>手账还是空白的。<br>小镇里有些东西，碰一碰，才会出现。</p></div>';
  frame.innerHTML = '<div class="journal-pad"><h2 id="heading">小镇手账</h2><p class="sub">走到哪儿，记到哪儿。没遇到的页，就先空着。</p>' + entries +
    '<div class="choices"><button data-act="map">回到小镇</button></div></div>';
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
    el('afterbell').innerHTML = '<div class="time">19:26</div><p>愿你喜欢的每个故事，<br>都能再多一篇番外。</p>' +
      (addMemory('MEM-001') ? '<small class="jotted">✎ 手账里多了一页 · MEM-001</small>' : '');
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

    if (port && H < 555 && id === 'cafe') left = W * .57;
    if (port && id === 'walk') { top = H * (H <= 610 ? .803 : .812); left = W * .61; }
    if (port && H < 720 && id === 'cat') top = H * .655;
    if (port && H < 720 && id === 'cafe') top = H * .539;
    if (port && H < 720 && id === 'clock') top = H * .421;
    if (port && H < 720 && id === 'art') top = H * .421;
    if (!port && H < 560 && id === 'walk') { top = H * .74; left = W * .455; }
    if (!port && H < 560 && id === 'cafe') { top = H * .68; left = W * .712; }
    if (!port && H < 560 && id === 'art') { top = Math.max(122, H * .31); left = W * .69; }
    if (id === 'cat' && port) { left += W * .008; top -= H * .011; }
    if (H < 560 && !port && id === 'clock') { left += 24; top = Math.max(122, top); }
    if (H < 560 && !port && id === 'cat') { top -= 8; left += W * .04; }
    if (port && id === 'game') { left = W * .24; top = H * .765; }
    if (port && id === 'music') { left = W * .21; top = H < 720 ? H * .575 : H / 2 + lh * (.652 - .5) - 72; }
    if (!port && H < 560 && id === 'philo') { top = H * .47; left = W * .60; }
    if (!port && H < 560 && id === 'music') { top = H * .50; left = W * .36; }
    if (!port && H < 560 && id === 'game') { left = W * .29; }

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
   雪夜散步 · 起雾的窗 · 热饮小铺
   ══════════════════════════════════════════════════════════════ */

const lanePicture = (n, alt, child = '') =>
  '<div class="still outing" data-view="' + n + '" role="img" aria-label="' + alt + '">' + child + '</div>';
const actBtn = (next, label) => '<button data-act="' + next + '">' + label + '</button>';
const homeStop = actBtn('map', '回到小镇');

function visit(id) {
  if (id === 'cafe') { teaShop(); return; }
  if (ROOMS[id]) { cardRoom(ROOMS[id]); return; }
  frame.innerHTML = lanePicture(0, '红围巾的布偶猫回头等在雪地里',
    '<span class="signpost"><span>星期五小路</span><small>FRIDAY LANE</small></span>') +
    '<div class="story"><h2 id="heading">散步去吧</h2><p class="center">小猫走了几步，停下来等你。路灯一盏一盏亮着，灯下好像藏着几句话。</p>' +
    '<div class="lamps" role="group" aria-label="路边的三盏灯">' + LANE_LAMPS.map((l, i) => '<button data-lamp="' + i + '" aria-label="点亮路灯：' + l[0] + '"><i></i><small>' + l[0] + '</small></button>').join('') + '</div>' +
    '<div class="answer" id="answer" aria-live="polite"></div>' +
    '<div class="choices">' + actBtn('window', '跟着脚印走') + homeStop + '</div></div>';
  openDialog();

  frame.querySelectorAll('[data-lamp]').forEach(b => {
    b.onclick = () => {
      const l = LANE_LAMPS[+b.dataset.lamp];
      b.classList.add('lit');
      const a = el('answer');
      a.innerHTML = '<p>' + MEMORIES[l[1]].body + '</p>' + find(l[1]);
      a.classList.remove('show');
      void a.offsetWidth;
      a.classList.add('show');
      a.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    };
  });
}

function cardRoom(room) {
  frame.innerHTML = '<div class="plaque"><span class="i-wrap">' + icon(room.icon) + '</span><h2 id="heading">' + room.title + '</h2><small>' + room.sub + '</small></div>' +
    '<div class="story"><p class="center">' + room.intro + '</p>' +
    (room.box ? '<button class="cupcard" id="windup">♪ 给音乐盒上发条</button>' : '') +
    '<div class="cards">' + room.items.map((it, i) => '<button data-card="' + i + '"><small>' + it[0] + '</small>' + it[1] + '</button>').join('') + '</div>' +
    '<div class="answer" id="answer" aria-live="polite"></div><div class="choices">' + homeStop + actBtn(room.next[0], room.next[1]) + '</div></div>';
  openDialog();

  if (room.box) el('windup').onclick = () => {
    playMusicBox();
    el('windup').textContent = '♪ 音乐盒唱起来了……';
  };

  frame.querySelectorAll('[data-card]').forEach(b => {
    b.onclick = () => {
      const it = room.items[+b.dataset.card];
      b.classList.add('seen');
      const a = el('answer');
      a.innerHTML = '<h3>' + it[1] + '</h3><p>' + MEMORIES[it[2]].body + '</p>' + find(it[2]);
      a.classList.remove('show');
      void a.offsetWidth;
      a.classList.add('show');
      a.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    };
  });
}

function frostedGlass() {
  frame.innerHTML = lanePicture(1, '起了雾的餐厅窗户',
    '<canvas id="mist" width="720" height="480" aria-hidden="true"></canvas>') +
    '<div class="story pane"><h2 id="heading">街角有扇起雾的窗</h2><p class="center">用手指在玻璃上擦几下，看看窗外是哪儿。</p><div class="choices"><button id="sweep">一口气擦亮</button>' + homeStop + '</div></div>';
  openDialog();

  const surface = el('mist');
  const g = surface.getContext('2d', { willReadFrequently: true });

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
    surface.parentNode.setAttribute('aria-label', '窗外是上海的夜景，窗边有一桌热腾腾的晚饭');
    const pane = frame.querySelector('.pane');
    pane.innerHTML = '<h2 id="heading">原来是上海呀</h2><div class="reservation"><div><small>晚餐留座单</small><b>上海店 · 晚市</b></div><div><small>用餐人数</small><b>两位</b></div><p>备注　小猫自带椅子，不占座。' + icon('paw') + '</p></div><div class="choices">' + actBtn('cafe', '去喝点热的') + homeStop + '</div>';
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

function teaShop() {
  frame.innerHTML = lanePicture(2, '热饮', '<div class="aroma"><i></i><i></i><i></i></div>') +
    '<div class="story tea"><h2 id="heading">热饮小铺</h2><div class="flavors" role="group" aria-label="选一杯热饮">' +
    MENU.map((d, i) => '<button data-cup="' + i + '">' + d.title + '</button>').join('') + '</div>' +
    '<p class="center" id="pair" aria-live="polite"></p><button class="cupcard" id="cupcard">桌角压着一张小卡片</button><div class="answer" id="answer" aria-live="polite"></div><div class="choices"><button id="order">就要这杯</button>' + homeStop + '</div></div>';

  const pic = frame.querySelector('.outing');
  const cupButtons = Array.from(frame.querySelectorAll('[data-cup]'));

  function pour(i) {
    state.drink = i;
    const item = MENU[i];
    pic.dataset.view = i + 2;
    pic.setAttribute('aria-label', item.name + '和' + item.snack);
    cupButtons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    el('pair').textContent = item.desc;
  }

  cupButtons.forEach((b, i) => { b.onclick = () => pour(i); });
  pour(state.drink);
  el('cupcard').onclick = () => {
    el('cupcard').hidden = true;
    const a = el('answer');
    a.innerHTML = '<div class="secret"><small>隐藏菜单</small><b>冰淇淋红茶</b><p>' + MEMORIES['FRAG-004'].body + '</p>' + find('FRAG-004') + '</div>' +
      '<div class="secret"><small>隐藏菜单 · 之二</small><b>黄鱼面</b><p>' + MEMORIES['DAY-002'].body + '</p>' + find('DAY-002') + '</div>';
    a.classList.add('show');
    a.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  };
  el('order').onclick = receipt;
  openDialog();
}

function receipt() {
  const item = MENU[state.drink], side = state.drink ? 'B' : 'A';
  frame.innerHTML = lanePicture(state.drink + 2, item.name + '和' + item.snack, '<div class="aroma"><i></i><i></i><i></i></div>') +
    '<div class="story served"><h2 id="heading">青灯，取餐啦</h2><button class="receipt" id="slip"><span class="till"><span class="scan"><span>雪夜小铺</span><span>№ 0039 · ' + side + '</span></span><span class="orderLine"><span>' + item.name + ' × 1</span><span>赠 ' + item.snack + '</span></span><span class="orderLine"><span>平安夜特供</span><span>实付　0 雪花</span></span></span><span class="scribble" hidden><span>' + item.note + '</span><em>szy</em></span><span id="reverse">翻看背面的小字</span></button><div class="choices"><button id="chooseAgain">换一杯</button>' + homeStop + '</div></div>';

  const slip = el('slip'), front = slip.querySelector('.till'), back = slip.querySelector('.scribble');
  slip.onclick = () => {
    front.hidden = !front.hidden;
    back.hidden = !front.hidden;
    el('reverse').textContent = front.hidden ? '翻回小票正面' : '翻看背面的小字';
    if (!calm.matches && slip.animate) {
      slip.animate([{ transform: 'rotateY(78deg)' }, { transform: 'rotateY(0)' }], { duration: 360, easing: 'ease-out' });
    }
  };
  el('chooseAgain').onclick = () => { state.drink = 1 - state.drink; teaShop(); };
  openDialog();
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
el('journal').onclick = openJournal;
el('return').onclick = () => go('map');
el('done').onclick = makePostcard;
$('.x').onclick = () => panel.close();

window.addEventListener('resize', layout);

go('cover');
layout();
requestAnimationFrame(tick);
