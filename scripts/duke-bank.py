"""Rebuild the game's 1290 sample bank with NumPy and SciPy.

Pass the folder containing the three original Dramatic Cat WAVs from the
Sonniss GDC 2021-23 bundle. See CREDITS.md. A normal game build uses only
the prepared bank. Times and estimated crank rates apply to these takes.
"""
import base64
import json
from pathlib import Path
import sys
import warnings

import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, resample_poly, sosfiltfilt

rate = 24000
root = Path(sys.argv[1])


def source(part):
    path, = root.glob('VEHMoto_KTM Super Duke R *' + part + '*.wav')
    with warnings.catch_warnings():
        warnings.simplefilter('ignore', wavfile.WavFileWarning)
        hz, raw = wavfile.read(path)
    assert hz == 96000 and raw.dtype == np.int32
    y = raw.astype(np.float64) / 2**31
    if y.ndim == 2:
        y = y.mean(axis=1)
    return resample_poly(y, 1, 4)


def band(y, lo, hi):
    return sosfiltfilt(butter(3, [lo, hi], btype='bandpass', fs=rate, output='sos'), y)


def encode(y):
    return base64.b64encode(np.rint(np.clip(y, -1, 1) * 32760).astype('<i2').tobytes()).decode()


def track(y, points, spacing=0.04, width=.14):
    # Refine coarse RPM estimates against harmonic peaks without mistaking
    # the strong second or fourth engine order for the fundamental.
    t, guide = np.array(points).T
    times = np.linspace(t[0], t[-1], int((t[-1]-t[0])/spacing)+1)
    expected = PchipInterpolator(t, guide)(times)
    half = int(rate * width / 2)
    window = np.hanning(half*2)
    harmonics = np.arange(1, 19)
    fitted = []
    for s, rpm in zip(times, expected):
        k = round(s*rate)
        spec = np.abs(np.fft.rfft(y[k-half:k+half] * window, rate))
        candidates = rpm * np.linspace(.962, 1.038, 73)
        peaks = np.interp(candidates[:, None] / 120 * harmonics, np.arange(len(spec)), spec)
        weights = (peaks ** .67).sum(axis=1)
        weights *= np.exp(-32 * (candidates/rpm-1)**2)
        fitted.append(candidates[np.argmax(weights)])
    return PchipInterpolator(times, gaussian_filter1d(fitted, .75))


def cycles(y, points, **options):
    curve = track(y, points, **options)
    t = np.arange(points[0][0], points[-1][0], 1/rate)
    phase = np.cumsum(curve(t) / (120*rate))
    phase -= phase[0]
    count = int(phase[-1])
    at = np.interp(np.arange(count*768) / 768, phase, t)
    # Band-limit before resampling into crank space. Leave the attack of
    # each firing pair intact while removing the mic's gain and distance.
    ceiling = min(9400, min(curve(t)) * 2.75)
    filtered = sosfiltfilt(butter(4, ceiling, fs=rate, output='sos'), y)
    v = np.interp(at * rate, np.arange(len(y)), filtered)
    power = (v.reshape(count, 768)**2).mean(axis=1)
    level = np.sqrt(.56*power + .44*gaussian_filter1d(power, 1.8))
    v /= np.interp(np.arange(len(v))/768-.5, np.arange(count), level)
    rpm = np.rint(curve(at[384::768])).astype(int)
    assert count >= 10 and np.isfinite(v).all()
    print(count, 'cycles', rpm[0], 'to', rpm[-1], 'RPM')
    return dict(rpm=rpm.tolist(), data=encode(np.tanh(.31*v)))


exterior = band(source('EXTERIOR Approach'), 39, 8700)
start = band(source('EXTERIOR Turn On'), 42, 7900)
motor = band(source('ONBOARD Driving'), 36, 9300)
# The onboard mic is next to the engine. Tame valve gear and the narrow
# high-RPM whine, retaining the low orders and a little mechanical detail.
motor = (.17*motor + .35*band(motor, 38, 1150) + .62*band(motor, 38, 510)
         + .24*band(motor, 45, 225) - .1*band(motor, 1480, 1940))
idle = cycles(exterior, [(6.94, 1500), (7.63, 1480), (8.29, 1500)], width=.33)
launch = cycles(exterior, [(8.39, 1790), (8.48, 2250), (8.57, 2560), (8.65, 3130),
                           (8.72, 3550), (8.8, 3890), (8.88, 4290), (9.04, 4680),
                           (9.16, 4690)], spacing=.018, width=.096)
pull = cycles(motor, [(113.32,2580), (113.88,3370), (114.52,4200), (115.16,5260),
                      (115.80,6320), (116.44,7370), (117.08,8380), (117.72,9190),
                      (118.04,9670), (118.55,9970)])
coast = cycles(motor, [(127.04,7620), (127.55,6670), (128.28,5830), (128.92,5230),
                       (129.56,4890), (130.2,4550), (130.7,4190), (131.1,3310),
                       (131.42,2290), (131.66,1660)])
holds = [cycles(motor, [(t, rpm), (t+span, rpm)], width=.28)
         for t, span, rpm in [(17.6,.97,2120), (30,.91,2970), (42,.76,3690),
                              (61,.63,4900), (72,.59,5780), (84,.51,6730),
                              (96,.49,7690), (100,.42,8780)]]
starter = start[:int(.90*rate)]
u = np.arange(len(starter)) / len(starter)
starter *= np.clip(u*55,0,1) * np.clip((1-u)*3.1,0,1)
idle['starter'] = encode(starter * (.88/np.max(np.abs(starter))))
Path('assets/duke.json').write_text(json.dumps([idle,launch,pull,coast,*holds],
                                    separators=(',', ':')), encoding='utf8')
