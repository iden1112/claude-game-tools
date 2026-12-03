"""src/*.js 를 shell.html 에 합쳐서 games/life/stock-city/index.html 을 만들어요.
   python3 build.py   (fx3d.js 는 main 브랜치 plugins/threejs-game-tools/skills/three-fx/fx3d.js 를 옆에 복사해 둔 lib/fx3d.js)"""
import glob, os
here = os.path.dirname(os.path.abspath(__file__))
shell = open(os.path.join(here, 'shell.html'), encoding='utf-8').read()
fx = open(os.path.join(here, 'lib', 'fx3d.js'), encoding='utf-8').read()
game = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(here, 'src', '*.js'))))
out = shell.replace('<script>/*FX3D*/</script>', '<script>\n' + fx + '\n</script>')
out = out.replace('<script>/*MODELS3D*/</script>\n', '')
out = out.replace('<script>/*GAME*/</script>', '<script>\n' + game + '\n</script>')
dst = os.path.join(here, '..', '..', 'games', 'life', 'stock-city', 'index.html')
os.makedirs(os.path.dirname(dst), exist_ok=True)
open(dst, 'w', encoding='utf-8').write(out)
print('built', os.path.normpath(dst), len(out), 'bytes')
