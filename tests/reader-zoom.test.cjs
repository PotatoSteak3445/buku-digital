// Run: node tests/reader-zoom.test.cjs. Synthetic events test logic, not hardware.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadInterface } = require('./helpers/interface.cjs');

function wheel(overrides = {}) {
  return {
    ctrlKey: true, cancelable: true, deltaY: -30, deltaMode: 0,
    clientX: 400, clientY: 250, prevented: false,
    preventDefault() { this.prevented = true; },
    ...overrides,
  };
}

test('trackpad-style Ctrl-wheel zooms book in/out without changing quiz view', () => {
  const ui = loadInterface();
  const handler = ui.nodes.get('viewport').listeners.wheel;
  const zoomIn = wheel();
  handler(zoomIn);
  assert.ok(zoomIn.prevented);
  assert.ok(ui.run('state.zoom') > 100);
  const larger = ui.run('state.zoom');
  handler(wheel({ deltaY: 10 }));
  assert.ok(ui.run('state.zoom') < larger);
  ui.run('showView("quiz")');
  const outside = wheel();
  const before = ui.run('state.zoom');
  handler(outside);
  assert.equal(outside.prevented, false);
  assert.equal(ui.run('state.zoom'), before);
});

test('normal scrolling, noncancelable events, and invalid deltas are untouched', () => {
  const ui = loadInterface();
  for (const overrides of [{ ctrlKey: false }, { cancelable: false }, { deltaY: NaN }]) {
    const event = wheel(overrides);
    ui.nodes.get('viewport').listeners.wheel(event);
    assert.equal(event.prevented, false);
    assert.equal(ui.run('state.zoom'), 100);
  }
});

test('wheel modes and repeated zooms obey 100–200% limits; reset restores fit', () => {
  const ui = loadInterface();
  const handler = ui.nodes.get('viewport').listeners.wheel;
  for (let i = 0; i < 10; i++) handler(wheel({ deltaY: -100, deltaMode: i % 3 }));
  assert.equal(ui.run('state.zoom'), 200);
  assert.equal(ui.nodes.get('zoomIn').disabled, true);
  for (let i = 0; i < 10; i++) handler(wheel({ deltaY: 100, deltaMode: i % 3 }));
  assert.equal(ui.run('state.zoom'), 100);
  assert.equal(ui.nodes.get('zoomOut').disabled, true);
  assert.equal(ui.nodes.get('spread').style.width, '100%');
});

test('book uses fitted width and preserves the cursor anchor when enlarged', () => {
  const ui = loadInterface();
  const viewport = ui.nodes.get('viewport');
  const spread = ui.nodes.get('spread');
  viewport.scrollLeft = 0;
  viewport.scrollTop = 0;
  viewport.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 500 });
  spread.getBoundingClientRect = () => {
    const width = spread.style.width.endsWith('px') ? parseFloat(spread.style.width) : 500;
    return { left: Math.max(0, (1000 - width) / 2) - viewport.scrollLeft, top: -viewport.scrollTop, width };
  };
  ui.run('setZoom(150, {clientX: 500, clientY: 200})');
  assert.equal(spread.style.width, '750px');
  assert.equal(viewport.scrollTop, 100);
  // Even a very small zoom must grow from 500px, not jump to 101% of 1000px.
  ui.run('setZoom(100)');
  ui.run('setZoom(101)');
  assert.equal(spread.style.width, '505px');
  ui.run('setZoom(100)');
  assert.equal(viewport.scrollLeft, 0);
  assert.equal(viewport.scrollTop, 0);
});

test('Safari gestures use relative scales and avoid duplicate wheel zoom', () => {
  const ui = loadInterface();
  const handlers = ui.nodes.get('viewport').listeners;
  handlers.gesturestart(wheel());
  handlers.gesturechange(wheel({ scale: 1.5 }));
  assert.equal(ui.run('state.zoom'), 150);
  handlers.wheel(wheel());
  assert.equal(ui.run('state.zoom'), 150);
  handlers.gesturechange(wheel({ scale: -1 }));
  assert.equal(ui.run('state.zoom'), 150);
  handlers.gesturechange(wheel({ scale: 1.1 }));
  assert.equal(ui.run('state.zoom'), 110);
  handlers.gestureend(wheel());
  handlers.wheel(wheel());
  assert.ok(ui.run('state.zoom') > 110);
});
