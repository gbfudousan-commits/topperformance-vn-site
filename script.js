// Top Performance Vietnam - Website JavaScript
let currentLanguage = 'en';
// 網站提供的語言，預設英文
const SUPPORTED_LANGUAGES = ['en', 'zh-TW', 'vi', 'fr', 'es', 'ja'];
function isSupportedLanguage(lang) {
    return SUPPORTED_LANGUAGES.includes(lang) && !!languages[lang];
}

document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    initializeLanguage();
    initializeLanguageDropdown();
    initializeMobileMenu();
    initializeScrollEffects();
    initializeSliders();
    initializeGallery();
    initializeContactForm();
    initializeLoadingScreen();
    setupEventListeners();
    
    // 延遲載入商品資料以確保DOM完全準備就緒
    setTimeout(() => {
        loadProducts();
        prefillQuoteFromProduct();
    }, 100);
});

const THEME_STORAGE_KEY = 'topp-theme';

function getSystemTheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredTheme() {
    return localStorage.getItem(THEME_STORAGE_KEY);
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute('content', theme === 'dark' ? '#0f172a' : '#fafaf9');
    }
    updateThemeToggleLabel();
}

function updateThemeToggleLabel() {
    const btn = document.getElementById('themeToggle');
    if (!btn || typeof languages === 'undefined' || !languages[currentLanguage]) return;
    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    const langData = languages[currentLanguage];
    const label = theme === 'dark'
        ? (langData.theme?.light || 'Switch to light mode')
        : (langData.theme?.dark || 'Switch to dark mode');
    btn.setAttribute('aria-label', label);
}

function initializeTheme() {
    const stored = getStoredTheme();
    const theme = stored || getSystemTheme();
    applyTheme(theme);

    const toggle = document.getElementById('themeToggle');
    if (toggle) {
        toggle.addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme') || 'light';
            const next = current === 'dark' ? 'light' : 'dark';
            localStorage.setItem(THEME_STORAGE_KEY, next);
            applyTheme(next);
        });
    }

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!getStoredTheme()) {
            applyTheme(e.matches ? 'dark' : 'light');
        }
    });
}

// Loading Screen
function initializeLoadingScreen() {
    const loadingScreen = document.getElementById('loading-screen');
    window.addEventListener('load', function() {
        setTimeout(() => {
            if (loadingScreen) {
                loadingScreen.classList.add('hidden');
                setTimeout(() => loadingScreen.remove(), 500);
            }
        }, 1000);
    });
}

// Language System
function initializeLanguage() {
    const urlLang = new URLSearchParams(location.search).get('lang');
    const savedLang = localStorage.getItem('preferredLanguage');
    const initial = urlLang || savedLang;
    if (initial && isSupportedLanguage(initial)) {
        currentLanguage = initial;
        // 記住語言，讓首頁和產品頁之間切換時維持同一種語言
        try { localStorage.setItem('preferredLanguage', initial); } catch (e) {}
    }
    // 同步 <html lang>，利於 SEO 與無障礙，並避免 Safari 排版怪異
    document.documentElement.setAttribute('lang', currentLanguage);
    applyLanguage(currentLanguage);
    updateLanguageButtons();
}

function switchLanguage(lang) {
    if (!isSupportedLanguage(lang)) return;
    const previousScrollY = window.scrollY || document.documentElement.scrollTop || 0;

    currentLanguage = lang;
    localStorage.setItem('preferredLanguage', lang);
    document.documentElement.setAttribute('lang', lang);

    // 將語言寫入 URL（不重整頁面）
    const url = new URL(location.href);
    if (lang === 'en') {
        url.searchParams.delete('lang');
    } else {
        url.searchParams.set('lang', lang);
    }
    history.replaceState({}, '', url.toString());

    // 直接套用語系，避免整頁不透明度動畫造成 Safari 重繪與滾動亂跳
    applyLanguage(lang);
    updateLanguageButtons();
    
    // 重新載入商品資料以顯示對應語言
    onLanguageChanged();

    // Safari 文字「需框選才刷新」的重繪 workaround
    // 輕推一次合成層並恢復，並回復原滾動位置
    const body = document.body;
    const originalTransform = body.style.transform;
    body.style.transform = 'translateZ(0)';
    // 強制 reflow
    void body.offsetHeight;
    requestAnimationFrame(() => {
        body.style.transform = originalTransform || '';
        window.scrollTo({ top: previousScrollY, behavior: 'instant' });
        if (typeof AOS !== 'undefined') {
            setTimeout(() => AOS.refresh(), 50);
        }
    });
}

// 麵包屑結構化資料（BreadcrumbList JSON-LD）：依目前語系更新名稱與網址
const BREADCRUMB_SECTIONS = [
    { id: 'about', key: 'nav.about' },
    { id: 'manufacturing', key: 'nav.capabilities' },
    { id: 'quality', key: 'nav.quality' },
    { id: 'products', key: 'nav.products' },
    { id: 'contact', key: 'nav.contact' }
];

function updateBreadcrumbJsonLd(lang) {
    const el = document.getElementById('breadcrumb-jsonld');
    if (!el || !languages[lang]) return;
    const langData = languages[lang];
    const origin = 'https://topperformance-vn.com/';
    const homeUrl = lang === 'en' ? origin : origin + '?lang=' + encodeURIComponent(lang);
    const homeName = getNestedValue(langData, 'nav.home') || 'Home';
    const graph = BREADCRUMB_SECTIONS.map(section => {
        const name = getNestedValue(langData, section.key) || section.id;
        return {
            '@type': 'BreadcrumbList',
            '@id': origin + '#breadcrumb-' + section.id,
            'name': name,
            'itemListElement': [
                { '@type': 'ListItem', 'position': 1, 'name': homeName, 'item': homeUrl },
                { '@type': 'ListItem', 'position': 2, 'name': name, 'item': homeUrl + '#' + section.id }
            ]
        };
    });
    el.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

function applyLanguage(lang) {
    if (!languages[lang]) return;
    const langData = languages[lang];
    const currentYear = new Date().getFullYear();
    
    document.querySelectorAll('[data-text]').forEach(element => {
        const textKey = element.getAttribute('data-text');
        const text = getNestedValue(langData, textKey);
        if (text) {
            // 替換年份佔位符 {YEAR} 為當前年份
            element.innerHTML = text.replace(/\{YEAR\}/g, currentYear);
        }
    });

    // 支援 data-placeholder 屬性（輸入框 placeholder 多語）
    document.querySelectorAll('[data-placeholder]').forEach(element => {
        const key = element.getAttribute('data-placeholder');
        const text = getNestedValue(langData, key);
        if (typeof text === 'string') {
            element.setAttribute('placeholder', text.replace(/\{YEAR\}/g, currentYear));
        }
    });

    // 支援 data-i18n 屬性（通用多語標籤）
    document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.getAttribute('data-i18n');
        const text = getNestedValue(langData, key);
        if (text) element.textContent = text.replace(/\{YEAR\}/g, currentYear);
    });

    document.querySelectorAll('[data-aria-label]').forEach(element => {
        const key = element.getAttribute('data-aria-label');
        const text = getNestedValue(langData, key);
        if (text) element.setAttribute('aria-label', text.replace(/\{YEAR\}/g, currentYear));
    });

    const quoteForm = document.getElementById('contact-form');
    if (quoteForm && typeof clearQuoteFormValidation === 'function') {
        clearQuoteFormValidation(quoteForm);
    }
    const quoteSuccess = document.querySelector('#quote-form [data-fs-success]');
    if (quoteSuccess) {
        quoteSuccess.textContent = '';
        quoteSuccess.removeAttribute('data-fs-active');
    }
    const quoteError = document.querySelector('#quote-form .quote-form-error[data-fs-error]');
    if (quoteError) {
        quoteError.textContent = '';
        quoteError.removeAttribute('data-fs-active');
    }

    updateBreadcrumbJsonLd(lang);
    updateThemeToggleLabel();
}

function getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => {
        return current && current[key] !== undefined ? current[key] : null;
    }, obj);
}

function updateLanguageButtons() {
    // Update dropdown options
    const langOptions = document.querySelectorAll('.language-option');
    langOptions.forEach(option => {
        option.classList.toggle('active', option.getAttribute('data-lang') === currentLanguage);
    });
    
    // Update current language display
    const currentLangSpan = document.querySelector('.current-lang');
    const activeOption = document.querySelector('.language-option.active');
    if (currentLangSpan && activeOption) {
        currentLangSpan.textContent = activeOption.getAttribute('data-name');
    }
}

// Language Dropdown Functions
function isMobileNavViewport() {
    return window.matchMedia('(max-width: 1024px)').matches;
}

function mountMobileLanguageSheet(languageMenu) {
    if (!languageMenu || languageMenu.classList.contains('language-menu--sheet')) return;

    languageMenu._returnParent = languageMenu.parentElement;
    document.body.appendChild(languageMenu);
    languageMenu.classList.add('language-menu--sheet');
    document.body.classList.add('language-sheet-open');
    languageMenu.setAttribute('role', 'dialog');
    languageMenu.setAttribute('aria-modal', 'true');
    languageMenu.setAttribute('aria-hidden', 'false');
}

function unmountMobileLanguageSheet(languageMenu) {
    if (!languageMenu) return;

    languageMenu.classList.remove('language-menu--sheet');
    document.body.classList.remove('language-sheet-open');
    languageMenu.removeAttribute('role');
    languageMenu.removeAttribute('aria-modal');
    languageMenu.setAttribute('aria-hidden', 'true');

    if (languageMenu._returnParent) {
        languageMenu._returnParent.appendChild(languageMenu);
        delete languageMenu._returnParent;
    }
}

function initializeLanguageDropdown() {
    const languageToggle = document.getElementById('languageToggle');
    const languageMenu = document.getElementById('languageMenu');
    const languageMenuClose = document.getElementById('languageMenuClose');
    const languageOptions = document.querySelectorAll('.language-option');
    
    if (!languageToggle || !languageMenu) return;
    
    // Toggle dropdown
    languageToggle.addEventListener('click', function(e) {
        e.stopPropagation();
        const isOpen = languageMenu.classList.contains('show');
        
        if (isOpen) {
            closeLanguageDropdown();
        } else {
            openLanguageDropdown();
        }
    });

    if (languageMenuClose) {
        languageMenuClose.addEventListener('click', function(e) {
            e.stopPropagation();
            closeLanguageDropdown();
        });
    }
    
    // Language selection
    languageOptions.forEach(option => {
        option.addEventListener('click', function() {
            const lang = this.getAttribute('data-lang');
            switchLanguage(lang);
            closeLanguageDropdown();
        });
    });
    
    // Close dropdown when clicking outside (desktop only)
    document.addEventListener('click', function() {
        if (!isMobileNavViewport()) {
            closeLanguageDropdown();
        }
    });
    
    // Prevent menu close when clicking inside
    languageMenu.addEventListener('click', function(e) {
        e.stopPropagation();
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && languageMenu.classList.contains('show')) {
            closeLanguageDropdown();
        }
    });

    window.addEventListener('resize', function() {
        if (!isMobileNavViewport() && languageMenu.classList.contains('language-menu--sheet')) {
            closeLanguageDropdown();
        }
    });
}

function openLanguageDropdown() {
    const languageToggle = document.getElementById('languageToggle');
    const languageMenu = document.getElementById('languageMenu');
    
    if (isMobileNavViewport()) {
        mountMobileLanguageSheet(languageMenu);
    }

    languageToggle.setAttribute('aria-expanded', 'true');
    languageMenu.setAttribute('aria-hidden', 'false');
    languageMenu.classList.add('show');
}

function closeLanguageDropdown() {
    const languageToggle = document.getElementById('languageToggle');
    const languageMenu = document.getElementById('languageMenu');
    
    languageToggle.setAttribute('aria-expanded', 'false');
    languageMenu.classList.remove('show');

    if (languageMenu && languageMenu.classList.contains('language-menu--sheet')) {
        // Allow exit animation before restoring DOM position
        window.setTimeout(function() {
            if (!languageMenu.classList.contains('show')) {
                unmountMobileLanguageSheet(languageMenu);
            }
        }, 220);
    } else if (languageMenu) {
        languageMenu.setAttribute('aria-hidden', 'true');
    }
}

// Mobile Menu
function initializeMobileMenu() {
    const toggle = document.querySelector('.mobile-menu-toggle');
    const wrapper = document.querySelector('.nav-menu-wrapper');
    const overlay = document.querySelector('.mobile-menu-overlay');
    
    function toggleMenu() {
        toggle.classList.toggle('active');
        wrapper.classList.toggle('active');
        overlay.classList.toggle('active');
        document.body.classList.toggle('mobile-menu-open');
    }
    
    function closeMenu() {
        toggle.classList.remove('active');
        wrapper.classList.remove('active');
        overlay.classList.remove('active');
        document.body.classList.remove('mobile-menu-open');
    }
    
    if (toggle) toggle.addEventListener('click', toggleMenu);
    if (overlay) overlay.addEventListener('click', closeMenu);
    
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', closeMenu);
    });

    document.querySelectorAll('.header-quote-btn').forEach(link => {
        link.addEventListener('click', closeMenu);
    });
}

// Scroll Effects
function initializeScrollEffects() {
    const header = document.querySelector('.header');
    const backToTop = document.querySelector('.back-to-top');
    
    window.addEventListener('scroll', function() {
        const scrollTop = window.pageYOffset;
        
        if (scrollTop > 100) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        
        if (scrollTop > 500) {
            backToTop.classList.add('visible');
        } else {
            backToTop.classList.remove('visible');
        }
    });
    
    if (backToTop) {
        backToTop.addEventListener('click', function() {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
}

// === 產品：首頁分類卡片 + 產品頁（products/）===
// 產品資料在 products-data.js（window.TOPP_OFFLINE_PRODUCTS），由 offline.js 攔截 /api/products 請求後提供
const CATALOG_CATEGORIES = [
    { id: 'desks', key: 'desks', fallback: 'Office Desks' },
    { id: 'side-tables', key: 'sideTables', fallback: 'Side Tables' },
    { id: 'carts', key: 'carts', fallback: 'Mobile Storage Carts' },
    { id: 'storage', key: 'storage', fallback: 'Storage Cabinets' },
    { id: 'education', key: 'education', fallback: 'School Furniture' },
    { id: 'whiteboards', key: 'whiteboards', fallback: 'Whiteboards' }
];
let catalogProducts = [];

function catalogText(key, fallback) {
    const value = getNestedValue(languages[currentLanguage] || {}, 'catalog.' + key)
        || getNestedValue(languages.en || {}, 'catalog.' + key);
    return typeof value === 'string' ? value : fallback;
}

function escapeCatalogHtml(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// 圖片路徑：首頁是 ./photo/...，產品頁（products/）是 ../photo/...
function resolveProductMediaUrl(path) {
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    const base = (window.toppVnConfig && window.toppVnConfig.assetBase) || '.';
    return path.startsWith('/') ? (base + path) : (base + '/' + path);
}

function productCover(product) {
    const photos = product.photos || [];
    const cover = photos.find(photo => photo.is_cover) || photos[0];
    return cover ? resolveProductMediaUrl(cover.url || cover.thumbnail_url) : '';
}

function productQuoteUrl(product) {
    const home = (window.toppVnConfig && window.toppVnConfig.homeUrl) || './';
    return home + '?product=' + encodeURIComponent(product.id) + '#quote-form';
}

// 載入商品資料
async function loadProducts() {
    if (!currentLanguage) currentLanguage = 'en';
    if (!document.getElementById('productCategoryCards') && !document.getElementById('ppContent')) return;
    try {
        const apiBase = (window.toppVnConfig && window.toppVnConfig.productsApi) || '/api/products.php';
        const response = await fetch(`${apiBase}?lang=${currentLanguage}&limit=500`);
        const data = await response.json();
        if (data.success && data.data) renderProducts(data.data);
    } catch (error) {
        console.error('載入商品失敗:', error);
    }
}

function renderProducts(products) {
    // 沒有照片的產品先不顯示（避免出現破圖）
    catalogProducts = products.filter(p => p.photos && p.photos.length > 0);
    renderCategoryCards();
    renderProductsPage();
}

// 首頁：分類卡片的數量與代表照片跟著產品資料更新
function renderCategoryCards() {
    const wrap = document.getElementById('productCategoryCards');
    if (!wrap) return;
    wrap.querySelectorAll('.category-card').forEach(card => {
        const id = card.getAttribute('data-category');
        const items = catalogProducts.filter(p => p.category === id);
        card.hidden = items.length === 0;
        const count = card.querySelector('.category-card-count');
        if (count) count.textContent = String(items.length);
        const img = card.querySelector('img');
        if (img && items[0]) {
            img.src = productCover(items[0]);
            img.alt = catalogText(CATALOG_CATEGORIES.find(c => c.id === id)?.key || id, id);
        }
    });
}

// ---------- 產品頁 ----------
let productsPageBound = false;
let productsCategory = 'all';

// 顏色圓點：可以點，點了照片會換成該顏色
function productColorPhotos(product, color) {
    const photos = product.photos || [];
    if (!color) return photos;
    const matched = photos.filter(p => !p.color || p.color === color);
    return matched.length ? matched : photos;
}

function productDefaultColor(product) {
    const colors = product.colors || [];
    if (!colors.length) return '';
    const cover = (product.photos || []).find(p => p.is_cover) || (product.photos || [])[0];
    return (cover && cover.color && colors.includes(cover.color)) ? cover.color : colors[0];
}

function productSwatches(product, activeColor) {
    const colors = product.colors || [];
    if (!colors.length) return '';
    const dots = colors.map(c => {
        const name = catalogText('colorNames.' + c, c);
        const active = c === activeColor;
        return `<button type="button" class="pp-swatch pp-swatch--${escapeCatalogHtml(c)}${active ? ' is-active' : ''}" data-color="${escapeCatalogHtml(c)}" title="${escapeCatalogHtml(name)}" aria-label="${escapeCatalogHtml(name)}" aria-pressed="${active ? 'true' : 'false'}"></button>`;
    }).join('');
    return `<div class="pp-swatches" role="group">${dots}</div>`;
}

function setSwatchActive(container, color) {
    container.querySelectorAll('.pp-swatch').forEach(btn => {
        const active = btn.getAttribute('data-color') === color;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
}

function createProductsPageCard(product) {
    const card = document.createElement('article');
    card.className = 'pp-card';
    card.id = 'p-' + product.id;
    card.setAttribute('data-product-id', product.id);
    card._color = productDefaultColor(product);
    const viewPhotos = catalogText('viewPhotos', 'View photos');
    const badge = product.is_new
        ? `<span class="catalog-badge">${escapeCatalogHtml(catalogText('newBadge', 'New Design'))}</span>` : '';
    const code = product.code ? `<span class="product-code">${escapeCatalogHtml(product.code)}</span>` : '';
    card.innerHTML = `
        <button type="button" class="pp-card-image" data-action="photos" aria-label="${escapeCatalogHtml(viewPhotos + ': ' + product.name)}">
            <img src="${escapeCatalogHtml(productCover(product))}" alt="${escapeCatalogHtml(product.name)}" loading="lazy" decoding="async" width="800" height="600">
            ${badge}
        </button>
        <div class="pp-card-body">
            <h3>${escapeCatalogHtml(product.name)}</h3>
            ${code}
            <p class="pp-card-desc">${escapeCatalogHtml(product.description)}</p>
            ${productSwatches(product, card._color)}
            <div class="pp-card-actions">
                <button type="button" class="pp-btn pp-btn--ghost" data-action="photos">${escapeCatalogHtml(viewPhotos)}</button>
                <a class="pp-btn pp-btn--primary" href="${escapeCatalogHtml(productQuoteUrl(product))}">${escapeCatalogHtml(catalogText('requestQuote', 'Request a quote'))}</a>
            </div>
        </div>
    `;
    card.querySelectorAll('[data-action="photos"]').forEach(btn => {
        btn.addEventListener('click', () => showProductModal(product, card._color));
    });
    card.querySelectorAll('.pp-swatch').forEach(btn => {
        btn.addEventListener('click', () => {
            const color = btn.getAttribute('data-color');
            card._color = color;
            const photo = productColorPhotos(product, color)[0];
            const img = card.querySelector('.pp-card-image img');
            if (img && photo) img.src = resolveProductMediaUrl(photo.url);
            setSwatchActive(card, color);
        });
    });
    const colorNames = (product.colors || []).map(c => catalogText('colorNames.' + c, c));
    card._searchText = [product.name, product.code, product.description].concat(product.features || [], colorNames)
        .join(' ').toLowerCase();
    return card;
}

function renderProductsPage() {
    const content = document.getElementById('ppContent');
    if (!content) return;
    content.querySelectorAll('.pp-section').forEach(section => {
        const id = section.getAttribute('data-category');
        const items = catalogProducts.filter(p => p.category === id);
        const grid = section.querySelector('.pp-grid');
        grid.innerHTML = '';
        items.forEach(p => grid.appendChild(createProductsPageCard(p)));
    });
    document.querySelectorAll('.pp-side-link').forEach(link => {
        const id = link.getAttribute('data-category');
        const n = id === 'all' ? catalogProducts.length : catalogProducts.filter(p => p.category === id).length;
        const count = link.querySelector('.pp-side-count');
        if (count) count.textContent = String(n);
    });
    bindProductsPage();
    applyProductsFilter();
}

function setProductsCategory(category, scroll) {
    const valid = category === 'all' || !!document.querySelector(`.pp-section[data-category="${category}"]`);
    productsCategory = valid ? category : 'all';
    try { history.replaceState(null, '', location.pathname + location.search + '#' + productsCategory); } catch (e) {}
    applyProductsFilter();
    if (scroll) {
        const target = document.getElementById('ppContent');
        if (target && target.getBoundingClientRect().top < 80) {
            const top = target.getBoundingClientRect().top + window.scrollY - 100;
            window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
    }
}

function bindProductsPage() {
    if (productsPageBound) return;
    productsPageBound = true;
    const search = document.getElementById('ppSearch');
    if (search) search.addEventListener('input', applyProductsFilter);
    document.querySelectorAll('.pp-side-link').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            setProductsCategory(link.getAttribute('data-category'), true);
        });
    });
    // 從首頁分類卡片進來（products/#desks）時，直接顯示該分類
    const hash = decodeURIComponent((location.hash || '').replace('#', ''));
    if (hash && document.querySelector(`.pp-section[data-category="${hash}"]`)) {
        productsCategory = hash;
    } else if (/^p-\d+$/.test(hash)) {
        setTimeout(() => {
            const card = document.getElementById(hash);
            if (card) card.scrollIntoView({ block: 'center' });
        }, 300);
    }
}

function applyProductsFilter() {
    const search = document.getElementById('ppSearch');
    const category = productsCategory;
    const query = search ? search.value.trim().toLowerCase() : '';
    let visible = 0;
    document.querySelectorAll('.pp-section').forEach(section => {
        const inCategory = category === 'all' || section.getAttribute('data-category') === category;
        let sectionVisible = 0;
        section.querySelectorAll('.pp-card').forEach(card => {
            const text = card._searchText || card.textContent.toLowerCase();
            const show = inCategory && (!query || text.includes(query));
            card.hidden = !show;
            if (show) sectionVisible++;
        });
        section.hidden = sectionVisible === 0;
        visible += sectionVisible;
    });
    const status = document.getElementById('ppStatus');
    if (status) status.textContent = catalogText('count', '{n} products').replace('{n}', String(visible));
    const empty = document.getElementById('ppEmpty');
    if (empty) empty.hidden = visible > 0;
    document.querySelectorAll('.pp-side-link').forEach(link => {
        const active = link.getAttribute('data-category') === category;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
        // 手機版分類是橫向捲動的按鈕，把選中的那顆捲到看得到的位置
        const nav = link.closest('.pp-side-nav');
        if (active && nav && nav.scrollWidth > nav.clientWidth) {
            nav.scrollLeft = Math.max(0, link.offsetLeft - 16);
        }
    });
}

// 首頁：從產品頁按「詢價」過來（?product=ID），自動在詢價表單填上產品名稱
function prefillQuoteFromProduct() {
    const id = new URLSearchParams(location.search).get('product');
    const textarea = document.getElementById('quote-message');
    if (!id || !textarea || textarea.value.trim()) return;
    const all = window.TOPP_OFFLINE_PRODUCTS || {};
    const bucket = all[currentLanguage] || all.en;
    const product = bucket && bucket.data && bucket.data.find(p => String(p.id) === String(id));
    if (!product) return;
    textarea.value = catalogText('quotePrefix', "I'm interested in: ") + product.name + '\n';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
}

// 查看商品詳情
async function viewProductDetails(productId) {
    console.log('查看商品詳情:', productId);
    
    try {
        // 從API獲取商品詳情
        const apiBase = (window.toppVnConfig && window.toppVnConfig.productsApi) || '/api/products.php';
        const response = await fetch(`${apiBase}?lang=${currentLanguage}&limit=500`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const product = data.data.find(p => p.id === productId);
            if (product) {
                showProductModal(product);
            } else {
                console.error('找不到商品:', productId);
            }
        } else {
            console.error('無法載入商品資料');
        }
    } catch (error) {
        console.error('載入商品詳情失敗:', error);
    }
}

// 顯示商品詳情模態框
function showProductModal(product, color) {
    const modal = document.getElementById('productModal');
    if (!modal) return;
    const activeColor = (color && (product.colors || []).includes(color)) ? color : productDefaultColor(product);
    const modalPhotos = productColorPhotos(product, activeColor);

    // 顏色圓點（產品頁）：點了照片換成該顏色
    const colorsElement = modal.querySelector('[data-product-colors]');
    if (colorsElement) {
        colorsElement.innerHTML = productSwatches(product, activeColor);
        colorsElement.hidden = !(product.colors && product.colors.length);
        colorsElement.querySelectorAll('.pp-swatch').forEach(btn => {
            btn.addEventListener('click', () => showProductModal(product, btn.getAttribute('data-color')));
        });
    }
    
    // 設置商品標題
    const title = modal.querySelector('[data-product-title]');
    if (title) title.textContent = product.name || '';
    
    // 設置商品編號
    const codeElement = modal.querySelector('[data-product-code]');
    if (codeElement) {
        codeElement.textContent = product.code || '';
        codeElement.hidden = !product.code;
    }
    
    // 設置商品描述
    const descElement = modal.querySelector('[data-product-desc]');
    if (descElement) descElement.textContent = product.description || '';
    
    // 設置特色標語
    const featuresElement = modal.querySelector('[data-product-features]');
    if (featuresElement) {
        featuresElement.innerHTML = '';
        const featureList = (product.features || []).slice();
        if (product.is_new) featureList.unshift(catalogText('newBadge', 'New Design'));
        if (featureList.length > 0) {
            featureList.forEach(feature => {
                const span = document.createElement('span');
                span.className = 'feature-tag';
                span.textContent = feature;
                featuresElement.appendChild(span);
            });
        }
    }
    
    // 設置商品照片：桌面用 grid、手機用 Swiper（圓點分頁、無限循環）
    const photosElement = modal.querySelector('[data-product-photos]');
    if (photosElement && modalPhotos.length > 0) {
        if (window._productModalSwiper) {
            window._productModalSwiper.destroy(true, true);
            window._productModalSwiper = null;
        }
        photosElement.innerHTML = '';
        const swiperEl = document.createElement('div');
        swiperEl.className = 'swiper product-modal-swiper';
        const wrapper = document.createElement('div');
        wrapper.className = 'swiper-wrapper';
        modalPhotos.forEach((photo, index) => {
            const slide = document.createElement('div');
            slide.className = 'swiper-slide';
            const item = document.createElement('div');
            item.className = 'gallery-item';
            const img = document.createElement('img');
            img.src = resolveProductMediaUrl(photo.url);
            img.alt = (product.name || '') + ' - ' + (index + 1);
            img.loading = 'lazy';
            const overlay = document.createElement('div');
            overlay.className = 'gallery-overlay';
            overlay.innerHTML = '<i class="fas fa-search-plus"></i>';
            item.appendChild(img);
            item.appendChild(overlay);
            item.addEventListener('click', function() {
                if (typeof window.openGalleryLightbox === 'function') {
                    window.openGalleryLightbox(img.src, img.alt);
                } else {
                    window.open(photo.url, '_blank');
                }
            });
            slide.appendChild(item);
            wrapper.appendChild(slide);
        });
        const pagination = document.createElement('div');
        pagination.className = 'swiper-pagination product-modal-pagination';
        swiperEl.appendChild(wrapper);
        swiperEl.appendChild(pagination);
        photosElement.appendChild(swiperEl);

        window._productModalSwiper = new Swiper('.product-modal-swiper', {
            slidesPerView: 1,
            spaceBetween: 0,
            loop: true,
            pagination: {
                el: '.product-modal-pagination',
                clickable: true,
            },
            breakpoints: {
                641: {
                    slidesPerView: 4,
                    spaceBetween: 16,
                    loop: false,
                    grid: { rows: 2, fill: 'row' },
                    pagination: false,
                },
            },
        });
    }
    
    // 設置商品規格
    const specsElement = modal.querySelector('[data-product-specs]');
    if (specsElement) {
        specsElement.innerHTML = '';
        const specs = product.specifications || {};
        
        // 創建規格項目
        const specItems = [
            { label: languages[currentLanguage]?.products?.details?.width || '寬度', value: specs.width_cm, unit: 'cm' },
            { label: languages[currentLanguage]?.products?.details?.depth || '深度', value: specs.depth_cm, unit: 'cm' },
            { label: languages[currentLanguage]?.products?.details?.height || '高度', value: specs.height_cm, unit: 'cm' },
            { label: languages[currentLanguage]?.products?.details?.weight || '重量', value: specs.weight_kg, unit: 'kg' }
        ];
        
        let hasSpecs = false;
        specItems.forEach(spec => {
            if (spec.value && spec.value > 0) {
                hasSpecs = true;
                const specDiv = document.createElement('div');
                specDiv.style.cssText = 'background:white;padding:12px;border-radius:6px;border:1px solid #e9ecef;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,0.1)';
                
                const label = document.createElement('div');
                label.textContent = spec.label;
                label.style.cssText = 'font-size:12px;color:#666;margin-bottom:4px;font-weight:500';
                
                const value = document.createElement('div');
                value.textContent = `${spec.value}${spec.unit}`;
                value.style.cssText = 'font-size:18px;font-weight:600;color:#333';
                
                specDiv.appendChild(label);
                specDiv.appendChild(value);
                specsElement.appendChild(specDiv);
            }
        });
        
        if (!hasSpecs) {
            const noSpecsDiv = document.createElement('div');
            noSpecsDiv.style.cssText = 'grid-column:1/-1;text-align:center;padding:20px;color:#999;font-style:italic';
            noSpecsDiv.textContent = catalogText('specsOnRequest', 'Sizes, materials and colors can be customized. Contact us for specifications and a quotation.');
            specsElement.appendChild(noSpecsDiv);
        }
    }
    
    const quoteLink = modal.querySelector('[data-product-quote]');
    if (quoteLink) quoteLink.href = productQuoteUrl(product);

    // 顯示模態框
    openModal('productModal');
}

// 語言切換時重新載入商品
function onLanguageChanged() {
    console.log('語言已切換為:', currentLanguage);
    loadProducts();
}

// Sliders
function initializeSliders() {
    // Initialize Craft Swipers
    if (document.querySelector('.craft-swiper')) {
        new Swiper('.craft-swiper', {
            slidesPerView: 1,
            spaceBetween: 20,
            loop: true,
            pagination: {
                el: '.swiper-pagination',
                clickable: true,
            },
            navigation: {
                nextEl: '.swiper-button-next',
                prevEl: '.swiper-button-prev',
            },
            autoplay: {
                delay: 10000,
                disableOnInteraction: false,
            },
        });
    }
}

// Gallery & Lightbox
function initializeGallery() {
    // Tabs
    const tabs = document.querySelectorAll('.gallery-tab');
    const items = document.querySelectorAll('.gallery-item');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            const filter = this.getAttribute('data-filter');
            items.forEach(item => {
                if (filter === 'all' || item.classList.contains(filter)) {
                    item.classList.remove('is-hidden');
                    item.style.animation = 'none';
                    item.offsetHeight;
                    item.style.animation = 'fadeInGrid 0.5s forwards';
                } else {
                    item.classList.add('is-hidden');
                }
            });
            if (typeof AOS !== 'undefined') setTimeout(() => AOS.refresh(), 100);
        });
    });

    // ── Lightbox with pinch-to-zoom ──
    const lightbox = document.getElementById('galleryLightbox');
    if (!lightbox) return;
    const lightboxImg = lightbox.querySelector('.lightbox-image');
    const lightboxClose = lightbox.querySelector('.lightbox-close');

    // Scroll-lock helpers (no page jump)
    function lockScroll() {
        document.documentElement.classList.add('lightbox-scroll-lock');
        document.body.classList.add('lightbox-scroll-lock');
    }
    function unlockScroll() {
        document.documentElement.classList.remove('lightbox-scroll-lock');
        document.body.classList.remove('lightbox-scroll-lock');
    }

    // ── Pinch / drag state ──
    let scale = 1, posX = 0, posY = 0;
    let startDist = 0, startScale = 1;
    let startX = 0, startY = 0, startPosX = 0, startPosY = 0;
    let isDragging = false;
    let lastTouchEnd = 0;

    function resetTransform() {
        scale = 1; posX = 0; posY = 0;
        lightboxImg.style.transform = '';
        lightboxImg.style.transition = '';
    }
    function applyTransform(animate) {
        if (animate) lightboxImg.style.transition = 'transform 0.25s ease';
        else lightboxImg.style.transition = 'none';
        lightboxImg.style.transform = 'translate(' + posX + 'px,' + posY + 'px) scale(' + scale + ')';
    }

    // Distance between two touch points
    function getTouchDist(t) {
        const dx = t[0].clientX - t[1].clientX;
        const dy = t[0].clientY - t[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    // -- Touch handlers on the image --
    lightboxImg.addEventListener('touchstart', function(e) {
        if (e.touches.length === 2) {
            // Pinch start
            e.preventDefault();
            startDist = getTouchDist(e.touches);
            startScale = scale;
        } else if (e.touches.length === 1 && scale > 1) {
            // Drag start (only when zoomed in)
            isDragging = true;
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            startPosX = posX;
            startPosY = posY;
            lightboxImg.style.transition = 'none';
        }
    }, { passive: false });

    lightboxImg.addEventListener('touchmove', function(e) {
        if (e.touches.length === 2) {
            // Pinch move
            e.preventDefault();
            const dist = getTouchDist(e.touches);
            scale = Math.min(5, Math.max(1, startScale * (dist / startDist)));
            if (scale <= 1) { posX = 0; posY = 0; }
            applyTransform(false);
        } else if (e.touches.length === 1 && isDragging && scale > 1) {
            // Drag move
            e.preventDefault();
            posX = startPosX + (e.touches[0].clientX - startX);
            posY = startPosY + (e.touches[0].clientY - startY);
            applyTransform(false);
        }
    }, { passive: false });

    lightboxImg.addEventListener('touchend', function(e) {
        isDragging = false;
        if (scale <= 1.05) {
            scale = 1; posX = 0; posY = 0;
            applyTransform(true);
        }
        // Double-tap to toggle zoom
        const now = Date.now();
        if (now - lastTouchEnd < 300 && e.changedTouches.length === 1) {
            e.preventDefault();
            if (scale > 1) {
                scale = 1; posX = 0; posY = 0;
            } else {
                scale = 2.5;
            }
            applyTransform(true);
        }
        lastTouchEnd = now;
    }, { passive: false });

    // Prevent overlay from scrolling on touch devices
    lightbox.addEventListener('touchmove', function(e) {
        // Only allow default if image is zoomed and touch is on the image
        if (scale <= 1) e.preventDefault();
    }, { passive: false });

    // -- Desktop wheel zoom --
    lightboxImg.addEventListener('wheel', function(e) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        scale = Math.min(5, Math.max(1, scale * delta));
        if (scale <= 1) { posX = 0; posY = 0; }
        applyTransform(false);
    }, { passive: false });

    // ── Navigation state ──
    const prevBtn = lightbox.querySelector('.lightbox-prev');
    const nextBtn = lightbox.querySelector('.lightbox-next');
    const counterEl = lightbox.querySelector('.lightbox-counter');
    let galleryImages = [];   // [{src, alt}] for current context
    let currentIndex = 0;
    let navSource = '';       // 'gallery' or 'craft'

    function getVisibleGalleryImages() {
        const imgs = [];
        items.forEach(item => {
            if (!item.classList.contains('is-hidden')) {
                const img = item.querySelector('img');
                if (img) imgs.push({ src: img.src, alt: img.alt || '' });
            }
        });
        return imgs;
    }

    function getCraftImages() {
        const imgs = [];
        document.querySelectorAll('.craft-swiper .swiper-slide img').forEach(img => {
            imgs.push({ src: img.src, alt: img.alt || '' });
        });
        return imgs;
    }

    function updateCounter() {
        if (counterEl && galleryImages.length > 1) {
            counterEl.textContent = (currentIndex + 1) + ' / ' + galleryImages.length;
            counterEl.style.display = '';
        } else if (counterEl) {
            counterEl.style.display = 'none';
        }
    }

    function showNav(show) {
        const display = show && galleryImages.length > 1 ? '' : 'none';
        if (prevBtn) prevBtn.style.display = display;
        if (nextBtn) nextBtn.style.display = display;
    }

    function showImage(index) {
        if (!galleryImages.length) return;
        currentIndex = ((index % galleryImages.length) + galleryImages.length) % galleryImages.length;
        resetTransform();
        lightboxImg.style.opacity = '0';
        lightboxImg.style.transition = 'opacity 0.2s ease';
        setTimeout(() => {
            lightboxImg.src = galleryImages[currentIndex].src;
            lightboxImg.alt = galleryImages[currentIndex].alt;
            lightboxImg.style.opacity = '1';
        }, 150);
        updateCounter();
    }

    function navigatePrev() { if (galleryImages.length > 1) showImage(currentIndex - 1); }
    function navigateNext() { if (galleryImages.length > 1) showImage(currentIndex + 1); }

    // ── Open lightbox ──
    function openLightbox(src, alt) {
        resetTransform();
        lightboxImg.src = src;
        lightboxImg.alt = alt || '';
        lightboxImg.style.opacity = '1';
        lightboxImg.style.transition = '';
        lightbox.classList.add('active');
        lockScroll();
        updateCounter();
        showNav(true);
    }
    window.openGalleryLightbox = openLightbox;

    // ── Close lightbox ──
    function closeLightbox() {
        lightbox.classList.remove('active');
        unlockScroll();
        resetTransform();
        galleryImages = [];
        navSource = '';
        showNav(false);
        setTimeout(() => { lightboxImg.src = ''; }, 300);
    }

    // Open on gallery item click
    items.forEach(item => {
        item.addEventListener('click', function() {
            const img = this.querySelector('img');
            if (!img) return;
            galleryImages = getVisibleGalleryImages();
            navSource = 'gallery';
            currentIndex = galleryImages.findIndex(g => g.src === img.src);
            if (currentIndex < 0) currentIndex = 0;
            openLightbox(img.src, img.alt);
        });
    });

    // Also open on craft card image click
    document.querySelectorAll('.craft-swiper .swiper-slide img').forEach(img => {
        img.style.cursor = 'zoom-in';
        img.addEventListener('click', function(e) {
            e.stopPropagation();
            galleryImages = getCraftImages();
            navSource = 'craft';
            currentIndex = galleryImages.findIndex(g => g.src === this.src);
            if (currentIndex < 0) currentIndex = 0;
            openLightbox(this.src, this.alt);
        });
    });

    // ── Arrow button clicks ──
    if (prevBtn) prevBtn.addEventListener('click', function(e) { e.stopPropagation(); navigatePrev(); });
    if (nextBtn) nextBtn.addEventListener('click', function(e) { e.stopPropagation(); navigateNext(); });

    // ── Keyboard navigation ──
    document.addEventListener('keydown', function(e) {
        if (!lightbox.classList.contains('active')) return;
        if (e.key === 'Escape') { closeLightbox(); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); navigatePrev(); }
        if (e.key === 'ArrowRight') { e.preventDefault(); navigateNext(); }
    });

    // ── Swipe navigation (single finger, not zoomed) ──
    let swipeStartX = 0, swipeStartY = 0, isSwiping = false;
    lightbox.addEventListener('touchstart', function(e) {
        if (e.touches.length === 1 && scale <= 1) {
            swipeStartX = e.touches[0].clientX;
            swipeStartY = e.touches[0].clientY;
            isSwiping = true;
        } else {
            isSwiping = false;
        }
    }, { passive: true });
    lightbox.addEventListener('touchend', function(e) {
        if (!isSwiping || scale > 1 || !e.changedTouches.length) return;
        isSwiping = false;
        const dx = e.changedTouches[0].clientX - swipeStartX;
        const dy = e.changedTouches[0].clientY - swipeStartY;
        // Must be mostly horizontal and at least 50px
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            if (dx < 0) navigateNext();
            else navigatePrev();
        }
    }, { passive: true });

    // Close triggers
    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', function(e) {
        if (e.target === lightbox || e.target.classList.contains('lightbox-content')) {
            closeLightbox();
        }
    });
}

// Contact Form — Web3Forms (same service as the GB and Huan Mao sites)
// The access key decides which mailbox receives inquiries. Create it at
// https://web3forms.com with the receiving email address, then paste it here.
const WEB3FORMS_ACCESS_KEY = 'b0b7a1f5-94f2-46a0-8919-2a7f7d136153';
const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clearQuoteOutcomeMessages() {
    const successEl = document.querySelector('#quote-form [data-fs-success]');
    if (successEl) {
        successEl.textContent = '';
        successEl.removeAttribute('data-fs-active');
    }
    const failEl = document.querySelector('#quote-form .quote-form-error[data-fs-error]');
    if (failEl) {
        failEl.textContent = '';
        failEl.removeAttribute('data-fs-active');
    }
}

function getQuoteFormErrors() {
    return languages[currentLanguage]?.contact?.formErrors || {};
}

function clearQuoteFormValidation(form) {
    form.querySelectorAll('[data-fs-error]').forEach((el) => {
        if (el.hasAttribute('data-fs-error') && el.getAttribute('data-fs-error')) {
            el.textContent = '';
            el.removeAttribute('data-fs-active');
        }
    });
    form.querySelectorAll('[data-fs-field]').forEach((field) => {
        field.removeAttribute('aria-invalid');
    });
    const formError = form.closest('.contact-form-wrapper')?.querySelector('.quote-form-error[data-fs-error]');
    if (formError) {
        formError.textContent = '';
        formError.removeAttribute('data-fs-active');
    }
}

function setQuoteFieldError(form, name, message) {
    const field = form.querySelector(`[name="${name}"]`);
    const errorEl = form.querySelector(`[data-fs-error="${name}"]`);
    if (field) {
        field.setAttribute('aria-invalid', 'true');
    }
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.setAttribute('data-fs-active', '');
    }
}

function trimQuoteFormValues(form) {
    form.querySelectorAll('input, textarea').forEach((field) => {
        if (field.type === 'hidden' || field.type === 'submit') return;
        field.value = field.value.trim();
    });
}

function syncQuoteFormMetaFields(form) {
    const emailField = form.querySelector('[name="email"]');
    const replytoField = form.querySelector('[name="replyto"]');
    const tsField = form.querySelector('[name="form_ts"]');
    if (replytoField && emailField) {
        replytoField.value = emailField.value.trim();
    }
    if (tsField) {
        tsField.value = String(Date.now());
    }
}

function validateQuoteForm(form) {
    const errors = getQuoteFormErrors();
    clearQuoteFormValidation(form);
    trimQuoteFormValues(form);

    let valid = true;
    const requiredFields = ['name', 'email', 'message'];

    requiredFields.forEach((name) => {
        const field = form.querySelector(`[name="${name}"]`);
        const value = field ? field.value : '';
        if (!value) {
            setQuoteFieldError(form, name, errors.required || 'This field is required.');
            valid = false;
        } else if (/\s/.test(value) === false && value.length === 0) {
            setQuoteFieldError(form, name, errors.whitespace || 'Invalid value.');
            valid = false;
        }
    });

    const emailField = form.querySelector('[name="email"]');
    const emailValue = emailField ? emailField.value : '';
    if (emailValue && !EMAIL_PATTERN.test(emailValue)) {
        setQuoteFieldError(form, 'email', errors.invalidEmail || 'Please enter a valid email address.');
        valid = false;
    }

    return valid;
}

function showQuoteFormSuccess(message, options) {
    const notify = !options || options.notify !== false;
    const successEl = document.querySelector('#quote-form [data-fs-success]');
    if (successEl) {
        successEl.textContent = message;
        successEl.setAttribute('data-fs-active', '');
    }
    if (notify && typeof showNotification === 'function') {
        showNotification(message, 'success');
    }
}

function showQuoteFormFailure(message, options) {
    const notify = !options || options.notify !== false;
    const errorEl = document.querySelector('#quote-form .quote-form-error[data-fs-error]');
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.setAttribute('data-fs-active', '');
    }
    if (notify && typeof showNotification === 'function') {
        showNotification(message, 'info');
    }
}

function getQuoteFailedMessage() {
    const dict = languages[currentLanguage]?.notifications;
    return dict?.failed || 'Submission failed. Please try again later or contact us via email.';
}

function setQuoteSubmitting(form, busy) {
    const btn = form.querySelector('[data-fs-submit-btn]');
    if (btn) {
        btn.disabled = busy;
        btn.classList.toggle('is-loading', busy);
    }
}

function initializeContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    form.querySelectorAll('[data-fs-field]').forEach((field) => {
        field.addEventListener('input', function() {
            const name = field.getAttribute('name');
            const errorEl = form.querySelector(`[data-fs-error="${name}"]`);
            if (errorEl) {
                errorEl.textContent = '';
                errorEl.removeAttribute('data-fs-active');
            }
            field.removeAttribute('aria-invalid');
        });
    });

    form.addEventListener('submit', function(e) {
        e.preventDefault();
        clearQuoteOutcomeMessages();

        // Honeypot: real visitors never see or tick this box.
        const botcheck = form.querySelector('[name="botcheck"]');
        if (botcheck && botcheck.checked) return;

        if (!validateQuoteForm(form)) return;

        trimQuoteFormValues(form);
        syncQuoteFormMetaFields(form);

        if (!WEB3FORMS_ACCESS_KEY || WEB3FORMS_ACCESS_KEY.indexOf('PASTE_') === 0) {
            const message = getQuoteFailedMessage();
            showQuoteFormFailure(message, { notify: false });
            showNotification(message, 'info');
            return;
        }

        const data = new FormData(form);
        data.delete('botcheck');
        data.set('access_key', WEB3FORMS_ACCESS_KEY);
        data.set('page_language', currentLanguage);

        setQuoteSubmitting(form, true);
        fetch(WEB3FORMS_ENDPOINT, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: data,
        })
            .then((res) => res.json())
            .then((json) => {
                if (!json || !json.success) throw new Error((json && json.message) || 'failed');
                const dict = languages[currentLanguage]?.notifications;
                const message = dict?.success || 'Your message has been sent. We will get back to you soon.';
                showQuoteFormSuccess(message, { notify: false });
                showNotification(message, 'success');
                form.reset();
                clearQuoteFormValidation(form);
            })
            .catch(() => {
                const message = getQuoteFailedMessage();
                showQuoteFormFailure(message, { notify: false });
                showNotification(message, 'info');
            })
            .finally(() => setQuoteSubmitting(form, false));
    });
}

// Event Listeners
function setupEventListeners() {
    // Language buttons
    document.querySelectorAll('.lang-btn').forEach(button => {
        button.addEventListener('click', function() {
            const lang = this.getAttribute('data-lang');
            if (lang !== currentLanguage) switchLanguage(lang);
        });
    });
    
    // Smooth scrolling
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                const headerHeight = document.querySelector('.header').offsetHeight;
                window.scrollTo({
                    top: target.offsetTop - headerHeight - 20,
                    behavior: 'smooth'
                });
            }
        });
    });
    
    // Counter animation
    const counters = document.querySelectorAll('.stat-number[data-number]');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });
    
    counters.forEach(counter => observer.observe(counter));
}

function animateCounter(counter) {
    const target = parseInt(counter.getAttribute('data-number'));
    const duration = 2000;
    const increment = target / (duration / 16);
    let current = 0;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            counter.textContent = formatNumber(target);
            clearInterval(timer);
        } else {
            counter.textContent = formatNumber(Math.floor(current));
        }
    }, 16);
}

function formatNumber(num) {
    return num >= 1000 ? (num / 1000).toFixed(0) + ',000' : num.toString();
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.innerHTML = `
        <div style="position: fixed; top: 20px; right: 20px; background: ${type === 'success' ? '#10b981' : '#3b82f6'}; 
                    color: white; padding: 16px 20px; border-radius: 12px; z-index: 10000; 
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); transform: translateX(100%); 
                    transition: transform 0.3s ease; max-width: 400px;">
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'}"></i>
            <span style="margin-left: 8px;">${message}</span>
        </div>
    `;
    
    document.body.appendChild(notification);
    const notificationEl = notification.firstElementChild;
    
    setTimeout(() => notificationEl.style.transform = 'translateX(0)', 100);
    setTimeout(() => {
        notificationEl.style.transform = 'translateX(100%)';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Enhanced AOS initialization with aggressive animation triggering
document.addEventListener('DOMContentLoaded', function() {
    if (typeof AOS !== 'undefined') {
        AOS.init({
            duration: 800,
            easing: 'ease-out-cubic',
            once: false, // Allow animations to retrigger
            offset: 20,  // Very low offset for immediate triggering
            disable: false,
            startEvent: 'DOMContentLoaded',
            initClassName: 'aos-init',
            animatedClassName: 'aos-animate',
            useClassNames: false,
            disableMutationObserver: false,
            debounceDelay: 30,  // Faster response
            throttleDelay: 50   // More frequent updates
        });
        
        // Aggressive animation triggering for fast scrolling
        let scrollTimeout;
        let isScrolling = false;
        
        // Enhanced scroll handler
        function handleScroll() {
            if (!isScrolling) {
                isScrolling = true;
                // Immediate check for visible elements
                checkAndTriggerAnimations();
                
                // Throttled AOS refresh
                if (scrollTimeout) clearTimeout(scrollTimeout);
                scrollTimeout = setTimeout(() => {
                    AOS.refresh();
                    isScrolling = false;
                }, 50);
            }
        }
        
        // Manual animation trigger for elements in viewport
        function checkAndTriggerAnimations() {
            const elements = document.querySelectorAll('[data-aos]:not(.aos-animate)');
            elements.forEach(element => {
                const rect = element.getBoundingClientRect();
                const isVisible = rect.top < window.innerHeight * 0.9 && rect.bottom > 0;
                
                if (isVisible) {
                    element.classList.add('aos-animate');
                }
            });
        }
        
        // Enhanced scroll event listener
        window.addEventListener('scroll', handleScroll, { passive: true });
        
        // Force initial check after load
        window.addEventListener('load', function() {
            setTimeout(() => {
                checkAndTriggerAnimations();
                AOS.refresh();
            }, 300);
        });
        
        // Resize handler
        window.addEventListener('resize', function() {
            setTimeout(() => {
                checkAndTriggerAnimations();
                AOS.refresh();
            }, 100);
        });
        
        // Initial animation check
        setTimeout(() => {
            checkAndTriggerAnimations();
        }, 500);
    }
});

// Global API
window.TopPerformance = {
    switchLanguage: switchLanguage,
    getCurrentLanguage: () => currentLanguage,
    getSupportedLanguages: () => Object.keys(languages || {}),
    showNotification: showNotification
};

// Enhanced Animation System for All Sections
function createAdvancedAnimationTriggers() {
    // Get all sections with AOS elements
    const sections = document.querySelectorAll('section[id]');
    
    sections.forEach(section => {
        const sectionElements = section.querySelectorAll('[data-aos]');
        if (sectionElements.length === 0) return;
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    // Immediate animation trigger
                    sectionElements.forEach(el => {
                        if (!el.classList.contains('aos-animate')) {
                            el.classList.add('aos-animate');
                        }
                    });
                    
                    // Force AOS refresh for this section
                    if (typeof AOS !== 'undefined') {
                        AOS.refresh();
                    }
                }
            });
        }, {
            threshold: 0.05, // Very low threshold for early triggering
            rootMargin: '100px 0px -50px 0px' // Start animation well before element is fully visible
        });
        
        observer.observe(section);
    });
}

// Enhanced scroll-based animation triggering
function initScrollBasedAnimations() {
    let scrollTimer = null;
    
    function triggerVisibleAnimations() {
        const elements = document.querySelectorAll('[data-aos]:not(.aos-animate)');
        const windowHeight = window.innerHeight;
        
        elements.forEach(element => {
            const rect = element.getBoundingClientRect();
            // Very generous triggering area
            const isVisible = rect.top < windowHeight * 0.95 && rect.bottom > -50;
            
            if (isVisible) {
                element.classList.add('aos-animate');
            }
        });
    }
    
    // Immediate trigger on scroll
    window.addEventListener('scroll', function() {
        triggerVisibleAnimations();
        
        // Also trigger AOS refresh with debounce
        if (scrollTimer) clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
            if (typeof AOS !== 'undefined') {
                AOS.refresh();
            }
        }, 100);
    }, { passive: true });
    
    // Initial trigger
    setTimeout(triggerVisibleAnimations, 300);
}

// Language-aware height recalculation
function recalculateAnimationPositions() {
    // 強制重新計算所有 AOS 元素位置
    if (typeof AOS !== 'undefined') {
        AOS.refresh();
    }
    
    // 重新設置所有動畫狀態
    document.querySelectorAll('[data-aos]').forEach(element => {
        element.classList.remove('aos-animate');
    });
    
    // 等待一個渲染幀後重新觸發可見動畫
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            triggerVisibleAnimations();
            if (typeof AOS !== 'undefined') {
                AOS.refresh();
            }
        });
    });
}

// 手動觸發所有可見動畫的改進版本
function triggerVisibleAnimations() {
    const elements = document.querySelectorAll('[data-aos]:not(.aos-animate)');
    const windowHeight = window.innerHeight;
    const scrollTop = window.pageYOffset;
    
    elements.forEach(element => {
        const rect = element.getBoundingClientRect();
        const elementTop = rect.top + scrollTop;
        
        // 非常寬鬆的觸發條件
        const isVisible = (
            elementTop < scrollTop + windowHeight * 1.1 && 
            elementTop + rect.height > scrollTop - 100
        );
        
        if (isVisible) {
            element.classList.add('aos-animate');
        }
    });
}

// 語言變化觀察器
function observeLanguageChanges() {
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.type === 'attributes' && mutation.attributeName === 'lang') {
                // 語言屬性變化時重新計算
                setTimeout(() => {
                    recalculateAnimationPositions();
                }, 200);
            }
        });
    });
    
    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['lang']
    });
}

// Initialize all advanced animation systems
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        createAdvancedAnimationTriggers();
        initScrollBasedAnimations();
        observeLanguageChanges(); // 啟動語言變化觀察
    }, 800);
});


// Ultimate animation insurance - aggressive triggering
function ultimateAnimationInsurance() {
    // Super aggressive animation triggering for fast scrollers
    let lastScrollTop = 0;
    let scrollDirection = 'down';
    
    function detectScrollDirection() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        scrollDirection = scrollTop > lastScrollTop ? 'down' : 'up';
        lastScrollTop = scrollTop;
    }
    
    function forceAllVisibleAnimations() {
        const elements = document.querySelectorAll('[data-aos]');
        const windowHeight = window.innerHeight;
        const scrollTop = window.pageYOffset;
        
        elements.forEach(element => {
            const rect = element.getBoundingClientRect();
            const elementTop = rect.top + scrollTop;
            const elementBottom = elementTop + rect.height;
            
            // Check if element is anywhere near the viewport
            const isNearViewport = (
                elementTop < scrollTop + windowHeight * 1.2 && 
                elementBottom > scrollTop - 200
            );
            
            if (isNearViewport && !element.classList.contains('aos-animate')) {
                element.classList.add('aos-animate');
                
                // Force immediate style application
                element.style.opacity = '1';
                element.style.transform = 'translateY(0)';
            }
        });
    }
    
    // Multiple trigger mechanisms
    window.addEventListener('scroll', function() {
        detectScrollDirection();
        forceAllVisibleAnimations();
    }, { passive: true });
    
    // Trigger on page visibility change (tab switching)
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden) {
            setTimeout(forceAllVisibleAnimations, 100);
        }
    });
    
    // Trigger on resize
    window.addEventListener('resize', function() {
        setTimeout(forceAllVisibleAnimations, 100);
    });
    
    // Initial trigger with multiple delays
    setTimeout(forceAllVisibleAnimations, 500);
    setTimeout(forceAllVisibleAnimations, 1000);
    setTimeout(forceAllVisibleAnimations, 2000);
}

// Initialize ultimate insurance
window.addEventListener('load', ultimateAnimationInsurance);
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(ultimateAnimationInsurance, 1000);
});

// Privacy Policy Modal 與 Product Modal
document.addEventListener('DOMContentLoaded', function() {
    // 初始化隱私權連結
    const privacyLink = document.getElementById('privacyLink');
    if (privacyLink) {
        privacyLink.addEventListener('click', function(e) {
            e.preventDefault();
            openModal('privacyModal');
        });
    }

    // 產品詳情按鈕
    document.querySelectorAll('.product-btn').forEach((btn) => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const pid = this.getAttribute('data-product-id') || '';
            openProductModal(pid);
        });
    });

    // 關閉按鈕與背景
    document.querySelectorAll('[data-modal-close]').forEach((el) => {
        el.addEventListener('click', () => closeModal(el.closest('.modal-overlay')?.id));
    });
    document.querySelectorAll('.modal-overlay').forEach((ov) => {
        ov.addEventListener('click', (e) => {
            if (e.target === ov) closeModal(ov.id);
        });
    });
});

function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeModal(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (!el) return;
    el.classList.remove('show');
    document.body.style.overflow = '';
}

function openProductModal(productId) {
    // 以現有多語字典為主，補充示意規格
    const dict = languages[currentLanguage] || languages['en'];
    const p = {
        flipTable: {
            title: dict?.products?.flipTable?.title,
            desc: dict?.products?.flipTable?.description,
            specs: [
                'Size: 1400 x 600 x 750 mm',
                'Materials: Steel frame + MDF top',
                'Finish: Powder coating',
                'Feature: One-touch flip, nested storage'
            ],
            img: 'assets/images/products/product-1.png'
        },
        childWardrobe: {
            title: dict?.products?.childWardrobe?.title,
            desc: dict?.products?.childWardrobe?.description,
            specs: [
                'Size: 800 x 500 x 1800 mm',
                'Materials: Particle board + PVC edge',
                'Safety: CPSIA compliant',
                'Colors: White wood grain'
            ],
            img: 'assets/images/products/product-2.png'
        },
        bookshelf: {
            title: dict?.products?.bookshelf?.title,
            desc: dict?.products?.bookshelf?.description,
            specs: [
                'Size: 900 x 350 x 1800 mm',
                'Structure: Knock-down (KD) design',
                'Load: 25 kg/shelf',
                'Finish: UV coating'
            ],
            img: 'assets/images/products/product-3.png'
        },
        fileCabinet: {
            title: dict?.products?.fileCabinet?.title,
            desc: dict?.products?.fileCabinet?.description,
            specs: [
                'Size: 900 x 450 x 1800 mm',
                'Security: Cam lock',
                'Shelves: Adjustable',
                'Finish: Powder coating'
            ],
            img: 'assets/images/products/product-4.png'
        },
        storageCabinet: {
            title: dict?.products?.storageCabinet?.title,
            desc: dict?.products?.storageCabinet?.description,
            specs: [
                'Size: 800 x 400 x 1600 mm',
                'Usage: Multi-room storage',
                'Assembly: Tool-less options',
                'Customization: Colors/handles'
            ],
            img: 'assets/images/products/product-5.png'
        }
    }[productId] || null;

    const modal = document.getElementById('productModal');
    if (!modal) return;

    if (p) {
        modal.querySelector('[data-product-title]').textContent = p.title || '';
        modal.querySelector('[data-product-desc]').textContent = p.desc || '';
        modal.querySelector('[data-product-img]').setAttribute('src', p.img);
        modal.querySelector('[data-product-img]').setAttribute('alt', p.title || '');
        const ul = modal.querySelector('[data-product-specs]');
        ul.innerHTML = '';
        (p.specs || []).forEach(s => {
            const li = document.createElement('li');
            li.textContent = s;
            ul.appendChild(li);
        });
    }

    openModal('productModal');
}

