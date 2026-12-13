# スタート画面の絵（gate.webp）の作り方

1. `python3 scene.py` … 館の絵を SVG で作る（s7.svg が本番用の横長版。扉は暗いまま描き、扉は index.html の上で重ねて動かす）
2. `python3 renderw.py` … Playwright で s7.svg を 2400×1732 の PNG（raw7.png）にする
3. `python3 post.py 7` … 霧・光のにじみ・色味・粒子を足して p7.jpg にする
4. webp に変換して、リポジトリ直下の gate.webp を置き換える（例：OpenCV で品質78）

座標：横 -400〜800、縦 0〜866。スマホでは中央の 0〜400 が見える。扉は x 182〜218、y 490〜560。
※ スクリプト内のパス（/home/claude/real/）は作業場所に合わせて直す。
