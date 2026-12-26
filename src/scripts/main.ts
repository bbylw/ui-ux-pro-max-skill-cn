const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const scrollBehavior = (): ScrollBehavior => (prefersReducedMotion.matches ? 'auto' : 'smooth');

function qs<T extends HTMLElement = HTMLElement>(selector: string, scope: ParentNode = document): T | null {
    return scope.querySelector<T>(selector);
}

function qsa<T extends HTMLElement = HTMLElement>(selector: string, scope: ParentNode = document): T[] {
    return Array.from(scope.querySelectorAll<T>(selector));
}

/* ==========================================================================
   Toast + Clipboard
   ========================================================================== */

const toastEl = qs<HTMLDivElement>('#toast');
let toastTimer: number | undefined;

function showToast(message: string): void {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    if (toastTimer !== undefined) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
        toastEl.classList.remove('show');
        toastTimer = undefined;
    }, 2000);
}

async function copyText(text: string): Promise<void> {
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(text);
            return;
        } catch {
            // Fallback below for locked-down clipboard permissions.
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

function getCopyableContent(el: HTMLElement): string {
    const lines = qsa<HTMLElement>('.code-line', el);
    if (lines.length > 0) {
        return lines
            .filter((line) => !line.hidden)
            .map((line) => (line.textContent ?? '').trimEnd())
            .join('\n');
    }
    return el.innerText || el.textContent || '';
}

const btnLabelTimers = new WeakMap<HTMLButtonElement, number>();
const btnOriginalLabels = new WeakMap<HTMLButtonElement, string>();

function flashButtonCopied(button: HTMLButtonElement, text: string): void {
    const label = button.querySelector<HTMLSpanElement>('span:not(.tab-text):not(.fake-check)');
    // Only swap the last direct text span inside button controls
    const spans = Array.from(button.children).filter(
        (child): child is HTMLSpanElement => child.tagName === 'SPAN' && !child.classList.contains('tab-text') && !child.classList.contains('tab-idx')
    );
    const target = label && spans.includes(label) ? label : spans[spans.length - 1];

    button.classList.add('copied');
    if (target) {
        if (!btnOriginalLabels.has(button)) btnOriginalLabels.set(button, target.textContent ?? '');
        target.textContent = text;
    }
    const prev = btnLabelTimers.get(button);
    if (prev !== undefined) window.clearTimeout(prev);
    btnLabelTimers.set(button, window.setTimeout(() => {
        button.classList.remove('copied');
        if (target && btnOriginalLabels.has(button)) target.textContent = btnOriginalLabels.get(button) ?? '';
        btnLabelTimers.delete(button);
    }, 1800));
}

document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>('button[data-copy-text], button[data-copy-target], button[data-code]');
    if (!button) return;

    let text = '';
    if (button.dataset.copyText !== undefined) {
        text = button.dataset.copyText;
    } else {
        const id = button.dataset.copyTarget || button.dataset.code;
        const source = id ? document.getElementById(id) : null;
        if (!source) return;
        text = getCopyableContent(source);
    }

    void (async () => {
        try {
            await copyText(text);
            flashButtonCopied(button, '已复制');
            showToast('已复制到剪贴板');
        } catch {
            showToast('复制失败，请手动选择复制');
        }
    })();
});

/* ==========================================================================
   Theme Toggle
   ========================================================================== */

const themeToggle = qs<HTMLButtonElement>('#theme-toggle');
const themeMeta = qs<HTMLMetaElement>('#meta-theme-color');

function applyTheme(theme: 'light' | 'dark', persist: boolean): void {
    document.documentElement.dataset.theme = theme;
    if (themeToggle) {
        themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
        themeToggle.setAttribute('aria-label', theme === 'dark' ? '切换到浅色主题' : '切换到深色主题');
    }
    if (themeMeta) themeMeta.setAttribute('content', theme === 'dark' ? '#121210' : '#F3F0E8');
    if (persist) {
        try {
            localStorage.setItem('uiux-theme', theme);
        } catch {
            // Ignore storage errors in private mode.
        }
    }
}

applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light', false);

themeToggle?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    showToast(next === 'dark' ? '已切换到深色主题' : '已切换到纸张浅色主题');
});

/* ==========================================================================
   Install Tabs (WAI-ARIA pattern, roving tabindex)
   ========================================================================== */

const installTabs = qsa<HTMLButtonElement>('.install-tab');

function activateTab(tab: HTMLButtonElement, moveFocus = false): void {
    const panelId = tab.dataset.tab;
    if (!panelId) return;

    installTabs.forEach((item) => {
        const selected = item === tab;
        const itemPanelId = item.dataset.tab;
        const panel = itemPanelId ? document.getElementById(itemPanelId) : null;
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

installTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', (event) => {
        let nextIndex: number | null = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
            nextIndex = (index + 1) % installTabs.length;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
            nextIndex = (index - 1 + installTabs.length) % installTabs.length;
        } else if (event.key === 'Home') {
            nextIndex = 0;
        } else if (event.key === 'End') {
            nextIndex = installTabs.length - 1;
        }
        if (nextIndex === null) return;
        event.preventDefault();
        activateTab(installTabs[nextIndex], true);
    });
});

/* ==========================================================================
   CLI Platform Filter
   ========================================================================== */

const platformFilter = qs<HTMLInputElement>('#platform-filter');
const filterCount = qs<HTMLSpanElement>('#filter-count');
const platformLines = qsa<HTMLElement>('#cli-main .code-line[data-platform]');
const groupComment = qs<HTMLElement>('#cli-main .comment-group');
const totalPlatformCommands = platformLines.length;

function updatePlatformFilter(): void {
    const query = (platformFilter?.value ?? '').trim().toLowerCase();
    let shown = 0;
    platformLines.forEach((line) => {
        const haystack = `${line.dataset.platform ?? ''} ${line.textContent ?? ''}`.toLowerCase();
        const match = !query || haystack.includes(query);
        line.hidden = !match;
        if (match) shown += 1;
    });
    if (groupComment) groupComment.hidden = Boolean(query);
    if (filterCount) {
        filterCount.textContent = query ? `${shown} 条匹配` : `${totalPlatformCommands} 条命令`;
    }
}

platformFilter?.addEventListener('input', updatePlatformFilter);

/* ==========================================================================
   Interactive Specimen Presets
   ========================================================================== */

interface SpecimenPreset {
    index: string;
    brand: string;
    url: string;
    kicker: string;
    title: string;
    sub: string;
    navPill: string;
    btnMain: string;
    btnGhost: string;
    style: string;
    pattern: string;
    fontLabel: string;
    fontFamily: string;
    cmd: string;
    swatches: [string, string, string, string, string];
    vars: Record<string, string>;
}

const specimenPresets: Record<string, SpecimenPreset> = {
    spa: {
        index: '01 / 04',
        brand: 'Serenity',
        url: 'serenity-spa.studio',
        kicker: 'WELLNESS · SERENITY',
        title: '让身心回到自然的秩序',
        sub: '柔和曲线与呼吸感留白，营造宁静而高级的体验。',
        navPill: '预约',
        btnMain: '立即预约',
        btnGhost: '探索护理',
        style: 'Soft UI Evolution',
        pattern: 'Hero-Centric',
        fontLabel: 'Cormorant Garamond / Montserrat',
        fontFamily: "'Noto Serif SC Variable', 'Instrument Serif', Georgia, serif",
        cmd: 'search.py "beauty spa wellness" --design-system',
        swatches: ['#E8B4B8', '#A8D5BA', '#D4AF37', '#FFF5F5', '#2D3436'],
        vars: {
            '--s-bg': '#FFF5F5',
            '--s-surface': '#FFFFFF',
            '--s-text': '#2D3436',
            '--s-muted': '#7B7375',
            '--s-primary': '#D4AF37',
            '--s-on-primary': '#2D3436',
            '--s-accent': '#E8B4B8',
            '--s-secondary': '#A8D5BA',
            '--s-radius': '16px',
            '--s-border': '1px solid rgba(45, 52, 54, 0.08)',
            '--s-border-btn': '1px solid transparent',
            '--s-shadow': '0 12px 28px -14px rgba(45, 52, 54, 0.18)',
        },
    },
    fintech: {
        index: '02 / 04',
        brand: 'PulsePay',
        url: 'pulsepay.finance',
        kicker: 'FINTECH · PRECISION',
        title: '让每一笔资产清晰可控',
        sub: '瑞士网格与克制蓝色系，传递金融级的秩序与信任。',
        navPill: '开户',
        btnMain: '立即开户',
        btnGhost: '查看安全白皮书',
        style: 'Minimalism & Swiss Style',
        pattern: 'Hero + Proof Grid',
        fontLabel: 'Space Grotesk / JetBrains Mono',
        fontFamily: "'Space Grotesk', 'Noto Sans SC Variable', sans-serif",
        cmd: 'search.py "fintech banking" --design-system -f markdown',
        swatches: ['#2549D8', '#16A34A', '#F59E0B', '#F5F7FB', '#0F172A'],
        vars: {
            '--s-bg': '#F5F7FB',
            '--s-surface': '#FFFFFF',
            '--s-text': '#0F172A',
            '--s-muted': '#5B6577',
            '--s-primary': '#2549D8',
            '--s-on-primary': '#FFFFFF',
            '--s-accent': '#DCE4FF',
            '--s-secondary': '#DCFCE7',
            '--s-radius': '8px',
            '--s-border': '1px solid #E2E8F0',
            '--s-border-btn': '1px solid #1D3EB5',
            '--s-shadow': '0 8px 20px -14px rgba(15, 23, 42, 0.2)',
        },
    },
    brutal: {
        index: '03 / 04',
        brand: 'NEON PARADE',
        url: 'neon-parade.drop',
        kicker: 'DROP 042 // STREET',
        title: '拒绝平庸的街头宣言',
        sub: '硬边框、酸性撞色与硬朗阴影，瞬间抓住视线。',
        navPill: '限量',
        btnMain: '立即抢购',
        btnGhost: '浏览型录',
        style: 'Brutalism',
        pattern: 'Bold CTA Drop',
        fontLabel: 'Space Grotesk / Mono',
        fontFamily: "'Space Grotesk', 'Noto Sans SC Variable', sans-serif",
        cmd: 'search.py "streetwear fashion" --domain style',
        swatches: ['#D9FF3D', '#FF5C39', '#3A5BFF', '#FFFDF5', '#111111'],
        vars: {
            '--s-bg': '#FFFDF5',
            '--s-surface': '#FFFFFF',
            '--s-text': '#111111',
            '--s-muted': '#454545',
            '--s-primary': '#D9FF3D',
            '--s-on-primary': '#111111',
            '--s-accent': '#FF5C39',
            '--s-secondary': '#3A5BFF',
            '--s-radius': '0px',
            '--s-border': '2px solid #111111',
            '--s-border-btn': '2px solid #111111',
            '--s-shadow': '5px 5px 0 #111111',
        },
    },
    bento: {
        index: '04 / 04',
        brand: 'Pulseboard',
        url: 'pulseboard.app',
        kicker: 'SAAS · BENTO GRID',
        title: '所有关键指标，一屏掌控',
        sub: '模块化卡片网格与清爽蓝灰配色，复杂信息井然有序。',
        navPill: '登录',
        btnMain: '免费试用',
        btnGhost: '预约演示',
        style: 'Bento Grid',
        pattern: 'Bento Modular Grid',
        fontLabel: 'Space Grotesk / Inter',
        fontFamily: "'Space Grotesk', 'Noto Sans SC Variable', sans-serif",
        cmd: 'search.py "SaaS dashboard" --design-system',
        swatches: ['#2563EB', '#0F766E', '#F59E0B', '#F4F5F7', '#111827'],
        vars: {
            '--s-bg': '#F4F5F7',
            '--s-surface': '#FFFFFF',
            '--s-text': '#111827',
            '--s-muted': '#6B7280',
            '--s-primary': '#111827',
            '--s-on-primary': '#FFFFFF',
            '--s-accent': '#DBEAFE',
            '--s-secondary': '#CCFBF1',
            '--s-radius': '14px',
            '--s-border': '1px solid #E5E7EB',
            '--s-border-btn': '1px solid #111827',
            '--s-shadow': '0 4px 14px rgba(17, 24, 39, 0.06)',
        },
    },
};

const specStage = qs<HTMLElement>('#spec-stage');
const presetButtons = qsa<HTMLButtonElement>('.preset-btn');
const swatchButtons = qsa<HTMLButtonElement>('#spec-palette .swatch');

function setText(id: string, value: string): void {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function applyPreset(key: string): void {
    const preset = specimenPresets[key];
    if (!preset || !specStage) return;

    Object.entries(preset.vars).forEach(([name, value]) => {
        specStage.style.setProperty(name, value);
    });
    specStage.style.setProperty('--s-font', preset.fontFamily);

    setText('spec-index', preset.index);
    setText('spec-brand', preset.brand);
    setText('spec-url', preset.url);
    setText('spec-kicker', preset.kicker);
    setText('spec-title', preset.title);
    setText('spec-sub', preset.sub);
    setText('spec-nav-pill', preset.navPill);
    setText('spec-btn-main', preset.btnMain);
    setText('spec-btn-ghost', preset.btnGhost);
    setText('spec-style', preset.style);
    setText('spec-pattern', preset.pattern);
    setText('spec-font', preset.fontLabel);
    setText('spec-cmd', preset.cmd);

    presetButtons.forEach((btn) => {
        const active = btn.dataset.preset === key;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
    });

    swatchButtons.forEach((btn, i) => {
        const hex = preset.swatches[i];
        if (!hex) return;
        btn.style.setProperty('--sw', hex);
        btn.dataset.hex = hex;
        btn.title = `复制 ${hex}`;
        const label = btn.querySelector('.sw-hex');
        if (label) label.textContent = hex;
    });
}

presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        if (btn.dataset.preset) applyPreset(btn.dataset.preset);
    });
});

swatchButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        const hex = btn.dataset.hex || btn.style.getPropertyValue('--sw').trim();
        if (!hex) return;
        void copyText(hex).then(() => {
            showToast(`已复制色值 ${hex}`);
            flashButtonCopied(btn, '');
        }).catch(() => showToast('复制失败'));
    });
});

/* ==========================================================================
   Bento Mini Interactive Widgets
   ========================================================================== */

// Font tester
const fontTester = qs<HTMLElement>('#font-tester');
qsa<HTMLButtonElement>('.font-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        const mode = btn.dataset.mode || 'serif';
        if (fontTester) fontTester.dataset.mode = mode;
        qsa<HTMLButtonElement>('.font-mode-btn').forEach((item) => {
            const active = item === btn;
            item.classList.toggle('active', active);
            item.setAttribute('aria-pressed', String(active));
        });
    });
});

// Token switcher
const tokenSamples: Record<string, string> = {
    dtcg: `{
  "color": {
    "primary": {
      "$value": "#E8B4B8",
      "$type": "color"
    }
  }
}`,
    css: `:root {
  --color-primary: #E8B4B8;
  --color-secondary: #A8D5BA;
  --color-cta: #D4AF37;
  --font-heading: "Cormorant Garamond";
}`,
};

qsa<HTMLButtonElement>('.token-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        const mode = btn.dataset.token || 'dtcg';
        setText('token-sample', tokenSamples[mode] ?? tokenSamples.dtcg);
        qsa<HTMLButtonElement>('.token-mode-btn').forEach((item) => {
            const active = item === btn;
            item.classList.toggle('active', active);
            item.setAttribute('aria-pressed', String(active));
        });
    });
});

// RTL direction preview
const rtlDemo = qs<HTMLElement>('#rtl-demo');
const btnLtr = qs<HTMLButtonElement>('#btn-ltr');
const btnRtl = qs<HTMLButtonElement>('#btn-rtl');

function setDirection(dir: 'ltr' | 'rtl'): void {
    if (rtlDemo) rtlDemo.setAttribute('dir', dir);
    if (btnLtr) {
        btnLtr.classList.toggle('active', dir === 'ltr');
        btnLtr.setAttribute('aria-pressed', String(dir === 'ltr'));
    }
    if (btnRtl) {
        btnRtl.classList.toggle('active', dir === 'rtl');
        btnRtl.setAttribute('aria-pressed', String(dir === 'rtl'));
    }
}

btnLtr?.addEventListener('click', () => setDirection('ltr'));
btnRtl?.addEventListener('click', () => setDirection('rtl'));

/* ==========================================================================
   Prompt Recipe Generator
   ========================================================================== */

interface TaskRecipe {
    intro: string;
    detail: string;
    retheme?: boolean;
}

const taskRecipes: Record<string, TaskRecipe> = {
    saas: {
        intro: '请使用 ui-ux-pro-max skill 为我设计并构建一个 SaaS 产品着陆页（Landing Page）。',
        detail: '页面结构需包含清晰的价值主张 Hero、核心功能展示、社交证明与明确的转化 CTA。',
    },
    dashboard: {
        intro: '请使用 ui-ux-pro-max skill 为我设计并构建一个医疗健康分析仪表盘。',
        detail: '优先保证数据可读性：合理选择图表类型、突出关键指标，并提供清晰的异常、空状态与加载状态。',
    },
    banking: {
        intro: '请使用 ui-ux-pro-max skill 为我设计并构建一个金融科技银行应用界面。',
        detail: '传递安全、可信与专业的金融品牌感；避免高饱和霓虹色与廉价感渐变装饰。',
    },
    folio: {
        intro: '请使用 ui-ux-pro-max skill 为我设计并构建一个具有高级感的个人作品集网站。',
        detail: '强调作品展示本身，建立鲜明的字体层级与视觉节奏，避免喧宾夺主的装饰元素。',
    },
    ecom: {
        intro: '请使用 ui-ux-pro-max skill 为我设计一个电商应用的移动端 UI。',
        detail: '优化单手操作热区、商品卡片信息层级、筛选体验与加购转化路径。',
    },
    retheme: {
        intro: '使用 ui-ux-pro-max skill 为我现有的应用重新设计主题。',
        detail: '保持现有的组件结构、行为和业务逻辑不变。',
        retheme: true,
    },
};

const quickPrompts: Record<string, string> = {
    'dark-fintech': '搭建一个深色主题的金融科技银行应用。要求风格极简专业、值得信赖，适配移动端与桌面端，避免高饱和霓虹与紫粉渐变，输出完整配色 Token 与对比度检查结果。',
    'health-dash': '创建一个医疗健康分析仪表盘。要求信息层级清晰、图表类型匹配数据关系、色板具备高可读性，并包含完整的异常、加载与空状态设计。',
    'dark-folio': '设计一个具有深色模式的个人作品集网站。要求排版有编辑感与呼吸感，突出作品图片展示，支持明暗主题平滑切换，键盘焦点清晰可见。',
    'ecom-mobile': '为电商应用制作一个移动端 UI。要求符合移动端单手操作习惯、商品卡片信息层级分明、筛选与加购流程顺畅，按钮尺寸满足触屏点击标准。',
};

const styleSelect = qs<HTMLSelectElement>('#prompt-style');
const stackSelect = qs<HTMLSelectElement>('#prompt-stack');
const optDark = qs<HTMLInputElement>('#opt-dark');
const optMotion = qs<HTMLInputElement>('#opt-motion');
const optTokens = qs<HTMLInputElement>('#opt-tokens');
const promptTextEl = qs<HTMLElement>('#prompt-text');
const promptLenEl = qs<HTMLElement>('#prompt-len');
const taskButtons = qsa<HTMLButtonElement>('.choice-chip[data-task]');
const quickButtons = qsa<HTMLButtonElement>('.quick-btn');
let currentTask = 'saas';

function renderPrompt(): string {
    const recipe = taskRecipes[currentTask] ?? taskRecipes.saas;
    const style = styleSelect?.value || '极简主义与瑞士风格 (Minimalism & Swiss Style)';
    const rawStack = stackSelect?.value || 'HTML + Tailwind';
    const stackShort = rawStack.replace(' + Tailwind', '');
    const lines: string[] = [];

    if (recipe.retheme) {
        lines.push(`使用 ui-ux-pro-max skill 为我现有的 ${stackShort} 应用重新设计主题。`);
        lines.push(`目标风格：${style}。`);
        lines.push('先检查框架与样式库版本、路由、组件、样式以及现有主题 Token。');
        lines.push('保持现有的组件结构、行为和业务逻辑不变。');
        lines.push('复用并更新现有的语义 Token（颜色、排版、间距、圆角、阴影、交互状态）；缺失的 Token 直接补充，而不是另建一套平行主题体系。');
        lines.push('逐个组件把硬编码样式替换为 Token 引用。');
        if (optDark?.checked) {
            lines.push('完善并验证亮色与深色模式在所有组件中的一致性。');
        }
        lines.push('验证文字/UI 对比度（≥ 4.5:1）、键盘焦点、悬停/禁用状态与响应式布局。');
        if (optTokens?.checked) {
            lines.push('同时输出一份 W3C Design Tokens（dtcg）格式的语义 Token 清单。');
        }
        lines.push('最后总结改动的文件以及仍然残留的硬编码样式。');
    } else {
        lines.push(recipe.intro);
        lines.push(`目标风格：${style}。`);
        lines.push(`技术栈：${rawStack}。`);
        lines.push(`设计要求：${recipe.detail}`);
        lines.push('布局规范：保证清晰的视觉层级与舒适的留白节奏，适配 375px、768px、1024px、1440px 响应式断点。');
        if (optDark?.checked) {
            lines.push('主题要求：完整支持深色模式（Dark Mode），两种模式下均保持足够的对比度与视觉层级。');
        }
        if (optMotion?.checked) {
            lines.push('动效规范：遵循平台、组件与用户的动效时长偏好，尊重 prefers-reduced-motion，动画可被取消且最终状态正确。');
        }
        lines.push('无障碍底线：键盘焦点清晰可见，浅色模式正文对比度不低于 4.5:1，文本与 Chip/Badge 重排不被裁切。');
        if (optTokens?.checked) {
            lines.push('交付物附加：同步导出语义 Design Token（W3C dtcg JSON 格式）。');
        }
        lines.push('交付前请自检：不用 emoji 充当图标、可点击元素具备 pointer 光标与清晰反馈。');
    }

    const result = lines.join('\n');
    if (promptTextEl) promptTextEl.textContent = result;
    if (promptLenEl) promptLenEl.textContent = `${result.length} 字符`;
    quickButtons.forEach((btn) => btn.classList.remove('active'));
    return result;
}

function selectTask(taskKey: string): void {
    if (!taskRecipes[taskKey]) return;
    currentTask = taskKey;
    taskButtons.forEach((btn) => {
        const active = btn.dataset.task === taskKey;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
    });
    renderPrompt();
}

taskButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        if (btn.dataset.task) selectTask(btn.dataset.task);
    });
});

[styleSelect, stackSelect].forEach((select) => select?.addEventListener('change', renderPrompt));
[optDark, optMotion, optTokens].forEach((input) => input?.addEventListener('change', renderPrompt));

quickButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        const key = btn.dataset.quick || '';
        const text = quickPrompts[key];
        if (!text || !promptTextEl) return;
        promptTextEl.textContent = text;
        if (promptLenEl) promptLenEl.textContent = `${text.length} 字符`;
        quickButtons.forEach((item) => item.classList.toggle('active', item === btn));
    });
});

qs<HTMLButtonElement>('#open-retheme-prompt')?.addEventListener('click', () => {
    selectTask('retheme');
    const lab = qs<HTMLElement>('#prompt-lab');
    if (lab) {
        lab.style.scrollMarginTop = '90px';
        lab.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    }
    showToast('已生成主题迁移提示词，可直接复制');
});

renderPrompt();

/* ==========================================================================
   Command Cheat Sheet Filter
   ========================================================================== */

const cmdFilters = qsa<HTMLButtonElement>('.cmd-filter');
const cmdSearch = qs<HTMLInputElement>('#cmd-search');
const cmdRows = qsa<HTMLElement>('.command-row');
const cmdCount = qs<HTMLElement>('#cmd-count');
let currentCmdCat = 'all';

function updateCommandFilter(): void {
    const q = (cmdSearch?.value ?? '').trim().toLowerCase();
    let visible = 0;
    cmdRows.forEach((row) => {
        const catOk = currentCmdCat === 'all' || row.dataset.cat === currentCmdCat;
        const textOk = !q || (row.textContent ?? '').toLowerCase().includes(q);
        const show = catOk && textOk;
        row.hidden = !show;
        if (show) visible += 1;
    });
    if (cmdCount) {
        cmdCount.textContent = visible === 0
            ? '未找到匹配的命令，请尝试其他关键词或切换类别'
            : `显示 ${visible} / ${cmdRows.length} 条命令 · 点击右侧图标复制完整 search.py 命令`;
    }
}

cmdFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
        currentCmdCat = btn.dataset.cat || 'all';
        cmdFilters.forEach((item) => {
            const active = item === btn;
            item.classList.toggle('active', active);
            item.setAttribute('aria-pressed', String(active));
        });
        updateCommandFilter();
    });
});

cmdSearch?.addEventListener('input', updateCommandFilter);
updateCommandFilter();

/* ==========================================================================
   Tech Stack Filter
   ========================================================================== */

const stackFilters = qsa<HTMLButtonElement>('.stack-filter');
const stackCards = qsa<HTMLElement>('#stack-grid .stack-card');

stackFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
        const group = btn.dataset.sgroup || 'all';
        stackFilters.forEach((item) => {
            const active = item === btn;
            item.classList.toggle('active', active);
            item.setAttribute('aria-pressed', String(active));
        });
        stackCards.forEach((card) => {
            card.hidden = !(group === 'all' || card.dataset.sgroup === group);
        });
    });
});

/* ==========================================================================
   Navigation, Scrollspy, Smooth Scroll, Progress
   ========================================================================== */

const navbar = qs<HTMLElement>('#navbar');
const navToggle = qs<HTMLButtonElement>('.nav-toggle');
const navMenu = qs<HTMLElement>('#nav-menu');
const mobileNavQuery = window.matchMedia('(max-width: 1040px)');
const backToTop = qs<HTMLButtonElement>('#back-to-top');
const progressBar = qs<HTMLElement>('#scroll-progress-bar');

const spyLinks = qsa<HTMLAnchorElement>('.nav-links a[href^="#"]');
const spyTargets = spyLinks
    .map((link) => {
        const href = link.getAttribute('href');
        return href ? document.getElementById(href.slice(1)) : null;
    })
    .filter((el): el is HTMLElement => el !== null);

function setMenu(open: boolean, returnFocus = false): void {
    if (!navMenu || !navToggle) return;
    navMenu.classList.toggle('open', open);
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    document.body.classList.toggle('menu-open', open && mobileNavQuery.matches);
    if (returnFocus) navToggle.focus();
}

navToggle?.addEventListener('click', () => {
    const opening = !navMenu?.classList.contains('open');
    setMenu(opening);
    if (opening && navMenu) {
        window.requestAnimationFrame(() => {
            navMenu.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
        });
    }
});

navMenu?.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navMenu?.classList.contains('open')) {
        setMenu(false, true);
    }
});

document.addEventListener('click', (event) => {
    if (!navMenu?.classList.contains('open')) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (!navMenu.contains(target) && !navToggle?.contains(target)) {
        setMenu(false);
    }
});

mobileNavQuery.addEventListener('change', (event) => {
    if (!event.matches) setMenu(false);
});

// Smooth scroll with anchor focus management.
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.getElementById(decodeURIComponent(href.slice(1)));
        if (!target) return;
        event.preventDefault();

        if (anchor.classList.contains('skip-link')) {
            target.focus({ preventScroll: true });
            target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
            return;
        }

        if (anchor.closest('.nav-links')) {
            const heading = target.querySelector<HTMLElement>('h1, h2');
            if (heading) {
                heading.tabIndex = -1;
                heading.focus({ preventScroll: true });
            }
        }
        target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    });
});

backToTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
});

let scrollTicking = false;

function updateScrollState(): void {
    const y = window.scrollY;
    navbar?.classList.toggle('scrolled', y > 20);
    backToTop?.classList.toggle('visible', y > 600);

    if (progressBar) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        progressBar.style.width = `${(ratio * 100).toFixed(2)}%`;
    }

    let activeId = '';
    if (y > 120) {
        for (const section of spyTargets) {
            if (section.getBoundingClientRect().top <= 160) activeId = section.id;
        }
    }

    spyLinks.forEach((link) => {
        const isActive = activeId !== '' && link.getAttribute('href') === `#${activeId}`;
        link.classList.toggle('active', isActive);
        if (isActive) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    });

    scrollTicking = false;
}

window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollState);
}, { passive: true });

window.addEventListener('resize', updateScrollState, { passive: true });
updateScrollState();

/* ==========================================================================
   Scroll Reveal (safe cleanup with timer fallback)
   ========================================================================== */

const revealTargets = qsa<HTMLElement>('.b-anim');

if (!prefersReducedMotion.matches && 'IntersectionObserver' in window && revealTargets.length > 0) {
    revealTargets.forEach((el) => el.classList.add('will-reveal'));

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target as HTMLElement;
            observer.unobserve(el);
            el.classList.add('revealed');
            window.setTimeout(() => {
                el.classList.remove('will-reveal', 'revealed');
            }, 600);
        });
    }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });

    revealTargets.forEach((el) => observer.observe(el));

    prefersReducedMotion.addEventListener('change', (event) => {
        if (!event.matches) return;
        revealTargets.forEach((el) => {
            observer.unobserve(el);
            el.classList.remove('will-reveal', 'revealed');
        });
    });
}
