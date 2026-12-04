(() => {
    'use strict';

    const STORAGE_KEY = 'quick_keywords_v1';
    const ROOT_ID = 'quick-keywords-widget';

    const DEFAULTS = {
        categories: [
            { name: '常用', items: ['非人生命', '感官反馈', '本能行为', '形态变化'] }
        ]
    };

    function loadData() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return JSON.parse(JSON.stringify(DEFAULTS));
            const parsed = JSON.parse(raw);
            if (!parsed || !Array.isArray(parsed.categories)) return JSON.parse(JSON.stringify(DEFAULTS));
            return parsed;
        } catch (_) {
            return JSON.parse(JSON.stringify(DEFAULTS));
        }
    }

    let data = loadData();
    let activeCategory = 0;

    function saveData() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) {}
    }

    function getComposer() {
        return document.querySelector('#send_textarea')
            ;
    }

    function appendKeyword(keyword) {
        const input = getComposer();
        if (!input) {
            alert('没有找到酒馆聊天输入框。请确认聊天页面已加载。');
            return;
        }
        const current = input.value || '';
        const separator = current.length === 0 || current.endsWith('\n') ? '' : '\n';
        const next = current + separator + keyword;
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLTextAreaElement.prototype, 'value'
        );
        if (setter && setter.set) setter.set.call(input, next);
        else input.value = next;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.focus();
        input.setSelectionRange(next.length, next.length);
    }

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function render() {
        const old = document.getElementById(ROOT_ID);
        if (old) old.remove();

        const root = el('div', 'qk-root');
        root.id = ROOT_ID;

        const launcher = el('button', 'qk-launcher', '词');
        launcher.type = 'button';
        launcher.title = '打开小词匣';
        root.appendChild(launcher);

        const panel = el('section', 'qk-panel');
        panel.hidden = true;

        const header = el('div', 'qk-header');
        header.appendChild(el('strong', '', '小词匣'));
        const close = el('button', 'qk-icon-btn', '×');
        close.type = 'button';
        close.setAttribute('aria-label', '收起');
        header.appendChild(close);
        panel.appendChild(header);

        const categoryBar = el('div', 'qk-categories');
        data.categories.forEach((category, index) => {
            const button = el('button', 'qk-category' + (index === activeCategory ? ' active' : ''), category.name);
            button.type = 'button';
            button.addEventListener('click', () => {
                activeCategory = index;
                render();
                document.querySelector(`#${ROOT_ID} .qk-panel`).hidden = false;
            });
            categoryBar.appendChild(button);
        });
        const addCategory = el('button', 'qk-category qk-add-category', '+分类');
        addCategory.type = 'button';
        addCategory.addEventListener('click', () => {
            const name = prompt('新分类名称：');
            if (!name || !name.trim()) return;
            data.categories.push({ name: name.trim(), items: [] });
            activeCategory = data.categories.length - 1;
            saveData();
            render();
            document.querySelector(`#${ROOT_ID} .qk-panel`).hidden = false;
        });
        categoryBar.appendChild(addCategory);
        panel.appendChild(categoryBar);

        const current = data.categories[activeCategory] || data.categories[0];
        const grid = el('div', 'qk-grid');
        if (current) {
            current.items.forEach((keyword, index) => {
                const button = el('button', 'qk-keyword', keyword);
                button.type = 'button';
                button.addEventListener('click', () => appendKeyword(keyword));
                button.addEventListener('contextmenu', (event) => {
                    event.preventDefault();
                    if (!confirm(`删除关键词「${keyword}」？`)) return;
                    current.items.splice(index, 1);
                    saveData();
                    render();
                    document.querySelector(`#${ROOT_ID} .qk-panel`).hidden = false;
                });
                button.title = '点击插入；长按或右键删除';
                grid.appendChild(button);
            });
        }
        const addKeyword = el('button', 'qk-keyword qk-add-keyword', '+ 添加关键词');
        addKeyword.type = 'button';
        addKeyword.addEventListener('click', () => {
            if (!current) return;
            const value = prompt('输入要添加的关键词：');
            if (!value || !value.trim()) return;
            current.items.push(value.trim());
            saveData();
            render();
            document.querySelector(`#${ROOT_ID} .qk-panel`).hidden = false;
        });
        grid.appendChild(addKeyword);
        panel.appendChild(grid);

        const footer = el('div', 'qk-footer', '点击插入 · 不会自动发送');
        panel.appendChild(footer);

        launcher.addEventListener('click', () => { panel.hidden = !panel.hidden; });
        close.addEventListener('click', () => { panel.hidden = true; });
        root.appendChild(panel);
        document.body.appendChild(root);
        root.style.setProperty('display', 'block', 'important');
        root.style.setProperty('position', 'fixed', 'important');
        root.style.setProperty('z-index', '2147483646', 'important');
        launcher.style.setProperty('display', 'block', 'important');
        launcher.style.setProperty('visibility', 'visible', 'important');
        launcher.style.setProperty('opacity', '1', 'important');

        makeDraggable(root, launcher);
        console.info('[小词匣] mounted');
    }

    function makeDraggable(root, handle) {
        let startX = 0, startY = 0, left = 0, top = 0, dragging = false;
        handle.addEventListener('pointerdown', (event) => {
            if (event.button !== 0) return;
            dragging = false;
            startX = event.clientX;
            startY = event.clientY;
            const rect = root.getBoundingClientRect();
            left = rect.left;
            top = rect.top;
            if (handle.setPointerCapture) handle.setPointerCapture(event.pointerId);
        });
        handle.addEventListener('pointermove', (event) => {
            if (!handle.hasPointerCapture || !handle.hasPointerCapture(event.pointerId)) return;
            const dx = event.clientX - startX;
            const dy = event.clientY - startY;
            if (Math.abs(dx) + Math.abs(dy) > 8) dragging = true;
            if (!dragging) return;
            root.style.left = Math.max(4, Math.min(window.innerWidth - 54, left + dx)) + 'px';
            root.style.top = Math.max(4, Math.min(window.innerHeight - 54, top + dy)) + 'px';
            root.style.right = 'auto';
            root.style.bottom = 'auto';
        });
        handle.addEventListener('pointerup', () => {
            if (dragging) {
                const rect = root.getBoundingClientRect();
                localStorage.setItem('quick_keywords_position', JSON.stringify({
                    left: rect.left, top: rect.top
                }));
            }
        });
        try {
            const pos = JSON.parse(localStorage.getItem('quick_keywords_position') || 'null');
            if (pos && Number.isFinite(pos.left) && Number.isFinite(pos.top)) {
                root.style.left = Math.max(4, Math.min(window.innerWidth - 54, pos.left)) + 'px';
                root.style.top = Math.max(4, Math.min(window.innerHeight - 54, pos.top)) + 'px';
                root.style.right = 'auto';
                root.style.bottom = 'auto';
            }
        } catch (_) {}
    }

    function init() {
        if (!document.body || document.getElementById(ROOT_ID)) return;
        render();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
    const observer = new MutationObserver(() => {
        if (document.body && !document.getElementById(ROOT_ID)) init();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
})();