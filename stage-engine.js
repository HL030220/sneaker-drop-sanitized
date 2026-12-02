// KOBO ARCHIVE — AERO-01 PRISMA
// 2D 六视角精准方框引线放大系统 + 真 360° 自由球面轨道高精度参数化 3D 球鞋引擎
(function () {
  // =========================================================================
  // 1. 尺码选择与实时倒计时 & 抽签跳转
  // =========================================================================
  const sizeButtons = document.querySelectorAll('.size-btn');
  const sizeHintEl = document.querySelector('#size-selector-grid')?.nextElementSibling?.querySelector('.text-cyan-400\\/80');
  const winRates = { '40.5': '6.2%', '41.0': '5.4%', '42.0': '4.8%', '42.5': '5.1%', '43.0': '4.3%' };

  sizeButtons.forEach((btn) => {
    btn.addEventListener('click', function () {
      sizeButtons.forEach((b) => {
        b.className = 'size-btn group flex flex-col items-center justify-center py-2.5 px-1 bg-surface-elevated hover:bg-surface border border-hairline hover:border-ash/50 rounded transition-all text-center';
        const topText = b.querySelector('.font-bold');
        if (topText) topText.className = 'font-mono text-xs font-bold text-bone';
        const subText = b.querySelector('.text-\\[9px\\]');
        if (subText) subText.className = 'font-mono text-[9px] text-ash group-hover:text-bone';
        const badge = b.querySelector('.bg-cyan-400.rounded-bl-sm');
        if (badge) badge.remove();
      });

      this.className = 'size-btn group flex flex-col items-center justify-center py-2.5 px-1 bg-surface-elevated border-2 border-cyan-400 rounded shadow-[0_0_12px_rgba(6,182,212,0.35)] transition-all text-center relative overflow-hidden';
      const topText = this.querySelector('.font-bold');
      const subText = this.querySelector('.text-\\[9px\\]');
      if (topText) topText.className = 'font-mono text-xs font-bold text-cyan-300';
      if (subText) subText.className = 'font-mono text-[9px] text-cyan-400';

      const badge = document.createElement('div');
      badge.className = 'absolute top-0 right-0 w-2 h-2 bg-cyan-400 rounded-bl-sm';
      this.appendChild(badge);

      if (sizeHintEl && topText && subText) {
        const eu = topText.textContent.trim();
        const us = subText.textContent.trim();
        sizeHintEl.textContent = `当前已选：EU ${eu} / ${us} (中签率估算 ${winRates[eu] || '5.0%'})`;
      }
    });
  });

  const daysEl = document.getElementById('timer-days');
  const hoursEl = document.getElementById('timer-hours');
  const minsEl = document.getElementById('timer-mins');
  const secsEl = document.getElementById('timer-secs');
  let totalSeconds = 2 * 86400 + 14 * 3600 + 38 * 60 + 37;

  setInterval(() => {
    if (totalSeconds <= 0) return;
    totalSeconds -= 1;
    const d = Math.floor(totalSeconds / 86400);
    const h = Math.floor((totalSeconds % 86400) / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    if (daysEl) daysEl.textContent = String(d).padStart(2, '0');
    if (hoursEl) hoursEl.textContent = String(h).padStart(2, '0');
    if (minsEl) minsEl.textContent = String(m).padStart(2, '0');
    if (secsEl) secsEl.textContent = String(s).padStart(2, '0');
  }, 1000);

  const enterDrawBtn = document.getElementById('enter-draw-btn');
  if (enterDrawBtn) {
    enterDrawBtn.addEventListener('click', function () {
      this.innerHTML = '<span class="material-symbols-outlined text-base animate-spin">refresh</span><span>正在进入实名抽签通道... ENTERING DRAW</span>';
      setTimeout(() => {
        window.location.href = 'raffle.html';
      }, 450);
    });
  }

  // =========================================================================
  // 2. 2D 六视角高清实拍 + 每视角专属精准方框标定与引线放大系统
  //    PRISMA / SOLAR / GLACIER 三配色均配备独立重构的 6 视角切拍图与 2 张微距图（与 3D 配色精准一致）
  // =========================================================================
  let activeColorway = 'prisma';

  const COLORWAY_ASSETS = {
    prisma: {
      outer: 'assets/prisma-hero.jpg',
      front45: 'assets/prisma-front45.jpg',
      front: 'assets/prisma-front.jpg',
      medial: 'assets/prisma-medial.jpg',
      heel: 'assets/prisma-rear45.jpg',
      outsole: 'assets/prisma-outsole.jpg',
      macroUpper: 'assets/prisma-upper.jpg',
      macroChassis: 'assets/prisma-chassis.jpg'
    },
    solar: {
      outer: 'assets/solar-hero.jpg?v=2',
      front45: 'assets/solar-front45.jpg?v=2',
      front: 'assets/solar-front.jpg?v=2',
      medial: 'assets/solar-medial.jpg?v=2',
      heel: 'assets/solar-rear45.jpg?v=2',
      outsole: 'assets/solar-outsole.jpg?v=2',
      macroUpper: 'assets/solar-upper.jpg?v=2',
      macroChassis: 'assets/solar-chassis.jpg?v=2'
    },
    glacier: {
      outer: 'assets/glacier-hero.jpg?v=2',
      front45: 'assets/glacier-front45.jpg?v=2',
      front: 'assets/glacier-front.jpg?v=2',
      medial: 'assets/glacier-medial.jpg?v=2',
      heel: 'assets/glacier-rear45.jpg?v=2',
      outsole: 'assets/glacier-outsole.jpg?v=2',
      macroUpper: 'assets/glacier-upper.jpg?v=2',
      macroChassis: 'assets/glacier-chassis.jpg?v=2'
    }
  };

  const preloadedColorways = new Set();
  function preloadColorwayAssets(cwName) {
    if (preloadedColorways.has(cwName)) return;
    const bundle = COLORWAY_ASSETS[cwName];
    if (!bundle) return;
    preloadedColorways.add(cwName);
    Object.values(bundle).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }

  function getAsset(assetKey, cwName = activeColorway) {
    const bundle = COLORWAY_ASSETS[cwName] || COLORWAY_ASSETS.prisma;
    return bundle[assetKey] || COLORWAY_ASSETS.prisma[assetKey];
  }

  preloadColorwayAssets('prisma');

  // 每个 2D 视角拥有独立的高清底图键与精准坐标标定框集合
  const VIEW_2D_CONFIG = {
    outer: {
      name: '01 外侧全貌',
      imgKey: 'outer',
      hotspots: [
        {
          id: 'outer-upper',
          tag: '01 虹彩鞋面',
          badge: 'OUTER 01 // 3.5X IRIDESCENT MESH',
          color: '#06B6D4',
          borderClass: 'border-cyan-400/80',
          bgClass: 'bg-cyan-500/15',
          textClass: 'text-cyan-300',
          dotBg: 'bg-cyan-400 text-obsidian font-bold',
          rect: { top: '51%', left: '28.5%', w: '11%', h: '15%', labelPos: '-bottom-5 left-0' },
          cropPos: '34% 58%',
          cropSize: '360% 360%',
          zoom: '3.5X',
          macroKey: 'macroUpper',
          macroTag: 'LAB MACRO // 偏光微织物特写',
          title: '虹彩微棱镜编织鞋面',
          desc: '前掌与鞋身采用 16 次梯度浸染高密度偏光编织网布，结合热熔压合立体骨架，在光线折射下呈现丰富细腻的层次跃迁。',
          spec: 'SPECTRAL: 420–680nm · 8 针/英寸 纳米疏水涂层',
          loupeSide: 'left',
          leaderPoints: '340,328 245,175 188,175',
          leaderDot: [340, 328]
        },
        {
          id: 'outer-wing',
          tag: '02 侧翼支撑',
          badge: 'OUTER 02 // 3.2X KINETIC MIDFOOT WING',
          color: '#F59E0B',
          borderClass: 'border-amber-400/80',
          bgClass: 'bg-amber-500/12',
          textClass: 'text-amber-300',
          dotBg: 'bg-amber-400 text-obsidian font-bold',
          rect: { top: '43%', left: '44.5%', w: '11.5%', h: '14.5%', labelPos: '-top-5 right-0' },
          cropPos: '50% 50%',
          cropSize: '340% 340%',
          zoom: '3.2X',
          macroKey: 'front45',
          macroTag: 'FRONT 45° // 飞翼锁定与动态鞋带',
          title: '高弹力学飞翼 & 双色动态鞋带',
          desc: '中腰嵌入高弹热压 TPU 飞翼支撑片，与反光圆鞋带形成高对比色彩碰撞，切向变向时稳固锁紧足背。',
          spec: 'SUPPORT: 3D TPU WING · 抗拉强度 185 N',
          loupeSide: 'left',
          leaderPoints: '502,282 320,175 188,175',
          leaderDot: [502, 282]
        },
        {
          id: 'outer-chassis',
          tag: '03 气垫碳板',
          badge: 'OUTER 03 // 3.5X HOLLOW CHASSIS',
          color: '#FB7185',
          borderClass: 'border-rose-400/80',
          bgClass: 'bg-rose-500/12',
          textClass: 'text-rose-300',
          dotBg: 'bg-rose-400 text-obsidian font-bold',
          rect: { top: '60%', left: '49%', w: '13%', h: '12.5%', labelPos: '-bottom-5 left-0' },
          cropPos: '56% 67%',
          cropSize: '360% 360%',
          zoom: '3.5X',
          macroKey: 'outsole',
          macroTag: 'OUTSOLE VIEW // 全掌3K碳板 & NFC',
          title: '全透渐变镂空气垫 & 3K 碳纤维底盘',
          desc: '全透光渐变聚氨酯镂空缓震总成，中桥暴露航天级 Toray T-700 3K 碳纤维抗扭板并封装发光 NTAG424 加密溯源芯片。',
          spec: 'RIGIDITY: 42.5 N·m · NTAG424 AES-128 链上防伪',
          loupeSide: 'right',
          leaderPoints: '555,372 720,175 812,175',
          leaderDot: [555, 372]
        },
        {
          id: 'outer-heel',
          tag: '04 电镀后跟',
          badge: 'OUTER 04 // 3.4X LIQUID CHROME HEEL',
          color: '#C084FC',
          borderClass: 'border-purple-400/80',
          bgClass: 'bg-purple-500/12',
          textClass: 'text-purple-300',
          dotBg: 'bg-purple-400 text-obsidian font-bold',
          rect: { top: '47%', left: '62.5%', w: '11%', h: '16%', labelPos: '-top-5 left-0' },
          cropPos: '68% 55%',
          cropSize: '350% 350%',
          zoom: '3.4X',
          macroKey: 'heel',
          macroTag: 'REAR 45° // 液态镜面电镀支架',
          title: '镜面液态电镀后跟稳固骨架',
          desc: '真空 PVD 离子镜面电镀外骨骼包裹后跟，向上延伸出锋利空气动力学扰流尾翼，与下方镂空缓震仓形成未来雕塑感。',
          spec: 'COATING: PVD MIRROR CHROME · 22g 轻量锁踝',
          loupeSide: 'right',
          leaderPoints: '680,310 745,175 812,175',
          leaderDot: [680, 310]
        }
      ]
    },
    front45: {
      name: '02 前侧 45°',
      imgKey: 'front45',
      hotspots: [
        {
          id: 'f45-toe',
          tag: '01 偏光鞋头',
          badge: 'FRONT 45° // 3.5X AERODYNAMIC TOEBOX',
          color: '#06B6D4',
          borderClass: 'border-cyan-400/80',
          bgClass: 'bg-cyan-500/15',
          textClass: 'text-cyan-300',
          dotBg: 'bg-cyan-400 text-obsidian font-bold',
          rect: { top: '53%', left: '27%', w: '14%', h: '16%', labelPos: '-bottom-5 left-0' },
          cropPos: '34% 61%',
          cropSize: '350% 350%',
          zoom: '3.5X',
          macroKey: 'macroUpper',
          macroTag: 'LAB MACRO // 偏光透气网面结构',
          title: '低风阻偏光包头 & 透气网布',
          desc: '前掌采用一体压合反光防撞包头，搭配高透微孔编织网面，兼具极速视觉张力与前掌动态散热效率。',
          spec: 'BREATHABILITY: 94% AIRFLOW · 热熔无缝护趾',
          loupeSide: 'left',
          leaderPoints: '340,342 250,175 188,175',
          leaderDot: [340, 342]
        },
        {
          id: 'f45-laces',
          tag: '02 撞色鞋带',
          badge: 'FRONT 45° // 3.4X DUAL-TONE LACING',
          color: '#F59E0B',
          borderClass: 'border-amber-400/80',
          bgClass: 'bg-amber-500/12',
          textClass: 'text-amber-300',
          dotBg: 'bg-amber-400 text-obsidian font-bold',
          rect: { top: '26%', left: '43%', w: '15%', h: '18%', labelPos: '-top-5 left-0' },
          cropPos: '50% 35%',
          cropSize: '340% 340%',
          zoom: '3.4X',
          macroKey: 'front',
          macroTag: 'FRONT VIEW // 对称鞋舌与动态系带',
          title: '双股反光圆鞋带 & 立体蜂窝鞋舌',
          desc: '高强反光编织鞋带穿行于电镀扣眼，底层衬以高对比色立体蜂窝透氧鞋舌，兼顾包裹锁紧与色彩层次爆发力。',
          spec: 'LACE CORE: KEVLAR FIBER · 3M 暗光反射丝',
          loupeSide: 'right',
          leaderPoints: '505,196 710,175 812,175',
          leaderDot: [505, 196]
        },
        {
          id: 'f45-sole',
          tag: '03 渐变镂空中底',
          badge: 'FRONT 45° // 3.5X TRANSLUCENT MIDSOLE',
          color: '#FB7185',
          borderClass: 'border-rose-400/80',
          bgClass: 'bg-rose-500/12',
          textClass: 'text-rose-300',
          dotBg: 'bg-rose-400 text-obsidian font-bold',
          rect: { top: '53%', left: '61%', w: '14%', h: '16%', labelPos: '-bottom-5 right-0' },
          cropPos: '68% 61%',
          cropSize: '350% 350%',
          zoom: '3.5X',
          macroKey: 'outsole',
          macroTag: 'OUTSOLE VIEW // 碳纤抗扭总成',
          title: '后掌镂空导流缓震仓',
          desc: '从前斜 45° 清晰透视中后掌双腔镂空结构，渐变半透明聚氨酯材质在落地瞬间吸收 78% 垂直冲击力。',
          spec: 'RETURN RATE: 82.4% · 双密度渐变 PU 气室',
          loupeSide: 'right',
          leaderPoints: '680,342 750,175 812,175',
          leaderDot: [680, 342]
        }
      ]
    },
    front: {
      name: '03 正前侧',
      imgKey: 'front',
      hotspots: [
        {
          id: 'front-tongue',
          tag: '01 压印鞋舌',
          badge: 'FRONT VIEW // 3.5X PRISMATIC TONGUE',
          color: '#06B6D4',
          borderClass: 'border-cyan-400/80',
          bgClass: 'bg-cyan-500/15',
          textClass: 'text-cyan-300',
          dotBg: 'bg-cyan-400 text-obsidian font-bold',
          rect: { top: '21%', left: '47%', w: '13%', h: '16%', labelPos: '-top-5 left-0' },
          cropPos: '53% 29%',
          cropSize: '350% 350%',
          zoom: '3.5X',
          macroKey: 'front45',
          macroTag: 'FRONT 45° // 偏光鞋舌高光特写',
          title: '液态偏光压印鞋舌与领口内靴',
          desc: '鞋舌顶部覆盖镜面偏光覆膜，搭配加厚记忆海绵护踝领口，贴合足踝曲线并在正视角度呈现锐利高光层次。',
          spec: 'COLLAR: 3D MEMORY FOAM · 偏光压印铭章',
          loupeSide: 'left',
          leaderPoints: '535,162 280,175 188,175',
          leaderDot: [535, 162]
        },
        {
          id: 'front-nose',
          tag: '02 流线鞋头',
          badge: 'FRONT VIEW // 3.6X SCULPTED TOE GUARD',
          color: '#C084FC',
          borderClass: 'border-purple-400/80',
          bgClass: 'bg-purple-500/12',
          textClass: 'text-purple-300',
          dotBg: 'bg-purple-400 text-obsidian font-bold',
          rect: { top: '54%', left: '31%', w: '14%', h: '16%', labelPos: '-bottom-5 left-0' },
          cropPos: '38% 62%',
          cropSize: '360% 360%',
          zoom: '3.6X',
          macroKey: 'macroUpper',
          macroTag: 'LAB MACRO // 前掌热熔结构纹路',
          title: '半透明上翻外底包头',
          desc: '半透明耐磨橡胶从外底自然向上包覆鞋尖，保护前掌易磨损区域，同时强化鞋头雕塑般的未来流线张力。',
          spec: 'TOE SPRING: 14.5° · 高透抗黄变橡胶配方',
          loupeSide: 'right',
          leaderPoints: '380,348 700,175 812,175',
          leaderDot: [380, 348]
        }
      ]
    },
    medial: {
      name: '04 内侧架构',
      imgKey: 'medial',
      hotspots: [
        {
          id: 'med-heel',
          tag: '01 内侧电镀稳定架',
          badge: 'MEDIAL 01 // 3.4X INNER HEEL CAGE',
          color: '#C084FC',
          borderClass: 'border-purple-400/80',
          bgClass: 'bg-purple-500/12',
          textClass: 'text-purple-300',
          dotBg: 'bg-purple-400 text-obsidian font-bold',
          rect: { top: '42%', left: '24%', w: '12%', h: '17%', labelPos: '-top-5 right-0' },
          cropPos: '30% 50%',
          cropSize: '350% 350%',
          zoom: '3.4X',
          macroKey: 'heel',
          macroTag: 'REAR 45° // 360° 环绕后跟骨架',
          title: '非对称内侧锁踝电镀骨架',
          desc: '液态镜面镀铬骨架延伸至内侧足跟，抑制内翻形变，同时与鞋领针织形成冷冽金属与温润织物的材质对撞。',
          spec: 'STABILITY: ANTI-PRONATION · 镜面 PVD 镀层',
          loupeSide: 'left',
          leaderPoints: '300,280 230,175 188,175',
          leaderDot: [300, 280]
        },
        {
          id: 'med-arch',
          tag: '02 内弓力学飞翼',
          badge: 'MEDIAL 02 // 3.4X ARCH SUPPORT WING',
          color: '#F59E0B',
          borderClass: 'border-amber-400/80',
          bgClass: 'bg-amber-500/12',
          textClass: 'text-amber-300',
          dotBg: 'bg-amber-400 text-obsidian font-bold',
          rect: { top: '40%', left: '41%', w: '13%', h: '15%', labelPos: '-top-5 left-0' },
          cropPos: '47% 47%',
          cropSize: '340% 340%',
          zoom: '3.4X',
          macroKey: 'outer',
          macroTag: 'OUTER VIEW // 双侧对称力学联动',
          title: '足弓内侧高弹 TPU 力学飞翼',
          desc: '内侧足弓处以高饱和撞色 TPU 飞翼承托足弓弧线，与下方半透明镂空桥架衔接，打造极致贴合的足弓回弹支撑。',
          spec: 'ARCH LOCK: DUAL-SIDE TPU · 精准包裹',
          loupeSide: 'right',
          leaderPoints: '475,264 700,175 812,175',
          leaderDot: [475, 264]
        },
        {
          id: 'med-bridge',
          tag: '03 镂空悬空足弓',
          badge: 'MEDIAL 03 // 3.5X HOLLOW ARCH BRIDGE',
          color: '#FB7185',
          borderClass: 'border-rose-400/80',
          bgClass: 'bg-rose-500/12',
          textClass: 'text-rose-300',
          dotBg: 'bg-rose-400 text-obsidian font-bold',
          rect: { top: '57%', left: '38%', w: '13%', h: '13%', labelPos: '-bottom-5 left-0' },
          cropPos: '44% 64%',
          cropSize: '360% 360%',
          zoom: '3.5X',
          macroKey: 'outsole',
          macroTag: 'OUTSOLE VIEW // 碳纤中桥底部透视',
          title: '贯通式镂空中腰抗扭桥',
          desc: '内侧视界完整展示中底镂空拱桥的轻量化切削工艺，减重 28% 的同时保持顶级碳纤维抗扭刚度。',
          spec: 'WEIGHT SAVING: -28% · 中空流体力学切槽',
          loupeSide: 'right',
          leaderPoints: '445,358 720,175 812,175',
          leaderDot: [445, 358]
        }
      ]
    },
    heel: {
      name: '05 电镀后跟',
      imgKey: 'heel',
      hotspots: [
        {
          id: 'heel-cage',
          tag: '01 液态镜面骨架',
          badge: 'HEEL 01 // 3.6X MIRROR CHROME CAGE',
          color: '#C084FC',
          borderClass: 'border-purple-400/80',
          bgClass: 'bg-purple-500/15',
          textClass: 'text-purple-300',
          dotBg: 'bg-purple-400 text-obsidian font-bold',
          rect: { top: '34%', left: '33%', w: '15%', h: '20%', labelPos: '-top-5 right-0' },
          cropPos: '40% 44%',
          cropSize: '360% 360%',
          zoom: '3.6X',
          macroKey: 'outer',
          macroTag: 'SIDE PROFILE // 后跟流线衔接全景',
          title: '镜面液态 PVD 离子电镀外骨骼',
          desc: '经 7 道纳米级真空离子镀膜抛光，后跟环绕式金属骨架如液态水银般映射环境色彩，顶部尖锐扰流翼片塑造标志性背影辨识度。',
          spec: 'FINISH: 7-LAYER PVD CHROME · 莫氏防刮涂层',
          loupeSide: 'left',
          leaderPoints: '405,248 250,175 188,175',
          leaderDot: [405, 248]
        },
        {
          id: 'heel-cushion',
          tag: '02 镂空缓震仓',
          badge: 'HEEL 02 // 3.5X HOLLOW ENERGY CHAMBER',
          color: '#FB7185',
          borderClass: 'border-rose-400/80',
          bgClass: 'bg-rose-500/12',
          textClass: 'text-rose-300',
          dotBg: 'bg-rose-400 text-obsidian font-bold',
          rect: { top: '57%', left: '31%', w: '18%', h: '15%', labelPos: '-bottom-5 left-0' },
          cropPos: '40% 64%',
          cropSize: '350% 350%',
          zoom: '3.5X',
          macroKey: 'outsole',
          macroTag: 'OUTSOLE VIEW // 后跟大底渐变结构',
          title: '后掌高透渐变半透缓震仓',
          desc: '后跟多层镂空拱桥结构实现可视化形变缓震，半透明外底边缘在暗光展台中呈现晶莹通透的光影折射。',
          spec: 'IMPACT ABSORPTION: 78% · 多孔柱状能量回弹',
          loupeSide: 'right',
          leaderPoints: '400,360 700,175 812,175',
          leaderDot: [400, 360]
        },
        {
          id: 'heel-upper',
          tag: '03 侧翼偏光衔接',
          badge: 'HEEL 03 // 3.4X CHROMATIC PANEL',
          color: '#06B6D4',
          borderClass: 'border-cyan-400/80',
          bgClass: 'bg-cyan-500/12',
          textClass: 'text-cyan-300',
          dotBg: 'bg-cyan-400 text-obsidian font-bold',
          rect: { top: '38%', left: '53%', w: '14%', h: '16%', labelPos: '-top-5 left-0' },
          cropPos: '60% 46%',
          cropSize: '340% 340%',
          zoom: '3.4X',
          macroKey: 'macroUpper',
          macroTag: 'LAB MACRO // 双色缝线与编织特写',
          title: '后 45° 鞋面织物与侧翼过渡',
          desc: '后跟电镀外骨骼自然切入编织网布与热熔飞翼，多材质多层压合缝隙误差控制在 ±0.15mm 以内。',
          spec: 'TOLERANCE: ±0.15mm · 激光定位热压合',
          loupeSide: 'right',
          leaderPoints: '600,258 740,175 812,175',
          leaderDot: [600, 258]
        }
      ]
    },
    outsole: {
      name: '06 鞋底 NFC',
      imgKey: 'outsole',
      hotspots: [
        {
          id: 'sole-nfc',
          tag: '01 发光 NFC 芯片',
          badge: 'OUTSOLE 01 // 3.8X CRYPTO NFC APERTURE',
          color: '#06B6D4',
          borderClass: 'border-cyan-400/80',
          bgClass: 'bg-cyan-500/15',
          textClass: 'text-cyan-300',
          dotBg: 'bg-cyan-400 text-obsidian font-bold',
          rect: { top: '47%', left: '50.5%', w: '11%', h: '15%', labelPos: '-bottom-5 left-0' },
          cropPos: '56% 54%',
          cropSize: '380% 380%',
          zoom: '3.8X',
          macroKey: 'macroChassis',
          macroTag: 'LAB MACRO // NTAG424 微晶芯片特写',
          title: '嵌入式发光 NTAG424 DNA 加密芯片',
          desc: '透明聚氨酯防护视窗正中央封装硬件级 AES-128 加密近场通信芯片与微铜线圈，智能手机轻触鞋底即刻读取链上唯一数字藏品证书。',
          spec: 'CHIP: NTAG424 DNA · AES-128 防伪哈希校验',
          loupeSide: 'left',
          leaderPoints: '560,305 280,175 188,175',
          leaderDot: [560, 305]
        },
        {
          id: 'sole-carbon',
          tag: '02 3K 碳纤维板',
          badge: 'OUTSOLE 02 // 3.6X 3K CARBON SHANK',
          color: '#C084FC',
          borderClass: 'border-purple-400/80',
          bgClass: 'bg-purple-500/12',
          textClass: 'text-purple-300',
          dotBg: 'bg-purple-400 text-obsidian font-bold',
          rect: { top: '42%', left: '61%', w: '12%', h: '14%', labelPos: '-top-5 left-0' },
          cropPos: '67% 49%',
          cropSize: '360% 360%',
          zoom: '3.6X',
          macroKey: 'macroChassis',
          macroTag: 'LAB MACRO // Toray T-700 3K 编织纹理',
          title: '全掌航空级 Toray T-700 3K 碳纤抗扭片',
          desc: '鞋底中桥完整裸露热压成型 3K 双向编织高模量碳纤维稳定板，提供 42.5 N·m 超强抗扭刚度，并独立激光蚀刻 001–500 限量编号。',
          spec: 'COMPOSITE: TORAY T-700 3K · 42.5 N·m 刚度',
          loupeSide: 'right',
          leaderPoints: '670,275 745,175 812,175',
          leaderDot: [670, 275]
        },
        {
          id: 'sole-tread',
          tag: '03 水晶透明大底',
          badge: 'OUTSOLE 03 // 3.4X PRISMATIC TREAD',
          color: '#FB7185',
          borderClass: 'border-rose-400/80',
          bgClass: 'bg-rose-500/12',
          textClass: 'text-rose-300',
          dotBg: 'bg-rose-400 text-obsidian font-bold',
          rect: { top: '53%', left: '26%', w: '16%', h: '18%', labelPos: '-bottom-5 left-0' },
          cropPos: '34% 62%',
          cropSize: '340% 340%',
          zoom: '3.4X',
          macroKey: 'outer',
          macroTag: 'SIDE PROFILE // 全鞋渐变流光过渡',
          title: '渐变水晶橡胶几何抓地纹路',
          desc: '外底随鞋款主题配色呈现通透水晶渐变质感，采用建筑折线多向抓地深沟槽设计，湿滑路面依然保持卓越抓地牵引力。',
          spec: 'OUTSOLE: CRYSTAL GRADIENT RUBBER · 湿地止滑',
          loupeSide: 'left',
          leaderPoints: '340,348 245,175 188,175',
          leaderDot: [340, 348]
        }
      ]
    }
  };

  const heroImg = document.getElementById('hero-sneaker-img');
  const stageInlineLoupe = document.getElementById('stage-inline-loupe');
  const inlineLoupeTag = document.getElementById('inline-loupe-tag');
  const inlineLoupeZoom = document.getElementById('inline-loupe-zoom');
  const inlineLoupeCrop = document.getElementById('inline-loupe-crop');
  const leaderSvg = document.getElementById('callout-leader-svg');
  const leaderLine = document.getElementById('callout-leader-line');
  const leaderDot = document.getElementById('callout-leader-dot');

  const detailCard = document.getElementById('magnified-detail-card');
  const detailBadge = document.getElementById('detail-card-badge');
  const detailTabBar = document.getElementById('detail-tab-bar');
  const detailCrop = document.getElementById('detail-card-crop');
  const detailZoom = document.getElementById('detail-card-zoom');
  const detailImg = document.getElementById('detail-card-img');
  const detailMacroTag = document.getElementById('detail-card-macro-tag');
  const detailTitle = document.getElementById('detail-card-title');
  const detailDesc = document.getElementById('detail-card-desc');
  const detailSpec = document.getElementById('detail-card-spec');
  const specUpperImg = document.getElementById('spec-upper-img');
  const specChassisImg = document.getElementById('spec-chassis-img');

  const reticleLayer = document.getElementById('reticle-layer');
  const angleCards = document.querySelectorAll('.angle-card');
  const view2dActiveLabel = document.getElementById('view2d-active-angle-label');
  const view2dAngleStrip = document.getElementById('view2d-angle-strip');

  let current2DAngle = 'outer';
  let current2DHotspotIdx = 0;
  let reticlesVisible = true;

  function setReticlesDisplay(show) {
    if (reticleLayer) {
      reticleLayer.style.opacity = show ? '1' : '0';
      reticleLayer.style.pointerEvents = show ? '' : 'none';
    }
    if (leaderSvg) leaderSvg.style.opacity = show ? '1' : '0';
    if (stageInlineLoupe) stageInlineLoupe.style.opacity = show ? '1' : '0';
  }

  function render2DHotspotsForAngle(angleKey, initialHotspotIdx = 0) {
    const cfg = VIEW_2D_CONFIG[angleKey];
    if (!cfg) return;
    current2DAngle = angleKey;
    const angleImgSrc = getAsset(cfg.imgKey);

    if (view2dActiveLabel) view2dActiveLabel.textContent = `当前视角：${cfg.name}`;

    // 更新 6 视角缩略图高亮状态
    angleCards.forEach((btn) => {
      const active = btn.dataset.angle === angleKey;
      btn.className = active
        ? 'angle-card p-1.5 bg-surface-elevated rounded border border-cyan-400 cursor-pointer transition-all flex flex-col items-center gap-1 text-center shadow-[0_0_12px_rgba(6,182,212,0.25)]'
        : 'angle-card p-1.5 bg-surface hover:bg-surface-elevated rounded border border-hairline hover:border-ash/50 cursor-pointer transition-all flex flex-col items-center gap-1 text-center';
      const span = btn.querySelector('span');
      if (span) {
        span.className = active
          ? 'font-mono text-[10px] text-cyan-300 font-bold leading-tight'
          : 'font-mono text-[10px] text-ash leading-tight';
      }
    });

    // 切换主图（采用当前配色专属重构高清图）
    if (heroImg) {
      heroImg.style.opacity = '0.35';
      setTimeout(() => {
        heroImg.src = getAsset(cfg.imgKey);
        heroImg.style.opacity = '1';
      }, 110);
    }

    const safeIdx = Math.min(initialHotspotIdx, cfg.hotspots.length - 1);

    // 动态生成当前视角专属标定方框
    if (reticleLayer) {
      reticleLayer.innerHTML = '';
      cfg.hotspots.forEach((hs, index) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.hotspotIndex = String(index);
        btn.className = `reticle-box ${index === safeIdx ? 'active' : ''} pointer-events-auto absolute border border-dashed ${hs.borderClass} ${hs.bgClass} rounded-sm corner-bracket flex items-center justify-center cursor-pointer`;
        btn.style.top = hs.rect.top;
        btn.style.left = hs.rect.left;
        btn.style.width = hs.rect.w;
        btn.style.height = hs.rect.h;
        btn.title = `点击或悬停放大查看：${hs.tag}`;
        const [numTag, ...restParts] = hs.tag.split(' ');
        const restText = restParts.join(' ');
        btn.innerHTML = `
          ${index === safeIdx ? `<span class="w-2 h-2 rounded-full animate-ping absolute" style="background:${hs.color}"></span>` : ''}
          <span class="w-1.5 h-1.5 rounded-full relative" style="background:${hs.color}"></span>
          <span class="absolute ${hs.rect.labelPos} font-mono text-[8px] tracking-wider ${hs.textClass} bg-obsidian/95 px-1 sm:px-1.5 py-0.5 border ${hs.borderClass} rounded whitespace-nowrap leading-none"><span>${numTag}</span>${restText ? `<span class="hidden sm:inline"> ${restText}</span>` : ''}</span>
        `;
        btn.addEventListener('click', () => activate2DHotspot(angleKey, index));
        btn.addEventListener('mouseenter', () => activate2DHotspot(angleKey, index));
        reticleLayer.appendChild(btn);
      });
    }

    // 动态生成下方详情面板的部位切换标签
    if (detailTabBar) {
      detailTabBar.innerHTML = '';
      cfg.hotspots.forEach((hs, index) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.dataset.hotspotIndex = String(index);
        tab.textContent = hs.tag;
        tab.className = index === safeIdx
          ? `detail-tab-dot px-2 py-0.5 rounded-sm font-mono text-[10px] ${hs.dotBg}`
          : 'detail-tab-dot px-2 py-0.5 rounded-sm font-mono text-[10px] bg-surface-elevated text-ash hover:text-bone border border-hairline';
        tab.addEventListener('click', () => activate2DHotspot(angleKey, index));
        detailTabBar.appendChild(tab);
      });
    }

    if (inlineLoupeCrop) inlineLoupeCrop.style.backgroundImage = `url('${angleImgSrc}')`;
    activate2DHotspot(angleKey, safeIdx);
  }

  function activate2DHotspot(angleKey, idx) {
    const cfg = VIEW_2D_CONFIG[angleKey];
    if (!cfg || !cfg.hotspots[idx]) return;
    current2DHotspotIdx = idx;
    const hs = cfg.hotspots[idx];
    const angleImgSrc = getAsset(cfg.imgKey);
    const macroImgSrc = getAsset(hs.macroKey);

    if (reticleLayer) {
      reticleLayer.querySelectorAll('.reticle-box').forEach((box) => {
        box.classList.toggle('active', Number(box.dataset.hotspotIndex) === idx);
      });
    }
    if (detailTabBar) {
      detailTabBar.querySelectorAll('.detail-tab-dot').forEach((tab) => {
        const isAct = Number(tab.dataset.hotspotIndex) === idx;
        tab.className = isAct
          ? `detail-tab-dot px-2 py-0.5 rounded-sm font-mono text-[10px] ${hs.dotBg}`
          : 'detail-tab-dot px-2 py-0.5 rounded-sm font-mono text-[10px] bg-surface-elevated text-ash hover:text-bone border border-hairline';
      });
    }

    // 舞台内实时方框放大窗
    if (stageInlineLoupe) {
      stageInlineLoupe.classList.remove('left-3.5', 'right-3.5', 'border-cyan-400/75', 'border-cyan-400/80', 'border-amber-400/80', 'border-rose-400/80', 'border-purple-400/80');
      stageInlineLoupe.classList.add(hs.borderClass);
      stageInlineLoupe.style.left = hs.loupeSide === 'left' ? '0.875rem' : 'auto';
      stageInlineLoupe.style.right = hs.loupeSide === 'right' ? '0.875rem' : 'auto';
    }
    if (inlineLoupeTag) {
      inlineLoupeTag.textContent = hs.tag;
      inlineLoupeTag.className = `${hs.textClass} font-bold tracking-wider`;
    }
    if (inlineLoupeZoom) inlineLoupeZoom.textContent = hs.zoom;
    if (inlineLoupeCrop) {
      inlineLoupeCrop.style.backgroundImage = `url('${angleImgSrc}')`;
      inlineLoupeCrop.style.backgroundSize = hs.cropSize;
      inlineLoupeCrop.style.backgroundPosition = hs.cropPos;
    }

    // SVG 引线
    if (leaderLine) {
      leaderLine.setAttribute('points', hs.leaderPoints);
      leaderLine.setAttribute('stroke', hs.color);
    }
    if (leaderDot) {
      leaderDot.setAttribute('cx', String(hs.leaderDot[0]));
      leaderDot.setAttribute('cy', String(hs.leaderDot[1]));
      leaderDot.setAttribute('fill', hs.color);
    }

    // 下方双图对照详情面板
    if (detailCard) {
      detailCard.classList.remove('border-cyan-400/60', 'border-cyan-400/80', 'border-amber-400/80', 'border-rose-400/80', 'border-purple-400/80');
      detailCard.classList.add(hs.borderClass);
    }
    if (detailBadge) {
      detailBadge.className = `font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${hs.textClass}`;
      detailBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span><span>${hs.badge}</span>`;
    }
    if (detailCrop) {
      detailCrop.style.backgroundImage = `url('${angleImgSrc}')`;
      detailCrop.style.backgroundSize = hs.cropSize;
      detailCrop.style.backgroundPosition = hs.cropPos;
    }
    if (detailZoom) detailZoom.textContent = `${hs.zoom} 框选放大`;
    if (detailImg) detailImg.src = macroImgSrc;
    if (detailMacroTag) detailMacroTag.textContent = hs.macroTag;
    if (detailTitle) detailTitle.textContent = hs.title;
    if (detailDesc) detailDesc.textContent = hs.desc;
    if (detailSpec) detailSpec.textContent = hs.spec;
  }

  angleCards.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (is3DMode) setViewMode(false);
      render2DHotspotsForAngle(btn.dataset.angle);
    });
  });

  // 方框标定开关
  const toggleReticlesBtn = document.getElementById('toggle-reticles');
  if (toggleReticlesBtn) {
    toggleReticlesBtn.addEventListener('click', () => {
      reticlesVisible = !reticlesVisible;
      setReticlesDisplay(reticlesVisible);
      toggleReticlesBtn.innerHTML = reticlesVisible
        ? '<span class="material-symbols-outlined text-xs">adjust</span><span>方框标定: ON</span>'
        : '<span class="material-symbols-outlined text-xs">filter_center_focus</span><span>方框标定: OFF</span>';
      toggleReticlesBtn.className = reticlesVisible
        ? 'px-2 py-1 text-[10px] text-cyan-400 font-mono tracking-wider flex items-center gap-1 transition-colors rounded border border-cyan-500/30 bg-cyan-950/20'
        : 'px-2 py-1 text-[10px] text-ash hover:text-cyan-400 font-mono tracking-wider flex items-center gap-1 transition-colors rounded border border-hairline';
    });
  }

  // 鼠标自由追踪方形光学放大镜（在 2D 全部 6 个视角下均可使用）
  const toggleLoupeBtn = document.getElementById('toggle-loupe');
  const squareLoupe = document.getElementById('square-loupe');
  const viewport2D = document.getElementById('viewport-2d-layer');
  let loupeActive = false;

  if (toggleLoupeBtn) {
    toggleLoupeBtn.addEventListener('click', () => {
      loupeActive = !loupeActive;
      toggleLoupeBtn.innerHTML = loupeActive
        ? '<span class="material-symbols-outlined text-xs">zoom_in</span><span>放大镜: ON</span>'
        : '<span class="material-symbols-outlined text-xs">zoom_in</span><span>放大镜: OFF</span>';
      toggleLoupeBtn.className = loupeActive
        ? 'px-2 py-1 text-[10px] text-cyan-400 font-mono tracking-wider flex items-center gap-1 transition-colors rounded border border-cyan-500/30 bg-cyan-950/20'
        : 'px-2 py-1 text-[10px] text-ash hover:text-cyan-400 font-mono tracking-wider flex items-center gap-1 transition-colors rounded border border-hairline';
      if (!loupeActive && squareLoupe) squareLoupe.classList.add('hidden');
    });
  }

  if (viewport2D && squareLoupe && heroImg) {
    viewport2D.addEventListener('mousemove', (e) => {
      if (!loupeActive || is3DMode) return;
      const rect = viewport2D.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const lensSize = 176;
      const zoom = 3.0;

      squareLoupe.classList.remove('hidden');
      squareLoupe.style.left = `${Math.max(8, Math.min(rect.width - lensSize - 8, x - lensSize / 2))}px`;
      squareLoupe.style.top = `${Math.max(8, Math.min(rect.height - lensSize - 8, y - lensSize / 2))}px`;
      squareLoupe.style.backgroundImage = `url("${heroImg.src}")`;
      squareLoupe.style.backgroundSize = `${rect.width * zoom}px ${rect.height * zoom}px`;
      squareLoupe.style.backgroundPosition = `${-(x * zoom - lensSize / 2)}px ${-(y * zoom - lensSize / 2)}px`;
    });

    viewport2D.addEventListener('mouseleave', () => {
      squareLoupe.classList.add('hidden');
    });
  }

  // =========================================================================
  // 3. GLB 实景 PBR 3D 球鞋引擎 (Three.js + GLTFLoader + 多色域 Shader 实时换色)
  //    直接加载工作区高精度建模 20261202023516_67ad1ce4.glb，支持 3 款高定配色无缝流转
  // =========================================================================
  const GLB_MODEL_PATH = '20261202023516_67ad1ce4.glb';

  const view2DBtn = document.getElementById('view-2d-btn');
  const view3DBtn = document.getElementById('view-3d-btn');
  const sneakerStage = document.getElementById('sneaker-stage');
  const controls3DBar = document.getElementById('controls-3d-bar');
  const viewport3D = document.getElementById('viewport-3d-layer');
  const stageModeReadout = document.getElementById('stage-mode-readout');
  const hudOrbitStatus = document.getElementById('hud-orbit-status');
  const hudYaw = document.getElementById('hud-yaw');
  const hudPitch = document.getElementById('hud-pitch');
  const hudZoom = document.getElementById('hud-zoom');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnResetView = document.getElementById('btn-reset-view');
  const btnAutoOrbit = document.getElementById('btn-auto-orbit');
  const btnExplode3D = document.getElementById('btn-explode-3d');
  const btnWireframe3D = document.getElementById('btn-wireframe-3d');

  let is3DMode = true;
  let threeReady = false;
  let autoOrbit = true;
  let sectionCutMode = false;
  let wireframeMode = false;

  // 默认角度精准展示鞋身外侧 3/4 轮廓（鞋尖朝左，微俯角凸显电镀后跟与飞翼）
  const DEFAULT_THETA = -0.28;
  const DEFAULT_PHI = 1.42;
  const DEFAULT_RADIUS = 4.35;

  let theta = DEFAULT_THETA;
  let targetTheta = DEFAULT_THETA;
  let phi = DEFAULT_PHI;
  let targetPhi = DEFAULT_PHI;
  let radius = DEFAULT_RADIUS;
  let targetRadius = DEFAULT_RADIUS;
  let velTheta = 0;
  let velPhi = 0;
  let dragging3D = false;
  let prevX = 0;
  let prevY = 0;

  // 3 组高定配色方案（GPU 多色域独立重映射 Shader + 棚拍光效 + 专属 2D 实拍与六视角切拍图 + 标题联动）
  const colorways = {
    prisma: {
      nameZh: '棱镜虹彩',
      code: 'SPECTRUM SERIES / ULTRA-CHROMATIC FINISH · 01 PRISMA',
      subhead: '极光棱镜限定版 // POLYCHROMATIC AVANT-GARDE ARCHITECTURE',
      titleGradient: 'from-blue-500 via-purple-400 to-rose-500',
      accentTextClass: 'text-cyan-400/90',
      activeBtnClass: 'border-cyan-400 bg-cyan-950/40 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.28)]',
      label: 'PRISMA IRIDESCENT',
      glowClass: 'from-blue-600/25 via-purple-600/25 to-rose-500/25',
      shader: {
        enable: 0.0,
        coolTargetHue: 0.65,
        coolHueBlend: 0.0,
        coolSatScale: 1.0,
        coolLightScale: 1.0,
        coolLightBias: 0.0,
        warmTargetHue: 0.035,
        warmSatScale: 1.0,
        warmLightScale: 1.0,
        warmLightBias: 0.0,
        neutralTint: [1.0, 1.0, 1.0],
        neutralLightBias: 0.0
      },
      material: {
        envMapIntensity: 1.25,
        roughnessScale: 0.95,
        exposure: 0.88
      },
      lights: {
        rim1: 0x2563eb,
        rim2: 0xff451a,
        rim3: 0x7c3aed,
        ring1: 0x06b6d4
      }
    },
    solar: {
      nameZh: '熔岩珊瑚',
      code: 'SOLAR FLARE EDITION / THERMAL CHROMATIC FINISH · 02 SOLAR',
      subhead: '熔岩珊瑚限定版 // INCANDESCENT MAGMA & MOLTEN GOLD',
      titleGradient: 'from-red-500 via-orange-400 to-amber-300',
      accentTextClass: 'text-amber-400/90',
      activeBtnClass: 'border-orange-400 bg-orange-950/40 text-orange-300 shadow-[0_0_12px_rgba(249,115,22,0.32)]',
      label: 'SOLAR CORAL FLARE',
      glowClass: 'from-red-600/30 via-orange-500/25 to-amber-400/20',
      shader: {
        enable: 1.0,
        coolTargetHue: 0.008, // 深邃炽烈熔岩赤红/暗红橙主鞋面
        coolHueBlend: 0.72,
        coolSatScale: 1.22,
        coolLightScale: 0.68,
        coolLightBias: -0.02,
        warmTargetHue: 0.105, // 饱和鎏金/熔岩琥珀飞翼与后掌
        warmSatScale: 1.35,
        warmLightScale: 0.78,
        warmLightBias: -0.02,
        neutralTint: [0.98, 0.86, 0.78], // 暖暗铜镀铬电镀
        neutralLightBias: -0.02
      },
      material: {
        envMapIntensity: 1.28,
        roughnessScale: 0.92,
        exposure: 0.88
      },
      lights: {
        rim1: 0xdc2626,
        rim2: 0xf59e0b,
        rim3: 0xea580c,
        ring1: 0xf97316
      }
    },
    glacier: {
      nameZh: '冰川铂银',
      code: 'GLACIER PLATINUM EDITION / CERAMIC WHITE & ICE · 03 GLACIER',
      subhead: '冰川铂银限定版 // CERAMIC FROST & ARCTIC SAPPHIRE',
      titleGradient: 'from-slate-100 via-sky-200 to-blue-400',
      accentTextClass: 'text-sky-300/90',
      activeBtnClass: 'border-sky-300 bg-sky-950/45 text-sky-200 shadow-[0_0_12px_rgba(125,211,252,0.30)]',
      label: 'GLACIER PLATINUM ICE',
      glowClass: 'from-slate-200/20 via-sky-400/25 to-blue-500/20',
      shader: {
        enable: 1.0,
        coolTargetHue: 0.58, // 细腻霜白陶瓷鞋面（清晰保留编织与压合肌理）
        coolHueBlend: 0.78,
        coolSatScale: 0.12,
        coolLightScale: 0.72,
        coolLightBias: 0.24,
        warmTargetHue: 0.565, // 清澈冰晶电光钻蓝飞翼与后掌
        warmSatScale: 1.35,
        warmLightScale: 0.72,
        warmLightBias: -0.02,
        neutralTint: [0.98, 1.02, 1.08], // 高亮镜面铂金冰银电镀
        neutralLightBias: 0.04
      },
      material: {
        envMapIntensity: 1.30,
        roughnessScale: 0.90,
        exposure: 0.84
      },
      lights: {
        rim1: 0xcbd5e1,
        rim2: 0x0ea5e9,
        rim3: 0x3b82f6,
        ring1: 0x7dd3fc
      }
    }
  };

  let threeHandles = null;

  // 暗黑磨砂黑曜石石材展台贴图（复刻 2D 原型底部深邃大理石方台质感）
  function generateObsidianStoneTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#141519';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const s = 1 + Math.random() * 3.5;
      const v = 14 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
      ctx.fillRect(x, y, s, s);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * 512, Math.random() * 512);
      ctx.quadraticCurveTo(Math.random() * 512, Math.random() * 512, Math.random() * 512, Math.random() * 512);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // 悬浮柔和接触阴影贴图
  function generateSoftShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(256, 128, 20, 256, 128, 220);
    g.addColorStop(0.0, 'rgba(0,0,0,0.88)');
    g.addColorStop(0.45, 'rgba(0,0,0,0.52)');
    g.addColorStop(0.8, 'rgba(0,0,0,0.14)');
    g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    return new THREE.CanvasTexture(c);
  }

  // 高对比暗黑棚拍柔光环境贴图 (PMREM) —— 让 GLB 液态电镀后跟与偏光鞋面呈现棚拍级反光
  function buildStudioEnvironment(renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x090a0f);

    const strips = [
      { pos: [0, 7.5, 2.5], rot: [Math.PI / 2.2, 0, 0], size: [12, 2.2], color: 0xffffff },
      { pos: [6.8, 3.0, 4.5], rot: [0, -Math.PI / 2.6, 0], size: [5.2, 2.2], color: 0xf0f9ff },
      { pos: [-7.0, 2.5, 3.8], rot: [0, Math.PI / 2.8, 0], size: [5.5, 2.2], color: 0xbae6fd },
      { pos: [5.5, -0.8, -5.5], rot: [0, -Math.PI * 0.75, 0], size: [4.8, 1.8], color: 0xffedd5 },
      { pos: [0, 1.6, -7.5], rot: [0, 0, 0], size: [8.0, 1.8], color: 0xe9d5ff },
      { pos: [0, -6.0, 0], rot: [-Math.PI / 2, 0, 0], size: [10.0, 10.0], color: 0x1e2230 }
    ];

    strips.forEach((s) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(s.size[0], s.size[1]),
        new THREE.MeshBasicMaterial({ color: s.color, side: THREE.DoubleSide })
      );
      m.position.set(s.pos[0], s.pos[1], s.pos[2]);
      m.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
      envScene.add(m);
    });

    const rt = pmrem.fromScene(envScene, 0.02);
    pmrem.dispose();
    return rt.texture;
  }

  // 为 GLB PBR 材质注入多色域独立重着色 GLSL Shader（保留贴图细节、金属光泽与渐变层次）
  function attachMultiBandColorwayShader(material, sharedUniforms) {
    material.onBeforeCompile = (shader) => {
      Object.keys(sharedUniforms).forEach((key) => {
        shader.uniforms[key] = sharedUniforms[key];
      });

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>
        uniform float uEnableRecolor;
        uniform float uCoolTargetHue;
        uniform float uCoolHueBlend;
        uniform float uCoolSatScale;
        uniform float uCoolLightScale;
        uniform float uCoolLightBias;
        uniform float uWarmTargetHue;
        uniform float uWarmSatScale;
        uniform float uWarmLightScale;
        uniform float uWarmLightBias;
        uniform vec3 uNeutralTint;
        uniform float uNeutralLightBias;

        vec3 koboRgb2Hsl(vec3 c) {
          float maxC = max(max(c.r, c.g), c.b);
          float minC = min(min(c.r, c.g), c.b);
          float h = 0.0;
          float s = 0.0;
          float l = 0.5 * (maxC + minC);
          float d = maxC - minC;
          if (d > 0.0001) {
            s = (l > 0.5) ? (d / (2.0 - maxC - minC)) : (d / (maxC + minC));
            if (maxC == c.r) {
              h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
            } else if (maxC == c.g) {
              h = (c.b - c.r) / d + 2.0;
            } else {
              h = (c.r - c.g) / d + 4.0;
            }
            h /= 6.0;
          }
          return vec3(h, s, l);
        }

        float koboHue2Rgb(float p, float q, float t) {
          if (t < 0.0) t += 1.0;
          if (t > 1.0) t -= 1.0;
          if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
          if (t < 0.5) return q;
          if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
          return p;
        }

        vec3 koboHsl2Rgb(vec3 hsl) {
          if (hsl.y <= 0.0001) {
            return vec3(hsl.z);
          }
          float q = (hsl.z < 0.5) ? (hsl.z * (1.0 + hsl.y)) : (hsl.z + hsl.y - hsl.z * hsl.y);
          float p = 2.0 * hsl.z - q;
          return vec3(
            koboHue2Rgb(p, q, hsl.x + 1.0 / 3.0),
            koboHue2Rgb(p, q, hsl.x),
            koboHue2Rgb(p, q, hsl.x - 1.0 / 3.0)
          );
        }`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        if (uEnableRecolor > 0.001) {
          vec3 srgb = pow(max(diffuseColor.rgb, vec3(0.0001)), vec3(1.0 / 2.2));
          vec3 hsl = koboRgb2Hsl(srgb);

          // 依据原始 PRISMA 球鞋贴图色域平滑划分：暖色焦点(飞翼/后跟) vs 冷色主鞋面(青蓝紫) vs 中性金属/碳板
          float dWarm = min(abs(hsl.x - 0.035), 1.0 - abs(hsl.x - 0.035));
          float warmHueMask = smoothstep(0.165, 0.055, dWarm);
          float satMask = smoothstep(0.09, 0.22, hsl.y);
          float wWarm = warmHueMask * satMask;
          float wCool = (1.0 - warmHueMask) * satMask;
          float wNeutral = 1.0 - satMask;

          // 1. 冷色主鞋面域重映射（保留原有虹彩梯度变化）
          float coolDelta = hsl.x - 0.65;
          if (coolDelta > 0.5) coolDelta -= 1.0;
          if (coolDelta < -0.5) coolDelta += 1.0;
          float newCoolH = fract(uCoolTargetHue + coolDelta * (1.0 - uCoolHueBlend) + 1.0);
          float newCoolS = clamp(hsl.y * uCoolSatScale, 0.0, 1.0);
          float newCoolL = clamp(hsl.z * uCoolLightScale + uCoolLightBias, 0.025, 0.96);
          vec3 coolRgb = koboHsl2Rgb(vec3(newCoolH, newCoolS, newCoolL));

          // 2. 暖色焦点域重映射（太阳耀橙飞翼与后掌缓震仓独立变色）
          float warmDelta = hsl.x - 0.035;
          if (warmDelta > 0.5) warmDelta -= 1.0;
          if (warmDelta < -0.5) warmDelta += 1.0;
          float newWarmH = fract(uWarmTargetHue + warmDelta * 0.42 + 1.0);
          float newWarmS = clamp(hsl.y * uWarmSatScale, 0.0, 1.0);
          float newWarmL = clamp(hsl.z * uWarmLightScale + uWarmLightBias, 0.04, 0.96);
          vec3 warmRgb = koboHsl2Rgb(vec3(newWarmH, newWarmS, newWarmL));

          // 3. 中性金属电镀/碳板域温和着色保护
          vec3 neutRgb = clamp(srgb * uNeutralTint + vec3(uNeutralLightBias), 0.0, 1.0);

          vec3 recoloredSrgb = coolRgb * wCool + warmRgb * wWarm + neutRgb * wNeutral;
          vec3 finalSrgb = mix(srgb, recoloredSrgb, uEnableRecolor);
          diffuseColor.rgb = pow(max(finalSrgb, vec3(0.0)), vec3(2.2));
        }`
      );
    };
    material.customProgramCacheKey = () => 'kobo-sneaker-multiband-colorway-v1';
    material.needsUpdate = true;
  }

  function init3DSneakerEngine() {
    if (threeReady || typeof THREE === 'undefined') return;
    const canvas = document.getElementById('sneaker-3d-canvas');
    if (!canvas) return;
    threeReady = true;

    const loadingOverlay = document.getElementById('glb-loading-overlay');
    const loadingText = document.getElementById('glb-loading-text');
    const loadingBar = document.getElementById('glb-loading-bar');

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = colorways[activeColorway].material.exposure;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.localClippingEnabled = true;

    const scene = new THREE.Scene();
    scene.environment = buildStudioEnvironment(renderer);

    const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 100);

    // 暗黑高端画廊棚拍布光（保留 PBR 贴图深邃饱和度、编织细节与金属锐利高光）
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x121216, 0.30);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.86);
    keyLight.position.set(-2.6, 6.2, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.32);
    fillLight.position.set(4.8, 3.2, -4.5);
    scene.add(fillLight);

    const underFill = new THREE.DirectionalLight(0xe2e8f0, 0.22);
    underFill.position.set(0.0, -5.0, 2.5);
    scene.add(underFill);

    const initLights = colorways[activeColorway].lights;
    const rim1 = new THREE.PointLight(initLights.rim1, 1.15, 15);
    rim1.position.set(-4.2, 2.2, 3.2);
    scene.add(rim1);

    const rim2 = new THREE.PointLight(initLights.rim2, 1.25, 15);
    rim2.position.set(4.2, 0.8, 2.8);
    scene.add(rim2);

    const rim3 = new THREE.PointLight(initLights.rim3, 1.0, 15);
    rim3.position.set(0.2, -3.0, 2.4);
    scene.add(rim3);

    // 根容器
    const rootGroup = new THREE.Group();
    rootGroup.position.y = 0.08;
    scene.add(rootGroup);

    // 动态激光剖切平面（用于“剖面透视”模式）
    const sectionClipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 3.0);
    const laserRingMat = new THREE.MeshBasicMaterial({
      color: initLights.ring1,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide
    });
    const laserRing = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.90, 64), laserRingMat);
    laserRing.rotation.y = Math.PI / 2;
    laserRing.visible = false;
    rootGroup.add(laserRing);

    // 共享着色器 Uniform（支持 60fps 丝滑渐变换色）
    const initS = colorways[activeColorway].shader;
    const shaderUniforms = {
      uEnableRecolor: { value: initS.enable },
      uCoolTargetHue: { value: initS.coolTargetHue },
      uCoolHueBlend: { value: initS.coolHueBlend },
      uCoolSatScale: { value: initS.coolSatScale },
      uCoolLightScale: { value: initS.coolLightScale },
      uCoolLightBias: { value: initS.coolLightBias },
      uWarmTargetHue: { value: initS.warmTargetHue },
      uWarmSatScale: { value: initS.warmSatScale },
      uWarmLightScale: { value: initS.warmLightScale },
      uWarmLightBias: { value: initS.warmLightBias },
      uNeutralTint: { value: new THREE.Vector3(...initS.neutralTint) },
      uNeutralLightBias: { value: initS.neutralLightBias }
    };

    const targetShaderState = {
      ...initS,
      neutralTint: new THREE.Vector3(...initS.neutralTint),
      envMapIntensity: colorways[activeColorway].material.envMapIntensity,
      roughnessScale: colorways[activeColorway].material.roughnessScale,
      exposure: colorways[activeColorway].material.exposure,
      rim1: new THREE.Color(initLights.rim1),
      rim2: new THREE.Color(initLights.rim2),
      rim3: new THREE.Color(initLights.rim3),
      ring1: new THREE.Color(initLights.ring1)
    };

    const glbMaterials = [];
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8;

    // 加载工作区 GLB 3D 球鞋模型
    if (typeof THREE.GLTFLoader === 'undefined') {
      console.error('THREE.GLTFLoader is not loaded');
      if (loadingText) loadingText.textContent = 'GLTFLoader FAILED TO LOAD — CHECK NETWORK';
    } else {
      const gltfLoader = new THREE.GLTFLoader();
      gltfLoader.load(
        GLB_MODEL_PATH,
        (gltf) => {
          const model = gltf.scene;

          // 计算原始包围盒，归一化尺寸并精确居中
          const rawBox = new THREE.Box3().setFromObject(model);
          const rawSize = rawBox.getSize(new THREE.Vector3());
          const rawCenter = rawBox.getCenter(new THREE.Vector3());

          const longestAxis = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
          const targetLength = 3.16;
          const scaleFactor = targetLength / longestAxis;

          model.scale.setScalar(scaleFactor);
          model.position.set(
            -rawCenter.x * scaleFactor,
            -rawCenter.y * scaleFactor,
            -rawCenter.z * scaleFactor
          );

          // 朝向校准组：将 GLB 的 +Z 鞋尖旋转至 -X 左侧，使默认正面视角精准呈现外侧 3/4 轮廓
          const alignGroup = new THREE.Group();
          alignGroup.rotation.y = -Math.PI / 2;
          alignGroup.add(model);

          // 计算旋转缩放后的垂直位置，令鞋底优雅悬浮于黑曜石展台上方
          const alignedBox = new THREE.Box3().setFromObject(alignGroup);
          const desiredBottomY = -0.58;
          alignGroup.position.y += desiredBottomY - alignedBox.min.y;

          // 遍历网格，绑定高清纹理过滤、多色域重着色 Shader 与剖切平面
          model.traverse((node) => {
            if (!node.isMesh || !node.material) return;
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            mats.forEach((mat) => {
              if (mat.map) {
                mat.map.anisotropy = maxAnisotropy;
                mat.map.encoding = THREE.sRGBEncoding;
                mat.map.needsUpdate = true;
              }
              if (mat.normalMap) mat.normalMap.anisotropy = maxAnisotropy;
              if (mat.roughnessMap) mat.roughnessMap.anisotropy = maxAnisotropy;
              if (mat.metalnessMap) mat.metalnessMap.anisotropy = maxAnisotropy;

              mat.userData.baseRoughness = typeof mat.roughness === 'number' ? mat.roughness : 1.0;
              mat.envMapIntensity = targetShaderState.envMapIntensity;
              mat.side = THREE.DoubleSide;
              mat.clippingPlanes = [sectionClipPlane];
              mat.clipShadows = true;
              mat.wireframe = wireframeMode;

              attachMultiBandColorwayShader(mat, shaderUniforms);
              glbMaterials.push(mat);
            });
          });

          rootGroup.add(alignGroup);

          // 隐藏加载遮罩
          if (loadingBar) loadingBar.style.width = '100%';
          if (loadingText) loadingText.textContent = 'GLB PBR MODEL READY';
          if (loadingOverlay) {
            setTimeout(() => {
              loadingOverlay.style.opacity = '0';
              setTimeout(() => loadingOverlay.classList.add('hidden'), 450);
            }, 120);
          }
        },
        (xhr) => {
          if (xhr.lengthComputable && xhr.total > 0) {
            const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
            if (loadingBar) loadingBar.style.width = `${Math.max(8, pct)}%`;
            if (loadingText) loadingText.textContent = `LOADING 3D GLB MESH... ${pct}%`;
          }
        },
        (err) => {
          console.error('Failed to load GLB sneaker model:', err);
          if (loadingText) {
            loadingText.textContent = window.location.protocol === 'file:'
              ? '请通过本地 HTTP 服务打开以加载 GLB 模型 (CORS)'
              : 'GLB MODEL LOAD ERROR — CHECK CONSOLE';
          }
        }
      );
    }

    // 暗黑磨砂黑曜石悬浮石材方台 + 柔和悬浮阴影
    const plinthGroup = new THREE.Group();
    scene.add(plinthGroup);

    const stoneTex = generateObsidianStoneTexture();
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c22,
      map: stoneTex,
      bumpMap: stoneTex,
      bumpScale: 0.015,
      roughness: 0.84,
      metalness: 0.12
    });
    const plinthBox = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.72, 2.35), plinthMat);
    plinthBox.position.set(0, -1.24, 0);
    plinthGroup.add(plinthBox);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.45),
      new THREE.MeshBasicMaterial({
        map: generateSoftShadowTexture(),
        transparent: true,
        opacity: 0.85,
        depthWrite: false
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -0.876, 0);
    plinthGroup.add(shadowPlane);

    const ring1Mat = new THREE.MeshBasicMaterial({ color: initLights.ring1, transparent: true, opacity: 0.30 });
    const plinthEdge = new THREE.Mesh(new THREE.RingGeometry(1.92, 1.938, 96), ring1Mat);
    plinthEdge.rotation.x = -Math.PI / 2;
    plinthEdge.position.set(0, -0.874, 0);
    plinthGroup.add(plinthEdge);

    // 保存实时联动句柄
    threeHandles = {
      renderer,
      glbMaterials,
      shaderUniforms,
      targetShaderState,
      rim1,
      rim2,
      rim3,
      ring1Mat,
      laserRingMat,
      setWireframe: (enabled) => {
        glbMaterials.forEach((m) => { m.wireframe = enabled; });
      }
    };

    // 真 360°×360° 自由球面拖拽与滚轮缩放事件
    canvas.addEventListener('pointerdown', (e) => {
      dragging3D = true;
      autoOrbit = false;
      updateAutoOrbitBtn();
      prevX = e.clientX;
      prevY = e.clientY;
      velTheta = 0;
      velPhi = 0;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!dragging3D) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;

      velTheta = -dx * 0.0085;
      velPhi = -dy * 0.0075;
      targetTheta += velTheta;
      targetPhi = Math.max(0.12, Math.min(Math.PI - 0.12, targetPhi + velPhi));
    });

    const endDrag = () => { dragging3D = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('wheel', (e) => {
      if (!is3DMode) return;
      e.preventDefault();
      targetRadius = Math.max(2.3, Math.min(6.8, targetRadius + e.deltaY * 0.003));
    }, { passive: false });

    function resize3D() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth || 640;
      const h = parent.clientHeight || 360;
      const aspect = w / h;
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      // 窄画幅（如手机端 4:3）时动态放宽垂直视角，保证鞋头与后跟完整居中不被裁切
      camera.fov = aspect < 1.55 ? 34 * (1.55 / Math.max(aspect, 1.0)) : 34;
      camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize3D);
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      const ro = new ResizeObserver(() => resize3D());
      ro.observe(canvas.parentElement);
    }
    if (threeHandles) threeHandles.resize = resize3D;
    resize3D();

    // 实时渲染循环（球面轨道 + 平滑配色流转 + 仰视隐台 + 动态剖面透视）
    const clock = new THREE.Clock();
    let clipConst = 2.6;

    function animate() {
      requestAnimationFrame(animate);
      if (!is3DMode) return;

      const t = clock.getElapsedTime();

      if (autoOrbit) {
        targetTheta += 0.0068;
        targetPhi = 1.40 + Math.sin(t * 0.48) * 0.16;
      } else if (!dragging3D) {
        if (Math.abs(velTheta) > 0.0005) {
          targetTheta += velTheta;
          velTheta *= 0.93;
        }
        if (Math.abs(velPhi) > 0.0005) {
          targetPhi = Math.max(0.12, Math.min(Math.PI - 0.12, targetPhi + velPhi));
          velPhi *= 0.90;
        }
      }

      theta += (targetTheta - theta) * 0.12;
      phi += (targetPhi - phi) * 0.12;
      radius += (targetRadius - radius) * 0.12;

      camera.position.x = radius * Math.sin(phi) * Math.sin(theta);
      camera.position.y = radius * Math.cos(phi) + 0.06;
      camera.position.z = radius * Math.sin(phi) * Math.cos(theta);
      camera.lookAt(0, 0.02, 0);

      // 仰视鞋底 (phi > 1.72) 时自动优雅下沉淡出石台
      const undersideFade = Math.max(0, Math.min(1, (1.88 - phi) / 0.24));
      plinthGroup.visible = undersideFade > 0.02;
      plinthGroup.position.y = -(1 - undersideFade) * 0.85;

      // 悬浮呼吸微动效 + 投影联动
      const hoverY = Math.sin(t * 1.75) * 0.038;
      rootGroup.position.y = 0.08 + hoverY;
      const shScale = 1.0 - hoverY * 0.8;
      shadowPlane.scale.set(shScale, shScale, 1);

      // 动态激光剖面切视平滑插值
      const targetClip = sectionCutMode ? Math.sin(t * 0.95) * 0.95 : 2.6;
      clipConst += (targetClip - clipConst) * 0.09;
      sectionClipPlane.constant = clipConst;
      laserRing.visible = clipConst < 1.85;
      if (laserRing.visible) {
        laserRing.position.set(clipConst, 0.0, 0.0);
        laserRingMat.opacity = sectionCutMode ? 0.55 : Math.max(0, (1.85 - clipConst) * 0.4);
      }

      // GPU 多色域配色参数平滑插值（丝滑流转变色）
      const lerpF = 0.11;
      const u = shaderUniforms;
      const ts = targetShaderState;
      u.uEnableRecolor.value += (ts.enable - u.uEnableRecolor.value) * lerpF;
      // 色相沿最短圆弧插值
      const lerpHue = (cur, dst) => {
        let d = dst - cur;
        if (d > 0.5) d -= 1.0;
        if (d < -0.5) d += 1.0;
        let next = cur + d * lerpF;
        if (next < 0) next += 1.0;
        if (next >= 1) next -= 1.0;
        return next;
      };
      u.uCoolTargetHue.value = lerpHue(u.uCoolTargetHue.value, ts.coolTargetHue);
      u.uCoolHueBlend.value += (ts.coolHueBlend - u.uCoolHueBlend.value) * lerpF;
      u.uCoolSatScale.value += (ts.coolSatScale - u.uCoolSatScale.value) * lerpF;
      u.uCoolLightScale.value += (ts.coolLightScale - u.uCoolLightScale.value) * lerpF;
      u.uCoolLightBias.value += (ts.coolLightBias - u.uCoolLightBias.value) * lerpF;

      u.uWarmTargetHue.value = lerpHue(u.uWarmTargetHue.value, ts.warmTargetHue);
      u.uWarmSatScale.value += (ts.warmSatScale - u.uWarmSatScale.value) * lerpF;
      u.uWarmLightScale.value += (ts.warmLightScale - u.uWarmLightScale.value) * lerpF;
      u.uWarmLightBias.value += (ts.warmLightBias - u.uWarmLightBias.value) * lerpF;

      u.uNeutralTint.value.lerp(ts.neutralTint, lerpF);
      u.uNeutralLightBias.value += (ts.neutralLightBias - u.uNeutralLightBias.value) * lerpF;

      // 棚拍光影与曝光同步插值
      rim1.color.lerp(ts.rim1, lerpF);
      rim2.color.lerp(ts.rim2, lerpF);
      rim3.color.lerp(ts.rim3, lerpF);
      ring1Mat.color.lerp(ts.ring1, lerpF);
      laserRingMat.color.lerp(ts.ring1, lerpF);
      renderer.toneMappingExposure += (ts.exposure - renderer.toneMappingExposure) * lerpF;
      glbMaterials.forEach((m) => {
        m.envMapIntensity += (ts.envMapIntensity - m.envMapIntensity) * lerpF;
        const targetRough = Math.max(0.05, Math.min(1.0, (m.userData.baseRoughness || 1.0) * ts.roughnessScale));
        m.roughness += (targetRough - m.roughness) * lerpF;
      });

      // 实时更新底部 HUD 球面坐标读数
      const yawDeg = (((theta * 180) / Math.PI) % 360 + 360) % 360;
      const pitchDeg = 90 - (phi * 180) / Math.PI;
      const zoomFactor = DEFAULT_RADIUS / radius;
      if (hudYaw) hudYaw.textContent = `${yawDeg.toFixed(1)}°`;
      if (hudPitch) hudPitch.textContent = `${pitchDeg >= 0 ? '+' : ''}${pitchDeg.toFixed(1)}°`;
      if (hudZoom) hudZoom.textContent = `${zoomFactor.toFixed(1)}X`;

      renderer.render(scene, camera);
    }
    animate();
  }

  // =========================================================================
  // 4. 3 款高定配色联动（3D GLB Shader + 专属 2D 主图/六视角切拍图/微距图 + 标题 + 灯光）
  // =========================================================================
  function applyColorway(name) {
    const cw = colorways[name];
    if (!cw) return;
    activeColorway = name;
    preloadColorwayAssets(name);

    const stageGlow = document.getElementById('stage-glow');
    const lightingLabel = document.getElementById('stage-lighting-label');
    const heroHeading = document.getElementById('hero-title-heading');
    const heroSubhead = document.getElementById('hero-colorway-subhead');
    const heroCode = document.getElementById('hero-colorway-code');

    if (stageGlow) {
      stageGlow.className = `absolute w-[85%] h-[85%] rounded-full bg-gradient-to-tr ${cw.glowClass} blur-3xl pointer-events-none transition-all duration-700`;
    }
    if (lightingLabel) lightingLabel.textContent = cw.label;
    if (heroHeading) {
      heroHeading.className = `font-display font-extrabold text-4xl sm:text-5xl lg:text-[3.25rem] tracking-tight leading-[1.05] bg-gradient-to-r ${cw.titleGradient} bg-clip-text text-transparent transition-all duration-500`;
    }
    if (heroSubhead) heroSubhead.textContent = cw.subhead;
    if (heroCode) {
      heroCode.textContent = cw.code;
      heroCode.className = `font-mono text-[11px] ${cw.accentTextClass} tracking-widest transition-colors duration-300`;
    }

    // 清除任何 CSS 滤镜，全面使用以 3D 配色为准独立重构的 2D 实拍与六视角切拍图
    if (heroImg) heroImg.style.filter = '';
    if (inlineLoupeCrop) inlineLoupeCrop.style.filter = '';
    if (detailCrop) detailCrop.style.filter = '';
    if (detailImg) detailImg.style.filter = '';
    if (squareLoupe) squareLoupe.style.filter = '';

    // 同步切换六视角切拍缩略图栏的全部 6 张实拍切图
    angleCards.forEach((btn) => {
      const thumbImg = btn.querySelector('img');
      if (thumbImg && btn.dataset.angle) {
        thumbImg.src = getAsset(btn.dataset.angle, name);
      }
    });

    // 同步刷新当前 2D 主图、方框放大镜与双图详情面板
    const currentCfg = VIEW_2D_CONFIG[current2DAngle];
    if (currentCfg) {
      if (heroImg) heroImg.src = getAsset(currentCfg.imgKey, name);
      activate2DHotspot(current2DAngle, current2DHotspotIdx);
    }

    // 同步切换页面下方工艺材质解构区的两张微距大图
    if (specUpperImg) specUpperImg.src = getAsset('macroUpper', name);
    if (specChassisImg) specChassisImg.src = getAsset('macroChassis', name);

    document.querySelectorAll('.colorway-btn').forEach((btn) => {
      const active = btn.dataset.colorway === name;
      btn.className = active
        ? `colorway-btn inline-flex items-center gap-1.5 px-2 py-1 text-[10px] tracking-wider rounded border font-mono transition-all ${cw.activeBtnClass}`
        : 'colorway-btn inline-flex items-center gap-1.5 px-2 py-1 text-[10px] tracking-wider rounded border border-hairline text-ash hover:text-bone hover:border-ash/40 font-mono transition-all';
    });

    // 同步更新 3D GLB 着色器目标配色与棚拍轮廓光
    if (threeHandles) {
      const ts = threeHandles.targetShaderState;
      const s = cw.shader;
      ts.enable = s.enable;
      ts.coolTargetHue = s.coolTargetHue;
      ts.coolHueBlend = s.coolHueBlend;
      ts.coolSatScale = s.coolSatScale;
      ts.coolLightScale = s.coolLightScale;
      ts.coolLightBias = s.coolLightBias;
      ts.warmTargetHue = s.warmTargetHue;
      ts.warmSatScale = s.warmSatScale;
      ts.warmLightScale = s.warmLightScale;
      ts.warmLightBias = s.warmLightBias;
      ts.neutralTint.set(s.neutralTint[0], s.neutralTint[1], s.neutralTint[2]);
      ts.neutralLightBias = s.neutralLightBias;

      ts.envMapIntensity = cw.material.envMapIntensity;
      ts.roughnessScale = cw.material.roughnessScale;
      ts.exposure = cw.material.exposure;

      ts.rim1.setHex(cw.lights.rim1);
      ts.rim2.setHex(cw.lights.rim2);
      ts.rim3.setHex(cw.lights.rim3);
      ts.ring1.setHex(cw.lights.ring1);
    }
  }

  document.querySelectorAll('.colorway-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyColorway(btn.dataset.colorway));
  });

  function updateAutoOrbitBtn() {
    if (!btnAutoOrbit) return;
    btnAutoOrbit.textContent = autoOrbit ? '[↻] AUTO-ORBIT (ON)' : '[↻] AUTO-ORBIT (OFF)';
    btnAutoOrbit.className = autoOrbit
      ? 'px-2 py-1 bg-surface-elevated hover:bg-surface border border-cyan-400/60 rounded text-[10px] text-cyan-400 transition-colors uppercase'
      : 'px-2 py-1 bg-surface-elevated hover:bg-surface border border-hairline hover:border-ash/50 rounded text-[10px] text-ash transition-colors uppercase';
  }

  function setViewMode(mode3D) {
    is3DMode = mode3D;
    if (mode3D) {
      viewport2D?.classList.add('hidden');
      viewport3D?.classList.remove('hidden');
      view2dAngleStrip?.classList.add('hidden');
      controls3DBar?.classList.remove('hidden');
      // 3D 模式手机端采用更舒展的 4:3 画幅，桌面端保持 16:9
      if (sneakerStage) {
        sneakerStage.classList.remove('aspect-[16/9]');
        sneakerStage.classList.add('aspect-[4/3]', 'sm:aspect-[16/9]');
      }
      if (view3DBtn) view3DBtn.className = 'px-2.5 py-1 text-[11px] font-medium tracking-wider bg-bone text-obsidian rounded transition-colors uppercase flex items-center gap-1';
      if (view2DBtn) view2DBtn.className = 'px-2.5 py-1 text-[11px] font-medium tracking-wider text-ash hover:text-bone rounded transition-colors uppercase';
      if (stageModeReadout) stageModeReadout.textContent = 'GLB PBR 3D 自由轨道';
      if (hudOrbitStatus) hudOrbitStatus.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span> 3D GLB FREE-ORBIT';
      init3DSneakerEngine();
      requestAnimationFrame(() => threeHandles?.resize?.());
    } else {
      viewport3D?.classList.add('hidden');
      viewport2D?.classList.remove('hidden');
      view2dAngleStrip?.classList.remove('hidden');
      controls3DBar?.classList.add('hidden');
      // 2D 模式始终锁定精确 16:9，确保热点标定框坐标与实拍图完全对齐
      if (sneakerStage) {
        sneakerStage.classList.remove('aspect-[4/3]', 'sm:aspect-[16/9]');
        sneakerStage.classList.add('aspect-[16/9]');
      }
      if (view2DBtn) view2DBtn.className = 'px-2.5 py-1 text-[11px] font-medium tracking-wider bg-bone text-obsidian rounded transition-colors uppercase';
      if (view3DBtn) view3DBtn.className = 'px-2.5 py-1 text-[11px] font-medium tracking-wider text-ash hover:text-bone rounded transition-colors uppercase flex items-center gap-1';
      if (stageModeReadout) stageModeReadout.textContent = '2D 六视角精准放大';
      if (hudOrbitStatus) hudOrbitStatus.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-cyan-400"></span> 2D 6-VIEW READY';
    }
  }

  view2DBtn?.addEventListener('click', () => setViewMode(false));
  view3DBtn?.addEventListener('click', () => setViewMode(true));

  btnZoomIn?.addEventListener('click', () => {
    if (!is3DMode) setViewMode(true);
    targetRadius = Math.max(2.3, targetRadius - 0.55);
  });

  btnResetView?.addEventListener('click', () => {
    targetTheta = DEFAULT_THETA;
    targetPhi = DEFAULT_PHI;
    targetRadius = DEFAULT_RADIUS;
    velTheta = 0;
    velPhi = 0;
    autoOrbit = true;
    sectionCutMode = false;
    updateAutoOrbitBtn();
    if (btnExplode3D) {
      btnExplode3D.innerHTML = '<span class="material-symbols-outlined text-xs">layers</span><span>剖面透视: OFF</span>';
      btnExplode3D.className = 'px-2.5 py-1 bg-obsidian/85 hover:bg-surface-elevated backdrop-blur-md border border-purple-400/50 text-purple-300 rounded transition-colors flex items-center gap-1';
    }
    if (!is3DMode) render2DHotspotsForAngle('outer');
  });

  btnAutoOrbit?.addEventListener('click', () => {
    if (!is3DMode) setViewMode(true);
    autoOrbit = !autoOrbit;
    updateAutoOrbitBtn();
  });

  btnExplode3D?.addEventListener('click', () => {
    sectionCutMode = !sectionCutMode;
    btnExplode3D.innerHTML = sectionCutMode
      ? '<span class="material-symbols-outlined text-xs">layers</span><span>剖面透视: ON</span>'
      : '<span class="material-symbols-outlined text-xs">layers</span><span>剖面透视: OFF</span>';
    btnExplode3D.className = sectionCutMode
      ? 'px-2.5 py-1 bg-purple-500/30 backdrop-blur-md border border-purple-400 text-purple-200 rounded transition-colors flex items-center gap-1'
      : 'px-2.5 py-1 bg-obsidian/85 hover:bg-surface-elevated backdrop-blur-md border border-purple-400/50 text-purple-300 rounded transition-colors flex items-center gap-1';
  });

  btnWireframe3D?.addEventListener('click', () => {
    wireframeMode = !wireframeMode;
    if (threeHandles) {
      threeHandles.setWireframe(wireframeMode);
    }
    btnWireframe3D.innerHTML = wireframeMode
      ? '<span class="material-symbols-outlined text-xs">grid_4x4</span><span>线框透视: ON</span>'
      : '<span class="material-symbols-outlined text-xs">grid_4x4</span><span>线框透视: OFF</span>';
    btnWireframe3D.className = wireframeMode
      ? 'px-2.5 py-1 bg-cyan-500/25 backdrop-blur-md border border-cyan-400 text-cyan-200 rounded transition-colors flex items-center gap-1'
      : 'px-2.5 py-1 bg-obsidian/85 hover:bg-surface-elevated backdrop-blur-md border border-hairline hover:border-cyan-400/60 text-ash hover:text-cyan-300 rounded transition-colors flex items-center gap-1';
  });

  // 启动默认状态：直接进入 GLB 3D 展台并预加载 2D 标定热点
  render2DHotspotsForAngle('outer');
  setViewMode(true);
  applyColorway('prisma');
})();
