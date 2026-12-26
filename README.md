# G0761: Chronicle Tachometer

A 2D HTML5 Canvas puzzle: govern coupled flywheels on an illuminated manuscript page.

## Run
Open `index.html` in a browser. No build step or server.

## Goal
Hold each needle in its green band until every wax seal is full. You lose if a wheel stays past redline (100) for 1.5 s or the ink runs out. Changing one governor also moves its neighbours.

## Controls
| Input | Action |
|---|---|
| Click left / right half of a dial | Lower / raise governor |
| Arrows or WASD, 1–6 | Select and adjust (Shift = fine) |
| Mouse wheel | Fine adjust selected |
| Click a blot | Scrape it away |
| P / R / Enter | Pause / restart / continue |

## Test
`node tests/solvable.js`

## Menu
Play opens level select (later levels unlock as you win). Settings has brightness, key and mouse sensitivity. Esc returns to the menu.
