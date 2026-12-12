#!/usr/bin/env python3
"""Cross-platform helper for the kit (Windows, macOS, Linux). Runs on any Python 3.8+.

  python kit.py setup [--voice]      install everything (picks a compatible Python 3.10-3.13 for the venv)
  python kit.py doctor               check the install and say exactly what is missing
  python kit.py new short NAME       start projects/NAME from template/short   (or: new channel_art NAME)
  python kit.py py SCRIPT [ARGS...]  run a Python script with the kit's venv  (e.g. inside a project: python ../../kit.py py render.py stills 1)

On Windows use `py kit.py ...` if `python` is not on PATH.
"""
import os, re, shutil, subprocess, sys, urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
WIN = os.name == 'nt'
SUPPORTED = [(3, 13), (3, 12), (3, 11), (3, 10)]  # kokoro-onnx needs < 3.14; onnxruntime needs >= 3.10
KOKORO = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
INSTALL_HINTS = {
    'node': 'Node.js 18+ - https://nodejs.org (Windows: winget install OpenJS.NodeJS.LTS, macOS: brew install node)',
    'npm': 'comes with Node.js',
    'ffmpeg': 'ffmpeg - Windows: winget install Gyan.FFmpeg, macOS: brew install ffmpeg, Linux: sudo apt install ffmpeg',
}


def venv_python(name='.venv'):
    return os.path.join(ROOT, name, 'Scripts' if WIN else 'bin', 'python.exe' if WIN else 'python')


def run(cmd, **kw):
    print('  $', ' '.join(str(c) for c in cmd), flush=True)
    subprocess.run(cmd, check=True, **kw)


def tool(name):
    """Full path of a command (npm is npm.cmd on Windows), or None."""
    return shutil.which(name)


def py_version(cmd):
    try:
        out = subprocess.run(cmd + ['-c', 'import sys; print(sys.version_info[0], sys.version_info[1])'],
                             capture_output=True, text=True, timeout=30)
        return tuple(int(x) for x in out.stdout.split()) if out.returncode == 0 else None
    except (OSError, subprocess.TimeoutExpired, ValueError):
        return None


def find_python():
    """A Python 3.10-3.13 interpreter for the venvs (the newest supported one found)."""
    cands = []
    for major, minor in SUPPORTED:
        if WIN and tool('py'):
            cands.append(['py', f'-{major}.{minor}'])
        cands.append([f'python{major}.{minor}'])
    cands += [[sys.executable], ['python3'], ['python']]
    for c in cands:
        if c[0] not in ('py', sys.executable) and not tool(c[0]):
            continue
        v = py_version(c)
        if v in SUPPORTED:
            return c, v
    return None, None


def need_tools():
    missing = [n for n in ('node', 'npm', 'ffmpeg') if not tool(n)]
    for n in missing:
        print(f'MISSING: {n}: {INSTALL_HINTS[n]}')
    return not missing


def has_libass():
    out = subprocess.run([tool('ffmpeg'), '-hide_banner', '-filters'], capture_output=True, text=True)
    return re.search(r'\ssubtitles\s', out.stdout) is not None


def npm_install(d):
    run([tool('npm'), 'install', '--no-audit', '--no-fund', '--loglevel=error'], cwd=d)


def setup(voice):
    print('== checking tools')
    if not need_tools():
        sys.exit('Install the missing tools above, open a NEW terminal, then run setup again.')
    if not has_libass():
        print("WARNING: this ffmpeg has no 'subtitles' filter (libass), so captions can't be burned in. Use a full ffmpeg build.")
    py, v = find_python()
    if not py:
        sys.exit('Need Python 3.10, 3.11, 3.12 or 3.13 for the voice/caption libraries (3.14+ is not supported by kokoro-onnx yet).\n'
                 'Install Python 3.12 from https://www.python.org/downloads/ (Windows: winget install Python.Python.3.12, '
                 'macOS: brew install python@3.12), then run setup again.')
    print(f'== using Python {v[0]}.{v[1]} ({" ".join(py)}) for the venv')
    print('== three.js')
    for d in ('template/short', 'template/channel_art'):
        npm_install(os.path.join(ROOT, d))
    print('== Python packages (.venv)')
    if not os.path.exists(venv_python()):
        run(py + ['-m', 'venv', os.path.join(ROOT, '.venv')])
    vp = venv_python()
    run([vp, '-m', 'pip', 'install', '-q', '--upgrade', 'pip'])
    run([vp, '-m', 'pip', 'install', '-q', '-r', os.path.join(ROOT, 'requirements.txt')])
    print('== headless Chromium (Playwright)')
    run([vp, '-m', 'playwright', 'install', 'chromium'])
    print('== Kokoro voice models (~340 MB)')
    md = os.path.join(ROOT, 'tools', 'models'); os.makedirs(md, exist_ok=True)
    for f in ('kokoro-v1.0.onnx', 'voices-v1.0.bin'):
        dst = os.path.join(md, f)
        if os.path.exists(dst) and os.path.getsize(dst) > 0:
            continue
        print('  downloading', f, flush=True)
        urllib.request.urlretrieve(KOKORO + f, dst + '.part'); os.replace(dst + '.part', dst)
    if voice:
        print('== Liam+ voice (Chatterbox + PyTorch, ~3 GB)')
        if not os.path.exists(venv_python('.venv-voice')):
            run(py + ['-m', 'venv', os.path.join(ROOT, '.venv-voice')])
        vv = venv_python('.venv-voice')
        run([vv, '-m', 'pip', 'install', '-q', '--upgrade', 'pip'])
        run([vv, '-m', 'pip', 'install', '-q', 'chatterbox-tts'])
    print('\nSetup done. Checking...')
    doctor()


def doctor():
    ok = True
    def check(label, good, fix=''):
        nonlocal ok
        print(f"  [{'ok' if good else 'MISSING'}] {label}" + ('' if good else f'  -> {fix}'))
        ok &= bool(good)
    print(f'OS: {sys.platform}, kit.py running on Python {sys.version.split()[0]}')
    for n in ('node', 'npm', 'ffmpeg'):
        check(n, tool(n), INSTALL_HINTS[n])
    if tool('ffmpeg'):
        check('ffmpeg subtitles filter (libass)', has_libass(), 'install a full ffmpeg build')
    vp = venv_python()
    check('.venv', os.path.exists(vp), 'run: python kit.py setup')
    if os.path.exists(vp):
        v = py_version([vp])
        check(f'.venv Python {v[0]}.{v[1]}' if v else '.venv Python', v in SUPPORTED,
              'delete the .venv folder and rerun setup with Python 3.10-3.13 installed')
        for mod in ('playwright', 'numpy', 'scipy', 'soundfile', 'librosa', 'faster_whisper', 'kokoro_onnx'):
            r = subprocess.run([vp, '-c', f'import {mod}'], capture_output=True, text=True)
            check(f'python package {mod}', r.returncode == 0, (r.stderr.strip().splitlines() or ['run setup'])[-1])
        r = subprocess.run([vp, '-c', 'from playwright.sync_api import sync_playwright\n'
                                      'with sync_playwright() as p: b = p.chromium.launch(); b.close()'],
                           capture_output=True, text=True)
        check('headless Chromium starts', r.returncode == 0,
              'run: ' + ('.venv\\Scripts\\python' if WIN else '.venv/bin/python') + ' -m playwright install chromium'
              + ('' if r.returncode == 0 else f'  ({(r.stderr.strip().splitlines() or [""])[-1][:160]})'))
    for d in ('template/short', 'template/channel_art'):
        check(f'{d}/node_modules/three', os.path.isdir(os.path.join(ROOT, d, 'node_modules', 'three')), 'run setup')
    for f in ('kokoro-v1.0.onnx', 'voices-v1.0.bin'):
        check(f'tools/models/{f}', os.path.exists(os.path.join(ROOT, 'tools', 'models', f)), 'run setup')
    voice = os.path.exists(venv_python('.venv-voice'))
    print(f"  [{'ok' if voice else 'optional'}] Liam+ voice venv"
          + ('' if voice else '  -> python kit.py setup --voice (otherwise the Kokoro voice is used)'))
    print('\nAll good.' if ok else '\nFix the MISSING items above (open a new terminal after installing tools), then run: python kit.py doctor')
    return ok


def new(kind, name):
    if not re.fullmatch(r'[A-Za-z0-9_-]+', name):
        sys.exit('NAME: letters, digits, - and _ only')
    src = os.path.join(ROOT, 'template', kind)
    if not os.path.isdir(src):
        sys.exit(f'unknown template: {kind} (short | channel_art)')
    dst = os.path.join(ROOT, 'projects', name)
    if os.path.exists(dst):
        sys.exit(f'projects/{name} already exists')
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns('node_modules', 'build', 'stills', 'out', '__pycache__'))
    npm_install(dst)
    print(f'created projects/{name}')


def main():
    a = sys.argv[1:]
    if not a or a[0] in ('-h', '--help', 'help'):
        print(__doc__); return
    if a[0] == 'setup':
        setup('--voice' in a)
    elif a[0] == 'doctor':
        sys.exit(0 if doctor() else 1)
    elif a[0] == 'new' and len(a) == 3:
        new(a[1], a[2])
    elif a[0] == 'py' and len(a) >= 2:
        vp = venv_python()
        if not os.path.exists(vp):
            sys.exit('no .venv yet: run python kit.py setup')
        sys.exit(subprocess.run([vp] + a[1:]).returncode)
    else:
        print(__doc__); sys.exit(2)


if __name__ == '__main__':
    try:
        main()
    except subprocess.CalledProcessError as e:
        sys.exit(f'\nFAILED: {" ".join(str(c) for c in e.cmd)} (exit {e.returncode}). Fix the error above, then rerun. '
                 '`python kit.py doctor` lists what is missing.')
