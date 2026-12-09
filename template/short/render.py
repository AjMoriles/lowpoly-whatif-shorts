#!/usr/bin/env python3
"""Render scene.js headless. usage: render.py stills [t ...] | render.py frames OUT.mp4 [first_frame end_frame] (silent video)"""
import sys, os, threading, subprocess, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); FPS, DUR = 30, 39.0

def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=HERE)
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=HERE)
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=s.serve_forever, daemon=True).start()
    return s.server_address[1]

def main():
    mode = sys.argv[1]; port = serve()
    with sync_playwright() as p:
        b = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}), args=['--headless', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 1080, 'height': 1920})
        pg.on('console', lambda m: print('[page]', m.text)); pg.on('pageerror', lambda e: print('[err]', e))
        pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.evaluate('window.ready')
        if mode == 'stills':
            os.makedirs(f'{HERE}/stills', exist_ok=True)
            for t in (sys.argv[2:] or ['1', '6', '10', '15', '19.5', '22', '27', '32', '37']):
                pg.evaluate(f'window.render({t})'); pg.screenshot(path=f'{HERE}/stills/t{t}.png'); print('still', t)
        else:
            out = sys.argv[2]
            ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-i', '-',
                                   '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
            n = int(FPS * DUR); f0 = int(sys.argv[3]) if len(sys.argv) > 3 else 0; n = int(sys.argv[4]) if len(sys.argv) > 4 else n  # optional frame range [f0, n)
            try:
                for i in range(f0, n):
                    pg.evaluate(f'window.render({i / FPS})'); ff.stdin.write(pg.screenshot(type='png'))
                    if i % 30 == 0: print('frame', i, '/', n, flush=True)
            finally:
                ff.stdin.close(); ff.wait()
            if ff.returncode: raise SystemExit(f'ffmpeg failed ({ff.returncode})')
        b.close()

main()
