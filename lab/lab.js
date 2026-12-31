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
    var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    // runs draw(seconds since the last frame, clock) only while the element is on screen
    function loop(el, draw) {
        var on = false, id = 0, last = 0, clock = 0;
        function frame(t) { id = 0; var dt = Math.min((t - last) / 1000, .05); last = t; clock += dt; draw(dt, clock); go(); }
        function go() { if (on && !id && !still) id = requestAnimationFrame(frame); }
        new IntersectionObserver(function (e) { on = e[0].isIntersecting; last = performance.now(); go(); }).observe(el);
    }
    ({ 1: headline, 2: headline2, 3: parts })[set.hero]();
    if (set.cards === 'b') carousel();
    if (set.cards === 'c') world();

    // Hero 1 · a headline with small live things between the words -----------
    function headline() {
        var h1 = hero.querySelector('h1');
        h1.setAttribute('aria-label', h1.textContent);
        var bit = function (n, svg) { return '<span class="bit bit--' + n + '">' + svg + '</span>'; };
        h1.innerHTML = '<span aria-hidden="true" style="display:inline">A product designer ' +
            bit('draw', '<svg viewBox="0 0 175 80"><g fill="none" stroke="#0f2c18" stroke-width="5"><path class="curve"/><path class="arms" stroke-width="2.5"/></g><g fill="#7BD88F" stroke="#0f2c18" stroke-width="4"><rect class="p0" width="12" height="12"/><rect class="p1" width="12" height="12"/><circle class="h0" r="6"/><circle class="h1" r="6"/></g></svg>') +
            ' who enjoys ' + bit('face', '<svg viewBox="0 0 80 80"><g class="look"><ellipse class="eye" cx="28" cy="33" rx="5.5" ry="8.5" fill="#22280c"/><ellipse class="eye" cx="52" cy="33" rx="5.5" ry="8.5" fill="#22280c"/><path d="M24 50q16 15 32 0" fill="none" stroke="#22280c" stroke-width="5" stroke-linecap="round"/></g></svg>') +
            ' creating solutions that simplify ' + bit('mess', '<svg viewBox="0 0 190 80"><path class="mess" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>') + ' the complex</span>';
        var q = function (s) { return h1.querySelector(s); }, at = function (e, o) { for (var k in o) e.setAttribute(k, o[k]); };
        var face = q('.look'), eyes = h1.querySelectorAll('.eye'), lx = 0, ly = 0, tx = 0, ty = 0, over = 0, mess = 1, blink = 2;
        addEventListener('pointermove', function (e) {
            var r = q('.bit--face').getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
            tx = dx / d * k * 13; ty = dy / d * k * 12;
        });
        q('.bit--mess').addEventListener('pointerenter', function () { over = 1; }); q('.bit--mess').addEventListener('pointerleave', function () { over = 0; });
        function draw(dt, t) {
            // the pen tool: a curve that is being adjusted
            var a = Math.sin(t * 1.3) * 22, b = Math.cos(t * 1.05) * 22, h0 = [62, 40 + a], h2 = [113, 40 - b];
            at(q('.curve'), { d: 'M24 56C' + h0 + ' ' + h2 + ' 151 24' }); at(q('.arms'), { d: 'M24 56L' + h0 + 'M151 24L' + h2 });
            at(q('.p0'), { x: 18, y: 50 }); at(q('.p1'), { x: 145, y: 18 }); at(q('.h0'), { cx: h0[0], cy: h0[1] }); at(q('.h1'), { cx: h2[0], cy: h2[1] });
            // the face looks at the cursor and blinks
            lx += (tx - lx) * .14; ly += (ty - ly) * .14; at(face, { transform: 'translate(' + lx.toFixed(2) + ' ' + ly.toFixed(2) + ')' });
            blink -= dt; if (blink < -.16) blink = 2 + Math.random() * 3; [].forEach.call(eyes, function (e) { at(e, { ry: blink < 0 ? 1.2 : 8.5 }); });
            // the scribble that becomes a line
            var cycle = t % 6, goal = over ? 1 : cycle > 1.6 && cycle < 5.2 ? 0 : 1; if (still) goal = 0;
            mess += (goal - mess) * (1 - Math.exp(-dt * 4.2)); if (still) mess = 0;
            var d = ''; for (var i = 0; i <= 90; i++) { var u = i / 90, w = Math.sin(u * Math.PI) * mess;
                d += (i ? 'L' : 'M') + (22 + u * 146 + w * (30 * Math.sin(u * 21 + t * .8) + 12 * Math.sin(u * 37))).toFixed(1) + ' ' + (40 + w * (24 * Math.cos(u * 25 + 1 + t * .6) + 8 * Math.sin(u * 43))).toFixed(1); }
            at(q('.mess'), { d: d });
        }
        draw(0, 0); loop(hero, draw);
    }

    function program(gl, vs, fs) {
        var pr = gl.createProgram();
        [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error('ERROR ' + gl.getShaderInfoLog(o)); gl.attachShader(pr, o); });
        gl.linkProgram(pr); gl.useProgram(pr);
        return new Proxy({ pr: pr }, { get: function (c, n) { return n in c ? c[n] : (c[n] = gl.getUniformLocation(pr, n)); } });
    }

    // Hero 2 · the words show what they mean ----------------------------------
    function headline2() {
        var h1 = hero.querySelector('h1'); h1.setAttribute('aria-label', h1.textContent);
        h1.innerHTML = '<span aria-hidden="true">A product <span class="sel"><i class="sel__guide"></i><span class="sel__box">designer<b></b><b></b><b></b><b></b></span>' +
            '<span class="sel__cursor"><svg viewBox="0 0 24 26"><path d="M2 1.500 21 12.500 12 14.500 7.500 23z" fill="#6C9DFF" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg><em>Ramiro</em></span></span>' +
            ' who enjoys <span class="bit bit--face"><svg viewBox="0 0 80 80"><g class="look"><ellipse class="eye" cx="28" cy="33" rx="5.5" ry="8.5" fill="#22280c"/><ellipse class="eye" cx="52" cy="33" rx="5.5" ry="8.5" fill="#22280c"/><path d="M24 50q16 15 32 0" fill="none" stroke="#22280c" stroke-width="5" stroke-linecap="round"/></g></svg></span>' +
            ' creating solutions that simplify <span class="bit bit--many"><svg viewBox="0 0 190 80"><g class="many"></g><circle class="one" cx="95" cy="40" r="0" fill="#fff"/></svg></span> the complex</span>';
        var q = function (s) { return h1.querySelector(s); }, box = q('.sel__box'), cursor = q('.sel__cursor'), guide = q('.sel__guide'), look = q('.look'), eyes = h1.querySelectorAll('.eye');
        // many shapes: three rows, each a little different
        var many = q('.many'), bits = [], C = ['#0f2c18', '#fff', '#1f7a45', '#4C7DFF', '#0f2c18', '#D8F26B'], P = ['M-8-8h16v16h-16z', 'M-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M0-10 10 8H-10z', 'M-12-4h24v8h-24z', 'M-3-9h6v6h6v6h-6v6h-6v-6h-6v-6h6z'];
        for (var i = 0; i < 21; i++) { var e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', P[(i * 7 + (i / 7 | 0)) % 5]); e.setAttribute('fill', C[(i * 5 + (i / 3 | 0)) % 6]); many.appendChild(e);
            bits.push({ e: e, x: 20 + i % 7 * 25 + Math.sin(i * 9.1) * 5, y: 17 + (i / 7 | 0) * 23 + Math.sin(i * 5.3) * 4, a: Math.sin(i * 3.7) * 70, d: Math.abs(i % 7 - 3) / 3 }); }
        var one = still ? 1 : 0, ov = 0, hot = 0, clock = 0, lx = 0, ly = 0, tx = 0, ty = 0, blink = 2;
        q('.bit--many').addEventListener('pointerenter', function () { hot = 1; }); q('.bit--many').addEventListener('pointerleave', function () { hot = 0; });
        q('.sel').addEventListener('pointerenter', function () { if (clock > 3.4) clock = 0; });
        addEventListener('pointermove', function (e) { var r = q('.bit--face').getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); tx = dx / d * k * 13; ty = dy / d * k * 12; });
        function draw(dt, t) {
            // "designer": crooked, then a cursor takes the corner and lines it up with the other words
            clock = (clock + dt) % 10; var c = still ? 5 : clock, tilt = 8 * smooth(c / .5) * (1 - smooth((c - 1.6) / .9)), w = box.offsetWidth, h = box.offsetHeight, a = tilt * Math.PI / 180;
            box.style.transform = 'rotate(' + tilt.toFixed(3) + 'deg)';
            var ox = w, oy = h * .82, vy = h * .10 - oy, px = w * Math.cos(a) - vy * Math.sin(a), py = oy + w * Math.sin(a) + vy * Math.cos(a);     // the corner it holds
            var come = smooth((c - .5) / .9) * (1 - smooth((c - 3) / 1)), away = [w + h * .55, h * -.5];
            if (still) come = 0;
            cursor.style.transform = 'translate(' + (mix(away[0], px, come) - w).toFixed(1) + 'px,' + mix(away[1], py, come).toFixed(1) + 'px)';
            cursor.style.opacity = smooth(come * 3).toFixed(2);
            var g = smooth((c - 2.15) / .3) * (1 - smooth((c - 2.9) / .5)); guide.style.opacity = still ? 0 : g; guide.style.transform = 'scaleX(' + smooth((c - 2.1) / .45).toFixed(3) + ')';
            // the face looks at the cursor and blinks
            lx += (tx - lx) * .14; ly += (ty - ly) * .14; look.setAttribute('transform', 'translate(' + lx.toFixed(2) + ' ' + ly.toFixed(2) + ')');
            blink -= dt; if (blink < -.16) blink = 2 + Math.random() * 3; [].forEach.call(eyes, function (e) { e.setAttribute('ry', blink < 0 ? 1.2 : 8.5); });
            // "simplify": many shapes become one
            var cycle = t % 6.5, goal = still ? 1 : hot ? 0 : cycle > 2 && cycle < 5.4 ? 1 : 0; ov += ((goal - one) * 60 - ov * 11) * dt; one += ov * dt; if (still) one = 1;
            bits.forEach(function (b, i) { var k = clamp(one * 1.35 - b.d * .3, 0, 1); k = k * k; b.e.setAttribute('transform', 'translate(' + mix(b.x, 95, k).toFixed(1) + ' ' + mix(b.y, 40, k).toFixed(1) + ') rotate(' + (b.a + t * (i % 2 ? 26 : -20) + k * 120).toFixed(1) + ') scale(' + (1 - k).toFixed(3) + ')'); });
            q('.one').setAttribute('r', Math.max(0, 27 * clamp((one - .45) / .55, 0, 1.25)).toFixed(2));
        }
        draw(0, 0); loop(hero, draw);
    }

    // Hero 3 · a product taken apart that goes together as you scroll ----------
    function parts() {
        var img = [].slice.call(hero.querySelectorAll('.parts img')), n = img.length, pin = hero.querySelector('.lab-pin'), SHUT = [-2.1, -.5, -.3, 0, .2, .4, 0, 1.35], TILT = [.3746, -.7595], unit = 0, at = 0, lean = 0, goal = 0;
        function want() { var room = hero.offsetHeight - pin.offsetHeight; return room > 10 ? clamp(-hero.getBoundingClientRect().top / (room * .86), 0, 1) : 1; }
        function draw(dt, t) {
            at += (want() - at) * (dt ? 1 - Math.exp(-dt * 9) : 1); lean += (goal - lean) * (1 - Math.exp(-dt * 4));
            var gap = (innerWidth < 768 ? 3.5 : 4.15) + lean * .35;
            var shut = innerWidth < 768 ? 0 : smooth(at);        // it settles a little lower, clear of the title
            img.forEach(function (e, i) {
                var x = 1 - smooth((at * 1.42 - i * .06) / 1), z = mix(SHUT[i], (i - (n - 1) / 2) * gap + (still ? 0 : Math.sin(t * 1.1 + i * 1.3) * .22), x), all = still ? 0 : Math.sin(t * 1.1) * .2 * (1 - x);
                e.style.transform = 'translate3d(' + ((z * TILT[0] + shut * .5) * unit).toFixed(2) + 'px,' + ((z * TILT[1] + all + shut * 2.4) * unit).toFixed(2) + 'px,0)';
                e.style.visibility = i && i < n - 2 && x < .004 ? 'hidden' : '';
            });
        }
        function size() { unit = img[0].offsetWidth * .048; draw(0, 0); }
        hero.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') goal = 1 - 2 * e.clientY / innerHeight; });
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
        var steps = stage.querySelectorAll('[data-step]'), pos = 0, v = 0, to = -1, W, H, cx, cy, R, dirty = true;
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
                '  float hz = -.235, far = clamp((hz - w.y) / .42, 0., 1.);' +
                '  float wall = .0549 + .060 * exp(-dot(w - vec2(0., .02), w - vec2(0., .02)) * 7.);' +
                '  float ground = .0549 + mix(-.018, .030, smoothstep(0., .55, far)) * exp(-w.x * w.x * 3.) + .050 * exp(-pow(length((w - vec2(0., -.44)) * vec2(1., 2.6)), 2.) * 7.);' +
                '  float o = mix(wall, ground, smoothstep(.007, -.007, w.y - hz));' +
                '  float sh = length((w - vec2(0., -.405)) * vec2(1. / .30, 1. / .055)); o *= 1. - .72 * exp(-sh * sh * 1.1);' +
                '  o = mix(.0549, o, smoothstep(0., .16, p.y / s.y) * smoothstep(0., .20, 1. - p.y / s.y));' +          // into the page
                '  float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(vec3(o) * vec3(1., 1.005, 1.03) + (g - .5) * .010, 1.); }');
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        }
        function draw(dt, t) {
            devs.forEach(function (d, i) {
                var th = (i - pos) * 90, near = Math.abs(th) < 85; d.style.visibility = near ? '' : 'hidden'; if (!near) return;
                d.style.transform = 'translate(' + (cx - d.offsetWidth / 2).toFixed(2) + 'px,' + (cy - d.offsetHeight / 2 + R).toFixed(2) + 'px) rotate(' + th.toFixed(3) + 'deg) translate(0,' + (-R + Math.sin(t * 1.2) * 7).toFixed(2) + 'px) rotate(' + clamp(v * -5, -14, 14).toFixed(2) + 'deg)';
            });
            if (!gl || !dirty) return; dirty = false;
            gl.uniform2f(u.size, cv.width, cv.height); gl.uniform2f(u.c, cx, cy); gl.uniform1f(u.R, R); gl.uniform1f(u.pos, pos); gl.uniform1f(u.k, cv.width / W); gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        function size() {
            W = view.clientWidth; H = stage.clientHeight; var col = stage.clientWidth, small = W < 768, k = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * k; cv.height = H * k; if (gl) gl.viewport(0, 0, cv.width, cv.height);
            var box = small ? [col, H * .36] : [col * .45, Math.min(H * .66, 600)];
            cx = small ? W * .5 : (W + col) / 2 - box[0] / 2; cy = H * (small ? .32 : .5); R = Math.max(cx, W - cx) * 1.03 + H - cy + 10;
            devs.forEach(function (d) { var z = d.dataset.size.split('x'), r = z[0] / z[1]; d.style.width = Math.min(box[0], box[1] * r) * (d.dataset.scale || 1) + 'px'; d.style.aspectRatio = r; });
            dirty = true; draw(0, 0);
        }
        function pick() {
            var b = root.getBoundingClientRect(), i = clamp(Math.round(-b.top / (b.height - H) * (n - 1)), 0, n - 1); if (i === to) return; to = i;
            texts.forEach(function (a, j) { a.classList.toggle('is-on', j === i); });
            steps[0].disabled = i === 0; steps[1].disabled = i === n - 1;
            if (still) { pos = i; dirty = true; draw(0, 0); }
        }
        [].forEach.call(steps, function (b) { b.addEventListener('click', function () { var r = root.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - H) * (to + +b.dataset.step) / (n - 1), behavior: still ? 'auto' : 'smooth' }); }); });
        new ResizeObserver(size).observe(stage); size(); pick(); pos = to; addEventListener('scroll', pick, { passive: true });
        loop(stage, function (dt, t) {
            var d = to - pos; if (Math.abs(d) > .0002 || Math.abs(v) > .0002) { for (var k = 0; k < 3; k++) { v += ((to - pos) * 24 - v * 7.6) * dt / 3; pos += v * dt / 3; } dirty = true; } else { pos = to; v = 0; }
            draw(dt, t);
        });
    }
})();
