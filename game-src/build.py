"""Builds www/game.js and www/index.html from game-src/. Run from the repo root: python3 game-src/build.py"""
import glob, os
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
js = '\n'.join(open(f).read() for f in sorted(glob.glob(os.path.join(here, 'src', '*.js'))))
tpl = open(os.path.join(here, 'index.template.html')).read()
open(os.path.join(root, 'www', 'game.js'), 'w').write(js)
open(os.path.join(root, 'www', 'index.html'), 'w').write(tpl.replace('<!--PIXI-->', '<script src="pixi.min.js"></script>'))
print('built www/ from', len(glob.glob(os.path.join(here, 'src', '*.js'))), 'source files')
