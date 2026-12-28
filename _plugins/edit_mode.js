// Edit mode, in the local preview only. See edit_mode.rb.
(() => {
    const holder = document.getElementById('edit-mode-data');
    if (!holder || window.top !== window) return;
    const data = JSON.parse(holder.textContent);
    const DRAFTS = 'edit-drafts:' + data.page;
    const MODE = 'edit-mode';
    const SCROLL = 'edit-scroll';
    let on = false, busy = false, message = '', confirming = false;
    let active = null, menu = false;    // the text the small tools belong to, and whether "Add" is open

    /* ---------- The texts of this page ---------- */

    const words = html => new DOMParser().parseFromString(html, 'text/html').body.textContent;
    const items = [];
    data.texts.forEach((text, index) => {
        const els = document.querySelectorAll(`[data-edit="${index}"]`);
        // Leave alone anything a script has repeated or rewritten
        if (els.length !== 1) return;
        if (text.kind === 'text' && els[0].textContent !== words(text.html)) return;
        items.push({ ...text, index, el: els[0], original: els[0].innerHTML, todo: els[0].classList.contains('todo'), removed: false, blocks: [], items: [] });
    });

    // Where new texts go: after the piece of the page a text belongs to (block), or after its list item
    const refs = new WeakMap();    // element -> { item, add }, add only for new texts
    const owners = new Map();      // block element -> the first text in it, which carries what is added after it
    const up = (el, steps) => { while (steps--) el = el.parentElement; return el; };
    items.forEach(item => {
        if (item.kind === 'note') return;
        refs.set(item.el, { item });
        item.li = item.item === null ? null : up(item.el, item.item);
        const block = item.block === null ? null : up(item.el, item.block);
        if (block && !owners.has(block)) owners.set(block, item);
        item.block = block;
    });

    // Browsers add non-breaking spaces while typing: keep them only where the text already had one
    const current = item => {
        const html = item.el.innerHTML;
        return /\u00a0|&nbsp;/.test(item.html) ? html : html.replace(/\u00a0|&nbsp;/g, ' ');
    };
    const lines = item => (item.area ? item.area.innerText : '').replace(/\u00a0/g, ' ').split('\n').map(l => l.trim()).filter(Boolean);
    const rewritten = item => item.kind === 'text' && !item.removed && current(item) !== item.original;
    const said = add => add.el.textContent.replace(/\s+/g, ' ').trim();
    const filled = list => list.filter(said);
    const changes = item => item.kind === 'note'
        ? +(item.removed || lines(item).length > 0)
        : +(item.removed || rewritten(item)) + filled(item.blocks).length + filled(item.items).length;
    const pending = () => items.filter(changes);

    /* ---------- Unsaved changes survive a reload ---------- */

    let lost = [];
    const keep = () => {
        const drafts = pending().map(i => i.kind === 'note'
            ? { index: i.index, hash: i.hash, lines: lines(i), removed: i.removed }
            : { index: i.index, hash: i.hash, removed: i.removed, html: rewritten(i) ? current(i) : undefined,
                blocks: filled(i.blocks).map(a => ({ type: a.type, text: said(a) })), items: filled(i.items).map(said) }).concat(lost);
        if (drafts.length) localStorage.setItem(DRAFTS, JSON.stringify(drafts));
        else localStorage.removeItem(DRAFTS);
    };
    const restore = () => {
        JSON.parse(localStorage.getItem(DRAFTS) || '[]').forEach(draft => {
            const same = items.filter(i => i.hash === draft.hash);
            const item = same.find(i => i.index === draft.index) || (same.length === 1 && same[0]);
            if (!item) return lost.push(draft);
            if (item.kind === 'note') {
                item.removed = draft.removed;
                if (draft.lines.length) write(item).innerText = draft.lines.join('\n');
                return;
            }
            if (draft.html !== undefined) item.el.innerHTML = draft.html;
            item.removed = !!draft.removed && item.removable;
            if (item.block) (draft.blocks || []).forEach(b => insert(item, 'blocks', item.blocks.length, b.type).textContent = b.text);
            if (item.li) (draft.items || []).forEach(text => insert(item, 'items', item.items.length, 'item').textContent = text);
        });
    };

    /* ---------- New texts ---------- */

    const TYPES = {
        item: { name: 'List item' },
        paragraph: { name: 'Paragraph', tag: 'p', class: 'case-study__paragraph' },
        title: { name: 'Title', tag: 'h2', class: 'case-study__h2' },
        subtitle: { name: 'Subtitle', tag: 'h3', class: 'case-study__h3' },
        label: { name: 'Section label', tag: 'p', class: 'case-study__chapter' }
    };
    const shell = el => { const copy = el.cloneNode(false); ['data-edit', 'id', 'contenteditable'].forEach(a => copy.removeAttribute(a)); copy.classList.remove('edit-on', 'edit-changed', 'edit-removed'); return copy; };
    // Puts an empty text in the page, at this place of the texts added after `item`, and returns it
    const insert = (item, list, at, type) => {
        const add = { type };
        if (type === 'item') {
            add.outer = shell(item.li);
            add.el = item.li === item.el ? add.outer : add.outer.appendChild(shell(item.el));
            add.el.dataset.placeholder = item.el.firstElementChild?.tagName === 'STRONG' ? 'Name: description' : 'New item';
        } else {
            add.outer = add.el = document.createElement(TYPES[type].tag);
            add.el.className = TYPES[type].class;
            add.el.dataset.placeholder = TYPES[type].name;
        }
        add.el.classList.add('edit-new');
        const before = at ? item[list][at - 1].outer : list === 'items' ? item.li : item.block;
        before.after(add.outer);
        item[list].splice(at, 0, add);
        refs.set(add.el, { item, add });
        return add.el;
    };
    const drop = (item, add) => {
        item[add.type === 'item' ? 'items' : 'blocks'] = item[add.type === 'item' ? 'items' : 'blocks'].filter(a => a !== add);
        add.outer.remove();
    };
    const choices = ({ item, add }) => {
        const inList = add ? add.type === 'item' : !!item.li;
        const blocks = item.block && (!inList || item.last) ? ['paragraph', 'title', 'subtitle', 'label'] : [];
        return (inList ? ['item'] : []).concat(blocks);
    };
    const addAfter = ({ item, add }, type) => {
        let el;
        if (type === 'item') el = insert(item, 'items', add ? item.items.indexOf(add) + 1 : 0, type);
        else if (add && add.type !== 'item') el = insert(item, 'blocks', item.blocks.indexOf(add) + 1, type);
        else el = insert(owners.get(item.block), 'blocks', 0, type);
        menu = false;
        render();
        el.focus();
        el.scrollIntoView({ block: 'nearest' });
    };
    const caretToEnd = el => {
        el.focus();
        getSelection().selectAllChildren(el);
        getSelection().collapseToEnd();
    };

    /* ---------- Notes: write the missing text, or remove them ---------- */

    const write = item => {
        if (!item.area) {
            item.area = document.createElement('p');
            item.area.className = 'case-study__paragraph edit-area';
            item.area.dataset.placeholder = 'Write here. It replaces the note when you save.';
            item.el.after(item.area);
        }
        return item.area;
    };
    items.filter(i => i.kind === 'note').forEach(item => {
        const row = document.createElement('div');
        row.className = 'edit-note';
        row.innerHTML = '<button type="button">Write the text</button><button type="button">Remove note</button>';
        const [writeBtn, removeBtn] = row.children;
        writeBtn.onclick = () => { item.removed = false; write(item); render(); item.area.focus(); };
        removeBtn.onclick = () => {
            item.removed = !item.removed;
            if (item.removed && item.area) { item.area.remove(); item.area = null; }
            keep(); render();
        };
        item.removeBtn = removeBtn;
        item.el.append(row);
    });

    /* ---------- Page styles and the bar ---------- */

    const style = document.createElement('style');
    style.textContent = `
        .edit-note, .edit-area { display: none; }
        html:not(.editing) .edit-new:empty { display: none; }
        .edit-new { scroll-margin: 100px 0 120px; }
        .editing .edit-area { display: block; }
        .editing .edit-note { display: flex; gap: 8px; margin-top: 12px; }
        .edit-note button { padding: 8px 14px; border: 1px solid currentColor; border-radius: 999px; background: none; color: inherit; font: 600 14px/1.2 inherit; cursor: pointer; }
        .editing .edit-removed { opacity: .45; text-decoration: line-through; }
        .editing .edit-removed .edit-note { text-decoration: none; }
        .editing .edit-on { outline: 1px dashed transparent; outline-offset: 4px; border-radius: 2px; cursor: text; pointer-events: auto; user-select: text; -webkit-user-select: text; }
        .editing .edit-on:hover { outline-color: #3B9EFF; }
        .editing .edit-on.edit-changed { outline-color: #F5A25D; }
        .editing .edit-on:focus { outline: 2px solid #3B9EFF; }
        .edit-area:empty::before, .edit-new:not(li):empty::before { content: attr(data-placeholder); opacity: .6; }
        .edit-new:is(li):empty::after { content: attr(data-placeholder); opacity: .6; }
        .editing [data-edit].edit-removed { cursor: pointer; }
        .editing [data-tilt] { transform: none !important; }`;
    document.head.append(style);

    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
        <style>
            :host { all: initial; position: fixed; z-index: 2147483000; left: 16px; bottom: 16px; max-width: calc(100vw - 32px); }
            .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px; border-radius: 16px; background: #1D1D1F; color: #fff; box-shadow: 0 0 0 1px rgba(255,255,255,.18), 0 8px 24px rgba(0,0,0,.35); font: 500 14px/1.3 system-ui, sans-serif; }
            span { padding: 0 8px; }
            button { min-height: 36px; padding: 0 14px; border: 0; border-radius: 999px; background: #3A3A3D; color: #fff; font: inherit; cursor: pointer; }
            button:hover { background: #4A4A4E; }
            button.main { background: #fff; color: #131313; }
            button:disabled { opacity: .45; cursor: default; }
            button:focus-visible { outline: 2px solid #3B9EFF; outline-offset: 2px; }
            [hidden] { display: none; }
        </style>
        <div class="bar">
            <span role="status"></span>
            <button id="undo">Undo last save</button>
            <button id="discard">Discard</button>
            <button id="save" class="main">Save</button>
            <button id="toggle"></button>
        </div>`;
    document.body.append(host);
    const toolbox = document.createElement('div');
    const tools = toolbox.attachShadow({ mode: 'open' });
    tools.innerHTML = `
        <style>
            :host { all: initial; position: absolute; z-index: 2147482000; }
            :host([hidden]) { display: none; }
            :host(.beside) div { flex-direction: column; align-items: stretch; }
            :host(.beside) button { text-align: left; }
            div { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; border-radius: 12px; background: #1D1D1F; box-shadow: 0 0 0 1px rgba(255,255,255,.18), 0 8px 24px rgba(0,0,0,.35); }
            button { min-height: 32px; padding: 0 12px; border: 0; border-radius: 8px; background: none; color: #fff; font: 500 14px/1.2 system-ui, sans-serif; cursor: pointer; }
            button:hover { background: #3A3A3D; }
            button:focus-visible { outline: 2px solid #3B9EFF; }
        </style>
        <div role="toolbar" aria-label="This text"></div>`;
    document.body.append(toolbox);
    // Keep the caret in the text while a tool is pressed
    toolbox.addEventListener('mousedown', e => e.preventDefault());

    const place = () => {
        if (toolbox.hidden) return;
        const { item, add } = refs.get(active);
        const text = active.getBoundingClientRect(), width = document.documentElement.clientWidth;
        const right = Math.max(text.right, (add ? add.outer : item.block || active).getBoundingClientRect().right);
        // Beside the column when there is room, so it never covers the next text. Below it on narrow screens
        const beside = width - right > 170;
        toolbox.classList.toggle('beside', beside);
        toolbox.style.left = toolbox.style.top = '0px';
        const zero = toolbox.getBoundingClientRect();
        const left = beside ? right + 16 : Math.max(8, Math.min(text.left - 4, width - zero.width - 8));
        toolbox.style.left = left - zero.left + 'px';
        toolbox.style.top = (beside ? text.top - 4 : text.bottom + 10) - zero.top + 'px';
    };
    const renderTools = () => {
        const ref = active && active.isConnected && refs.get(active);
        const types = ref ? choices(ref) : [];
        const removable = ref && (ref.add || ref.item.removable);
        toolbox.hidden = !on || busy || !ref || !(types.length || removable);
        if (toolbox.hidden) return;
        const button = (label, action, name) => {
            const el = document.createElement('button');
            el.type = 'button';
            el.textContent = label;
            if (name) el.setAttribute('aria-label', name);
            el.onclick = action;
            return el;
        };
        const row = [];
        const removed = !ref.add && ref.item.removed;
        if (types.length && !removed) row.push(button(menu ? '×' : '+ Add', () => { menu = !menu; renderTools(); }, menu ? 'Close' : 'Add below'));
        if (menu && !removed) types.forEach(type => row.push(button(TYPES[type].name, () => addAfter(ref, type))));
        else if (removable) row.push(button(removed ? 'Keep' : 'Delete', () => {
            if (ref.add) { drop(ref.item, ref.add); active = null; }
            else ref.item.removed = !removed;
            message = ''; keep(); render();
        }));
        tools.querySelector('div').replaceChildren(...row);
        place();
    };
    const choose = el => {
        if (el === active) return;
        active = el; menu = false; renderTools();
    };
    ['resize', 'scroll', 'load'].forEach(type => addEventListener(type, () => requestAnimationFrame(place), { passive: true }));

    const $ = id => root.getElementById(id);
    const status = root.querySelector('span');

    const typing = (el, yes, marked) => {
        el.classList.toggle('edit-on', yes);
        el.classList.toggle('edit-changed', !!marked);
        if (yes) { if (!el.isContentEditable) el.contentEditable = 'plaintext-only'; } else el.removeAttribute('contenteditable');
    };
    const render = () => {
        const count = items.reduce((sum, item) => sum + changes(item), 0) + lost.length;
        const plural = count === 1 ? '1 change' : `${count} changes`;
        document.documentElement.classList.toggle('editing', on);
        items.forEach(item => {
            const target = item.kind === 'note' ? item.area : item.el;
            // While saving, what will be a new piece of the page waits: only existing texts can go on changing
            if (target) typing(target, on && !item.removed && !(busy && item.kind === 'note'), item.kind === 'note' ? changes(item) : rewritten(item));
            item.blocks.concat(item.items).forEach(add => typing(add.el, on && !busy, true));
            item.el.classList.toggle('edit-removed', item.removed);
            if (item.kind === 'note') item.removeBtn.textContent = item.removed ? 'Keep note' : 'Remove note';
            else if (item.todo) item.el.classList.toggle('todo', !rewritten(item));
        });
        renderTools();
        status.hidden = !on && !message;
        status.textContent = message || (count ? `${plural} not saved` : 'Click a text to change it');
        $('toggle').textContent = on ? 'Done' : count ? `Edit text (${plural} not saved)` : 'Edit text';
        $('save').hidden = $('discard').hidden = !on || !count;
        $('undo').hidden = !on || !!count || !data.undo;
        $('discard').textContent = confirming ? `Discard ${plural}?` : 'Discard';
        ['save', 'discard', 'undo'].forEach(id => { $(id).disabled = busy; });
    };

    /* ---------- Saving ---------- */

    const send = async (action, body) => {
        const response = await fetch('/__edit/' + action, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ page: data.page, ...body })
        });
        const answer = await response.json();
        if (!response.ok) throw new Error(answer.error);
        return answer;
    };
    // Wait until the preview has rebuilt the page, then show it
    const refresh = async version => {
        for (let i = 0; i < 60; i++) {
            const html = await (await fetch(location.pathname, { cache: 'no-store' })).text();
            if (html.includes(`"version":"${version}"`)) return location.reload();
            await new Promise(r => setTimeout(r, 250));
        }
        message = 'Saved, but the preview is slow to update. Reload the page.';
        busy = false;
        render();
    };
    const run = async (action, body, sent = []) => {
        if (busy) return;
        busy = true; message = action === 'save' ? 'Saving…' : 'Undoing…'; render();
        let answer;
        try {
            answer = await send(action, body);
        } catch (error) {
            busy = false;
            message = error instanceof TypeError ? 'Not saved: the preview is not running.' : 'Not saved. ' + error.message;
            return render();
        }
        // What was sent is in the file now: only what is typed from here on is still a draft
        sent.forEach((item, i) => {
            if (item.kind === 'note') { items.splice(items.indexOf(item), 1); return; }
            if (item.removed) { items.splice(items.indexOf(item), 1); return; }
            if (item.sentHtml !== undefined) item.original = item.sentHtml;
            item.hash = answer.hashes[i];
            item.blocks = []; item.items = [];
        });
        keep();
        message = action === 'save' ? 'Saved' : 'Undone';
        render();
        refresh(answer.version).catch(() => location.reload());
    };
    const save = () => {
        const list = pending();
        if (!list.length) {
            if (lost.length) { message = 'Some changes no longer match the file. Use Discard to clear them.'; render(); }
            return;
        }
        const empty = list.find(i => rewritten(i) && !i.el.textContent.trim());
        if (empty) {
            message = empty.removable ? 'A text can’t be left empty. Use Delete to take it out.' : 'A text can’t be left empty.';
            render();
            return empty.el.focus();
        }
        const edits = list.map(item => {
            if (item.kind === 'note') return { index: item.index, hash: item.hash, paragraphs: lines(item), remove: !!item.removed };
            item.sentHtml = rewritten(item) ? current(item) : undefined;
            return {
                index: item.index, hash: item.hash, html: item.sentHtml, remove: item.removed,
                blocks: filled(item.blocks).map(add => ({ type: add.type, text: said(add) })), items: filled(item.items).map(said)
            };
        });
        run('save', { edits }, list);
    };

    $('save').onclick = save;
    $('undo').onclick = () => run('undo', {});
    $('discard').onclick = () => {
        if (!confirming) { confirming = true; return render(); }
        confirming = false; message = ''; lost = [];
        items.forEach(item => {
            item.removed = false;
            if (item.kind === 'text') {
                if (rewritten(item)) item.el.innerHTML = item.original;
                item.blocks.concat(item.items).forEach(add => drop(item, add));
                return;
            }
            if (item.area) { item.area.remove(); item.area = null; }
        });
        keep(); render();
    };
    $('toggle').onclick = () => {
        on = !on; message = ''; confirming = false; active = null;
        sessionStorage.setItem(MODE, on ? '1' : '');
        render();
    };

    /* ---------- Typing ---------- */

    const editable = target => on && target instanceof Element && target.closest('.edit-on');
    document.addEventListener('input', e => {
        const el = editable(e.target);
        if (!el) return;
        // Browsers leave an invisible line break behind, which would hide the hint
        if (el.matches('.edit-new, .edit-area') && !el.textContent.trim()) el.textContent = '';
        if (!busy) message = '';
        confirming = false;
        keep(); render();
    });
    document.addEventListener('keydown', e => {
        if (!on) return;
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); return save(); }
        const el = editable(e.target);
        if (!el) return;
        const ref = refs.get(el);
        if (e.key === 'Escape') { el.blur(); choose(null); }
        if (e.key === 'Enter' && !e.isComposing && ref) {
            e.preventDefault();
            if (busy || !el.textContent.trim()) return;
            // At the end of a text of the main column or of a list, Enter starts the next one
            const next = (ref.add || ref.item.removable) && choices(ref)[0];
            if (next && atEnd(el)) addAfter(ref, next); else el.blur();
        }
        if (e.key === 'Backspace' && ref?.add && !el.textContent.trim()) {
            e.preventDefault();
            const list = ref.add.type === 'item' ? ref.item.items : ref.item.blocks;
            const before = list[list.indexOf(ref.add) - 1]?.el || ref.item.el;
            drop(ref.item, ref.add);
            render();
            caretToEnd(before);
        }
    }, true);
    const atEnd = el => {
        const range = getSelection().getRangeAt(0).cloneRange();
        if (!range.collapsed) return false;
        range.setEndAfter(el.lastChild);
        return !range.toString().trim();
    };
    document.addEventListener('focusin', e => { const el = editable(e.target); if (el) choose(el); });
    document.addEventListener('click', e => {
        if (!on || e.target === toolbox || e.target === host) return;
        const el = e.target instanceof Element && e.target.closest('.edit-on, [data-edit].edit-removed');
        choose(el || null);
    });
    // A new text left empty goes away, unless you only switched to another window
    document.addEventListener('focusout', e => {
        const ref = e.target instanceof Element && refs.get(e.target);
        if (ref?.add) setTimeout(() => {
            if (!document.hasFocus() || document.activeElement === e.target || said(ref.add) || !ref.add.outer.isConnected) return;
            drop(ref.item, ref.add);
            if (active === e.target) active = null;
            render();
        }, 0);
    });
    document.addEventListener('paste', e => {
        const el = editable(e.target);
        if (!el || el.classList.contains('edit-area')) return;
        e.preventDefault();
        document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\s+/g, ' '));
    }, true);
    document.addEventListener('drop', e => { if (editable(e.target)) e.preventDefault(); }, true);
    // Links inside the page can't be dragged (it gets in the way of selecting) and don't open while editing
    document.addEventListener('dragstart', e => { if (on) e.preventDefault(); }, true);
    document.addEventListener('click', e => {
        if (on && e.target instanceof Element && e.target.closest('main a')) e.preventDefault();
    }, true);

    /* ---------- Start: same mode, place and unsaved changes as before a reload ---------- */

    addEventListener('pagehide', () => {
        if (on) sessionStorage.setItem(SCROLL, JSON.stringify([location.pathname, scrollY]));
    });
    on = !!sessionStorage.getItem(MODE);
    restore();
    render();
    if (on) {
        const [path, y] = JSON.parse(sessionStorage.getItem(SCROLL) || '[]');
        if (path === location.pathname) addEventListener('load', () => scrollTo({ top: y, behavior: 'instant' }));
    }
})();
