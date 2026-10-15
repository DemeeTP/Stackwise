"""Tiny SVG diagram kit for the Docs (v176).

Diagrams are drawn at build time into plain SVG. Colours come from CSS classes (see .dg rules in
v2/app.css), so they follow light and dark mode. Text is monospace, so its width is predictable and
every label is checked to fit its box: a label that would spill over fails the build.

    d = Diagram('ssh-keys', 640, 200)
    a = d.box(20, 60, 160, 56, 'your laptop', 'private key', k='hi')
    b = d.box(460, 60, 160, 56, 'server', 'authorized_keys')
    d.link(a, b, 'proves it has the key')
    html = d.figure('alt text for screen readers', 'Caption, may use <code>html</code>.')

Box kinds (k): '' plain, 'hi' accent, 'ok' green, 'bad' red, 'warn' amber, 'mut' faded/dashed.
"""
import html as _html

STRICT = True         # the build stops on the first problem; tools can set False and read PROBLEMS instead
PROBLEMS = []
CHAR_W = 0.62          # monospace glyph width as a share of the font size (a little generous on purpose)
PAD = 10               # minimum free space left and right of a label inside its box


def _check(ok, msg):
    if ok:
        return
    if STRICT:
        raise AssertionError(msg)
    PROBLEMS.append(msg)


def esc(s):
    return _html.escape(str(s), quote=True)


def text_w(s, fs):
    return len(s) * fs * CHAR_W


class Box(dict):
    """x, y, w, h plus handy edge points."""
    @property
    def cx(self): return self['x'] + self['w'] / 2
    @property
    def cy(self): return self['y'] + self['h'] / 2
    @property
    def l(self): return (self['x'], self.cy)
    @property
    def r(self): return (self['x'] + self['w'], self.cy)
    @property
    def t(self): return (self.cx, self['y'])
    @property
    def b(self): return (self.cx, self['y'] + self['h'])


class Diagram:
    def __init__(self, name, w, h):
        self.name, self.w, self.h = name, w, h
        self.parts, self.marks = [], set()

    def _fit(self, s, fs, room, what):
        need = text_w(s, fs) + 2 * PAD
        _check(need <= room + 0.5, f'diagram {self.name}: {what} "{s}" needs {need:.0f}px, has {room:.0f}px')

    # ---- shapes ----
    def box(self, x, y, w, h, label='', sub=None, k='', fs=13, sfs=11, r=6, bold=True, mono=False):
        _check(x >= 0 and y >= 0 and x + w <= self.w and y + h <= self.h, f'diagram {self.name}: box "{label}" outside the canvas')
        cls = ('b ' + k).strip()
        self.parts.append(f'<rect class="{cls}" x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}"/>')
        lines = [label] if isinstance(label, str) else list(label)
        subs = [] if sub is None else ([sub] if isinstance(sub, str) else list(sub))
        total = len(lines) * (fs + 4) + len(subs) * (sfs + 4) - 4
        ty = y + (h - total) / 2
        tcls = 'tb' if bold else ''
        if k == 'hi':
            tcls = (tcls + ' ta').strip()
        if mono:
            tcls = (tcls + ' tm').strip()
        for ln in lines:
            if ln:
                self._fit(ln, fs, w, 'label')
                self.parts.append(f'<text class="{tcls}" x="{x + w / 2:g}" y="{ty + fs * 0.82:.1f}" '
                                  f'text-anchor="middle" font-size="{fs}">{esc(ln)}</text>')
            ty += fs + 4
        for ln in subs:
            self._fit(ln, sfs, w, 'sub-label')
            self.parts.append(f'<text class="t2" x="{x + w / 2:g}" y="{ty + sfs * 0.82:.1f}" text-anchor="middle" font-size="{sfs}">{esc(ln)}</text>')
            ty += sfs + 4
        return Box(x=x, y=y, w=w, h=h)

    def group(self, x, y, w, h, title='', k='', fs=11):
        """A dashed container with a small title in its top-left corner."""
        _check(x >= 0 and y >= 0 and x + w <= self.w and y + h <= self.h, f'diagram {self.name}: group "{title}" outside the canvas')
        self.parts.append(f'<rect class="{("g " + k).strip()}" x="{x}" y="{y}" width="{w}" height="{h}" rx="8"/>')
        if title:
            self._fit(title, fs, w, 'group title')
            self.parts.append(f'<text class="tg {k}" x="{x + 10}" y="{y + fs + 5}" font-size="{fs}">{esc(title)}</text>')
        return Box(x=x, y=y, w=w, h=h)

    def text(self, x, y, s, fs=12, k='t2', anchor='middle', bold=False, maxw=None):
        if maxw:
            _check(text_w(s, fs) <= maxw + 0.5, f'diagram {self.name}: text "{s}" wider than {maxw}px')
        tw = text_w(s, fs)
        left = x - (tw / 2 if anchor == 'middle' else tw if anchor == 'end' else 0)
        _check(left >= -1 and left + tw <= self.w + 1, f'diagram {self.name}: text "{s}" runs off the canvas')
        cls = (k + (' tb' if bold else '')).strip()
        self.parts.append(f'<text class="{cls}" x="{x:g}" y="{y:g}" text-anchor="{anchor}" font-size="{fs}">{esc(s)}</text>')

    def mono_lines(self, x, y, lines, fs=12, gap=6, k='', hl=()):
        """Left-aligned code lines. hl = indexes of lines to show in the accent colour."""
        for i, ln in enumerate(lines):
            self.text(x, y + i * (fs + gap), ln, fs=fs, k=('ta tb' if i in hl else (k or 'tc')), anchor='start')

    def dot(self, x, y, r=7, k='', label=None, fs=11):
        self.parts.append(f'<circle class="{("c " + k).strip()}" cx="{x:g}" cy="{y:g}" r="{r}"/>')
        if label:
            # filled dots (any kind) get light text, plain ones normal ink
            self.parts.append(f'<text class="tm tb{" tw" if k else ""}" x="{x:g}" y="{y + fs * 0.36:.1f}" text-anchor="middle" font-size="{fs}">{esc(label)}</text>')

    def _marker(self, k, start=False):
        mid = f'{self.name}--{k or "n"}' + ('--s' if start else '')
        self.marks.add(mid)
        return mid

    def arrow(self, pts, label=None, k='', dash=False, head=True, both=False, lx=None, ly=None, lfs=11, lk=None, lanchor='middle'):
        """A line through pts [(x, y), ...] with an arrow head at the end (and the start if both)."""
        cls = ('ln ' + k + (' dash' if dash else '')).strip()
        d = 'M' + ' L'.join(f'{x:g},{y:g}' for x, y in pts)
        ends = (f' marker-end="url(#{self._marker(k)})"' if head else '') + (f' marker-start="url(#{self._marker(k, True)})"' if both else '')
        self.parts.append(f'<path class="{cls}" d="{d}"{ends}/>')
        if label:
            if lx is None:
                (x1, y1), (x2, y2) = pts[0], pts[-1]
                lx, ly = (x1 + x2) / 2, (y1 + y2) / 2 - 7
            self.text(lx, ly, label, fs=lfs, k=lk or ('ta' if k == 'hi' else 'tl'), anchor=lanchor)

    def link(self, a, b, label=None, k='', dash=False, both=False, side=None, **kw):
        """Arrow from box a to box b, edge to edge. side: 'h' (left/right), 'v' (top/bottom) or None (guess)."""
        horiz = side == 'h' or (side is None and abs(b.cx - a.cx) >= abs(b.cy - a.cy))
        if horiz:
            p1, p2 = (a.r, b.l) if b.cx > a.cx else (a.l, b.r)
            y = (max(a['y'], b['y']) + min(a['y'] + a['h'], b['y'] + b['h'])) / 2
            if a['y'] < y < a['y'] + a['h'] and b['y'] < y < b['y'] + b['h']:
                p1, p2 = (p1[0], y), (p2[0], y)
        else:
            p1, p2 = (a.b, b.t) if b.cy > a.cy else (a.t, b.b)
            x = (max(a['x'], b['x']) + min(a['x'] + a['w'], b['x'] + b['w'])) / 2
            if a['x'] < x < a['x'] + a['w'] and b['x'] < x < b['x'] + b['w']:
                p1, p2 = (x, p1[1]), (x, p2[1])
        gap = 2
        (x1, y1), (x2, y2) = p1, p2
        if horiz:
            x1 += gap if x2 > x1 else -gap; x2 -= gap if x2 > x1 else -gap
        else:
            y1 += gap if y2 > y1 else -gap; y2 -= gap if y2 > y1 else -gap
        if label and not horiz and 'lx' not in kw:
            kw.setdefault('lanchor', 'start'); kw['lx'] = x1 + 8; kw['ly'] = (y1 + y2) / 2 + 4
        self.arrow([(x1, y1), (x2, y2)], label, k=k, dash=dash, both=both, **kw)

    # ---- output ----
    def svg(self, alt):
        defs = ''
        for m in sorted(self.marks):
            parts = m.split('--')
            k, start = parts[1], len(parts) > 2
            shape = 'M8,0 L0,4 L8,8 z' if start else 'M0,0 L8,4 L0,8 z'
            defs += (f'<marker id="{m}" markerWidth="9" markerHeight="9" refX="{1 if start else 7}" refY="4" orient="auto">'
                     f'<path class="mk {"" if k == "n" else k}" d="{shape}"/></marker>')
        return (f'<svg viewBox="0 0 {self.w} {self.h}" role="img" aria-label="{esc(alt)}" style="--dgw:{self.w}px">'
                + (f'<defs>{defs}</defs>' if defs else '') + ''.join(self.parts) + '</svg>')

    def figure(self, alt, caption):
        return (f'<figure class="learn-diagram dg" data-dg="{self.name}"><div class="dg-scroll">{self.svg(alt)}</div>'
                f'<figcaption>{caption}</figcaption></figure>')
