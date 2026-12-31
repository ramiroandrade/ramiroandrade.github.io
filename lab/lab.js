// Prototype scripts for /lab/ (ideas for the home)
(function () {
    var set = document.documentElement.dataset, hero = document.querySelector('.lab-hero');
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    var mix = function (a, b, t) { return a + (b - a) * t; };
    [].forEach.call(document.querySelectorAll('.lab-switch a'), function (a) {
        var p = a.dataset.set.split('='), q = { hero: set.hero, cards: set.cards };
        if (q[p[0]] === p[1]) a.setAttribute('aria-current', 'true');
        q[p[0]] = p[1];
        a.href = '/lab/?hero=' + q.hero + '&cards=' + q.cards + (p[0] === 'cards' ? '#last-projects' : '');
    });
    // on mobile there is room for one menu: the one of the section on screen
    new IntersectionObserver(function (e) { set.on = e[e.length - 1].isIntersecting ? 'cards' : 'hero'; }, { rootMargin: '-50% 0px -50% 0px' }).observe(document.querySelector('.lab-work'));
    var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    // runs draw(seconds since the last frame, clock) only while the element is on screen
    function loop(el, draw) {
        var on = false, id = 0, last = 0, clock = 0;
        function frame(t) { id = 0; var dt = Math.min((t - last) / 1000, .05); last = t; clock += dt; draw(dt, clock); go(); }
        function go() { if (on && !id && !still) id = requestAnimationFrame(frame); }
        new IntersectionObserver(function (e) { on = e[e.length - 1].isIntersecting; last = performance.now(); go(); }).observe(el);
    }
    ({ 1: headline, 2: headline, 3: layers })[set.hero]();
    if (set.cards === 'b') carousel();
    if (set.cards === 'c' || set.cards === 'd') world();

    function program(gl, vs, fs) {
        var pr = gl.createProgram();
        [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error('ERROR ' + gl.getShaderInfoLog(o)); gl.attachShader(pr, o); });
        gl.linkProgram(pr); gl.useProgram(pr);
        return new Proxy({ pr: pr }, { get: function (c, n) { return n in c ? c[n] : (c[n] = gl.getUniformLocation(pr, n)); } });
    }

    // Heroes 1 and 2 · the words show what they mean. "complex" is untangled into handwriting (1) or made of particles (2)
    function headline() {
        var dust = set.hero === '2';
        var h1 = hero.querySelector('h1'); h1.setAttribute('aria-label', h1.textContent);
        // Hero 1 wears a red winter hat with the club's badge (arsenal.svg). cap() below places its parts
        var CAP = dust ? '' : '<g class="cap" stroke-linejoin="round" stroke-linecap="round"><path fill="#E1121B" stroke="#9B070E" stroke-width="1.6"/><path fill="none" stroke="#B50C14" stroke-width="1.7"/><path fill="#C20A13" stroke="#8E060C" stroke-width="1.4"/><path fill="none" stroke="#9F070F" stroke-width="1.6"/>' +
            '<image href="/lab/assets/img/lab/arsenal.svg" x="-11" y="-13" width="22" height="26"/></g>';
        var FACE = dust ? [33, 6, 8.5, 'M22 49q18 18 36 0', 6] : [42, 5.5, 7.5, 'M24 56q16 14 32 0', 5.5];
        h1.innerHTML = '<span aria-hidden="true">A product <span class="sel"><i class="sel__guide sel__guide--top"></i><i class="sel__guide"></i><span class="sel__box">designer<b></b><b></b><b></b><b></b></span>' +
            '<span class="sel__cursor"><svg viewBox="0 0 24 26"><path d="M2 1.500 21 12.500 12 14.500 7.500 23z" fill="#6C9DFF" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg><em>Ramiro</em></span></span>' +
            ' who <span class="nb">enj<span class="o"><svg viewBox="0 0 80 80"><g class="look">' + [28, 52].map(function (x) { return '<ellipse class="eye" cx="' + x + '" cy="' + FACE[0] + '" rx="' + FACE[1] + '" ry="' + FACE[2] + '" fill="#22280c"/>'; }).join('') + '<path d="' + FACE[3] + '" fill="none" stroke="#22280c" stroke-width="' + FACE[4] + '" stroke-linecap="round"/></g>' + CAP + '</svg></span>ys</span>' +
            ' creating solutions that simplify the <span class="tangle' + (dust ? ' tangle--dust' : '') + '"><span class="tangle__word">complex</span>' + (dust ? '' : '<canvas></canvas>') + '</span></span>';
        var q = function (s) { return h1.querySelector(s); }, box = q('.sel__box'), cursor = q('.sel__cursor'), guides = h1.querySelectorAll('.sel__guide'), look = q('.look'), eyes = h1.querySelectorAll('.eye');
        var word = q('.tangle__word'), complex = dust ? particles() : pen();
        addEventListener('resize', function () { complex.measure(); draw(0, 0); }); if (document.fonts) document.fonts.ready.then(function () { complex.measure(); draw(0, 0); });

        // One line that is a tangle and then handwriting: the strokes of a script font (script.js), always with the same thickness
        function pen() {
            var F = LabScript, cv = q('.tangle canvas'), g = cv.getContext('2d'), X, base, W, size, k, was = '', sum = 0; word.style.width = (F.w * F.x + .12).toFixed(3) + 'em';
            var strokes = F.s.map(function (a) { var o = []; for (var i = 0; i < a.length; i += 2) o.push([a[i] / 500, a[i + 1] / 500]); o.at = o.map(function (p, i) { if (i) sum += Math.hypot(p[0] - o[i - 1][0], p[1] - o[i - 1][1]); return sum; }); return o; });
            return {
                measure: function () { var st = getComputedStyle(word), c = document.createElement('canvas').getContext('2d'); size = parseFloat(st.fontSize); W = word.offsetWidth; if (!W) return; c.font = st.fontWeight + ' ' + size + 'px ' + st.fontFamily; var f = c.measureText('x'), h = word.offsetHeight; base = (h - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent; X = size * F.x; k = Math.min(devicePixelRatio || 1, 3); was = '';
                    cv.width = (W + size * 1.6) * k; cv.height = (h + size * 1.6) * k; cv.style.width = W + size * 1.6 + 'px'; cv.style.height = h + size * 1.6 + 'px'; cv.style.left = cv.style.top = -size * .8 + 'px'; },
                draw: function (dt, t, u) {
                    if (!W) return; var CY = 14, back = smooth((u - (CY - 1.3)) / 1.3), n = strokes.length, rest = still || (u > 1.7 + 1.0 + 1.6 && u < CY - 1.3); if (rest && was === 'rest') return; was = rest ? 'rest' : '';
                    g.setTransform(k, 0, 0, k, size * .8 * k, size * .8 * k); g.clearRect(-size, -size, W + size * 3, cv.height / k + size); g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = Math.max(1.4, size * F.pen);
                    strokes.forEach(function (o, i) {
                        var a = rest ? 1 : smooth((u - 1.7 - i / n) / 1.5) * (1 - back); g.beginPath();
                        o.forEach(function (p, j) {
                            var v = o.at[j] / sum, amp = Math.sin(Math.min(1, v * 6) * Math.PI / 2) * Math.sin(Math.min(1, (1 - v) * 6) * Math.PI / 2);
                            var x = (.08 + .84 * v + amp * (.09 * Math.sin(v * 47 + t * .9) + .045 * Math.sin(v * 81 + 2))) * W, y = base - size * .25 + amp * size * (.40 * Math.cos(v * 53 + 1 + t * .7) + .16 * Math.sin(v * 91));
                            x = mix(x, (p[0]) * X + size * .06, a); y = mix(y, base - p[1] * X, a);
                            if (j) g.lineTo(x, y); else g.moveTo(x, y);
                        }); g.stroke();
                    });
                }, cycle: 14, rest: 5 };
        }

        // Small particles that float around the title and come together as the word
        function particles() {
            var pin = hero.querySelector('.lab-pin'), cv = document.createElement('canvas'), x = cv.getContext('2d'), list = [], k = 1, W, H, ww; cv.className = 'dust'; pin.insertBefore(cv, pin.querySelector('.wrapper'));
            var boom = false;
            var TINT = ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#CFEFD8', '#A9D8F5', '#D8F26B'], n0 = innerWidth < 768 ? 2000 : 4600;
            return {
                burst: function () { boom = true; },
                measure: function () {
                    k = Math.min(devicePixelRatio || 1, 2); W = pin.clientWidth; H = pin.clientHeight; cv.width = W * k; cv.height = H * k; ww = word.offsetWidth; if (!ww) return;
                    var st = getComputedStyle(word), size = parseFloat(st.fontSize), box = word.getBoundingClientRect(), P = pin.getBoundingClientRect(), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), rg = document.createRange(), hh = word.offsetHeight; c.width = Math.ceil(ww * 2); c.height = Math.ceil(hh * 2); g.scale(2, 2); g.font = st.fontWeight + ' ' + size + 'px ' + st.fontFamily;
                    var f = g.measureText('x'), base = (hh - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent; 'complex'.split('').forEach(function (l, i) { rg.setStart(word.firstChild, i); rg.setEnd(word.firstChild, i + 1); g.fillText(l, rg.getBoundingClientRect().left - box.left, base); });
                    var d = g.getImageData(0, 0, c.width, c.height).data, ink = []; for (var i = 3; i < d.length; i += 4) if (d[i] > 140) ink.push((i - 3) / 4);
                    var ox = box.left - P.left, oy = box.top - P.top; list = [];
                    for (i = 0; i < n0; i++) { var q = ink[Math.floor((i + Math.random()) / n0 * ink.length)] || 0, a = Math.random() * 6.283, far = Math.pow(Math.random(), .75), tx = ox + (q % c.width) / 2, ty = oy + Math.floor(q / c.width) / 2, fx = ox + ww / 2 + Math.cos(a) * far * W * .40, fy = oy + hh / 2 + Math.sin(a) * far * H * .34;
                        list.push({ tx: tx, ty: ty, fx: fx, fy: fy, r: .35 + Math.pow(Math.random(), 4) * .75, p: Math.random() * 6.283, s: .5 + Math.random(), d: clamp((tx - ox) / ww, 0, 1) * .5 + Math.random() * .5, c: TINT[i % TINT.length], a: .35 + Math.random() * .6, vx: 0, vy: 0 }); }
                },
                draw: function (dt, t, u) {
                    var CY = 12, out = smooth((u - (CY - .5)) / .5), solid = still ? 1 : smooth((u - 4.7) / .6) * (1 - smooth((u - (CY - 1.7)) / .35)); word.style.opacity = solid.toFixed(3); if (still || !W) return x.clearRect(0, 0, cv.width, cv.height);
                    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); var R = parseFloat(getComputedStyle(word).fontSize) / 86;
                    list.forEach(function (o) {
                        var e = smooth((u - 1.6 - o.d * 1.3) / 1.7) * (1 - smooth((u - (CY - 1.5) - o.d * .3) / 1.2)), w = Math.sin(e * Math.PI), a = e < .999 ? 1 : 0;
                        var fx = o.fx + Math.sin(t * .30 * o.s + o.p) * 26 + Math.sin(t * .13 + o.p * 3) * 18, fy = o.fy + Math.cos(t * .26 * o.s + o.p * 2) * 22, X = mix(fx, o.tx, e) + Math.sin(o.p + e * 5) * w * 34, Y = mix(fy, o.ty, e) + Math.cos(o.p * 1.7 + e * 5) * w * 26;
                        if (boom) { o.vx = o.x - fx; o.vy = o.y - fy; o.q = 2.2 + Math.random() * 3; } var q = Math.exp(-dt * (o.q || 3)); o.vx *= q; o.vy *= q; o.x = X + o.vx; o.y = Y + o.vy;      // it flies from where it was to where it floats
                        var al = mix(o.a * (.7 + .3 * Math.sin(t * o.s * 1.4 + o.p)), .95, e) * (1 - solid * .999 * e), z = mix(o.r, .70, e) * Math.max(.7, R); if (al < .01) return; x.globalAlpha = al; x.fillStyle = o.c; x.beginPath(); x.arc(o.x, o.y, z, 0, 6.3); x.fill();
                    }); boom = false;
                }, cycle: 12, rest: 5.4 };
        }
        var hot = 0, held = 0, clock = 0, lx = 0, ly = 0, tx = 0, ty = 0, blink = 2;
        q('.tangle').addEventListener('pointerenter', function () { hot = 1; if (dust && held > 2) { held = 0; complex.burst(); } }); q('.tangle').addEventListener('pointerleave', function () { hot = 0; if (!dust) held = 1.2; });
        q('.sel').addEventListener('pointerenter', function () { if (clock > 3.4) clock = 0; });
        addEventListener('pointermove', function (e) { var r = q('.o').getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); tx = dx / d * k * 10; ty = dy / d * k * (dust ? 8 : 5); });
        // The hat in 3D: a knitted dome and its cuff around the head (radius 40), turned as much as the face has moved
        function cap(x, y) {
            var part = q('.cap').children, yaw = Math.asin(x / 40), pitch = .12 - Math.asin(y / 40), c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), LOW = -6, HIGH = -23, BASE = -20, TOP = 31, R = 41, C = 43;
            function at(a, b, r) { var X = r * Math.sin(a), d = r * Math.cos(a), Z = d * c - X * s; return [40 + X * c + d * s, 40 + b * cp - Z * sp, Z]; }
            function dome(a, up) { return at(a, BASE - TOP * Math.sin(up), R * Math.cos(up)); }
            function path(l) { return l.length < 2 ? '' : 'M' + l.map(function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join('L'); }
            function list(n, f) { var o = []; for (var i = 0; i <= n; i++) o.push(f(i / n)); return o; }
            function front(b, r, way) { return list(20, function (t) { return at((t - .5) * Math.PI * way - yaw, b, r); }); }
            function ribs(step, f) { var d = ''; for (var a = -Math.PI; a < Math.PI; a += step) d += path(f(a).filter(function (p) { return p[2] > 3; })); return d; }
            var base = 40 + BASE * cp, h = Math.hypot(TOP * cp, R * sp);
            part[0].setAttribute('d', path(front(BASE, R, 1)) + list(24, function (t) { var a = t * Math.PI; return 'L' + (40 + R * Math.cos(a)).toFixed(2) + ' ' + (base - h * Math.sin(a)).toFixed(2); }).join('') + 'z');
            part[1].setAttribute('d', ribs(Math.PI / 9, function (a) { return list(12, function (t) { return dome(a + .17, t * 1.45); }); }));
            part[2].setAttribute('d', path(front(LOW, C, 1).concat(front(HIGH, C, -1))) + 'z');
            part[3].setAttribute('d', ribs(Math.PI / 16, function (a) { return [at(a, LOW - 2.5, C), at(a, HIGH + 2.5, C)]; }));
            var b = at(0, (LOW + HIGH) / 2 - 1.5, C); part[4].setAttribute('transform', 'translate(' + b[0].toFixed(2) + ' ' + b[1].toFixed(2) + ') skewY(' + (-x * .3).toFixed(2) + ') scale(' + (c * .95).toFixed(3) + ' .95)');
            q('.cap').setAttribute('transform', 'rotate(' + (-6 + x * .25).toFixed(2) + ' 40 40)');
        }
        function draw(dt, t) {
            // "designer": crooked, then a cursor takes the corner and lines it up with the other words
            clock = (clock + dt) % 10; var c = still ? 5 : clock, tilt = 8 * smooth(c / .5) * (1 - smooth((c - 1.6) / .9)), w = box.offsetWidth, h = box.offsetHeight, a = tilt * Math.PI / 180;
            box.style.transform = 'rotate(' + tilt.toFixed(3) + 'deg)';
            var ox = w, oy = h * .82, vy = h * .10 - oy, px = w * Math.cos(a) - vy * Math.sin(a), py = oy + w * Math.sin(a) + vy * Math.cos(a);     // the corner it holds
            var come = smooth((c - .5) / .9) * (1 - smooth((c - 3) / 1)), away = [w + h * .55, h * -.5];
            if (still) come = 0;
            cursor.style.transform = 'translate(' + (mix(away[0], px, come) - w).toFixed(1) + 'px,' + mix(away[1], py, come).toFixed(1) + 'px)';
            cursor.style.opacity = smooth(come * 3).toFixed(2);
            var g = smooth((c - 2.15) / .3) * (1 - smooth((c - 2.9) / .5)); [].forEach.call(guides, function (e) { e.style.opacity = still ? 0 : g; e.style.transform = 'scaleX(' + smooth((c - 2.1) / .45).toFixed(3) + ')'; });
            // the face looks at the cursor and blinks
            lx += (tx - lx) * .14; ly += (ty - ly) * .14; look.setAttribute('transform', 'translate(' + lx.toFixed(2) + ' ' + ly.toFixed(2) + ')'); if (!dust) cap(lx, ly);
            blink -= dt; if (blink < -.16) blink = 2 + Math.random() * 3; [].forEach.call(eyes, function (e) { e.setAttribute('ry', blink < 0 ? 1.2 : FACE[2]); });
            held = hot ? (dust ? (held < 1.5 ? Math.min(1.5, held + dt) : held + dt) : held > 3 ? 0 : Math.max(0, held - dt * 4)) : (held + dt) % complex.cycle; if (held >= complex.cycle) held = 0; complex.draw(dt, t, still ? complex.rest : held);
        }
        complex.measure();
        draw(0, 0); loop(hero, draw);
    }

    // How far the visitor has scrolled through a pinned hero, 0 to 1
    function scrolled() { var room = hero.offsetHeight - hero.querySelector('.lab-pin').offsetHeight; return room > 10 ? clamp(-hero.getBoundingClientRect().top / (room * .86), 0, 1) : 1; }

    // Hero 3 · the layers of an app that become one simple screen (drawn by stack.js) --------
    function layers() {
        var cv = hero.querySelector('.stack'), show = null, at = 0, mx = 0, my = 0, tx = 0, ty = 0, W, H, tall = 700, n = 7;
        hero.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } });
        function draw(dt, t) {
            at += (scrolled() - at) * (dt ? 1 - Math.exp(-dt * 9) : 1); mx += (tx - mx) * (1 - Math.exp(-dt * 4)); my += (ty - my) * (1 - Math.exp(-dt * 4)); if (!show) return;
            var e = smooth(at), L = [], k = innerWidth < 768 ? Math.min(H / 980, W / 560) : Math.min(1, H / 900, innerWidth / 1180);
            for (var i = 0; i < n; i++) {
                var x = 1 - smooth(at * 1.35 - i * .045), work = i === 1 || i === 2;
                L.push({ z: mix(i * .6, (i - (n - 1) / 2) * 104, x) + Math.sin(t * 1.1 + i * 1.2) * 4 * x, a: work ? clamp(x * 3, 0, 1) : 1, g: clamp(x * 1.7 - .3, 0, 1), th: mix(.03, 1, x), sh: x });
            }
            show({ w: W, h: H, s: k * 700 / tall * mix(.80, .97, e), flat: smooth((at - .55) / .45), rx: mix(56, 6, e) - my * 3, ry: mix(0, -24, e) + mx * 5, rz: mix(-38, 3, e) + Math.sin(t * .6) * .5 }, L);
        }
        function size() { W = cv.clientWidth; H = cv.clientHeight; draw(0, 0); }
        (document.fonts ? Promise.all([document.fonts.load('500 20px Satoshi'), document.fonts.load('400 20px Satoshi'), document.fonts.load('300 20px Satoshi'), document.fonts.ready]) : Promise.resolve()).catch(function () {}).then(function () { LabStack.phone(function (scene) { tall = scene.h; show = LabStack.create(cv, scene); size(); }); });
        addEventListener('resize', size); size(); loop(hero, draw);
    }

    // Cards · carousel ------------------------------------------------------
    function carousel() {
        var root = document.querySelector('.carousel'), stage = root.querySelector('.carousel__stage'), cards = [].slice.call(stage.querySelectorAll('.ccard')), n = cards.length;
        var pos = 0, from = 0, to = 0, start = 0, time = 1500, id = 0;
        var ease = function (t) { return 1 - Math.pow(1 - Math.pow(t, 1.45), 3.6); };          // sets off gently and takes its time to settle
        var shades = cards.map(function (c) { return c.querySelector('.ccard__shade'); });
        function place() {
            var w = cards[0].offsetWidth, R = innerWidth < 768 ? w * .74 : w * .82;
            cards.forEach(function (c, i) {
                var a = (i - pos) / n * Math.PI * 2, s = Math.sin(a), k = Math.cos(a);
                c.style.transform = 'translate3d(' + (s * R).toFixed(3) + 'px,' + ((1 - k) * 14).toFixed(3) + 'px,' + ((k - 1) * R * .62).toFixed(3) + 'px) rotateY(' + (s * -22).toFixed(4) + 'deg) rotateZ(' + (s * 5.5).toFixed(4) + 'deg)';
                c.style.zIndex = Math.round(k * 100) + 100;
                c.classList.toggle('is-front', k > .97);
                shades[i].style.opacity = ((1 - k) * .34).toFixed(4);
            });
        }
        function front() { return ((Math.round(to) % n) + n) % n; }
        function go(target) { from = pos; to = target; start = performance.now(); if (still) { pos = to; return place(); } if (!id) id = requestAnimationFrame(frame); }
        function frame(t) { var p = clamp((t - start) / time, 0, 1); pos = mix(from, to, ease(p)); place(); id = p < 1 ? requestAnimationFrame(frame) : 0; }
        function show(i) { var d = ((i - front()) % n + n) % n; go(to + (d > n / 2 ? d - n : d)); }
        cards.forEach(function (c, i) {
            c.addEventListener('click', function (e) {
                if (moved) return e.preventDefault();
                if (i !== front()) { e.preventDefault(); show(i); }          // a side card comes to the front first
            });
            c.addEventListener('focus', function () { if (c.matches(':focus-visible') && i !== front()) show(i); });
        });
        var x0 = null, moved = false;
        stage.addEventListener('pointerdown', function (e) { x0 = e.clientX; moved = false; });
        addEventListener('pointerup', function (e) {
            if (x0 === null) return;
            var d = e.clientX - x0; x0 = null;
            if (Math.abs(d) > 40) { moved = true; go(to + (d < 0 ? 1 : -1)); setTimeout(function () { moved = false; }, 50); }
        });
        addEventListener('pointercancel', function () { x0 = null; });
        [].forEach.call(root.querySelectorAll('[data-go]'), function (b) { b.addEventListener('click', function () { go(to + +b.dataset.go); }); });
        place(); addEventListener('resize', place);
    }

    // Cards · world: one floor that turns to the next project as you scroll ----
    function world() {
        var root = document.querySelector('.world'), stage = root.querySelector('.world__stage'), view = stage.querySelector('.world__view'), cv = view.querySelector('canvas'), devs = [].slice.call(stage.querySelectorAll('.world__dev')), texts = [].slice.call(stage.querySelectorAll('.world__text')), n = texts.length;
        var steps = stage.querySelectorAll('[data-step]'), site = null, open = 1, hidden = false, cut = set.cards === 'd' ? stage.querySelector('.world__cut') : null, pos = 0, v = 0, to = -1, W, H, cx, cy, R, dirty = true;
        texts.forEach(function (a) {
            var t = a.querySelector('.world__title'), k = 0, words = t.textContent.split(' '); a.setAttribute('aria-label', (a.querySelector('.label-caps') ? a.querySelector('.label-caps').textContent + ': ' : '') + t.textContent);
            t.innerHTML = words.map(function (w) { return '<span>' + w.split('').map(function (l) { return '<i style="--i:' + k++ + '">' + l + '</i>'; }).join('') + '</span>'; }).join(' ');
        });
        var gl = cv.getContext('webgl', { alpha: false, antialias: false }), u;
        if (gl) {
            u = program(gl, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }',
                'precision highp float; uniform vec2 size, c; uniform float R, pos, k;' +
                'void main() { vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / k, q = p - c - vec2(0., R); vec2 s = size / k;' +
                '  float turn = 1.5707963, a = atan(q.x, -q.y), i = floor(a / turn + pos + .5); a -= (i - pos) * turn; float l = length(q), u = min(s.y, s.x * 1.1);' +
                '  vec2 w = vec2(l * sin(a), l * cos(a) - R) / u;' +                       // this side of the wheel, seen upright
                '  float o = .0549 + .060 * exp(-dot(w - vec2(0., .02), w - vec2(0., .02)) * 7.);' +
                '  o = mix(.0549, o, smoothstep(0., .16, p.y / s.y) * smoothstep(0., .20, 1. - p.y / s.y));' +          // into the page
                '  float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(vec3(o) * vec3(1., 1.005, 1.03) + (g - .5) * .010, 1.); }');
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        }
        function draw(dt, t) {
            devs.forEach(function (d, i) {
                var th = (i - pos) * 90, near = Math.abs(th) < 85; d.style.visibility = near ? '' : 'hidden'; if (!near) return;
                d.style.transform = 'translate(' + (cx - d.offsetWidth / 2).toFixed(2) + 'px,' + (cy - d.offsetHeight / 2 + R).toFixed(2) + 'px) rotate(' + th.toFixed(3) + 'deg) translate(0,' + (-R + Math.sin(t * 1.2) * 7).toFixed(2) + 'px) rotate(' + clamp(v * -5, -14, 14).toFixed(2) + 'deg)';
            });
            if (site) apart(dt, t);
            if (!gl || !dirty) return; dirty = false;
            gl.uniform2f(u.size, cv.width, cv.height); gl.uniform2f(u.c, cx, cy); gl.uniform1f(u.R, R); gl.uniform1f(u.pos, pos); gl.uniform1f(u.k, cv.width / W); gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        // gub.uy in layers: the base comes up from below and its components come down from above, one after the other
        function apart(dt, t) {
            var away = to !== 2; open = still ? (away ? 1 : 0) : away ? Math.min(1, open + dt * 1.5) : Math.max(0, open - dt * .60); var gone = open >= 1; if (gone && hidden) return; hidden = gone;
            var q = 1 - open, w = devs[2].offsetWidth, s = w / 1500, far = (H * .5 + w * .75) / s, f = still ? 0 : 1;
            // every piece moves without stopping: it arrives while the whole stack is already closing and turning
            var x = .5 + .5 * Math.cos(Math.PI * clamp((q - .16) / .84, 0, 1)), come = function (at, side) { var p = clamp((q - at) / .74, 0, 1); return side * far * (1 - p) * (1 - p); };
            site({ w: W, h: H, ox: cx - W / 2, oy: cy - H / 2 + mix(0, 26, x), s: s * mix(1, .84, x), flat: 1 - Math.min(1, x * 3), rx: mix(26, 56, x) + f * Math.sin(t * .7) * .6, ry: mix(-19, 0, x), rz: mix(8, 0, x) }, [
                { z: mix(0, -330, x), sh: x, y: come(0, 1), a: gone ? 0 : 1, g: 0, th: 1 },
                { z: mix(2, -110, x), sh: x, y: come(.05, 1), a: gone ? 0 : clamp(x * 4, 0, 1), g: clamp(x * 3, 0, 1), th: 1 },
                { z: mix(3, 110, x), sh: x, y: come(.12, -1), a: gone ? 0 : clamp(x * 12, 0, 1), g: 0, th: mix(.03, 1, x) },
                { z: mix(4, 330, x), y: come(.24, -1), a: gone ? 0 : 1, g: 0, th: mix(.03, 1, x) }]);
        }
        if (cut) { devs[2].dataset.size = '1480x1160'; devs[2].querySelector('img').hidden = true; cut.hidden = false; var shot = new Image(); shot.onload = function () { site = LabStack.create(cut, LabStack.site(shot)); draw(0, 0); }; shot.src = '/lab/assets/img/lab/gubuy-flat.webp'; }
        function size() {
            W = view.clientWidth; H = stage.clientHeight; var col = stage.clientWidth, small = W < 768, k = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * k; cv.height = H * k; if (gl) gl.viewport(0, 0, cv.width, cv.height);
            var box = small ? [col, H * .36] : [col * .45, Math.min(H * .66, 600)];
            cx = small ? W * .5 : (W + col) / 2 - box[0] / 2; cy = H * (small ? .32 : .5); R = Math.max(cx, W - cx) * 1.03 + H - cy + 10;
            devs.forEach(function (d) { var z = d.dataset.size.split('x'), r = z[0] / z[1]; d.style.width = Math.min(box[0], box[1] * r) * (d.dataset.scale || 1) + 'px'; d.style.aspectRatio = r; });
            dirty = true; draw(0, 0);
        }
        // One gesture, one project: it takes a clear scroll to change, a long one doesn't run through several, and the page then settles on it
        var lastY = scrollY, idle = 0, finger = false, entering = true, turned = 0;
        function place() { var b = root.getBoundingClientRect(); return { top: b.top, room: b.height - H, f: -b.top / (b.height - H) * (n - 1) }; }
        function pick() {
            var p = place(), f = clamp(p.f, 0, n - 1), way = scrollY - lastY, need = entering ? .95 : .42, i = to; lastY = scrollY;
            if (to < 0) i = Math.round(f); else if (p.f <= 0) i = 0; else if (p.f >= n - 1) i = n - 1; else if (performance.now() - turned > 1300) { if (way > 0 && f > to + need) i = to + 1; else if (way < 0 && f < to - need) i = to - 1; }
            clearTimeout(idle); idle = setTimeout(settle, 150); if (i === to) return; if (to >= 0) turned = performance.now(); to = i;
            texts.forEach(function (a, j) { a.classList.toggle('is-on', j === i); });
            steps[0].disabled = i === 0; steps[1].disabled = i === n - 1;
            if (still) { pos = i; dirty = true; draw(0, 0); }
        }
        function go(i) { var p = place(); turned = 0; scrollTo({ top: scrollY + p.top + p.room * i / (n - 1), behavior: still ? 'auto' : 'smooth' }); }
        function settle() {
            if (finger) return; var p = place(); if (p.top > 2 || p.top < -p.room - 2) { entering = true; return; }
            var off = Math.abs(p.f - to); if (entering || off > .42 || (turned && off > .01)) { entering = false; go(to); } turned = 0;
        }
        addEventListener('touchstart', function () { finger = true; }, { passive: true }); ['touchend', 'touchcancel'].forEach(function (e) { addEventListener(e, function () { finger = false; clearTimeout(idle); idle = setTimeout(settle, 130); }, { passive: true }); });
        [].forEach.call(steps, function (b) { b.addEventListener('click', function () { go(clamp(to + +b.dataset.step, 0, n - 1)); }); });
        new ResizeObserver(size).observe(stage); size(); pick(); pos = to; addEventListener('scroll', pick, { passive: true });
        loop(stage, function (dt, t) {
            var d = to - pos; if (Math.abs(d) > .0002 || Math.abs(v) > .0002) { for (var k = 0; k < 3; k++) { v += ((to - pos) * 24 - v * 7.6) * dt / 3; pos += v * dt / 3; } dirty = true; } else { pos = to; v = 0; }
            draw(dt, t);
        });
    }
})();
