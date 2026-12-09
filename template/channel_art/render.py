#!/usr/bin/env python3
"""Render the channel art -> out/NAME.png
  render.py banner "mode=banner&name=Explosive Explanations&tag=What if…? Explained with a bang."
  render.py pfp "mode=pfp"          (add &cam=x,y,z,lx,ly,lz to reframe, &notext for no title)"""
import sys, os, threading, functools, http.server, urllib.parse
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE
SIZES = {'banner': (2560, 1440), 'pfp': (800, 800)}

def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_address[1]

def main():
    name, query = sys.argv[1], sys.argv[2]
    mode = 'pfp' if 'mode=pfp' in query else 'banner'; w, h = SIZES[mode]; port = serve()
    os.makedirs(f'{HERE}/out', exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}), args=['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.on('pageerror', lambda e: print('[err]', e))
        pg.goto(f'http://127.0.0.1:{port}/index.html?' + urllib.parse.quote(query, safe='=&,')); pg.evaluate('window.ready'); pg.evaluate('document.fonts.ready')
        pg.screenshot(path=f'{HERE}/out/{name}.png'); print('wrote', f'out/{name}.png'); b.close()

main()
