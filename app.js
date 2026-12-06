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
       Dark / light theme
       --------------------------------------------------------- */

    var rootEl = document.documentElement;
    var themeToggle = document.querySelector('.theme-toggle');

    var syncThemeToggle = function () {
        if (!themeToggle) return;
        var light = rootEl.getAttribute('data-theme') === 'light';
        themeToggle.setAttribute('aria-pressed', light ? 'true' : 'false');
        themeToggle.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    };

    if (themeToggle) {
        syncThemeToggle();

        themeToggle.addEventListener('click', function () {
            var next = rootEl.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
            rootEl.setAttribute('data-theme', next);

            try {
                localStorage.setItem('devcv-theme', next);
            } catch (e) { }

            syncThemeToggle();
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

            /* the print layout preview is a copy of the document, so it has to
               be rebuilt to pick up the new accent colour */
            layoutPrintView();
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

    /* the pages are laid out at true A4 size (210 x 297mm) and zoomed to fit,
       so line breaks and page breaks match the printed PDF exactly */

    var printSheet = document.getElementById('printSheet');
    var printPages = document.getElementById('printPages');

    var MM = 96 / 25.4;
    var A4_WIDTH = 210 * MM;
    var A4_HEIGHT = 297 * MM;
    var A4_MARGIN = 12 * MM;
    var A4_CONTENT = A4_HEIGHT - 2 * A4_MARGIN;

    function createPage() {
        var el = document.createElement('article');
        el.className = 'cv-doc cv-page';
        if (cv.hasAttribute('data-accent')) el.setAttribute('data-accent', cv.getAttribute('data-accent'));
        if (cv.classList.contains('cv-no-side')) el.classList.add('cv-no-side');

        var grid = document.createElement('div');
        grid.className = 'cv-grid';

        var main = document.createElement('div');
        main.className = 'cv-main';

        grid.appendChild(main);
        el.appendChild(grid);
        printPages.appendChild(el);

        return { el: el, grid: grid, main: main, body: 0 };
    }

    /* has this node dropped below the bottom 12 mm margin of its page? */
    function overflow(page, node) {
        var limit = page.el.getBoundingClientRect().top + A4_MARGIN + A4_CONTENT;
        return node.getBoundingClientRect().bottom > limit + 0.75;
    }

    /* One sheet per printed page. The 12 mm @page margin repeats on every page
       of the PDF, so the preview can only show that whitespace by handing the
       content out to page-sized sheets. Breaks fall where @media print allows
       them: before a block, between roles (.cv-entry keeps itself whole) and
       between the skills and education blocks of the tinted box. */
    function splitPages() {
        if (!printPages || !cv) return;

        printPages.innerHTML = '';

        /* a copy of the live document, without ids, so the real CV stays the
           one that prints (this copy is hidden again by @media print) */
        var source = cv.cloneNode(true);
        source.removeAttribute('id');
        Array.prototype.forEach.call(source.querySelectorAll('[id]'), function (node) {
            node.removeAttribute('id');
        });

        var page = createPage();
        /* the block wrapper the last role went into, so roles of one block stay
           inside one section with one heading */
        var tail = null;

        function nextPage() {
            page = createPage();
            tail = null;
        }

        function placeBlock(block) {
            page.main.appendChild(block);

            if (page.body > 0 && overflow(page, block)) {
                block.remove();
                nextPage();
                page.main.appendChild(block);
            }

            page.body += 1;
        }

        function placeRole(block, title, entry) {
            var reuse = tail && tail.block === block;
            var wrapper = reuse ? tail.wrapper : null;
            var entries = reuse ? tail.entries : null;

            if (!reuse) {
                wrapper = block.cloneNode(false);
                wrapper.removeAttribute('hidden');
                entries = document.createElement('div');
                entries.className = 'cv-entries';
                wrapper.appendChild(entries);
                page.main.appendChild(wrapper);
                tail = { block: block, wrapper: wrapper, entries: entries };
            }

            if (title) wrapper.insertBefore(title, entries);
            entries.appendChild(entry);

            if (page.body > 0 && overflow(page, entry)) {
                entry.remove();
                if (title) title.remove();
                if (!reuse) {
                    wrapper.remove();
                    tail = null;
                }
                nextPage();
                placeRole(block, title, entry);
                return;
            }

            page.body += 1;
        }

        function startAside(cutTop) {
            var aside = document.createElement('aside');
            aside.className = cutTop ? 'cv-side cv-side--cut-top' : 'cv-side';
            page.grid.appendChild(aside);
            return aside;
        }

        function placeAside(blocks) {
            var index = 0;
            var continued = false;

            while (index < blocks.length) {
                var aside = startAside(continued);

                while (index < blocks.length) {
                    aside.appendChild(blocks[index]);

                    if (overflow(page, blocks[index])) {
                        if (aside.childNodes.length > 1) {
                            /* the box continues on the next page */
                            blocks[index].remove();
                            break;
                        }

                        if (page.body > 0) {
                            /* no room for the box here: start it on a new page */
                            blocks[index].remove();
                            aside.remove();
                            nextPage();
                            aside = startAside(continued);
                            aside.appendChild(blocks[index]);
                        }
                    }

                    index += 1;
                }

                page.body += 1;

                if (index < blocks.length) {
                    aside.classList.add('cv-side--cut-bottom');
                    continued = true;
                    nextPage();
                }
            }
        }

        var head = source.querySelector('.cv-head');
        if (head) page.el.insertBefore(head, page.grid);

        Array.prototype.forEach.call(source.querySelectorAll('.cv-main > .cv-block'), function (block) {
            if (block.hasAttribute('hidden')) return;

            var roles = block.querySelectorAll('.cv-entries > .cv-entry');

            if (!roles.length) {
                placeBlock(block);
                return;
            }

            var title = block.querySelector('.cv-block-title');

            Array.prototype.forEach.call(roles, function (entry, index) {
                placeRole(block, index === 0 ? title : null, entry);
            });
        });

        var sideBlocks = Array.prototype.filter.call(
            source.querySelectorAll('.cv-side > .cv-block'),
            function (block) { return !block.hasAttribute('hidden'); }
        );

        if (sideBlocks.length) placeAside(sideBlocks);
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

        /* paginate unzoomed, so a sheet measures a true 297 mm, then zoom it */
        printSheet.style.setProperty('--print-scale', '1');
        splitPages();

        var scale = Math.min(1, available / A4_WIDTH);
        printSheet.style.setProperty('--print-scale', scale.toFixed(4));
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
