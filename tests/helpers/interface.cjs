const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

// Minimal DOM fixture tests wiring and state transitions, not browser rendering.
function loadInterface(options = {}) {
  const nodes = new Map();
  const elements = [];
  class Element {
    constructor() {
      this.style = {}; this.dataset = {}; this.listeners = {}; this.attributes = {};
      this.value = ''; this.textContent = ''; this.children = [];
      const classes = new Set();
      this.classList = {
        add: name => classes.add(name),
        remove: name => classes.delete(name),
        contains: name => classes.has(name),
        toggle(name, force) {
          const enabled = force === undefined ? !classes.has(name) : force;
          if (enabled) classes.add(name); else classes.delete(name);
        },
      };
      elements.push(this);
    }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    removeAttribute(name) { delete this.attributes[name]; }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    replaceChildren(...children) { this.children = []; this.append(...children); }
    append(...children) { this.children.push(...children); }
    add(child) { this.children.push(child); }
    focus() { this.focused = true; }
    get lastElementChild() { return this.children.at(-1); }
    querySelector(tag) {
      for (const child of this.children) {
        if (child.tagName === tag) return child;
        const match = child.querySelector?.(tag);
        if (match) return match;
      }
      return null;
    }
    set innerHTML(html) {
      for (const match of html.matchAll(/id="([^"]+)"/g)) nodes.set(match[1], new Element());
    }
  }
  for (const match of read('index.html').matchAll(/id="([^"]+)"/g)) {
    assert.ok(!nodes.has(match[1]), 'HTML IDs must be unique');
    nodes.set(match[1], new Element());
  }
  const saved = options.storage || new Map();
  const prompts = [];
  const context = vm.createContext({
    queueMicrotask,
    document: {
      getElementById: id => { assert.ok(nodes.has(id), `Missing element ${id}`); return nodes.get(id); },
      createElement: tag => { const element = new Element(); element.tagName = tag; return element; },
      querySelectorAll: selector => elements.filter(element => `.${element.className}` === selector),
      addEventListener() {},
    },
    window: {
      location: { protocol: 'file:', hash: '' },
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      addEventListener() {},
      confirm: text => { prompts.push(text); return options.confirm !== false; },
    },
    localStorage: {
      getItem: key => { if (options.blockStorage) throw Error('blocked'); return saved.get(key) ?? null; },
      setItem: (key, value) => { if (options.blockStorage) throw Error('blocked'); saved.set(key, value); },
    },
    Option: function(text, value) { this.text = text; this.value = value; },
  });
  for (const file of ['content.js', 'quiz-custom.js', 'quiz-store.js', 'quiz-editor.js', 'bmi-reference.js', 'bmi.js', 'app.js']) {
    vm.runInContext(read(`assets/js/${file}`), context);
    if (file === 'quiz-custom.js' && options.customScript) vm.runInContext(options.customScript, context);
  }
  return { nodes, prompts, saved, run: code => vm.runInContext(code, context) };
}


module.exports = { loadInterface };
