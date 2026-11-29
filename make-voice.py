#!/usr/bin/env python3
"""Makes the cheerful announcer clips in js/voice.js.

Uses the free Piper text-to-speech program with the public-domain "kristin" voice,
then pitches it up a little and speeds it up so it sounds excited. The clips are
stored inside js/voice.js (as text), so the game still works offline.

Run:  python3 make-voice.py <path-to-piper-python-libs> <path-to-en_US-kristin-medium.onnx>
Needs ffmpeg.
"""
import base64, json, os, subprocess, sys, tempfile

PYLIB, MODEL = sys.argv[1], sys.argv[2]
ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
        'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
# key -> (text to speak, how excited: higher = squeakier/faster)
CLIPS = {'woohoo': ('Woo hoo!', 1.18), 'newhigh': ('New high score!', 1.14), 'highscore': ('High score!', 1.12),
         'amazing': ('You are amazing!', 1.16), 'hundred': ('hundred', 1.1), 'thousand': ('thousand', 1.1)}
for w in ONES + TENS:
    CLIPS[w] = (w + '.', 1.1)

out = {}
with tempfile.TemporaryDirectory() as d:
    for key, (text, lift) in CLIPS.items():
        wav, mp3 = os.path.join(d, key + '.wav'), os.path.join(d, key + '.mp3')
        subprocess.run([sys.executable, '-m', 'piper', '-m', MODEL, '-f', wav, '--length-scale', '0.85',
                        '--noise-scale', '0.8', '--noise-w-scale', '0.9'],
                       input=text.encode(), check=True, env=dict(os.environ, PYTHONPATH=PYLIB),
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        # pitch up by `lift`, keep it a touch faster, trim silence, normalise loudness
        af = (f'asetrate=22050*{lift},aresample=44100,atempo={1.04 / lift:.4f},'
              'silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=1:stop_threshold=-45dB:stop_duration=0.05,'
              'loudnorm=I=-14:TP=-1.5')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', af, '-ac', '1', '-ar', '44100',
                        '-c:a', 'libmp3lame', '-b:a', '48k', mp3], check=True)
        out[key] = base64.b64encode(open(mp3, 'rb').read()).decode()

js = ('// Announcer voice clips (made by make-voice.py with the public-domain Piper "kristin" voice).\n'
      '// Stored as text so they work offline. Played through the same sound system as the "woooo".\n'
      'window.VOICE_CLIPS = ' + json.dumps(out, separators=(',', ':')) + ';\n')
open('js/voice.js', 'w').write(js)
print('wrote js/voice.js', len(js) // 1024, 'KB,', len(out), 'clips')
