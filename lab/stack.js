// Prototype for /lab/: a small 3D renderer for screens taken apart in layers, and the apps it shows
window.LabStack = (function () {
    var VS = '#version 300 es\nin vec3 p; in vec3 n; uniform mat3 M; uniform vec3 c, T; uniform vec4 V; uniform vec2 Z, S; uniform float zs; out vec3 L, W, N, K; out vec2 G;' +
        'void main() { G = p.xy / Z + .5; L = vec3(p.xy + c.xy, p.z * zs + c.z); K = n; N = M * n; W = M * L + T; float q = (V.w - W.z) / V.w; gl_Position = vec4((W.x * V.z + S.x * q) * 2. / V.x, -(W.y * V.z + S.y * q) * 2. / V.y, -W.z / 9000., q); }';
    var FS = '#version 300 es\nprecision highp float; in vec3 L, W, N, K; in vec2 G; uniform vec4 V; uniform vec2 Z; uniform sampler2D A, U; uniform float kind, op, gap, res, rad, dim, sh, flt; uniform vec3 tint; out vec4 O;' +
        'float sb(vec3 d, vec3 l, vec2 h, float f) { l = normalize(l); float k = dot(d, l); if (k <= 0.) return 0.; vec3 u = normalize(cross(l, vec3(.01, .02, 1.))), q = d / k - l; vec2 a = abs(vec2(dot(q, u), dot(q, cross(l, u)))) - h; return smoothstep(f, 0., max(a.x, a.y)); }' +
        'vec3 env(vec3 d) { vec3 c = mix(vec3(.05, .052, .06), vec3(.34, .35, .37), .5 - .5 * d.y); c += sb(d, vec3(-.6, -.8, .45), vec2(.7, .35), .5) * vec3(1.7, 1.68, 1.62); c += sb(d, vec3(1., -.2, .25), vec2(.25, .8), .45) * vec3(1., 1.05, 1.15); c += sb(d, vec3(-1., .3, .1), vec2(.5, .25), .5) * vec3(.55, .56, .6); c += sb(d, vec3(.2, 1., .3), vec2(.7, .15), .4) * vec3(.7, .72, .78); return c; }' +
        'float rr(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }' +
        // the soft shadow of the layer above: its own drawing, blurred more the farther away it is
        'float shade(vec2 uv) { if (sh <= 0.) return 0.; float g = abs(gap), l = log2(max(g * .30 * res, 1.5)); vec2 o = uv - vec2(.05, .16) * g / Z; float a = 0.; for (int i = 0; i < 5; i++) { vec2 e = vec2(i == 1 ? 1. : i == 2 ? -1. : 0., i == 3 ? 1. : i == 4 ? -1. : 0.) * exp2(l) * .7 / (Z * res); a += textureLod(U, o + e, l).a; } return a * .2 * sh / (1. + g * .010); }' +
        'void main() { vec3 n = normalize(N), v = normalize(vec3(0., 0., V.w) - W), r = reflect(-v, n); float f = pow(1. - max(dot(n, v), 0.), 5.); vec2 uv = L.xy / Z + .5; bool front = K.z > .5; vec4 o;' +
        '  if (kind < .5) { vec3 e = env(r) * .75 + env(normalize(r + n)) * .45; vec3 c = tint * e; if (abs(K.z) < .6 && abs(abs(L.y) - Z.y * .5 + 78.) < 2.2) c *= .45; o = vec4(pow(c, vec3(.4545)), 1.); }' +       // metal, with the antenna lines
        '  else if (kind < 1.5) { vec2 m = clamp(uv, 0., 1.); if (front) { vec4 t = texture(A, m); vec3 c = t.rgb / max(t.a, .02) * dim; c *= 1. - .62 * shade(uv); c += env(r) * (.012 + f * .5); o = vec4(c, 1.); }' +   // a solid piece
        '    else { vec2 q = m - K.xy * 5. / Z; vec4 t = texture(A, q); vec3 c = t.rgb / max(t.a, .02) * dim; float l = .5 - .5 * n.y; o = vec4(c * mix(.42, .92, l) + env(r) * .06 + smoothstep(.25, .8, K.z) * .10, 1.); } vec4 w = texture(A, clamp(uv - K.xy * 2. / Z, 0., 1.)); o.rgb = mix(o.rgb, w.rgb / max(w.a, .02) * dim, flt); }' +       // ends as plain as the real screen
        '  else if (kind < 2.5) { vec4 t = texture(A, clamp(uv, 0., 1.)); float s = shade(uv); vec3 e = env(r); if (front) { float a = tint.x * .5; vec3 c = mix(vec3(.75, .85, .95), t.rgb / max(t.a, .02), step(.02, t.a)); a = max(a, t.a); vec3 k = c * a * (1. - .5 * s) + e * (.03 + f * .8); a = 1. - (1. - a) * (1. - s * .35); o = vec4(k, min(1., a + .03 + f * .5)); }' +   // a sheet of glass
        '    else { float g = .22 + .75 * pow(clamp(dot(e, vec3(.33)), 0., 1.2), 1.1); o = vec4(vec3(.86, .94, 1.) * g, .30 + g * .5); } }' +
        '  else if (kind < 3.5) { vec4 t = texture(A, uv); o = vec4(t.rgb * dim, t.a); }' +
        '  else if (kind > 4.5) { o = texture(A, G); }' +                                       // print on nothing
        '  else { float d = rr(L.xy, Z * .5, rad); vec3 c = vec3(.012); if (front) { vec4 t = texture(A, clamp(uv, 0., 1.)); c = mix(c, t.rgb * dim * (1. - .7 * shade(uv)), smoothstep(.6, -.6, d)); } c += env(r) * (.010 + f * .7); o = vec4(c, 1.); }' +       // the glass front of a device
        '  O = o * op; }';
    var rings = function (w, h, r, d, b) {        // a rounded slab: rounded edge at the front and the back, and the front face
        var P = [], I = [], c4 = r.length ? [r[2], r[3], r[0], r[1]] : [r, r, r, r], C = c4.some(Number) ? 12 : 1, E = d > 12 ? 6 : 3, prof = [], i, j;
        for (i = 0; i <= E; i++) { var a = i / E * Math.PI / 2; prof.push([b - b * Math.sin(a), -d + b - b * Math.cos(a), Math.sin(a), -Math.cos(a)]); }
        for (i = 0; i <= E; i++) { a = i / E * Math.PI / 2; prof.push([b - b * Math.cos(a), -b + b * Math.sin(a), Math.cos(a), Math.sin(a)]); }
        var out = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(function (q) { for (var k = 0; k <= C; k++) { var t = (q[2] + k / C) * Math.PI / 2; var z = c4[q[2]]; out.push([q[0] * (w / 2 - z), q[1] * (h / 2 - z), Math.cos(t), Math.sin(t), z]); } });
        var n = out.length;
        prof.forEach(function (f) { out.forEach(function (o) { P.push(o[0] + o[2] * (o[4] - f[0]), o[1] + o[3] * (o[4] - f[0]), f[1], o[2] * f[2], o[3] * f[2], f[3]); }); });
        for (i = 0; i < prof.length - 1; i++) for (j = 0; j < n; j++) { var x = i * n + j, y = i * n + (j + 1) % n; I.push(x, y, x + n, y, y + n, x + n); }
        var c = P.length / 6; P.push(0, 0, 0, 0, 0, 1); out.forEach(function (o) { P.push(o[0] + o[2] * (o[4] - b), o[1] + o[3] * (o[4] - b), 0, 0, 0, 1); }); for (j = 0; j < n; j++) I.push(c, c + 1 + j, c + 1 + (j + 1) % n);
        return { p: new Float32Array(P), i: new Uint16Array(I), cap: I.length - n * 3 };
    };
    // scene: { w, h, r, body: {pad, depth, bevel, tint}, dist, layers: [{ tex, slabs, sheet, plane, label }] }; layer 0 is the device and its screen
    function create(cv, scene) {
        var gl = cv.getContext('webgl2', { antialias: true, premultipliedAlpha: true, alpha: true }); if (!gl) return null;
        var pr = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error('ERROR ' + gl.getShaderInfoLog(o)); gl.attachShader(pr, o); });
        gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'n'); gl.linkProgram(pr); gl.useProgram(pr);
        var u = {}; ['S', 'M', 'c', 'T', 'V', 'Z', 'zs', 'A', 'U', 'kind', 'op', 'gap', 'res', 'rad', 'dim', 'sh', 'flt', 'tint'].forEach(function (k) { u[k] = gl.getUniformLocation(pr, k); });
        gl.uniform1i(u.A, 0); gl.uniform1i(u.U, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
        var meshes = {}, aniso = gl.getExtension('EXT_texture_filter_anisotropic');
        function mesh(w, h, r, d, b) {
            var k = [w, h, r, d, b].join('_'); if (meshes[k]) return meshes[k]; var g = rings(w, h, r, d, b), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, g.p, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW); return meshes[k] = { vao: vao, n: g.i.length, cap: g.cap };
        }
        function tex(img) {
            var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
        }
        var S = scene, B = S.body, res = S.layers[0].tex.width / S.w, L = S.layers.map(function (l) { return { t: tex(l.tex), l: l, name: l.label && { t: tex(l.label), w: l.label.width / l.label.k, h: l.label.height / l.label.k } }; });
        function put(m, x, y, z, kind, zs, cap) { gl.uniform3f(u.c, x, y, z); gl.uniform1f(u.kind, kind); gl.uniform1f(u.zs, zs || 1); gl.bindVertexArray(m.vao); if (cap) gl.drawElements(gl.TRIANGLES, m.n - m.cap, gl.UNSIGNED_SHORT, m.cap * 2); else gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); }
        function use(t, unit) { gl.activeTexture(gl.TEXTURE0 + (unit || 0)); gl.bindTexture(gl.TEXTURE_2D, t); }
        // view: { rx, ry, rz (degrees), s (scale), w, h (canvas, css px) }; at[i]: { z, y (on screen), a (opacity), g (glass), th (thickness) }
        return function (view, at) {
            var k = Math.min(devicePixelRatio || 1, 2), W = Math.round(view.w * k), H = Math.round(view.h * k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            var a = view.rx * Math.PI / 180, b = view.ry * Math.PI / 180, c = view.rz * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
            gl.uniformMatrix3fv(u.M, false, [cb * cc, ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, -cb * sc, ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, sb, -sa * cb, ca * cb]);
            gl.uniform4f(u.V, view.w, view.h, view.s, S.dist); gl.uniform2f(u.S, view.ox || 0, view.oy || 0); gl.uniform1f(u.res, res); gl.uniform1f(u.flt, view.flat || 0); gl.uniform1f(u.rad, S.r);
            L.forEach(function (o, i) {
                var p = at[i], l = o.l, up = L[i + 1], q = at[i + 1]; if (p.a < .004) return;
                gl.uniform3f(u.T, 0, p.y || 0, 0); gl.uniform1f(u.op, p.a); gl.uniform1f(u.dim, S.dim || 1); use(o.t); use(up ? up.t : o.t, 1); gl.uniform1f(u.sh, up ? q.a * (l.under || 1) * (p.sh === undefined ? 1 : p.sh) : 0); gl.uniform1f(u.gap, up ? q.z - p.z + Math.abs((q.y || 0) - (p.y || 0)) : 0); gl.uniform2f(u.Z, S.w, S.h); gl.depthMask(true);
                if (!i) {       // the device
                    var w = S.w + B.pad * 2, h = S.h + B.pad * 2; gl.uniform2f(u.Z, w, h); gl.uniform3fv(u.tint, B.tint);
                    (B.buttons || []).forEach(function (n) { put(mesh(6, n[2], 2.5, 11, 2.4), n[0] * (w / 2 + .4), n[1], p.z - B.depth / 2 + 4, 0); });
                    put(mesh(w, h, S.r + B.pad, B.depth, B.bevel), 0, 0, p.z - 1.5, 0); gl.uniform2f(u.Z, S.w, S.h);
                    put(mesh(w - B.rim * 2, h - B.rim * 2, S.r + B.pad - B.rim, 5, 2.4), 0, 0, p.z, 4); return;
                }
                if (p.g > .01) { gl.depthMask(false); gl.uniform1f(u.op, p.a * p.g); gl.uniform3f(u.tint, l.milk || .15, 0, 0); gl.uniform1f(u.dim, 1); if (!l.sheet) use(blank()); put(mesh(S.w, S.h, S.r, 6, 1.8), 0, 0, p.z - 1, 2); use(o.t); gl.uniform1f(u.op, p.a); gl.uniform1f(u.dim, S.dim || 1);
                    if (o.name) { gl.uniform1f(u.op, p.a * p.g); gl.uniform2f(u.Z, o.name.w, o.name.h); use(o.name.t); var T = mesh(o.name.w, o.name.h, 0, .1, 0); gl.uniform2f(u.Z, o.name.w, o.name.h); label(T, o.name, p); gl.uniform2f(u.Z, S.w, S.h); use(o.t); gl.uniform1f(u.op, p.a); } }
                if (l.sheet) return;
                if (l.plane) { gl.depthMask(false); put(mesh(S.w, S.h, 0, .1, 0), 0, 0, p.z + .3, 3, 1, true); gl.depthMask(true); }
                (l.slabs || []).forEach(function (r) { var d = r[5] || 7; put(mesh(r[2], r[3], r[4].length ? r[4] : Math.min(r[4], r[2] / 2, r[3] / 2), d, Math.min(1.6 * (S.w > 900 ? 2.2 : 1), Math.min.apply(0, [].concat(r[4])) || .01)), r[0] + r[2] / 2 - S.w / 2, r[1] + r[3] / 2 - S.h / 2, p.z + d * p.th, 1, p.th); });
            });
            gl.depthMask(true);
        };
        var none; function blank() { if (none) return none; var c = document.createElement('canvas'); c.width = c.height = 2; return none = tex(c); }
        function label(m, n, p) {      // printed next to the lower edge of its sheet
            var ox = -S.w / 2 + 40 + n.w / 2, oy = S.h / 2 + 8 + n.h / 2; gl.uniform2f(u.Z, n.w, n.h); gl.uniform3f(u.c, ox, oy, p.z); gl.uniform1f(u.kind, 5); gl.uniform1f(u.zs, 1); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n - m.cap, gl.UNSIGNED_SHORT, m.cap * 2);
        }
    }

    // ---- Drawing the apps: everything in a 340 x 700 screen ------------------
    var K = innerWidth < 768 ? 2 : 2.6, FONT = getComputedStyle(document.documentElement).getPropertyValue('--font') || 'sans-serif';
    function sheet(w, h, k, f) { var c = document.createElement('canvas'); c.width = w * k; c.height = h * k; c.k = k; var x = c.getContext('2d'); x.scale(k, k); x.lineCap = x.lineJoin = 'round'; f(x); return c; }
    function box(x, r, fill, line, lw) { x.beginPath(); x.roundRect(r[0], r[1], r[2], r[3], r[4] && r[4].length ? r[4] : Math.min(r[4] || 0, r[2] / 2, r[3] / 2)); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw || 1.5; x.stroke(); } }
    function text(x, s, a, b, size, weight, color, align) { x.font = (weight || 500) + ' ' + size + 'px ' + FONT; x.fillStyle = color || '#fff'; x.textAlign = align || 'left'; x.fillText(s, a, b); }
    function line(x, d, color, w, fill) { var p = new Path2D(d); if (fill) { x.fillStyle = fill; x.fill(p); } if (color) { x.strokeStyle = color; x.lineWidth = w || 2; x.stroke(p); } }
    function dot(x, a, b, r, c) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = c; x.fill(); }
    function arc(x, cx, cy, r, a, b, c, w) { x.beginPath(); x.arc(cx, cy, r, a * Math.PI / 180, b * Math.PI / 180); x.strokeStyle = c; x.lineWidth = w; x.stroke(); }
    var on = function (cx, cy, r, a) { return [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)]; };
    var disc = function (cx, cy, r, d) { return [cx - r, cy - r, r * 2, r * 2, r, d]; };
    function island(x) { box(x, [125, 9, 90, 25, 13], '#000'); dot(x, 201, 21.5, 4.6, '#0d1424'); dot(x, 199.6, 20.2, 1.5, '#31456e'); text(x, '9:41', 44, 27, 14, 600, x.ink, 'left'); box(x, [268, 16, 24, 12, 4], null, x.ink, 1.2); box(x, [270, 18, 17, 8, 2.5], x.ink); }

    var APPS = {
        // a real screen: photos, texts and icons are images (one per layer), the rest is drawn here
        food: { h: 737, img: 'rest', accent: '#2E5B7D', dim: .95,
            surf: [[16, 234, 226, 248, 6], [262, 234, 78, 248, [6, 0, 0, 6]], [0, 671, 340, 66, [0, 0, 46, 46]]], slabs: [[16, 234, 226, 124, [6, 6, 0, 0], 6], [262, 234, 78, 124, [6, 0, 0, 0], 6], [16, 508, 308, 147, 6, 7], disc(25, 59, 10, 5)],
            ctrls: [[16, 82, 308, 39, 6], [16, 185, 145, 31, 15.5], [167, 185, 42, 31, 15.5], [215, 185, 56, 31, 15.5], [29.5, 428, 54, 40, 6], [90.5, 428, 53, 40, 6], [150, 428, 56, 40, 6], [275.5, 428, 57, 40, 6], [150, 520, 158, 31, 15.5]],
            bg: function (x) { x.ink = '#26282c'; x.fillStyle = '#fff'; x.fillRect(0, 0, 340, 737); x.fillStyle = '#F4F4F9'; x.fillRect(0, 0, 340, 141); island(x); },
            paint: function (x, s) { s.forEach(function (r) { box(x, r, '#F4F4F9'); }); } }
    };
    // the working layers: a user flow with small screens, and the wireframe on its grid
    function flow(app) {
        return sheet(340, app.h || 700, K, function (x) {
            x.fillStyle = 'rgba(22,44,104,.80)'; x.fillRect(0, 0, 340, 740); for (var a = 10; a < 340; a += 16) for (var b = 10; b < 740; b += 16) dot(x, a, b, .8, 'rgba(157,187,255,.35)');
            var at = [[34, 60], [138, 60], [242, 60], [138, 232], [242, 232], [34, 404], [138, 404], [242, 404], [138, 556]], L = '#9DBBFF';
            [['M98 112h32', 1], ['M202 112h32', 1], ['M170 168v56', 1], ['M202 284h32', 1], ['M138 284H66v112', 1], ['M170 340v56', 1], ['M274 340v56', 1], ['M98 456h32', 1], ['M170 512v36', 1], ['M274 512v96h-64', 1]].forEach(function (d) { line(x, d[0], L, 1.8); });
            [[130, 112, 0], [234, 112, 0], [170, 224, 1], [234, 284, 0], [66, 396, 1], [170, 396, 1], [274, 396, 1], [130, 456, 0], [170, 548, 1], [210, 608, 2]].forEach(function (p) { x.save(); x.translate(p[0], p[1]); x.rotate([0, Math.PI / 2, Math.PI][p[2]]); line(x, 'M-7-5L0 0-7 5', L, 1.8); x.restore(); });
            at.forEach(function (p, i) {
                var o = i === 3 || i === 7; box(x, [p[0], p[1], 64, i === 8 ? 100 : 108, 9], o ? '#6C9DFF' : '#0E1C44', o ? '#C9DBFF' : '#6F93E6', 1.5); var c = o ? '#fff' : '#8FA9E8', l = p[0] + 8, t = p[1] + 10;
                box(x, [l, t, 26, 4, 2], c); if (i % 3 === 0) { box(x, [l, t + 12, 48, 34, 5], o ? 'rgba(255,255,255,.35)' : 'rgba(143,169,232,.28)'); box(x, [l, t + 52, 22, 22, 5], o ? 'rgba(255,255,255,.35)' : 'rgba(143,169,232,.28)'); box(x, [l + 26, t + 52, 22, 22, 5], o ? 'rgba(255,255,255,.35)' : 'rgba(143,169,232,.28)'); }
                else if (i % 3 === 1) { for (var k = 0; k < 4; k++) { dot(x, l + 6, t + 20 + k * 15, 5, 'rgba(143,169,232,.45)'); box(x, [l + 16, t + 17 + k * 15, 30 - k * 4, 3.500, 2], c); } } else { arc(x, l + 24, t + 32, 16, 0, 360, c, 3); box(x, [l + 6, t + 60, 36, 4, 2], c); }
                box(x, [l + 8, p[1] + (i === 8 ? 84 : 92), 32, 8, 4], o ? '#fff' : app.accent);
            });
            box(x, [26, 232, 78, 42, 5], '#FFD66B'); box(x, [33, 241, 52, 4, 2], '#6b5310'); box(x, [33, 250, 60, 4, 2], '#6b5310'); box(x, [33, 259, 38, 4, 2], '#6b5310');
        });
    }
    function wire(app) {
        return sheet(340, app.h || 700, K, function (x) {
            x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(0, 0, 340, 740); for (var i = 0; i < 4; i++) { x.fillStyle = 'rgba(255,107,139,.20)'; x.fillRect(20 + i * 77, 0, 69, 740); } for (i = 0; i <= 740; i += 20) line(x, 'M0 ' + i + 'H340', 'rgba(255,140,165,.22)', .7);
            app.surf.forEach(function (r, i) { box(x, r, 'rgba(255,255,255,.12)', '#F2F5F4', 1.8); if (i < 2) line(x, 'M' + (r[0] + 10) + ' ' + (r[1] + 10) + 'L' + (r[0] + r[2] - 10) + ' ' + (r[1] + r[3] - 10) + 'M' + (r[0] + r[2] - 10) + ' ' + (r[1] + 10) + 'L' + (r[0] + 10) + ' ' + (r[1] + r[3] - 10), 'rgba(242,245,244,.4)', 1.2); });
            app.ctrls.forEach(function (r) { box(x, r, 'rgba(20,26,30,.55)', '#F2F5F4', 1.6); }); box(x, [22, 66, 90, 9, 4], '#F2F5F4'); box(x, [22, 86, 150, 18, 6], '#F2F5F4');
            var r = app.surf[0]; line(x, 'M6 ' + r[1] + 'v' + r[3] + 'M2 ' + r[1] + 'h8M2 ' + (r[1] + r[3]) + 'h8', '#FF6B8B', 1.5); box(x, [-2 + 4, r[1] + r[3] / 2 - 9, 34, 18, 5], '#FF6B8B'); text(x, '' + r[3], 19, r[1] + r[3] / 2 + 4, 11, 600, '#fff', 'center');
        });
    }
    function name(s) { return sheet(170, 34, 3, function (x) { text(x, s, 2, 23, 20, 500, '#fff'); }); }
    // calls back with the scene, once its images are here
    function phone(done) {
        var a = APPS.food, H = a.h, s = function (f, b) { return sheet(340, H, K, function (x) { f.call(a, x, b); }); };
        function make(im) {
            var pic = function (i) { return sheet(340, H, 2.4, function (x) { x.drawImage(im[i], 0, 0, 340, H); }); };
            done({ w: 340, h: H, r: 46, dist: 2600, dim: a.dim, body: { pad: 10, rim: 2.500, depth: 36, bevel: 8, tint: [.66, .64, .61], buttons: [[-1, -190, 28], [-1, -130, 54], [-1, -66, 54], [1, -110, 86]] },
                layers: [{ tex: s(a.bg) }, { tex: flow(a), sheet: true, label: name('User flows') }, { tex: wire(a), sheet: true, label: name('Wireframe') }, { tex: s(a.paint, a.surf), slabs: a.surf, label: name('Surfaces') },
                    { tex: pic(0), slabs: a.slabs, plane: true, label: name('Content') }, { tex: pic(1), plane: true, milk: .95, label: name('Type') }, { tex: pic(2), slabs: a.ctrls, plane: true, label: name('Controls') }] });
        }
        var left = 3, im = ['content', 'type', 'ctrl'].map(function (n) { var i = new Image(); i.onload = function () { if (!--left) make(im); }; i.src = '/lab/assets/img/lab/' + a.img + '-' + n + '.webp'; return i; });
    }
    // a website (its full screenshot), cut into its pieces
    function site(img) {
        var W = 1480, H = 948, T = 52, crop = function (list) { return sheet(W, H, 1, function (x) { list.forEach(function (r) { x.save(); box(x, r, '#fff'); x.clip(); x.drawImage(img, 0, T); x.restore(); }); }); }, at = function (r) { return [r[0], r[1] + T, r[2], r[3], r[4], r[5]]; };
        var cards = [[0, 0, 1480, 86, 0, 10], [100, 125, 845, 615, 8, 16], [969, 125, 411, 615, 8, 16], [100, 764, 411, 120, 8, 16], [535, 764, 410, 120, 8, 16], [969, 764, 411, 120, 8, 16]].map(at);
        return { w: W, h: H, r: 18, dist: 5200, dim: .90, body: { pad: 14, rim: 4, depth: 34, bevel: 9, tint: [.50, .51, .54] },
            layers: [{ tex: sheet(W, H, 1, function (x) { x.fillStyle = '#F5F6F7'; x.fillRect(0, 0, W, H); x.fillStyle = '#E3E5E8'; x.fillRect(0, 0, W, T); ['#EC6A5E', '#F4BF4F', '#61C554'].forEach(function (c, i) { dot(x, 30 + i * 24, 26, 7, c); }); box(x, [440, 11, 600, 30, 15], '#fff'); text(x, 'gub.uy', 740, 32, 17, 500, '#555', 'center'); x.shadowColor = 'rgba(20,30,60,.16)'; x.shadowBlur = 5; x.shadowOffsetY = 2; cards.forEach(function (r) { box(x, r, '#F5F6F7'); }); }), under: .8 },
                { sheet: true, tex: sheet(W, H, 1, function (x) { x.fillStyle = 'rgba(36,62,143,.45)'; x.fillRect(0, 0, W, H); for (var i = 0; i < 12; i++) { x.fillStyle = 'rgba(140,170,255,.20)'; x.fillRect(100 + i * 108.500, 0, 86, H); } cards.forEach(function (r) { box(x, r, 'rgba(255,255,255,.07)', '#C9D8FF', 3); }); }) },
                { tex: sheet(W, H, 1, blank), slabs: cards }, { tex: crop(cards), slabs: cards }] };
        // the same components without a brand: only their structure, in greys
        function blank(x) {
            var g = '#C3C9D2', l = '#D9DDE3', bar = function (a, b, w, h, c) { box(x, [a, b + T, w, h, h / 2], c || l); }; cards.forEach(function (r) { box(x, r, '#FAFBFC'); });
            dot(x, 48, 43 + T, 24, g); bar(86, 27, 150, 12, g); bar(86, 47, 180, 12); [541, 657, 812, 978, 1143].forEach(function (a, i) { bar(a, 37, [84, 122, 134, 132, 95][i], 11); }); box(x, [1267, 21 + T, 102, 43, 21], null, g, 3); bar(1290, 37, 56, 11, g); dot(x, 1424, 42 + T, 16, l);
            box(x, [100, 125 + T, 845, 615, 8], '#CDD2DA'); dot(x, 640, 300 + T, 38, '#E6E9ED'); line(x, 'M250 ' + (600 + T) + 'l170-210 120 140 70-80 170 150z', null, 0, '#E6E9ED'); box(x, [100, 626 + T, 719, 98, 4], '#FAFBFC'); bar(132, 648, 560, 20, g); bar(132, 682, 220, 20, g);
            bar(993, 158, 250, 20, g); box(x, [993, 209 + T, 363, 171, 4], '#ECEEF1'); [229, 408, 571].forEach(function (y, i) { box(x, [1013, y + T, 51, 59, 4], '#fff', g, 2); box(x, [1013, y + T, 51, 17, [4, 4, 0, 0]], g); bar(1080, y + 4, 220, 9); bar(1080, y + 22, 170, 9); bar(1080, y + 48, 235, 14, g); bar(1080, y + 72, 200, 14, g); if (!i) bar(1080, y + 96, 150, 14, g); }); bar(1118, 710, 112, 11);
            [100, 535, 969].forEach(function (a) { box(x, [a, 764 + T, 6, 120, [8, 0, 0, 8]], g); box(x, [a + 40, 800 + T, 38, 48, 8], l); bar(a + 105, 804, 120, 16, g); bar(a + 105, 834, 210, 11); });
        }
    }
    return { create: create, phone: phone, site: site };
})();
