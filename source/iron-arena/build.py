# 강철 결투장: src/*.js + template.html → ../../games/shooting/iron-arena/index.html
# three.min.js 는 main 브랜치의 vendor/three-r128/three.min.js 를 이 폴더에 복사해 두고 실행해요.
import glob, os
here = os.path.dirname(os.path.abspath(__file__)); os.chdir(here)
t = open('template.html', encoding='utf-8').read()
three = None
for p in ['three.min.js', '../../../claude-game-tools/vendor/three-r128/three.min.js']:
    if os.path.exists(p): three = open(p, encoding='utf-8').read(); break
assert three, 'three.min.js 가 필요해요'
fx = open('fx3d.js', encoding='utf-8').read()
game = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob('src/*.js')))
for name, src in [('THREE', three), ('FX3D', fx), ('GAME', game)]:
    assert '</script' not in src.lower(), name
    t = t.replace('/*%s*/' % name, src, 1)
out = '../../games/shooting/iron-arena/index.html'
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf-8').write(t)
print('ok', out, len(t))
