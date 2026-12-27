const fs = require("node:fs"),
  assert = require("node:assert/strict");
const js = fs.readFileSync(__dirname + "/app.js", "utf8"),
  html = fs.readFileSync(__dirname + "/index.html", "utf8");
const els = {},
  mock = {
    drawImage() {},
    fillRect() {},
    measureText: (s) => ({ width: s.length * 80 }),
    fillText() {},
  };
global.Option = function (text, value) {
  Object.assign(this, { text, value, style: {} });
};
function item() {
  return {
    style: { setProperty() {} },
    value: "",
    options: [new Option("a", "serif"), new Option("b", "sans-serif")],
    add(o) {
      this.options.push(o);
    },
    remove() {},
    append() {},
    setAttribute() {},
    classList: { toggle() {} },
    getContext: () => mock,
  };
}
global.window = {};
global.document = {
  body: item(),
  getElementById: (id) => {
    assert(html.includes('id="' + id + '"'), id);
    return (els[id] ??= item());
  },
  querySelector: item,
  createElement: () => ({ ...item(), children: [item(), item(), item()] }),
};
new Function(
  "assert",
  js +
    `
return (async()=>{
 assert.equal(boxes.length,4);
 assert.equal(first.img,undefined);
 heading.input.value='New Year';bodyBox.input.value='本文';addressBox.input.value='住所';
 el('addPic').onclick();orient(true);current.x=10;
 assert.equal(cv.width,3552);
 const d=JSON.parse(JSON.stringify(await snapshot()));
 restore(d,await prepare(d));
 assert.deepEqual(JSON.parse(JSON.stringify(await snapshot())),d);
 orient(false);assert.equal(cv.width,2400);assert.equal(current.x,26);
 assert.equal(boxes[3].input.value,'住所');
 await assert.rejects(prepare({format:'bad'}));
 console.log('OK');
})()`,
)(assert).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
