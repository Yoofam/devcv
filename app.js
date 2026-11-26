/* DevCV — interface behaviour: nav, scroll reveals, live resume rendering */

(function () {
    'use strict';

    var reduceMotion = window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;

    /* ---------------------------------------------------------
       Navigation
       --------------------------------------------------------- */

    var navbar = document.querySelector('.navbar');
    var navToggle = document.querySelector('.nav-toggle');

    if (navbar) {
        var syncNav = function () {
            navbar.classList.toggle('is-scrolled', window.scrollY > 6);
        };
        syncNav();
        window.addEventListener('scroll', syncNav, { passive: true });
    }

    if (navbar && navToggle) {
        navToggle.addEventListener('click', function () {
            var open = navbar.classList.toggle('is-open');
            navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });

        document.querySelectorAll('.nav-links a').forEach(function (link) {
            link.addEventListener('click', function () {
                navbar.classList.remove('is-open');
                navToggle.setAttribute('aria-expanded', 'false');
            });
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && navbar.classList.contains('is-open')) {
                navbar.classList.remove('is-open');
                navToggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    /* ---------------------------------------------------------
       Scroll progress
       --------------------------------------------------------- */

    var progressBar = document.getElementById('scrollProgress');

    if (progressBar) {
        var syncProgress = function () {
            var doc = document.documentElement;
            var max = doc.scrollHeight - window.innerHeight;
            var ratio = max > 0 ? window.scrollY / max : 0;
            progressBar.style.width = (Math.min(1, Math.max(0, ratio)) * 100).toFixed(2) + '%';
        };

        syncProgress();
        window.addEventListener('scroll', syncProgress, { passive: true });
        window.addEventListener('resize', syncProgress);
    }

    /* ---------------------------------------------------------
       Scroll reveal
       --------------------------------------------------------- */

    var revealTargets = document.querySelectorAll(
        '.section-head, .feature-card, .step-card, .step-row, .faq-item, .contact-card, ' +
        '.hero-stats, .hero-visual, .steps-vertical'
    );

    if (!reduceMotion && 'IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

        revealTargets.forEach(function (el) {
            var parent = el.parentElement;
            if (parent) {
                var index = Array.prototype.indexOf.call(parent.children, el);
                if (index > 0 && index < 8) {
                    el.style.transitionDelay = (index * 60) + 'ms';
                }
            }
            el.classList.add('reveal');
            observer.observe(el);
        });
    }

    /* ---------------------------------------------------------
       Cursor spotlight on cards
       --------------------------------------------------------- */

    document.querySelectorAll('.feature-card').forEach(function (card) {
        card.addEventListener('pointermove', function (event) {
            var box = card.getBoundingClientRect();
            if (!box.width || !box.height) return;
            card.style.setProperty('--mx', ((event.clientX - box.left) / box.width * 100).toFixed(1) + '%');
            card.style.setProperty('--my', ((event.clientY - box.top) / box.height * 100).toFixed(1) + '%');
        });
    });

    /* ---------------------------------------------------------
       Hero role typewriter
       --------------------------------------------------------- */

    var heroRole = document.getElementById('heroRole');

    if (heroRole && !reduceMotion) {
        var roles = ['Front-End Developer', 'Design Systems Lead', 'React Engineer', 'Accessibility Advocate'];
        var roleIndex = 0;
        var charIndex = roles[0].length;
        var deleting = false;

        var typeStep = function () {
            var word = roles[roleIndex];

            if (!deleting && charIndex >= word.length) {
                deleting = true;
                window.setTimeout(typeStep, 2000);
                return;
            }

            if (deleting && charIndex <= 0) {
                deleting = false;
                roleIndex = (roleIndex + 1) % roles.length;
                window.setTimeout(typeStep, 340);
                return;
            }

            charIndex += deleting ? -1 : 1;
            heroRole.textContent = word.slice(0, charIndex);
            window.setTimeout(typeStep, deleting ? 40 : 85);
        };

        window.setTimeout(typeStep, 1600);
    }

    /* ---------------------------------------------------------
       Resume builder
       --------------------------------------------------------- */

    var cv = document.getElementById('cvPreview');
    if (!cv) return;

    var fields = {
        fullName: document.getElementById('fullName'),
        jobTitle: document.getElementById('jobTitle'),
        email: document.getElementById('email'),
        phone: document.getElementById('phone'),
        location: document.getElementById('location'),
        linkedin: document.getElementById('linkedin'),
        summary: document.getElementById('summary'),
        experience: document.getElementById('experience'),
        education: document.getElementById('education'),
        skills: document.getElementById('skills')
    };

    var fieldKeys = Object.keys(fields);

    var out = {
        name: document.getElementById('previewName'),
        title: document.getElementById('previewTitle'),
        summary: document.getElementById('previewSummary'),
        experience: document.getElementById('previewExperience'),
        education: document.getElementById('previewEducation'),
        skills: document.getElementById('previewSkills')
    };

    var contactOut = {
        email: document.getElementById('previewEmail'),
        phone: document.getElementById('previewPhone'),
        location: document.getElementById('previewLocation'),
        linkedin: document.getElementById('previewLinkedIn')
    };

    var blocks = {
        summary: cv.querySelector('[data-block="summary"]'),
        experience: cv.querySelector('[data-block="experience"]'),
        education: cv.querySelector('[data-block="education"]'),
        skills: cv.querySelector('[data-block="skills"]')
    };

    var side = cv.querySelector('.cv-side');
    var form = document.querySelector('.cv-form');
    var pill = document.getElementById('livePill');
    var pillLabel = pill ? pill.querySelector('.live-label') : null;
    var progressFill = document.getElementById('progressFill');
    var progressValue = document.getElementById('progressValue');
    var printButton = document.getElementById('printCv');
    var booted = false;

    if (form) {
        form.addEventListener('submit', function (event) {
            event.preventDefault();
        });
    }

    function value(key) {
        var el = fields[key];
        return el ? el.value.trim() : '';
    }

    function renderSkills(container, raw) {
        if (!container) return 0;
        container.innerHTML = '';

        var list = String(raw || '')
            .split(/[,\n]/)
            .map(function (item) { return item.trim(); })
            .filter(Boolean)
            .slice(0, 24);

        list.forEach(function (item) {
            var chip = document.createElement('span');
            chip.className = 'skill';
            chip.textContent = item;
            container.appendChild(chip);
        });

        return list.length;
    }

    function renderEntries(container, raw) {
        if (!container) return 0;

        container.innerHTML = '';

        var groups = String(raw || '')
            .split(/\n\s*\n/)
            .map(function (group) { return group.trim(); })
            .filter(Boolean);

        groups.forEach(function (group) {
            var entry = document.createElement('div');
            entry.className = 'cv-entry';
            var currentList = null;

            group.split('\n').forEach(function (line) {
                var text = line.trim();
                if (!text) return;

                if (/^[-*•·]/.test(text)) {
                    if (!currentList) {
                        currentList = document.createElement('ul');
                        currentList.className = 'cv-bullets';
                        entry.appendChild(currentList);
                    }
                    var item = document.createElement('li');
                    item.textContent = text.replace(/^[-*•·]\s*/, '');
                    currentList.appendChild(item);
                } else {
                    currentList = null;
                    var para = document.createElement('p');
                    para.className = 'cv-entry-line';
                    para.textContent = text;
                    entry.appendChild(para);
                }
            });

            if (entry.childNodes.length) container.appendChild(entry);
        });

        return container.childNodes.length;
    }

    function render() {
        var summary = value('summary');
        var experience = value('experience');
        var education = value('education');

        if (out.name) out.name.textContent = value('fullName') || 'Your Name';
        if (out.title) out.title.textContent = value('jobTitle') || 'Professional Title';

        ['email', 'phone', 'location', 'linkedin'].forEach(function (key) {
            var span = contactOut[key];
            if (!span) return;

            var text = value(key);
            span.textContent = text;

            var item = span.closest('.cv-contact-item');
            if (item) item.hidden = !text;
        });

        if (out.summary) out.summary.textContent = summary;
        if (blocks.summary) blocks.summary.hidden = !summary;

        renderEntries(out.experience, experience);
        if (blocks.experience) blocks.experience.hidden = !experience;

        renderEntries(out.education, education);
        if (blocks.education) blocks.education.hidden = !education;

        var skillCount = renderSkills(out.skills, value('skills'));
        if (blocks.skills) blocks.skills.hidden = skillCount === 0;

        if (side) side.hidden = skillCount === 0 && !education;
        cv.classList.toggle('cv-no-side', skillCount === 0 && !education);

        var filled = fieldKeys.filter(function (key) { return value(key) !== ''; }).length;
        var percent = Math.round((filled / fieldKeys.length) * 100);

        if (progressValue) progressValue.textContent = percent + '%';
        if (progressFill) progressFill.style.width = percent + '%';

        if (pill) pill.setAttribute('data-state', booted ? 'live' : 'sample');
        if (pillLabel) pillLabel.textContent = booted ? 'Live' : 'Sample';

        layoutPrintView();
    }

    var queued = false;

    function scheduleRender() {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(function () {
            queued = false;
            render();
        });
    }

    fieldKeys.forEach(function (key) {
        var el = fields[key];
        if (!el) return;

        ['input', 'change'].forEach(function (type) {
            el.addEventListener(type, function () {
                booted = true;
                scheduleRender();
            });
        });
    });

    /* accent theme */

    var accentDots = document.querySelectorAll('.accent-dot');

    accentDots.forEach(function (dot) {
        dot.addEventListener('click', function () {
            var accent = dot.getAttribute('data-accent');
            if (!accent) return;

            cv.setAttribute('data-accent', accent);

            accentDots.forEach(function (other) {
                other.setAttribute('aria-pressed', other === dot ? 'true' : 'false');
            });
        });
    });

    /* print */

    if (printButton) {
        printButton.addEventListener('click', function () {
            window.print();
        });
    }

    /* on-screen preview of the printed layout */

    var previewSection = document.querySelector('.preview-section');
    var panelPath = document.querySelector('.preview-section .panel-path');
    var printLayoutButton = document.getElementById('printLayout');

    /* the sheet is laid out at true A4 size (210 x 297mm) and zoomed to fit,
       so line breaks and page breaks match the printed PDF exactly */

    var printSheet = document.getElementById('printSheet');
    var pageMarks = document.getElementById('printPageMarks');

    var MM = 96 / 25.4;
    var A4_WIDTH = 210 * MM;
    var A4_HEIGHT = 297 * MM;
    var A4_MARGIN = 12 * MM;

    function renderPageMarks() {
        if (!pageMarks || !cv || !printSheet) return;

        pageMarks.innerHTML = '';

        var scale = parseFloat(printSheet.style.getPropertyValue('--print-scale')) || 1;
        var sheetHeight = cv.getBoundingClientRect().height / scale;

        /* first page's content ends one bottom margin above the sheet's edge */
        var limit = A4_MARGIN + (A4_HEIGHT - 2 * A4_MARGIN);
        var index = 1;

        do {
            var mark = document.createElement('div');
            mark.className = 'page-mark';
            mark.style.top = limit + 'px';

            var label = document.createElement('span');
            label.textContent = 'page ' + index + ' ends';
            mark.appendChild(label);

            pageMarks.appendChild(mark);

            limit += A4_HEIGHT;
            index += 1;
        } while (limit < sheetHeight - 1);
    }

    function layoutPrintView() {
        if (!printSheet || !previewSection || !previewSection.classList.contains('is-print-view')) return;

        var frame = printSheet.parentElement;
        if (!frame) return;

        var frameStyle = window.getComputedStyle(frame);
        var available = frame.clientWidth
            - parseFloat(frameStyle.paddingLeft || 0)
            - parseFloat(frameStyle.paddingRight || 0);
        if (!available) return;

        var scale = Math.min(1, available / A4_WIDTH);
        printSheet.style.setProperty('--print-scale', scale.toFixed(4));

        renderPageMarks();
    }

    if (previewSection && printLayoutButton) {
        printLayoutButton.addEventListener('click', function () {
            var on = previewSection.classList.toggle('is-print-view');
            printLayoutButton.setAttribute('aria-pressed', on ? 'true' : 'false');
            if (panelPath) {
                panelPath.textContent = on ? 'cv --preview --print' : 'cv --preview --live';
            }
            if (on) layoutPrintView();
        });
    }

    var printResizeQueued = false;

    window.addEventListener('resize', function () {
        if (!previewSection || !previewSection.classList.contains('is-print-view') || printResizeQueued) return;

        printResizeQueued = true;
        window.requestAnimationFrame(function () {
            printResizeQueued = false;
            layoutPrintView();
        });
    });

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(layoutPrintView);
    }
})();
