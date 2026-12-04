// Mods & Assets: fills the home page gallery and the full page from data/mods.json.
// That file is refreshed once a day by a scheduled job (see scripts/update-mods.mjs).
(function () {
    var strip = document.querySelector('[data-mods-strip]');
    var page = document.querySelector('[data-mods-page]');
    if (!strip && !page) return;

    var KIND = { mod: 'Mod', modpack: 'Modpack', unity: 'Unity Asset' };
    var FALLBACK_IMG = 'images/logo/mark-96.png';

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }
    function num(n) { return Number(n || 0).toLocaleString('en-US'); }
    function day(iso) {
        var d = new Date(iso);
        if (isNaN(d)) return '';
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    }
    function thumb(item) {
        var img = el('img', 'mod-thumb');
        img.src = item.thumb || FALLBACK_IMG;
        img.alt = '';
        img.loading = 'lazy';
        img.referrerPolicy = 'no-referrer';
        img.onerror = function () { img.onerror = null; img.src = FALLBACK_IMG; };
        return img;
    }
    function kind(item) { return el('span', 'mod-kind k-' + item.kind, KIND[item.kind] || item.kind); }
    function link(cls, item) {
        var a = el('a', cls);
        a.href = item.url;
        a.target = '_blank';
        a.rel = 'noopener';
        return a;
    }
    function versionText(item) {
        if (item.kind === 'unity') return item.engine || 'Unity';
        return [item.version ? 'MC ' + item.version : '', item.loader || ''].join(' ').trim();
    }

    // ----- home page gallery -----
    function buildStrip(items) {
        var track = strip.querySelector('.mods-track');
        var picks = items.filter(function (i) { return i.featured && !i.archived; })
            .sort(function (a, b) { return a.featured - b.featured; });
        picks.forEach(function (item) {
            var a = link('mods-tile', item);
            var top = el('div', 'mods-tile-top');
            top.appendChild(thumb(item));
            top.appendChild(kind(item));
            a.appendChild(top);
            a.appendChild(el('h3', null, item.title));
            a.appendChild(el('p', null, item.summary));
            var stat = el('div', 'mods-tile-stat');
            if (item.kind === 'unity') {
                stat.appendChild(el('b', null, item.price || ''));
                stat.appendChild(document.createTextNode(' on the Unity Asset Store'));
            } else {
                stat.appendChild(el('b', null, num(item.downloads)));
                stat.appendChild(document.createTextNode(' downloads'));
            }
            a.appendChild(stat);
            track.appendChild(a);
        });
        var more = el('a', 'mods-tile more');
        more.href = 'mods.html';
        more.appendChild(el('span', null, 'Full list'));
        more.appendChild(el('small', null, 'Downloads, versions and updates'));
        track.appendChild(more);

        var prev = strip.querySelector('[data-mods-prev]');
        var next = strip.querySelector('[data-mods-next]');
        function step(dir) {
            var tile = track.querySelector('.mods-tile');
            var by = tile ? tile.getBoundingClientRect().width + 16 : 266;
            track.scrollBy({ left: dir * by * Math.max(1, Math.floor(track.clientWidth / by)), behavior: 'smooth' });
        }
        function sync() {
            prev.disabled = track.scrollLeft < 4;
            next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
        }
        prev.addEventListener('click', function () { step(-1); });
        next.addEventListener('click', function () { step(1); });
        track.addEventListener('scroll', sync, { passive: true });
        window.addEventListener('resize', sync);
        sync();
    }

    // ----- full page -----
    function buildPage(data) {
        // Archived entries are older projects: they count toward the all-time total
        // and are reached through the "Older mods & modpacks" link, but are not listed.
        var allCf = data.items.filter(function (i) { return i.source === 'curseforge'; });
        var older = data.items.filter(function (i) { return i.archived; });
        var items = data.items.filter(function (i) { return !i.archived; });
        var cf = items.filter(function (i) { return i.source === 'curseforge'; });
        var total = allCf.reduce(function (s, i) { return s + (i.downloads || 0); }, 0);
        var newest = items.slice().sort(function (a, b) { return new Date(b.updated) - new Date(a.updated); })[0];

        var stats = page.querySelector('.mods-stats');
        [[num(total), 'All-time CurseForge downloads'],
         [String(cf.filter(function (i) { return i.kind === 'mod'; }).length), 'Minecraft mods'],
         [String(items.filter(function (i) { return i.kind === 'unity'; }).length), 'Unity assets'],
         [newest ? day(newest.updated) : '', 'Latest release']
        ].forEach(function (s) {
            var box = el('div', 'mods-stat');
            box.appendChild(el('b', null, s[0]));
            box.appendChild(el('span', null, s[1]));
            stats.appendChild(box);
        });

        var list = page.querySelector('.mods-list');
        var sortSel = page.querySelector('.mods-sort');
        var chips = page.querySelector('.mods-filters');
        var filter = 'all';

        [['all', 'All'], ['mod', 'Mods'], ['modpack', 'Modpacks'], ['unity', 'Unity Assets']].forEach(function (f) {
            var count = f[0] === 'all' ? items.length : items.filter(function (i) { return i.kind === f[0]; }).length;
            if (!count) return;
            var b = el('button', 'mods-chip', f[1]);
            b.type = 'button';
            b.appendChild(el('i', null, String(count)));
            b.setAttribute('aria-pressed', f[0] === filter ? 'true' : 'false');
            b.addEventListener('click', function () {
                filter = f[0];
                chips.querySelectorAll('.mods-chip').forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
                draw();
            });
            chips.appendChild(b);
        });
        sortSel.addEventListener('change', draw);

        function draw() {
            var rows = items.filter(function (i) { return filter === 'all' || i.kind === filter; });
            var by = sortSel.value;
            rows.sort(function (a, b) {
                if (by === 'downloads') return (b.downloads || 0) - (a.downloads || 0);
                if (by === 'name') return a.title.localeCompare(b.title);
                return new Date(b.updated) - new Date(a.updated);
            });
            list.textContent = '';
            rows.forEach(function (item) {
                var a = link('mod-row', item);
                a.appendChild(thumb(item));
                var body = el('div');
                var title = el('div', 'mod-row-title');
                title.appendChild(el('h2', null, item.title));
                title.appendChild(kind(item));
                body.appendChild(title);
                body.appendChild(el('p', null, item.summary));
                a.appendChild(body);
                var st = el('div', 'mod-row-stats');
                var cells = item.kind === 'unity'
                    ? [[item.price || '', 'Price'], [(item.assetVersion ? 'v' + item.assetVersion + ' · ' : '') + (item.engine || ''), 'Version'], [day(item.updated), 'Updated']]
                    : [[num(item.downloads), 'Downloads'], [versionText(item) || 'n/a', 'Version'], [day(item.updated), 'Updated']];
                cells.forEach(function (c) {
                    var d = el('div');
                    d.appendChild(el('b', null, c[0]));
                    d.appendChild(el('span', null, c[1]));
                    st.appendChild(d);
                });
                a.appendChild(st);
                list.appendChild(a);
            });
        }
        draw();

        var olderLink = page.querySelector('[data-mods-older]');
        if (olderLink && older.length) {
            var years = older.map(function (i) { return new Date(i.updated).getUTCFullYear(); }).filter(function (y) { return !isNaN(y); });
            var span = Math.min.apply(null, years) + ' to ' + Math.max.apply(null, years);
            olderLink.querySelector('p').textContent = older.length + ' earlier projects from ' + span + ', still available on CurseForge.';
            olderLink.hidden = false;
        }

        var stamp = page.querySelector('[data-mods-refreshed]');
        if (stamp && data.refreshed) stamp.textContent = day(data.refreshed);
    }

    fetch('data/mods.json', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (data) {
            if (strip) buildStrip(data.items);
            if (page) buildPage(data);
        })
        .catch(function () {
            var target = (page && page.querySelector('.mods-list')) || (strip && strip.querySelector('.mods-track'));
            if (target) target.appendChild(el('p', 'mods-empty', 'The list could not be loaded right now. Try refreshing the page.'));
        });
})();
