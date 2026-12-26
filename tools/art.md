# How to draw a tool's moving picture

Every tool has its own small line drawing that moves. It floats behind the glass of the tool's 3D card on the home page and
sits on its tile on the topic pages. One file per category: `shared/art/<category>.js`; the helpers (`g`) are in `shared/art.js`.

```js
EDU_ART.add({
  'my-tool': function (g) { g.box(0, 0, 1, 1.3, .08); g.line(-.3, -.2, g.mix(-.3, .3, g.wave(3)), -.2, { hi: 1 }); }
});
```

- **Say what THIS tool does**, so that someone could guess it without the title, and no two tools look alike. Show the moment the
  tool is useful: the photo getting smaller, the pages joining, the coin splitting. Not a generic document, gear or chart.
- Square from -1 to 1 (y down). Keep strokes inside -0.92 .. 0.92 and use most of the space: the drawing is often only 150 px wide,
  so 5 to 20 bold strokes, `w` .03 to .05, nothing finer than .015, no words, at most a few big letters or digits (`g.text`).
- Two layers: the thing itself in the card's colour, and one or two bright moving parts (`{ hi: 1 }`). Quiet things may be `{ a: .3 }`.
- **Movement:** calm and clear, a loop of 3 to 9 seconds without a visible jump (`g.loop`, `g.wave`, `g.steps`, `g.trace`, `g.spark`).
  Any moment must look right on its own: with "reduce motion" people see the still picture at 2.6 seconds. No flashing.
- Same moment, same picture: only `g.t` and `g.rnd(i)`, never `Math.random()` or the clock. No pictures, no network.
- Religious signs, flags, maps, real people and brand logos: leave out.
- For everyone in India: rupee sign, Indian letters, a diya, a kite, where it fits the tool.

Look at it: `bash tools/shots/lane.sh node tools/art_sheet.js <category> [slug,slug]` writes `tools/shots/art/<category>.png` (three moments, and the
last picture on a light tile) and checks that it moves, stays inside and is not too slow. Check all: `node tools/art_sheet.js --check`.
