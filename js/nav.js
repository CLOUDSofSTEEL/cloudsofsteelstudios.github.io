// Opens and closes the top menu on phones.
(function () {
    var nav = document.querySelector('.site-nav');
    if (!nav) return;
    var btn = nav.querySelector('.site-nav-toggle');
    function set(open) {
        nav.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function () { set(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('.site-menu a')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });

    // Home page only: keep the small studio name hidden while the big title is on screen.
    var hero = document.querySelector('[data-nav-hero]');
    if (hero) {
        var brand = nav.querySelector('.site-brand');
        function update() {
            var gone = hero.getBoundingClientRect().bottom < nav.offsetHeight;
            nav.classList.toggle('brand-hidden', !gone);
            nav.classList.toggle('at-top', window.scrollY < 10);
            if (gone) { brand.removeAttribute('tabindex'); brand.removeAttribute('aria-hidden'); }
            else { brand.setAttribute('tabindex', '-1'); brand.setAttribute('aria-hidden', 'true'); }
        }
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        update();
    }
})();
