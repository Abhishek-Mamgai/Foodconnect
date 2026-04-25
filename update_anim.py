import os

css_path = 'd:/New folder (4)/css/animations.css'
js_path = 'd:/New folder (4)/js/animations.js'

with open(css_path, 'r', encoding='utf-8') as f:
    css = f.read()

css = css.replace('3.4s', '5s')

old_zoom = """@keyframes final-zoom-out {
  0%, 80%   { transform: scale(1); opacity: 1; filter: blur(0); }
  95%, 100% { transform: scale(3); opacity: 0; filter: blur(10px); }
}"""

new_zoom = """@keyframes final-zoom-out {
  0%, 80%   { transform: scale(1.8); opacity: 1; filter: blur(0); }
  95%, 100% { transform: scale(5); opacity: 0; filter: blur(10px); }
}"""

css = css.replace(old_zoom, new_zoom)

with open(css_path, 'w', encoding='utf-8') as f:
    f.write(css)
print("Updated CSS.")

with open(js_path, 'r', encoding='utf-8') as f:
    js_content = f.read()

js_content = js_content.replace('setTimeout(playLoader, 3400);', 'setTimeout(playLoader, 5000);')
js_content = js_content.replace('3.4s matches CSS animation length', '5s matches CSS animation length')

with open(js_path, 'w', encoding='utf-8') as f:
    f.write(js_content)
print("Updated JS.")
