"""Menggabungkan src/ menjadi satu berkas HTML yang bisa dibuka tanpa internet."""
import base64, pathlib, re
akar = pathlib.Path(__file__).parent; src = akar / 'src'
html = (src / 'index.html').read_text(encoding='utf-8'); css = (src / 'css/style.css').read_text(encoding='utf-8')
font = ''.join("@font-face{font-family:Archivo;font-weight:%d;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}\n" % (b, base64.b64encode((src / f'font/archivo-{b}.woff2').read_bytes()).decode()) for b in (400, 600, 800))
html = html.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n' + css.replace('/*FONT*/', font) + '</style>')
html = re.sub(r'<script src="(js/[\w.]+)"></script>', lambda m: '<script>\n' + (src / m[1]).read_text(encoding='utf-8') + '</script>', html)
(akar / 'index.html').write_text(html, encoding='utf-8'); print('index.html', len(html) // 1024, 'KB')
