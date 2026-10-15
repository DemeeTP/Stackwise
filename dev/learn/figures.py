"""Places the v176 diagrams (figs_*.py) into Docs chapters at build time.

Each figs_<topic>.py has FIGS = [(chapter id, heading text, figure html[, where]), ...].
where: 'p' (default) after the first paragraph under the heading, 'h' right under the heading,
'end' at the end of that section. A heading that isn't found, or a chapter id that doesn't exist,
fails the build, so a renamed heading can't silently drop a diagram.
"""
import importlib, importlib.util, re
from html import unescape as _unesc

TOPIC_MODULES = ['figs_linux', 'figs_python', 'figs_networking', 'figs_git', 'figs_docker', 'figs_kubernetes', 'figs_cloud', 'figs_devops']


def all_figs():
    out = []
    for m in TOPIC_MODULES:
        if importlib.util.find_spec(m):
            out += importlib.import_module(m).FIGS
    return out


def _plain(h):
    return _unesc(re.sub(r'<[^>]+>', '', h)).strip()


def place(cid, html, figs, placed):
    for i, f in enumerate(figs):
        fid, heading, fig = f[0], f[1], f[2]
        where = f[3] if len(f) > 3 else 'p'
        if fid != cid:
            continue
        heads = [m for m in re.finditer(r'<h4[^>]*>(.*?)</h4>', html, re.S) if _plain(m.group(1)) == heading]
        assert len(heads) == 1, f'diagram for {cid}: heading "{heading}" found {len(heads)} times'
        h = heads[0]
        nxt = html.find('<h4', h.end())
        nxt = len(html) if nxt < 0 else nxt
        if where == 'h':
            at = h.end()
        elif where == 'end':
            at = nxt
        else:
            p = html.find('</p>', h.end())
            at = p + 4 if 0 <= p < nxt else h.end()
        html = html[:at] + '\n' + fig + '\n' + html[at:]
        placed.add(i)
    return html
