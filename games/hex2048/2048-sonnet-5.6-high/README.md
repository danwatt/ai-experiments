# Hex 2048

2048 on a hexagonal board of 19 cells, with six move directions.

Open `index.html` in a browser. There is no build step and nothing to install.

## Playing

Every tile slides as far as it can in the chosen direction. Two equal tiles that
collide merge into their sum, and each tile merges at most once per move. A 2
(90%) or 4 (10%) then appears on an empty cell. Make 2048, then keep going if
you like. The game ends when the board is full and no neighbours match.

| Move       | Keyboard | Numpad | Touch or mouse      |
| ---------- | -------- | ------ | ------------------- |
| Up-left    | Q        | 7      | swipe up and left   |
| Up         | W or ↑   | 8      | swipe up            |
| Up-right   | E        | 9      | swipe up and right  |
| Down-left  | A        | 1      | swipe down and left |
| Down       | S or ↓   | 2      | swipe down          |
| Down-right | D        | 3      | swipe down and right |

The arrow pad under the board does the same. `U` or Ctrl/Cmd+Z undoes, up to
three moves. The game and best score are saved in the browser.

## Files

- `game.js`: the rules, with no DOM
- `app.js`: drawing, animation, input, saving
- `test.js`: rules tests (`node --test test.js`)
