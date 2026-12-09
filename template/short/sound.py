#!/usr/bin/env python3
"""Procedural SFX for the 39 s short (times match scene.js T): drone, rising rumble from the shake, crack crunches,
boom, lava crackle/hiss, ash wind at the end -> build/sfx.wav"""
import os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR, DUR = 48000, 39.0
SHAKE, CRACK, BOOM, LAVA, ASH = 5.8, 8.4, 18.55, 24.4, 30.4
n = int(SR * DUR); t = np.arange(n) / SR; rng = np.random.default_rng(3)
lp = lambda x, f, o=4: sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
hp = lambda x, f: sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
bp = lambda x, a, b: sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
env = lambda a, b: np.clip((t - a) / (b - a), 0, 1)
fade = np.clip(t / .5, 0, 1) * np.clip((DUR - t) / 1.5, 0, 1)

drone = (np.sin(2 * np.pi * 55 * t) + .6 * np.sin(2 * np.pi * 82.4 * t + .3) + .3 * np.sin(2 * np.pi * 110.3 * t)) * .05
drone *= (.6 + .4 * env(BOOM, BOOM + 2)) * fade
rum_env = env(SHAKE, BOOM - .1) ** 1.4 * (t < BOOM) + (t >= BOOM) * np.exp(-np.clip(t - BOOM, 0, None) / 4) * (1 - .6 * env(30, 38))
rumble = lp(rng.standard_normal(n), 90) * 6 * rum_env * (1 + .4 * np.sin(2 * np.pi * 7 * t)) * .65 * fade
crunch = np.zeros(n)                                  # cracking ground: a burst of short low crunches
for c in np.sort(rng.uniform(CRACK, CRACK + 1.6, 14)):
    i = int(c * SR); L = int(SR * rng.uniform(.03, .09)); seg = crunch[i:i + L]
    seg += bp(rng.standard_normal(L), 150, 1800)[:len(seg)] * np.exp(-np.arange(len(seg)) / (L / 5)) * rng.uniform(.6, 1.4)
tb = np.clip(t - BOOM, 0, None); on = t >= BOOM
boom = on * (lp(rng.standard_normal(n), 180) * 8 * np.exp(-tb / 1.4)
             + np.sin(2 * np.pi * (22 * tb + 60 * (1 - np.exp(-tb * .8)))) * 1.2 * np.exp(-tb / 1.1)
             + bp(rng.standard_normal(n), 300, 3000) * 1.5 * np.exp(-tb / .25)) * np.clip(tb / .004, 0, 1)
crack = np.zeros(n)
for c in rng.uniform(LAVA - 1, DUR - .5, 420):
    i = int(c * SR); L = int(SR * rng.uniform(.004, .02)); seg = crack[i:i + L]
    seg += rng.standard_normal(L)[:len(seg)] * np.exp(-np.arange(len(seg)) / (L / 4)) * rng.uniform(.2, 1)
lava = (hp(crack, 1200) * .35 + bp(rng.standard_normal(n), 2000, 7000) * .05 * env(LAVA, LAVA + 2)
        + lp(rng.standard_normal(n), 300) * .25 * env(LAVA, LAVA + 2)) * fade
wind = bp(rng.standard_normal(n), 250, 900) * .18 * env(ASH, ASH + 3) * (1 + .5 * np.sin(2 * np.pi * .23 * t)) * fade
# v2 edit: eruption hit under the 0.6 s flash-forward, then a whoosh into the hook and on every cutaway in/out
f0 = np.clip(t / .003, 0, 1) * np.exp(-t / .5) * (t < .7)
flash = (lp(rng.standard_normal(n), 200) * 5 + bp(rng.standard_normal(n), 300, 3000) * 1.2) * f0
CUTS = [.6, 4.6, 6.3, 8.7, 10.3, 13.2, 15.2, 19.7, 20.6, 22.4, 25.6, 27.4, 28.2, 29.9, 31.0, 32.9]
whoosh = np.zeros(n)
for c in CUTS:
    i0, L = int((c - .22) * SR), int(.36 * SR); u = np.linspace(0, 1, L)
    whoosh[i0:i0 + L] += bp(rng.standard_normal(L), 400, 4000) * np.sin(np.pi * u) ** 2 * .22
mix = np.tanh((drone + rumble + crunch * .5 + boom + lava + wind + flash + whoosh) * 1.2) * .8
os.makedirs('build', exist_ok=True); sf.write('build/sfx.wav', np.stack([mix, mix], 1).astype(np.float32), SR)
print('peak', round(float(np.abs(mix).max()), 3))
