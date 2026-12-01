// Click-to-enlarge for screenshots. Any <button class="shot"> with an image inside opens it full size.
(function () {
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Enlarged screenshot');
    box.innerHTML = '<button class="lightbox-close" type="button" aria-label="Close">&times;</button><img alt="">';
    document.body.appendChild(box);
    var big = box.querySelector('img');
    var opener = null;

    function open(img, from) {
        big.src = img.currentSrc || img.src;
        big.alt = img.alt;
        box.classList.add('open');
        document.body.style.overflow = 'hidden';
        opener = from;
        box.querySelector('.lightbox-close').focus();
    }
    function close() {
        box.classList.remove('open');
        document.body.style.overflow = '';
        if (opener) { opener.focus(); opener = null; }
    }

    document.addEventListener('click', function (e) {
        var shot = e.target.closest('.shot');
        if (shot) {
            var img = shot.querySelector('img');
            if (img) { e.preventDefault(); open(img, shot); }
            return;
        }
        if (box.classList.contains('open') && e.target.closest('.lightbox')) { close(); }
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && box.classList.contains('open')) { close(); }
    });
})();
