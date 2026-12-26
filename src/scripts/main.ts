const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const scrollBehavior = (): ScrollBehavior => (prefersReducedMotion.matches ? 'auto' : 'smooth');

function qs<T extends Element = HTMLElement>(selector: string, scope: ParentNode = document): T | null {
    return scope.querySelector<T>(selector);
}

function qsa<T extends Element = HTMLElement>(selector: string, scope: ParentNode = document): T[] {
    return Array.from(scope.querySelectorAll<T>(selector));
}

/* ==========================================================================
   Toast & Clipboard
   ========================================================================== */

const toastEl = qs('#toast');
let toastTimer: number | undefined;

function showToast(message: string): void {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    if (toastTimer !== undefined) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
        toastEl.classList.remove('show');
        toastTimer = undefined;
    }, 2100);
}

async function copyText(text: string): Promise<void> {
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(text);
            return;
        } catch {
            // Fallback below.
        }
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        if (!document.execCommand('copy')) throw new Error('copy failed');
    } finally {
        textarea.remove();
    }
}

function textForCopy(el: HTMLElement): string {
    return el.innerText || el.textContent || '';
}

const btnTimers = new WeakMap<HTMLButtonElement, number>();

function flashCopyButton(button: HTMLButtonElement, label?: string): void {
    const span = button.querySelector<HTMLSpanElement>('span');
    const original = span?.dataset.origLabel ?? span?.textContent ?? '';
    if (span) {
        span.dataset.origLabel = original;
        span.textContent = label ?? '已复制 ✓';
    }
    button.classList.add('copied');
    const prev = btnTimers.get(button);
    if (prev !== undefined) window.clearTimeout(prev);
    btnTimers.set(button, window.setTimeout(() => {
        button.classList.remove('copied');
        if (span) span.textContent = original;
        btnTimers.delete(button);
    }, 1800));
}

async function runCopy(text: string, button?: HTMLButtonElement, toastMsg = '已复制到剪贴板'): Promise<void> {
    try {
        await copyText(text);
        if (button) flashCopyButton(button);
        showToast(toastMsg);
    } catch {
        showToast('复制失败，请手动选择复制');
    }
}

document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const btn = target.closest<HTMLButtonElement>('button[data-copy-text], button[data-copy-target]');
    if (!btn) return;
    if (btn.dataset.copyText !== undefined) {
        void runCopy(btn.dataset.copyText, btn);
    } else {
        const id = btn.dataset.copyTarget;
        const el = id ? document.getElementById(id) : null;
        if (el) void runCopy(textForCopy(el), btn);
    }
});

/* ==========================================================================
   Hero: Prism Presets, Dynamic Beams & Aurora Canvas
   ========================================================================== */

interface PrismPreset {
    query: string;
    project: string;
    inputText: string;
    style: string;
    styleTags: string;
    pattern: string;
    avoid: string;
    font: string;
    aaFont: string;
    swatches: [string, string, string, string];
    rayColors: [string, string, string, string];
    aurora: [string, string, string];
}

const prismPresets: Record<string, PrismPreset> = {
    spa: {
        query: 'beauty spa wellness',
        project: 'Serenity Spa',
        inputText: '为我的水疗中心设计落地页',
        style: 'Soft UI Evolution',
        styleTags: '柔和阴影 · 细腻层次 · 有机曲线',
        pattern: 'Hero-Centric',
        avoid: '霓虹高饱和 · 生硬动画',
        font: 'Cormorant Garamond / Montserrat',
        aaFont: "'Noto Serif SC Variable', Georgia, serif",
        swatches: ['#E8B4B8', '#A8D5BA', '#D4AF37', '#FFF5F5'],
        rayColors: ['#FF6B6B', '#A8D5BA', '#D4AF37', '#5B8CFF'],
        aurora: ['#E8B4B8', '#D4AF37', '#4B8E7A'],
    },
    finance: {
        query: 'fintech banking',
        project: 'Pulse Finance',
        inputText: '为一家数字银行设计深色理财仪表盘',
        style: 'Minimalism & Swiss',
        styleTags: '瑞士网格 · 数据密度 · 高对比层次',
        pattern: 'Data-Dense Hero',
        avoid: 'AI 紫粉渐变 · 娱乐化插画',
        font: 'Space Grotesk / JetBrains Mono',
        aaFont: "'Space Grotesk', sans-serif",
        swatches: ['#3D6BFF', '#10B981', '#0B1020', '#E2E8F0'],
        rayColors: ['#3D6BFF', '#10B981', '#7DD3FC', '#FFB627'],
        aurora: ['#3D6BFF', '#10B981', '#1D4ED8'],
    },
    street: {
        query: 'streetwear fashion',
        project: 'Neon Parade',
        inputText: '做一个先锋街头潮牌的限量发售官网',
        style: 'Brutalism',
        styleTags: '硬边框 · 酸性撞色 · 大字号冲击',
        pattern: 'Bold CTA Drop',
        avoid: '模糊层级 · 过度圆润',
        font: 'Space Grotesk / Mono',
        aaFont: "'Space Grotesk', sans-serif",
        swatches: ['#D4FF3F', '#FF4D24', '#111111', '#FFFDF5'],
        rayColors: ['#D4FF3F', '#FF4D24', '#FF8A00', '#3BE8D8'],
        aurora: ['#D4FF3F', '#FF4D24', '#FFB627'],
    },
    bauhaus: {
        query: 'bauhaus architecture',
        project: 'Atelier Forma',
        inputText: '为现代建筑事务所设计作品集网站',
        style: 'Geometric Modern',
        styleTags: '原色构成 · 几何秩序 · 正负空间',
        pattern: 'Portfolio Grid',
        avoid: '杂乱装饰 · 模糊层级',
        font: 'Instrument Serif / Grotesk',
        aaFont: "'Instrument Serif', 'Noto Serif SC Variable', serif",
        swatches: ['#FF4D24', '#FFB627', '#2B4BFF', '#F4F0E8'],
        rayColors: ['#FF4D24', '#FFB627', '#4D7CFF', '#F4F0E8'],
        aurora: ['#FF4D24', '#2B4BFF', '#FFB627'],
    },
};

let currentPresetKey = 'spa';

function hexToRgb(hex: string): [number, number, number] {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// Aurora canvas
const auroraCanvas = qs<HTMLCanvasElement>('#aurora-canvas');
const auroraCtx = auroraCanvas?.getContext('2d') ?? null;
let auroraTarget = prismPresets.spa.aurora.map(hexToRgb);
let auroraCurrent = auroraTarget.map((c) => [...c] as [number, number, number]);
let heroVisible = true;
let pageVisible = !document.hidden;
let rafId: number | undefined;

function resizeAurora(): void {
    if (!auroraCanvas) return;
    const rect = auroraCanvas.getBoundingClientRect();
    auroraCanvas.width = Math.max(1, Math.round(rect.width / 2.5));
    auroraCanvas.height = Math.max(1, Math.round(rect.height / 2.5));
}

function drawAurora(time: number): void {
    if (!auroraCtx || !auroraCanvas) return;
    const w = auroraCanvas.width;
    const h = auroraCanvas.height;
    auroraCtx.clearRect(0, 0, w, h);
    auroraCtx.globalCompositeOperation = 'screen';

    // Lerp colors toward target
    auroraCurrent.forEach((c, i) => {
        const t = auroraTarget[i];
        for (let k = 0; k < 3; k++) c[k] += (t[k] - c[k]) * 0.035;
    });

    const blobs: Array<{ cx: number; cy: number; r: number; color: [number, number, number]; alpha: number }> = [
        { cx: w * (0.28 + 0.08 * Math.sin(time * 0.00022)), cy: h * (0.42 + 0.1 * Math.cos(time * 0.00018)), r: Math.max(w, h) * 0.36, color: auroraCurrent[0], alpha: 0.55 },
        { cx: w * (0.64 + 0.09 * Math.cos(time * 0.00019)), cy: h * (0.36 + 0.09 * Math.sin(time * 0.00024)), r: Math.max(w, h) * 0.32, color: auroraCurrent[1], alpha: 0.45 },
        { cx: w * (0.5 + 0.12 * Math.sin(time * 0.00015 + 2)), cy: h * (0.62 + 0.07 * Math.cos(time * 0.00021)), r: Math.max(w, h) * 0.3, color: auroraCurrent[2], alpha: 0.38 },
    ];

    blobs.forEach((b) => {
        const [r, g, bl] = b.color.map(Math.round);
        const grad = auroraCtx.createRadialGradient(b.cx, b.cy, 0, b.cx, b.cy, b.r);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${b.alpha})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
        auroraCtx.fillStyle = grad;
        auroraCtx.fillRect(0, 0, w, h);
    });
}

// Beam layout & particles
const stageEl = qs<HTMLElement>('#prism-stage');
const inputNode = qs<HTMLElement>('#prism-input-node');
const prismSvg = qs<SVGSVGElement>('.prism-svg');
const inBeam = qs<SVGPathElement>('#in-beam');
const inBeamGlow = qs<SVGPathElement>('#in-beam-glow');
const innerBeam = qs<SVGPathElement>('#prism-inner-beam');
const rayLines = qsa<SVGPathElement>('.ray-line');
const rayHalos = qsa<SVGPathElement>('.ray-halo');
const slatEls = qsa<HTMLElement>('.ray-slat');
const particlesGroup = qs<SVGGElement>('#beam-particles');

interface ParticleSpec {
    path: SVGPathElement;
    el: SVGCircleElement;
    offset: number;
    speed: number;
}
const particles: ParticleSpec[] = [];
let activeRayColors: string[] = [...prismPresets.spa.rayColors];

function createParticles(): void {
    if (!particlesGroup) return;
    particles.length = 0;
    particlesGroup.innerHTML = '';
    rayLines.forEach((path, idx) => {
        for (let k = 0; k < 2; k++) {
            const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            c.setAttribute('r', k === 0 ? '3.2' : '2.4');
            c.setAttribute('fill', activeRayColors[idx] ?? '#FFFFFF');
            particlesGroup.appendChild(c);
            particles.push({ path, el: c, offset: k * 0.5 + idx * 0.17, speed: 0.00028 + idx * 0.00003 });
        }
    });
}

function isStackedStage(): boolean {
    return window.matchMedia('(max-width: 900px)').matches;
}

function layoutBeams(): void {
    if (!stageEl || !inputNode || !prismSvg || !inBeam || !inBeamGlow || !innerBeam) return;
    const sr = stageEl.getBoundingClientRect();
    const ir = inputNode.getBoundingClientRect();
    const pr = prismSvg.getBoundingClientRect();
    if (sr.width === 0) return;

    const sx = pr.width / 220;
    const sy = pr.height / 200;
    const stacked = isStackedStage();
    const entryX = pr.left + (stacked ? 110 : 58) * sx - sr.left;
    const entryY = pr.top + (stacked ? 16 : 106) * sy - sr.top;
    const exitX = pr.left + (stacked ? 126 : 180) * sx - sr.left;
    const exitY = pr.top + (stacked ? 178 : 138) * sy - sr.top;

    let inD = '';
    if (!stacked) {
        const x0 = ir.right - sr.left;
        const y0 = ir.top - sr.top + ir.height * 0.46;
        inD = `M ${x0} ${y0} L ${entryX} ${entryY}`;
    } else {
        const x0 = ir.left - sr.left + ir.width * 0.5;
        const y0 = ir.bottom - sr.top;
        inD = `M ${x0} ${y0} L ${entryX} ${entryY}`;
    }

    inBeam.setAttribute('d', inD);
    inBeamGlow.setAttribute('d', inD);
    innerBeam.setAttribute('d', `M ${entryX} ${entryY} L ${exitX} ${exitY}`);

    // Update innerBeam gradient coordinates to follow prism line
    const innerGrad = qs<SVGLinearGradientElement>('#innerBeamGrad');
    if (innerGrad) {
        innerGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
        innerGrad.setAttribute('x1', String(entryX));
        innerGrad.setAttribute('y1', String(entryY));
        innerGrad.setAttribute('x2', String(exitX));
        innerGrad.setAttribute('y2', String(exitY));
    }

    slatEls.forEach((slat, i) => {
        const tr = slat.getBoundingClientRect();
        let x0: number, y0: number, x1: number, y1: number, d: string;
        if (!isStackedStage()) {
            x0 = exitX;
            y0 = exitY + (i - 1.5) * 4;
            x1 = tr.left - sr.left - 2;
            y1 = tr.top - sr.top + tr.height * 0.5;
            const dx = Math.max(24, (x1 - x0) * 0.55);
            d = `M ${x0} ${y0} C ${x0 + dx} ${y0}, ${x1 - dx} ${y1}, ${x1} ${y1}`;
        } else {
            x0 = exitX + (i - 1.5) * 3.5;
            y0 = exitY;
            x1 = tr.left - sr.left + tr.width * 0.5;
            y1 = tr.top - sr.top - 2;
            const dy = Math.max(20, (y1 - y0) * 0.5);
            d = `M ${x0} ${y0} C ${x0} ${y0 + dy}, ${x1} ${y1 - dy}, ${x1} ${y1}`;
        }
        if (rayLines[i]) rayLines[i].setAttribute('d', d);
        if (rayHalos[i]) rayHalos[i].setAttribute('d', d);

        const grad = qs<SVGLinearGradientElement>(`#rayGrad${i}`);
        if (grad) {
            grad.setAttribute('x1', String(x0));
            grad.setAttribute('y1', String(y0));
            grad.setAttribute('x2', String(x1));
            grad.setAttribute('y2', String(y1));
        }
    });
}

function tickPrism(time: number): void {
    if (heroVisible && pageVisible) {
        if (auroraCtx) drawAurora(time);
        particles.forEach((p) => {
            let len = 0;
            try { len = p.path.getTotalLength(); } catch { len = 0; }
            if (len > 1) {
                const t = (time * p.speed + p.offset) % 1;
                const pt = p.path.getPointAtLength(t * len);
                p.el.setAttribute('cx', pt.x.toFixed(1));
                p.el.setAttribute('cy', pt.y.toFixed(1));
            }
        });
    }
    rafId = window.requestAnimationFrame(tickPrism);
}

function setText(id: string, value: string): void {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function updateHeroQuery(): void {
    const preset = prismPresets[currentPresetKey];
    const input = qs<HTMLTextAreaElement>('#idea-input');
    const customText = (input?.value ?? '').trim();
    const queryArg = customText || preset.query;
    const escapedQuery = queryArg.replace(/"/g, '');
    const cmd = `python3 search.py "${escapedQuery}" --design-system -p "${preset.project}"`;
    setText('hero-query', cmd);
}

function applyPrismPreset(key: string, fillInput: boolean): void {
    const preset = prismPresets[key];
    if (!preset) return;
    currentPresetKey = key;

    qsa<HTMLButtonElement>('.preset-pill').forEach((btn) => {
        const active = btn.dataset.preset === key;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
    });

    const input = qs<HTMLTextAreaElement>('#idea-input');
    if (input && fillInput) input.value = preset.inputText;

    setText('out-style', preset.style);
    setText('out-style-tags', preset.styleTags);
    setText('out-pattern-mini', preset.pattern);
    setText('out-pattern', preset.pattern);
    setText('out-avoid', preset.avoid);
    setText('out-font', preset.font);
    const aa = qs<HTMLElement>('#out-aa');
    if (aa) aa.style.fontFamily = preset.aaFont;

    const hexes = preset.swatches.map((s) => `<span>${s}</span>`).join('');
    const hexRow = qs('#out-hexes');
    if (hexRow) hexRow.innerHTML = hexes;

    qsa<HTMLButtonElement>('#out-swatches button').forEach((btn, i) => {
        const hex = preset.swatches[i];
        if (!hex) return;
        btn.style.background = hex;
        btn.dataset.hex = hex;
        btn.title = `复制 ${hex}`;
        btn.setAttribute('aria-label', `复制色值 ${hex}`);
    });

    preset.rayColors.forEach((col, i) => {
        const slat = slatEls[i];
        if (slat) slat.style.setProperty('--ray-color', col);
        if (rayHalos[i]) rayHalos[i].setAttribute('stroke', col);
        const grad = qs<SVGLinearGradientElement>(`#rayGrad${i}`);
        const stops = grad ? qsa<SVGStopElement>('stop', grad) : [];
        if (stops[1]) stops[1].setAttribute('stop-color', col);
        if (particles[i * 2]) particles[i * 2].el.setAttribute('fill', col);
        if (particles[i * 2 + 1]) particles[i * 2 + 1].el.setAttribute('fill', col);
    });

    auroraTarget = preset.aurora.map(hexToRgb);
    updateHeroQuery();
}

qsa<HTMLButtonElement>('.preset-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
        if (btn.dataset.preset) applyPrismPreset(btn.dataset.preset, true);
    });
});

qs<HTMLTextAreaElement>('#idea-input')?.addEventListener('input', () => {
    // Typing custom idea keeps current palette but personalizes the query
    updateHeroQuery();
});

qsa<HTMLButtonElement>('#out-swatches button').forEach((btn) => {
    btn.addEventListener('click', () => {
        const hex = btn.dataset.hex || btn.style.background;
        if (hex) void runCopy(hex, undefined, `已复制色值 ${hex}`);
    });
});

window.addEventListener('resize', () => {
    resizeAurora();
    layoutBeams();
}, { passive: true });

document.addEventListener('visibilitychange', () => {
    pageVisible = !document.hidden;
});

if ('IntersectionObserver' in window && stageEl) {
    const heroIo = new IntersectionObserver((entries) => {
        heroVisible = entries.some((e) => e.isIntersecting);
    }, { threshold: 0.05 });
    heroIo.observe(stageEl);
}

resizeAurora();
layoutBeams();
createParticles();

if (prefersReducedMotion.matches) {
    drawAurora(1200);
} else {
    rafId = window.requestAnimationFrame(tickPrism);
    prefersReducedMotion.addEventListener('change', (ev) => {
        if (ev.matches) drawAurora(1200);
    });
}

document.fonts?.ready.then(() => layoutBeams()).catch(() => {});

/* ==========================================================================
   Knowledge Accordion + Token Switch
   ========================================================================== */

qsa<HTMLButtonElement>('.acc-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
        const item = trigger.closest<HTMLElement>('.acc-item');
        if (!item) return;
        const panelId = trigger.getAttribute('aria-controls');
        const panel = panelId ? document.getElementById(panelId) : null;
        const isOpen = trigger.getAttribute('aria-expanded') === 'true';

        // Close others for clean accordion rhythm
        qsa<HTMLElement>('.acc-item').forEach((other) => {
            const btn = qs<HTMLButtonElement>('.acc-trigger', other);
            const pId = btn?.getAttribute('aria-controls');
            const p = pId ? document.getElementById(pId) : null;
            other.classList.remove('open');
            btn?.setAttribute('aria-expanded', 'false');
            if (p) p.hidden = true;
        });

        if (!isOpen) {
            item.classList.add('open');
            trigger.setAttribute('aria-expanded', 'true');
            if (panel) panel.hidden = false;
        }
    });
});

const tokenPreviews: Record<string, string> = {
    dtcg: `{\n  "color": {\n    "primary": {\n      "$value": "#E8B4B8",\n      "$type": "color"\n    }\n  }\n}`,
    css: `:root {\n  --color-primary: #E8B4B8;\n  --color-secondary: #A8D5BA;\n  --color-cta: #D4AF37;\n  --font-heading: "Cormorant Garamond";\n}`,
};

qsa<HTMLButtonElement>('.tok-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        const mode = btn.dataset.tok || 'dtcg';
        const pre = qs('#inline-token-pre');
        if (pre) pre.textContent = tokenPreviews[mode] ?? tokenPreviews.dtcg;
        qsa<HTMLButtonElement>('.tok-btn').forEach((b) => {
            const active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', String(active));
        });
    });
});

/* ==========================================================================
   Style Lightbox Dossier
   ========================================================================== */

interface StyleDossier {
    zh: string;
    en: string;
    artClass: string;
    palette: string[];
    tags: string[];
    desc: string;
    query: string;
}

const styleDossiers: Record<string, StyleDossier> = {
    glass: {
        zh: '玻璃拟态',
        en: 'Glassmorphism',
        artClass: 'art-glass',
        palette: ['#FF5C38', '#3BE8D8', '#1B172B', '#FFFFFF'],
        tags: ['半透明磨砂', '背景模糊', '层次悬浮', '光线折射'],
        desc: '通过 backdrop-filter 模糊与 1px 高光描边，让浮层像真实玻璃一样折射背景。适合需要浮层与底图共存的音乐、天气或创作工具；避免在多层嵌套或低对比文字背后滥用，正文必须保证 ≥ 4.5:1 的对比度。',
        query: 'glassmorphism',
    },
    brutal: {
        zh: '粗野主义',
        en: 'Brutalism',
        artClass: 'art-brutal',
        palette: ['#D4FF3F', '#FF4D24', '#111111', '#EFE9DC'],
        tags: ['硬边框', '零圆角', '原始排版', '高能量撞色'],
        desc: '用 2–3px 黑色实线边框、硬投影与裸露的网格结构对抗精致平庸。适合街头潮流、独立杂志、音乐厂牌与实验性作品集；保留清晰的交互焦点，避免让人分不清按钮与装饰块。',
        query: 'brutalism',
    },
    soft: {
        zh: '柔和 UI 进化版',
        en: 'Soft UI Evolution',
        artClass: 'art-soft',
        palette: ['#E8B4B8', '#A8D5BA', '#D4AF37', '#FFF5F5'],
        tags: ['柔和阴影', '细腻层次', '宁静高级', '有机曲线'],
        desc: '上游 Serenity Spa 示例的经典推荐风格（cost:low / risk:conditional）。适合健康养生、美容、生活方式品牌与高端服务；关键词是柔和阴影、细腻层次与宁静质感，明确避开高饱和霓虹、生硬动画与深色模式滥用。',
        query: 'beauty spa wellness',
    },
    bento: {
        zh: 'Bento 网格',
        en: 'Bento Grid',
        artClass: 'art-bento',
        palette: ['#3D6BFF', '#6EA8FF', '#1B2030', '#12151F'],
        tags: ['模块化卡片', '尺寸节奏', '信息分区', '现代 SaaS'],
        desc: '借鉴日式便当盒的分格逻辑，用大小不一的圆角模块组织异构信息，让不同权重的功能一目了然。适合 SaaS 落地页特性区、仪表盘与个人主页；注意模块间的留白一致性，避免每格都塞满文字。',
        query: 'bento grid',
    },
    swiss: {
        zh: '极简主义与瑞士风格',
        en: 'Minimalism & Swiss Style',
        artClass: 'art-swiss',
        palette: ['#E63312', '#111111', '#F6F3EC', '#8C877D'],
        tags: ['网格系统', '负空间', '秩序与理性', '字体优先'],
        desc: '上游 Retheme 换肤示例的推荐风格方向之一。以严格网格、无衬线字体层级和大面积留白建立秩序感，适合金融科技、建筑事务所、企业官网与工具型产品；所有装饰让位于信息可读性。',
        query: 'minimalism swiss style',
    },
    ainative: {
        zh: 'AI 原生 UI',
        en: 'AI-Native UI',
        artClass: 'art-ai',
        palette: ['#3BE8D8', '#FF4D24', '#0D1017', '#E9F6F4'],
        tags: ['对话流', '流式反馈', '意图驱动', '生成状态'],
        desc: '围绕提示词输入、流式生成、可撤销结果与上下文引用构建界面。适合 AI 助手、智能工作台与 Copilot 类产品；必须为加载、流式输出、错误重试与部分结果提供明确且不打断用户的视觉状态。',
        query: 'ai native ui',
    },
};

const styleModal = qs<HTMLElement>('#style-modal');
const smArtWrap = qs<HTMLElement>('#sm-art-wrap');
let lastFocusedEl: HTMLElement | null = null;

function lockBodyScroll(locked: boolean): void {
    document.body.classList.toggle('modal-locked', locked);
}

function openStyleModal(key: string, sourceBtn: HTMLElement): void {
    const data = styleDossiers[key];
    if (!data || !styleModal || !smArtWrap) return;

    const sourceArt = qs<HTMLElement>(`.style-open[data-style="${key}"] .style-art`);
    smArtWrap.innerHTML = '';
    if (sourceArt) {
        const clone = sourceArt.cloneNode(true) as HTMLElement;
        // Keep art-index off inside modal or keep small
        smArtWrap.appendChild(clone);
    }

    setText('sm-title', data.zh);
    setText('sm-en', data.en);
    setText('sm-desc', data.desc);
    setText('sm-cmd', `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "${data.query}" --domain style`);

    const pal = qs('#sm-palette');
    if (pal) {
        pal.innerHTML = data.palette.map((hex) =>
            `<button type="button" class="sm-sw" data-hex="${hex}" aria-label="复制色值 ${hex}"><span style="background:${hex}"></span><code>${hex}</code></button>`
        ).join('');
    }
    const tags = qs('#sm-tags');
    if (tags) {
        tags.innerHTML = data.tags.map((t) => `<span>${t}</span>`).join('');
    }

    lastFocusedEl = sourceBtn;
    styleModal.hidden = false;
    lockBodyScroll(true);
    const dialog = qs<HTMLElement>('.style-modal', styleModal);
    dialog?.focus();
}

function closeStyleModal(): void {
    if (!styleModal || styleModal.hidden) return;
    styleModal.hidden = true;
    lockBodyScroll(false);
    lastFocusedEl?.focus({ preventScroll: true });
}

qsa<HTMLButtonElement>('.style-open').forEach((btn) => {
    btn.addEventListener('click', () => {
        if (btn.dataset.style) openStyleModal(btn.dataset.style, btn);
    });
});

qs('[data-close-modal]')?.addEventListener('click', closeStyleModal);

styleModal?.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target === styleModal) closeStyleModal();
    const sw = target.closest<HTMLButtonElement>('.sm-sw[data-hex]');
    if (sw && sw.dataset.hex) void runCopy(sw.dataset.hex, undefined, `已复制色值 ${sw.dataset.hex}`);
});

/* ==========================================================================
   Stack Constellation (22 stacks on 3 rings)
   ========================================================================== */

interface StackNodeData {
    name: string;
    mono: string;
    group: 'web' | 'mobile' | 'desktop';
    ring: number;
    desc: string;
    tags: string[];
    query: string;
    stackFlag: string;
    catLabel: string;
}

const stackNodes: StackNodeData[] = [
    { name: 'HTML + Tailwind', mono: 'H+', group: 'web', ring: 0, desc: '默认推荐的轻量技术栈，直接用语义化 HTML 与原子化工具类实现规范配色与响应式布局。', tags: ['默认技术栈', '原子化样式', '快速原型'], query: 'responsive layout', stackFlag: 'html-tailwind', catLabel: 'WEB · 默认推荐' },
    { name: 'React', mono: 'Re', group: 'web', ring: 0, desc: '组件化思维与语义 Token 的结合，关注状态层级、可访问性与现代 React 最佳实践。', tags: ['组件层级', '设计 Token', '无障碍'], query: 'form validation', stackFlag: 'react', catLabel: 'WEB · 核心生态' },
    { name: 'Next.js', mono: 'Nx', group: 'web', ring: 0, desc: '全栈 React 框架指南，支持版本感知检索：查询 Next.js 15 只返回策展的遗留规则。', tags: ['App Router', '版本感知', 'SSR 样式'], query: 'responsive layout', stackFlag: 'nextjs', catLabel: 'WEB · 版本感知' },
    { name: 'Vue', mono: 'Vu', group: 'web', ring: 0, desc: '组合式 API 与模板样式绑定规范，平衡组件复用与语义化结构。', tags: ['组合式 API', '组件复用', '模板层级'], query: 'component styling', stackFlag: 'vue', catLabel: 'WEB · 核心生态' },
    { name: 'Nuxt.js', mono: 'Nu', group: 'web', ring: 0, desc: '全栈 Vue 框架专属指南，覆盖页面布局、路由过渡与全局样式组织。', tags: ['页面布局', '路由过渡', '主题一致性'], query: 'responsive layout', stackFlag: 'nuxtjs', catLabel: 'WEB · 核心生态' },
    { name: 'Nuxt UI', mono: 'NU', group: 'web', ring: 0, desc: 'Nuxt UI v4 专属组件指南，遵循其语义 Token 与组件定制方式。', tags: ['v4 组件', '语义 Token', '主题定制'], query: 'theme tokens', stackFlag: 'nuxt-ui', catLabel: 'WEB · 组件体系' },
    { name: 'shadcn/ui', mono: 'sh', group: 'web', ring: 0, desc: '围绕 CSS 变量与可组合组件构建界面的指南，适合 Retheme 换肤迁移工作流。', tags: ['CSS 变量', '换肤友好', '可组合'], query: 'component theme', stackFlag: 'shadcn', catLabel: 'WEB · 组件体系' },
    { name: 'Svelte', mono: 'Sv', group: 'web', ring: 0, desc: '轻量响应式组件样式指南，支持显式查询 Svelte 4 等旧版本遗留规则。', tags: ['Scoped CSS', '版本感知', '响应式'], query: 'responsive layout', stackFlag: 'svelte', catLabel: 'WEB · 版本感知' },
    { name: 'Angular', mono: 'Ng', group: 'web', ring: 0, desc: '企业级 Angular 应用设计指南，注重设计系统一致性与大型表单体验。', tags: ['企业系统', '表单体验', '一致性'], query: 'form layout', stackFlag: 'angular', catLabel: 'WEB · 核心生态' },
    { name: 'Astro', mono: 'As', group: 'web', ring: 0, desc: '内容优先站点的结构与排版指南，兼顾极致性能与视觉表现力。', tags: ['内容排版', '岛屿架构', '性能优先'], query: 'editorial layout', stackFlag: 'astro', catLabel: 'WEB · 内容站点' },
    { name: 'Three.js', mono: '3D', group: 'web', ring: 0, desc: 'WebGL 与 3D 场景中的界面叠加、可读性与交互引导规范。', tags: ['3D 叠加层', '视觉对比', '交互引导'], query: '3d overlay interface', stackFlag: 'threejs', catLabel: 'WEB · 3D 交互' },
    { name: 'Laravel', mono: 'Lv', group: 'web', ring: 0, desc: '覆盖 Blade、Livewire 与 Inertia.js 的 PHP 全栈界面指南。', tags: ['Blade', 'Livewire', 'Inertia'], query: 'form validation', stackFlag: 'laravel', catLabel: 'WEB · 全栈后端' },
    // Mobile (4)
    { name: 'SwiftUI', mono: 'Sw', group: 'mobile', ring: 1, desc: '遵循 Apple Human Interface Guidelines 的原生 SwiftUI 设计规范。', tags: ['HIG 规范', '原生控件', 'SF Symbols'], query: 'navigation layout', stackFlag: 'swiftui', catLabel: 'MOBILE · iOS 原生' },
    { name: 'Jetpack Compose', mono: 'JC', group: 'mobile', ring: 1, desc: 'Android 声明式 UI 指南，结合 Material 规范与现代触控体验。', tags: ['Material', '触摸目标', '状态驱动'], query: 'touch target', stackFlag: 'jetpack-compose', catLabel: 'MOBILE · Android' },
    { name: 'React Native', mono: 'RN', group: 'mobile', ring: 1, desc: '跨平台移动应用的触控尺寸、手势反馈与双端一致性问题指南。', tags: ['触控热区', '手势反馈', '跨端一致性'], query: 'mobile navigation', stackFlag: 'react-native', catLabel: 'MOBILE · 跨平台' },
    { name: 'Flutter', mono: 'Fl', group: 'mobile', ring: 1, desc: 'Widget 组合与 Material / Cupertino 双风格适配的设计规范。', tags: ['Widget 组合', 'Material 3', '响应式布局'], query: 'responsive widget', stackFlag: 'flutter', catLabel: 'MOBILE · 跨平台' },
    // Desktop (6)
    { name: 'JavaFX', mono: 'Jf', group: 'desktop', ring: 2, desc: '包含 AtlantaFX Primer 企业级主题与 TableView 密度/权限控制的专属指南。', tags: ['AtlantaFX', '企业表格', '桌面密度'], query: 'atlantafx primer enterprise theme', stackFlag: 'javafx', catLabel: 'DESKTOP · Java 桌面' },
    { name: 'WPF', mono: 'WP', group: 'desktop', ring: 2, desc: 'Windows Presentation Foundation 桌面应用的控件层级与信息密度指南。', tags: ['XAML 界面', '桌面密度', '键盘流'], query: 'enterprise layout', stackFlag: 'wpf', catLabel: 'DESKTOP · Windows' },
    { name: 'WinUI 3', mono: 'W3', group: 'desktop', ring: 2, desc: '现代 Windows 原生 WinUI 3 应用的 Fluent 视觉与交互指南。', tags: ['Fluent 设计', '原生材质', '窗口导航'], query: 'fluent navigation', stackFlag: 'winui', catLabel: 'DESKTOP · Windows' },
    { name: 'UWP', mono: 'UW', group: 'desktop', ring: 2, desc: '通用 Windows 平台应用的自适应布局与系统控件规范。', tags: ['自适应布局', '系统控件', '多窗口尺寸'], query: 'adaptive layout', stackFlag: 'uwp', catLabel: 'DESKTOP · Windows' },
    { name: 'Avalonia', mono: 'Av', group: 'desktop', ring: 2, desc: '跨平台 .NET 桌面框架 Avalonia 的样式与主题指南。', tags: ['跨平台 .NET', '样式系统', '主题'], query: 'theme styling', stackFlag: 'avalonia', catLabel: 'DESKTOP · .NET 跨端' },
    { name: 'Uno Platform', mono: 'Un', group: 'desktop', ring: 2, desc: '基于 WinUI 语法的跨平台 Uno 应用界面规范。', tags: ['WinUI 语法', '跨端一致', '响应式'], query: 'responsive xaml', stackFlag: 'uno', catLabel: 'DESKTOP · 跨端 WinUI' },
];

const SVG_NS = 'http://www.w3.org/2000/svg';
const constSvg = qs<SVGSVGElement>('#constellation-svg');
let selectedStackName = 'React';
let activeStackGroup = 'all';
const nodeElements = new Map<string, SVGGElement>();
let beamLineEl: SVGLineElement | null = null;
let nodePositions = new Map<string, { x: number; y: number }>();

function buildConstellation(): void {
    if (!constSvg) return;
    constSvg.innerHTML = '';
    nodeElements.clear();
    nodePositions.clear();

    const defs = document.createElementNS(SVG_NS, 'defs');
    defs.innerHTML = `
        <radialGradient id="coreGlowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#FF4D24" stop-opacity="0.38"/>
            <stop offset="60%" stop-color="#FFB627" stop-opacity="0.12"/>
            <stop offset="100%" stop-color="#0A0A0E" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="beamLinkGrad" gradientUnits="userSpaceOnUse" x1="360" y1="360" x2="650" y2="360">
            <stop offset="0" stop-color="#FFB627" stop-opacity="0.95"/>
            <stop offset="1" stop-color="#3BE8D8" stop-opacity="0.95"/>
        </linearGradient>
    `;
    constSvg.appendChild(defs);

    // Orbit rings (web outer r=292, desktop mid r=206, mobile inner r=120)
    [292, 206, 120].forEach((r) => {
        const circle = document.createElementNS(SVG_NS, 'circle');
        circle.setAttribute('cx', '360');
        circle.setAttribute('cy', '360');
        circle.setAttribute('r', String(r));
        circle.setAttribute('class', 'orbit-ring');
        constSvg.appendChild(circle);
    });

    // Outer faint ring ticks decoration
    const outerDecor = document.createElementNS(SVG_NS, 'circle');
    outerDecor.setAttribute('cx', '360');
    outerDecor.setAttribute('cy', '360');
    outerDecor.setAttribute('r', '334');
    outerDecor.setAttribute('fill', 'none');
    outerDecor.setAttribute('stroke', 'rgba(244,240,232,0.07)');
    outerDecor.setAttribute('stroke-width', '1');
    constSvg.appendChild(outerDecor);

    // Position nodes per ring
    const radii = [292, 206, 120];
    [0, 1, 2].forEach((ringIdx) => {
        const group = stackNodes.filter((n) => n.ring === ringIdx);
        const startAngle = ringIdx === 0 ? -Math.PI / 2 : ringIdx === 1 ? -Math.PI / 2 + 0.4 : -Math.PI / 2;
        group.forEach((node, i) => {
            const angle = startAngle + (i / group.length) * Math.PI * 2;
            const x = 360 + radii[ringIdx] * Math.cos(angle);
            const y = 360 + radii[ringIdx] * Math.sin(angle);
            nodePositions.set(node.name, { x, y });
        });
    });

    // Active beam (behind nodes, above rings)
    const beamGroup = document.createElementNS(SVG_NS, 'g');
    beamGroup.innerHTML = `
        <line id="const-beam-halo" x1="360" y1="360" x2="360" y2="68" stroke="rgba(255,182,39,0.18)" stroke-width="10" stroke-linecap="round"/>
        <line id="const-beam" x1="360" y1="360" x2="360" y2="68" stroke="url(#beamLinkGrad)" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round"/>
    `;
    constSvg.appendChild(beamGroup);
    beamLineEl = qs<SVGLineElement>('#const-beam', beamGroup);

    // Center core
    const core = document.createElementNS(SVG_NS, 'g');
    core.innerHTML = `
        <circle cx="360" cy="360" r="76" fill="url(#coreGlowGrad)"/>
        <circle cx="360" cy="360" r="50" fill="#14131C" stroke="rgba(255,182,39,0.45)" stroke-width="1.5"/>
        <circle cx="360" cy="360" r="41" fill="none" stroke="rgba(255,77,36,0.35)" stroke-width="1" stroke-dasharray="3 4"/>
        <text x="360" y="357" text-anchor="middle" fill="#F4F0E8" font-family="'Space Grotesk', sans-serif" font-weight="700" font-size="14">UI/UX</text>
        <text x="360" y="375" text-anchor="middle" fill="#FFB627" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1">CORE</text>
    `;
    constSvg.appendChild(core);

    const paletteByGroup = {
        web: { bg: '#221614', stroke: '#FF7A45', text: '#FFBDA6', activeBg: '#FF5A33', activeText: '#0A0A0E' },
        mobile: { bg: '#102221', stroke: '#3BE8D8', text: '#A5FAF0', activeBg: '#3BE8D8', activeText: '#0A0A0E' },
        desktop: { bg: '#1B2210', stroke: '#D4FF3F', text: '#E6FF9E', activeBg: '#D4FF3F', activeText: '#0A0A0E' },
    };

    stackNodes.forEach((node) => {
        const pos = nodePositions.get(node.name);
        if (!pos) return;
        const col = paletteByGroup[node.group];
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('class', 'stack-node');
        g.setAttribute('transform', `translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`);
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', `${node.name} 技术栈详情`);
        g.dataset.name = node.name;
        g.dataset.group = node.group;
        g.innerHTML = `
            <title>${node.name}</title>
            <circle class="node-disc" cx="0" cy="0" r="25" fill="${col.bg}" stroke="${col.stroke}" stroke-width="1.5"/>
            <text x="0" y="5" text-anchor="middle" fill="${col.text}" font-family="'Space Grotesk', sans-serif" font-weight="600" font-size="13" pointer-events="none">${node.mono}</text>
        `;

        const selectNode = (): void => applyStackSelection(node.name);
        g.addEventListener('click', selectNode);
        g.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                selectNode();
            }
        });
        constSvg.appendChild(g);
        nodeElements.set(node.name, g);
    });

    applyStackSelection(selectedStackName);
}

function applyStackSelection(name: string): void {
    const data = stackNodes.find((n) => n.name === name) ?? stackNodes[1];
    selectedStackName = data.name;

    nodeElements.forEach((g, key) => {
        const item = stackNodes.find((n) => n.name === key);
        if (!item) return;
        const isSelected = key === data.name;
        const isDimmed = activeStackGroup !== 'all' && item.group !== activeStackGroup;
        g.classList.toggle('selected', isSelected);
        g.classList.toggle('dimmed', isDimmed);

        const disc = qs<SVGCircleElement>('.node-disc', g);
        const text = qs<SVGTextElement>('text', g);
        const paletteByGroup: Record<string, { bg: string; stroke: string; text: string; activeBg: string; activeText: string }> = {
            web: { bg: '#221614', stroke: '#FF7A45', text: '#FFBDA6', activeBg: '#FF5A33', activeText: '#0A0A0E' },
            mobile: { bg: '#102221', stroke: '#3BE8D8', text: '#A5FAF0', activeBg: '#3BE8D8', activeText: '#0A0A0E' },
            desktop: { bg: '#1B2210', stroke: '#D4FF3F', text: '#E6FF9E', activeBg: '#D4FF3F', activeText: '#0A0A0E' },
        };
        const pal = paletteByGroup[item.group];
        if (disc) {
            disc.setAttribute('fill', isSelected ? pal.activeBg : pal.bg);
            disc.setAttribute('r', isSelected ? '29' : '25');
        }
        if (text) {
            text.setAttribute('fill', isSelected ? pal.activeText : pal.text);
            text.setAttribute('font-weight', isSelected ? '700' : '600');
        }
    });

    // Update beam line
    const pos = nodePositions.get(data.name);
    const beam = qs<SVGLineElement>('#const-beam');
    const beamHalo = qs<SVGLineElement>('#const-beam-halo');
    if (pos) {
        [beam, beamHalo].forEach((line) => {
            if (!line) return;
            line.setAttribute('x2', String(pos.x));
            line.setAttribute('y2', String(pos.y));
        });
    }

    setText('sd-mono', data.mono);
    setText('sd-cat', data.catLabel);
    setText('sd-name', data.name);
    setText('sd-desc', data.desc);
    const tags = qs('#sd-tags');
    if (tags) tags.innerHTML = data.tags.map((t) => `<span>${t}</span>`).join('');
    const fullCmd = `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "${data.query}" --stack ${data.stackFlag}`;
    setText('sd-cmd', `search.py "${data.query}" --stack ${data.stackFlag}`);
    const copyBtn = qs<HTMLButtonElement>('#sd-copy-btn');
    if (copyBtn) copyBtn.dataset.copyText = fullCmd;
}

qsa<HTMLButtonElement>('.sg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        activeStackGroup = btn.dataset.sg || 'all';
        qsa<HTMLButtonElement>('.sg-btn').forEach((b) => {
            const active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', String(active));
        });
        if (activeStackGroup !== 'all') {
            const current = stackNodes.find((n) => n.name === selectedStackName);
            if (!current || current.group !== activeStackGroup) {
                const firstMatch = stackNodes.find((n) => n.group === activeStackGroup);
                if (firstMatch) applyStackSelection(firstMatch.name);
            } else {
                applyStackSelection(selectedStackName);
            }
        } else {
            applyStackSelection(selectedStackName);
        }
    });
});

buildConstellation();

/* ==========================================================================
   Install Method Tabs + Multi-select Platform Composer
   ========================================================================== */

const methodTabs = qsa<HTMLButtonElement>('.ic-method');

function activateMethod(tab: HTMLButtonElement, moveFocus = false): void {
    const targetId = tab.dataset.method;
    if (!targetId) return;
    methodTabs.forEach((item) => {
        const selected = item === tab;
        const pId = item.dataset.method;
        const panel = pId ? document.getElementById(pId) : null;
        item.classList.toggle('active', selected);
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        if (panel) {
            panel.hidden = !selected;
            panel.classList.toggle('active', selected);
        }
    });
    if (moveFocus) tab.focus();
}

methodTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateMethod(tab));
    tab.addEventListener('keydown', (ev) => {
        let next: number | null = null;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') next = (index + 1) % methodTabs.length;
        else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') next = (index - 1 + methodTabs.length) % methodTabs.length;
        else if (ev.key === 'Home') next = 0;
        else if (ev.key === 'End') next = methodTabs.length - 1;
        if (next === null) return;
        ev.preventDefault();
        activateMethod(methodTabs[next], true);
    });
});

interface PlatformChipData {
    id: string;
    label: string;
    note: string;
}

const platformChipsData: PlatformChipData[] = [
    { id: 'claude', label: 'Claude Code', note: '.claude/skills/' },
    { id: 'cursor', label: 'Cursor', note: '.cursor/skills/' },
    { id: 'codex', label: 'Codex CLI', note: 'Codex' },
    { id: 'copilot', label: 'GitHub Copilot', note: '.github/skills/' },
    { id: 'windsurf', label: 'Windsurf', note: 'Windsurf' },
    { id: 'gemini', label: 'Gemini CLI', note: 'Gemini' },
    { id: 'antigravity', label: 'Antigravity', note: '.agents/skills/' },
    { id: 'kiro', label: 'Kiro', note: 'Kiro' },
    { id: 'roocode', label: 'Roo Code', note: 'Roo Code' },
    { id: 'kilocode', label: 'KiloCode', note: 'KiloCode' },
    { id: 'trae', label: 'Trae', note: 'SOLO 模式' },
    { id: 'opencode', label: 'OpenCode', note: 'OpenCode' },
    { id: 'codebuddy', label: 'CodeBuddy', note: 'CodeBuddy' },
    { id: 'qoder', label: 'Qoder', note: 'Qoder' },
    { id: 'droid', label: 'Droid', note: '.factory/skills/' },
    { id: 'continue', label: 'Continue', note: '.continue/skills/' },
    { id: 'zcode', label: 'ZCode', note: '.zcode/skills/' },
    { id: 'kimi', label: 'Kimi Code', note: 'Kimi' },
    { id: 'minimax', label: 'MiniMax', note: '.minimax/skills/' },
    { id: 'amazonq', label: 'Amazon Q', note: '.amazonq/' },
    { id: 'openclaw', label: 'OpenClaw', note: 'OpenClaw' },
    { id: 'autoclaw', label: 'AutoClaw', note: 'AutoClaw' },
    { id: 'warp', label: 'Warp', note: 'Warp' },
    { id: 'augment', label: 'Augment', note: 'Augment' },
    { id: 'codewhale', label: 'CodeWhale', note: 'CodeWhale' },
    { id: 'universal', label: 'Universal', note: '.agents/skills/' },
];

let selectedPlatforms = new Set<string>(['claude', 'cursor', 'codex']);
let installScope: 'local' | 'global' = 'local';
const platformChipsWrap = qs('#platform-chips');
const composerPre = qs<HTMLElement>('#composer-pre');

function renderPlatformChips(): void {
    if (!platformChipsWrap) return;
    platformChipsWrap.innerHTML = '';
    platformChipsData.forEach((p) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `p-chip${selectedPlatforms.has(p.id) ? ' active' : ''}`;
        btn.setAttribute('aria-pressed', String(selectedPlatforms.has(p.id)));
        btn.title = p.note;
        btn.innerHTML = `<i aria-hidden="true"></i><span>${p.label}</span>`;
        btn.addEventListener('click', () => {
            if (selectedPlatforms.has(p.id)) selectedPlatforms.delete(p.id);
            else selectedPlatforms.add(p.id);
            renderPlatformChips();
            renderComposerCommands();
        });
        platformChipsWrap.appendChild(btn);
    });
}

function escapeHtml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderComposerCommands(): void {
    if (!composerPre) return;
    const isGlobal = installScope === 'global';
    const globalFlag = isGlobal ? ' <span class="c-flag">--global</span>' : '';
    const scopeLabel = isGlobal ? '全局安装（当前用户所有项目可用）' : '项目级安装（在目标项目根目录执行）';
    const chosen = platformChipsData.filter((p) => selectedPlatforms.has(p.id));

    let html = `<span class="c-dim"># 1. 全局安装官方 CLI（包名 ui-ux-pro-max-cli，命令为 uipro）</span>\n`;
    html += `<span class="c-cmd">npm install</span> -g <span class="c-val">ui-ux-pro-max-cli</span>\n\n`;
    html += `<span class="c-dim"># 2. ${scopeLabel}</span>\n`;

    if (chosen.length === 0) {
        html += `<span class="c-dim"># 未勾选具体平台 —— 可一键安装到所有检测到的 AI 助手</span>\n`;
        html += `<span class="c-cmd">uipro init</span> --ai <span class="c-val">all</span>${globalFlag}`;
    } else if (chosen.length >= 12) {
        html += `<span class="c-dim"># 已选择 ${chosen.length} 个平台，推荐使用 all 一次性安装全部助手</span>\n`;
        html += `<span class="c-cmd">uipro init</span> --ai <span class="c-val">all</span>${globalFlag}\n`;
        html += `<span class="c-dim"># 或者逐个执行（前 4 个预览）：${chosen.slice(0, 4).map((c) => c.id).join(', ')} …</span>`;
    } else {
        chosen.forEach((p) => {
            const note = p.note !== p.label ? `  <span class="c-dim"># ${escapeHtml(p.note)}</span>` : '';
            html += `<span class="c-cmd">uipro init</span> --ai <span class="c-val">${p.id}</span>${globalFlag}${note}\n`;
        });
        html = html.trimEnd();
    }

    composerPre.innerHTML = html;
}

qsa<HTMLButtonElement>('.scope-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        installScope = btn.dataset.scope === 'global' ? 'global' : 'local';
        qsa<HTMLButtonElement>('.scope-btn').forEach((b) => {
            const active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', String(active));
        });
        renderComposerCommands();
    });
});

qs('#reset-platforms')?.addEventListener('click', () => {
    selectedPlatforms = new Set(['claude', 'cursor', 'codex']);
    renderPlatformChips();
    renderComposerCommands();
});

renderPlatformChips();
renderComposerCommands();

/* ==========================================================================
   Mad Libs Prompt Composer
   ========================================================================== */


let slotMeasureEl: HTMLSpanElement | null = null;

function fitSelectWidths(): void {
    if (!slotMeasureEl) {
        slotMeasureEl = document.createElement('span');
        slotMeasureEl.style.position = 'absolute';
        slotMeasureEl.style.visibility = 'hidden';
        slotMeasureEl.style.whiteSpace = 'nowrap';
        slotMeasureEl.style.pointerEvents = 'none';
        document.body.appendChild(slotMeasureEl);
    }
    qsa<HTMLSelectElement>('.word-slot').forEach((sel) => {
        if (!slotMeasureEl) return;
        const cs = getComputedStyle(sel);
        slotMeasureEl.style.fontFamily = cs.fontFamily;
        slotMeasureEl.style.fontWeight = cs.fontWeight;
        slotMeasureEl.style.fontSize = cs.fontSize;
        slotMeasureEl.style.letterSpacing = cs.letterSpacing;
        slotMeasureEl.textContent = sel.options[sel.selectedIndex]?.textContent ?? sel.value;
        const textW = slotMeasureEl.getBoundingClientRect().width;
        // padding-left 12 + padding-right 30 + buffer 10
        const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        const targetW = Math.ceil(textW) + padX + 8;
        sel.style.width = `${targetW}px`;
    });
}

const mlIds = ['ml-action', 'ml-product', 'ml-style', 'ml-stack'];
const mlCheckIds = ['ml-dark', 'ml-tokens', 'ml-rtl', 'ml-a11y'];
let customPromptOverride: string | null = null;

function buildMadLibsPrompt(): string {
    const action = (qs<HTMLSelectElement>('#ml-action')?.value) || '设计并构建';
    const prodSelect = qs<HTMLSelectElement>('#ml-product');
    const product = prodSelect?.value || 'SaaS 产品着陆页';
    const focus = prodSelect?.selectedOptions[0]?.dataset.focus || '清晰的价值主张与信息层级';
    const style = qs<HTMLSelectElement>('#ml-style')?.value || '';
    const stack = qs<HTMLSelectElement>('#ml-stack')?.value || 'HTML + Tailwind';

    const lines: string[] = [];
    lines.push(`请使用 ui-ux-pro-max skill 帮我${action}一个${product}。`);
    lines.push(`目标风格：${style}。`);
    lines.push(`技术栈：${stack}。`);
    lines.push(`核心重点：${focus}。`);
    lines.push('布局要求：建立清晰的信息层级与舒适的留白节奏，适配 375px、768px、1024px、1440px 响应式断点，文本与 Chip/Badge 重排时不被裁切。');

    if (qs<HTMLInputElement>('#ml-dark')?.checked) {
        lines.push('主题要求：完整支持深色模式（Dark Mode），切换时保持对比度与视觉层级一致。');
    }
    if (qs<HTMLInputElement>('#ml-tokens')?.checked) {
        lines.push('设计资产：同步输出 W3C Design Tokens（dtcg JSON 格式）的核心颜色与字体 Token。');
    }
    if (qs<HTMLInputElement>('#ml-rtl')?.checked) {
        lines.push('国际化要求：考虑 RTL 从右到左语言（阿拉伯语/希伯来语）布局镜像兼容性，使用逻辑属性而非固定左右方向。');
    }
    if (qs<HTMLInputElement>('#ml-a11y')?.checked) {
        lines.push('无障碍底线：浅色模式正文对比度不低于 4.5:1，键盘焦点清晰可见，遵循 prefers-reduced-motion 动效降级，不用 emoji 充当图标。');
    }
    lines.push('完成后请总结设计决策，并逐项核验交互状态（hover / focus / disabled）与响应式表现。');
    return lines.join('\n');
}

function updatePromptOutput(animate = true): void {
    const el = qs<HTMLElement>('#ps-text');
    if (!el) return;
    el.textContent = customPromptOverride ?? buildMadLibsPrompt();
    if (animate && !prefersReducedMotion.matches) {
        el.classList.remove('flash');
        void el.offsetWidth;
        el.classList.add('flash');
    }
}

mlIds.forEach((id) => {
    qs<HTMLSelectElement>(`#${id}`)?.addEventListener('change', () => {
        customPromptOverride = null;
        fitSelectWidths();
        updatePromptOutput();
    });
});

mlCheckIds.forEach((id) => {
    qs<HTMLInputElement>(`#${id}`)?.addEventListener('change', () => {
        customPromptOverride = null;
        updatePromptOutput();
    });
});

qs('#load-retheme-prompt')?.addEventListener('click', () => {
    customPromptOverride = [
        '使用 ui-ux-pro-max skill 为我现有的 React 应用重新设计主题。',
        '目标风格：极简主义与瑞士风格 (Minimalism & Swiss Style)。',
        '先检查框架与样式库版本、路由、组件、样式以及现有主题 Token。',
        '保持现有的组件结构、行为和业务逻辑不变。',
        '复用并更新现有的语义 Token（颜色、排版、间距、圆角、阴影、交互状态）；缺失的 Token 直接补充，而不是另建一套平行主题体系。',
        '逐个组件把硬编码样式替换为 Token 引用（参考 Tailwind 类如 bg-blue-600、text-[#1e293b] 的审计替换）。',
        '验证对比度（≥ 4.5:1）、键盘焦点、响应式布局以及所有支持的亮色/深色模式。',
        '最后总结改动的文件以及仍然残留的硬编码样式。',
    ].join('\n');
    updatePromptOutput();
    showToast('已载入上游 Retheme 换肤提示词');
});

fitSelectWidths();
updatePromptOutput(false);
window.addEventListener('resize', fitSelectWidths, { passive: true });
document.fonts?.ready.then(() => fitSelectWidths()).catch(() => {});

/* ==========================================================================
   ⌘K Command Palette
   ========================================================================== */

interface PaletteItem {
    title: string;
    sub: string;
    tag: string;
    kind: 'nav' | 'cmd';
    value: string;
}

const paletteItems: PaletteItem[] = [
    { title: '跳转到：棱镜首屏', sub: 'Design Prism Hero', tag: '页面', kind: 'nav', value: '#top' },
    { title: '跳转到：推理原理与数据索引', sub: '194 规则 · BM25 · Token · RTL', tag: '页面', kind: 'nav', value: '#engine' },
    { title: '跳转到：风格切片画廊', sub: '6 种视觉风格的交互艺术标本', tag: '页面', kind: 'nav', value: '#styles' },
    { title: '跳转到：技术栈星图', sub: '22 个技术栈轨道', tag: '页面', kind: 'nav', value: '#stacks' },
    { title: '跳转到：安装指南', sub: 'CLI / Marketplace / GitHub CLI', tag: '页面', kind: 'nav', value: '#install' },
    { title: '跳转到：提示词组装器', sub: 'Mad Libs 句法式提示词生成', tag: '页面', kind: 'nav', value: '#playground' },
    { title: '全局安装官方 CLI', sub: 'npm install -g ui-ux-pro-max-cli', tag: '安装', kind: 'cmd', value: 'npm install -g ui-ux-pro-max-cli' },
    ...['claude', 'cursor', 'windsurf', 'antigravity', 'copilot', 'kiro', 'codex', 'qoder', 'roocode', 'gemini', 'trae', 'opencode', 'continue', 'codebuddy', 'droid', 'kilocode', 'warp', 'augment', 'codewhale', 'zcode', 'kimi', 'minimax', 'amazonq', 'openclaw', 'autoclaw', 'universal', 'all'].map((ai): PaletteItem => ({
        title: `为 ${ai} 初始化技能`,
        sub: `uipro init --ai ${ai}`,
        tag: '安装',
        kind: 'cmd',
        value: `uipro init --ai ${ai}`,
    })),
    ...[
        { label: 'ASCII 设计系统（美容水疗示例）', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "beauty spa wellness" --design-system -p "Serenity Spa"' },
        { label: 'Markdown 设计系统（金融科技）', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "fintech banking" --design-system -f markdown' },
        { label: '导出 W3C Design Tokens (dtcg)', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "fintech dashboard" --design-system --tokens dtcg' },
        { label: '导出 CSS 变量 Tokens', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "fintech dashboard" --design-system --tokens css' },
        { label: '持久化 Master 设计系统', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "SaaS dashboard" --design-system --persist -p "MyApp"' },
        { label: '持久化并生成静态预览 preview.html', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "SaaS dashboard" --design-system --persist --preview -p "MyApp"' },
        { label: 'RTL 全镜像兼容风格筛选', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "dashboard" --domain style --rtl=full' },
        { label: '领域检索：风格 style', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "glassmorphism" --domain style' },
        { label: '领域检索：字体 typography', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "elegant serif" --domain typography' },
        { label: '领域检索：图表 chart', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "dashboard" --domain chart' },
        { label: '领域检索：UX 准则 ux', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "error summary validation" --domain ux' },
        { label: '领域检索：图标 icons', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "decorative icon aria hidden" --domain icons' },
        { label: '技术栈指南：React 表单', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "form validation" --stack react' },
        { label: '技术栈指南：HTML + Tailwind', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "responsive layout" --stack html-tailwind' },
        { label: '技术栈指南：JavaFX 企业表格', cmd: 'python3 .claude/skills/ui-ux-pro-max/scripts/search.py "enterprise tableview density permission" --stack javafx' },
        { label: '刷新已安装的 skill 文件', cmd: 'uipro update' },
        { label: '预览安装动作（不写文件）', cmd: 'uipro init --dry-run' },
        { label: '卸载指定平台技能', cmd: 'uipro uninstall --ai claude' },
    ].map((c): PaletteItem => ({
        title: c.label,
        sub: c.cmd,
        tag: '检索',
        kind: 'cmd',
        value: c.cmd,
    })),
];

const paletteModal = qs<HTMLElement>('#palette-modal');
const paletteInput = qs<HTMLInputElement>('#palette-input');
const paletteList = qs<HTMLUListElement>('#palette-list');
let filteredPalette: PaletteItem[] = [];
let paletteIndex = 0;
let paletteReturnFocus: HTMLElement | null = null;

function renderPaletteItems(): void {
    const q = (paletteInput?.value ?? '').trim().toLowerCase();
    filteredPalette = paletteItems.filter((item) => {
        if (!q) return true;
        return `${item.title} ${item.sub} ${item.tag}`.toLowerCase().includes(q);
    }).slice(0, 14);

    if (paletteIndex >= filteredPalette.length) paletteIndex = Math.max(0, filteredPalette.length - 1);

    if (!paletteList) return;
    if (filteredPalette.length === 0) {
        paletteList.innerHTML = `<li class="palette-empty">没有找到匹配的命令或页面，换个关键词试试。</li>`;
        return;
    }

    paletteList.innerHTML = filteredPalette.map((item, i) =>
        `<li class="pal-item${i === paletteIndex ? ' selected' : ''}" role="option" aria-selected="${i === paletteIndex}" data-idx="${i}">
            <div class="pal-left"><span class="pal-title">${item.title}</span><span class="pal-sub">${escapeHtml(item.sub)}</span></div>
            <span class="pal-tag">${item.tag === '安装' ? '安装' : item.kind === 'nav' ? '页面' : '复制命令'}</span>
        </li>`
    ).join('');
}

function openPalette(): void {
    if (!paletteModal || !styleModal) return;
    if (!styleModal.hidden) closeStyleModal();
    paletteReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    paletteModal.hidden = false;
    lockBodyScroll(true);
    if (paletteInput) {
        paletteInput.value = '';
        paletteIndex = 0;
        renderPaletteItems();
        window.requestAnimationFrame(() => paletteInput.focus());
    }
}

function closePalette(): void {
    if (!paletteModal || paletteModal.hidden) return;
    paletteModal.hidden = true;
    lockBodyScroll(false);
    paletteReturnFocus?.focus({ preventScroll: true });
}

function executePaletteItem(item: PaletteItem): void {
    if (item.kind === 'cmd') {
        void runCopy(item.value, undefined, '已复制命令，可直接粘贴到终端');
        closePalette();
    } else {
        closePalette();
        const target = document.querySelector<HTMLElement>(item.value);
        target?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    }
}

qs('#open-palette-btn')?.addEventListener('click', openPalette);
qsa('[data-open-palette]').forEach((btn) => btn.addEventListener('click', openPalette));
qs('[data-close-palette]')?.addEventListener('click', closePalette);

paletteModal?.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target === paletteModal) closePalette();
    const row = target.closest<HTMLElement>('.pal-item[data-idx]');
    if (row) {
        const idx = Number(row.dataset.idx);
        const item = filteredPalette[idx];
        if (item) executePaletteItem(item);
    }
});

paletteInput?.addEventListener('input', () => {
    paletteIndex = 0;
    renderPaletteItems();
});

paletteInput?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (filteredPalette.length === 0) return;
        paletteIndex = (paletteIndex + 1) % filteredPalette.length;
        renderPaletteItems();
        qs<HTMLElement>(`.pal-item[data-idx="${paletteIndex}"]`, paletteList ?? undefined)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (filteredPalette.length === 0) return;
        paletteIndex = (paletteIndex - 1 + filteredPalette.length) % filteredPalette.length;
        renderPaletteItems();
        qs<HTMLElement>(`.pal-item[data-idx="${paletteIndex}"]`, paletteList ?? undefined)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
        event.preventDefault();
        const item = filteredPalette[paletteIndex];
        if (item) executePaletteItem(item);
    }
});

document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (paletteModal && !paletteModal.hidden) closePalette();
        else openPalette();
        return;
    }
    if (event.key === 'Escape') {
        if (paletteModal && !paletteModal.hidden) {
            event.preventDefault();
            closePalette();
        } else if (styleModal && !styleModal.hidden) {
            event.preventDefault();
            closeStyleModal();
        }
    }
});

/* ==========================================================================
   Navigation, Scrollspy & Smooth Anchors
   ========================================================================== */

const navbar = qs('#navbar');
const navToggle = qs<HTMLButtonElement>('.nav-toggle');
const navMenu = qs('#nav-menu');
const mobileQuery = window.matchMedia('(max-width: 1024px)');
const navAnchors = qsa<HTMLAnchorElement>('.nav-links a');
const navSections = navAnchors
    .map((a) => {
        const href = a.getAttribute('href');
        return href ? document.getElementById(href.slice(1)) : null;
    })
    .filter((el): el is HTMLElement => el !== null);

function setMenu(open: boolean, returnFocus = false): void {
    if (!navMenu || !navToggle) return;
    navMenu.classList.toggle('open', open);
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    if (returnFocus) navToggle.focus();
}

navToggle?.addEventListener('click', () => {
    setMenu(!navMenu?.classList.contains('open'));
});

navMenu?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navMenu?.classList.contains('open')) setMenu(false, true);
});

document.addEventListener('click', (event) => {
    if (!navMenu?.classList.contains('open')) return;
    const t = event.target;
    if (!(t instanceof Node)) return;
    if (!navMenu.contains(t) && !navToggle?.contains(t)) setMenu(false);
});

mobileQuery.addEventListener('change', (ev) => {
    if (!ev.matches) setMenu(false);
});

document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.getElementById(decodeURIComponent(href.slice(1)));
        if (!target) return;
        event.preventDefault();
        if (anchor.classList.contains('skip-link')) {
            target.focus({ preventScroll: true });
        }
        target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    });
});

qs('#back-to-top')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
});

let scrollTick = false;

function onScrollFrame(): void {
    const y = window.scrollY;
    navbar?.classList.toggle('scrolled', y > 24);

    let activeId = '';
    if (y > 300) {
        for (const sec of navSections) {
            if (sec.getBoundingClientRect().top <= 180) activeId = sec.id;
        }
    }
    navAnchors.forEach((a) => {
        const active = activeId !== '' && a.getAttribute('href') === `#${activeId}`;
        a.classList.toggle('active', active);
        if (active) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
    });

    scrollTick = false;
}

window.addEventListener('scroll', () => {
    if (scrollTick) return;
    scrollTick = true;
    window.requestAnimationFrame(onScrollFrame);
}, { passive: true });

onScrollFrame();
