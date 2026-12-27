const el = (id) => document.getElementById(id),
  font = el("font"),
  size = el("size"),
  align = el("align"),
  cv = document.querySelector("canvas"),
  ctx = cv.getContext("2d"),
  card = document.querySelector("article");
for (let n = 6; n <= 48; n++)
  size.add(new Option(n + " pt", n, false, n === 12));
const initialFonts = [
  "Monotype Corsiva",
  "UD デジタル 教科書体 NK",
  "メイリオ",
  "游明朝",
  "游ゴシック",
  "Arial",
  "Georgia",
  "Times New Roman",
];
function populate(names) {
  const prev = font.value;
  font.options.length = 2;
  const sorted = [...new Set(names)].sort(
    (a, b) =>
      Number(/[^\x00-\x7f]/.test(b)) - Number(/[^\x00-\x7f]/.test(a)) ||
      a.localeCompare(b, "ja"),
  );
  for (const name of sorted) {
    const family = JSON.stringify(name) + ',"Yu Mincho",serif';
    const opt = new Option(name, family);
    opt.style.fontFamily = family;
    font.add(opt);
  }
  font.value = prev;
  if (font.selectedIndex < 0) font.selectedIndex = 0;
  el("count").textContent = "PCの書体 " + sorted.length + " 種類";
}
populate(initialFonts);
if (window.queryLocalFonts) {
  el("refresh").hidden = false;
  el("refresh").onclick = async () => {
    try {
      const fonts = await window.queryLocalFonts();
      if (!fonts.length) throw Error();
      populate(initialFonts.concat(fonts.map((f) => f.family)));
      if (!render()) preview(false);
    } catch {
      el("count").textContent = "再取得できないため現在の一覧を使用します";
    }
  };
}
const rgb = ["red", "green", "blue"].map(el),
  picker = el("picker");
function updateColor() {
  applyStyle();
}
for (const input of rgb) {
  input.oninput = () => {
    if (input.value === "") return;
    input.value = Math.min(255, Math.max(0, Math.round(+input.value)));
    picker.value =
      "#" +
      rgb.map((n) => Number(n.value).toString(16).padStart(2, "0")).join("");
    updateColor();
  };
  input.onchange = () => {
    if (input.value === "") {
      input.value = 0;
      input.oninput();
    }
  };
}
picker.oninput = () => {
  rgb.forEach(
    (n, i) =>
      (n.value = parseInt(picker.value.slice(1 + 2 * i, 3 + 2 * i), 16)),
  );
  updateColor();
};
const boxes = [],
  which = el("which"),
  limit = (n, a, b) => Math.max(a, Math.min(n, b));
let current,
  serial = 0,
  W = 100,
  H = 148,
  num = 0,
  target;
function place(b) {
  Object.assign(b.div.style, {
    left: (b.x * 100) / W + "%",
    top: (b.y * 100) / H + "%",
    width: (b.w * 100) / W + "%",
    height: (b.h * 100) / H + "%",
  });
  b.handle.style.bottom = b.y < 5 ? "auto" : "100%";
  b.handle.style.top = b.y < 5 ? "100%" : "auto";
  if (b.pic) return;
  Object.assign(b.input.style, {
    fontFamily: b.font,
    fontSize: (((b.pt * 25.4) / 72) * 100) / W + "cqw",
    color: b.color,
    textAlign: b.align,
  });
}
function selectBox(b) {
  current = b;
  which.value = b.name;
  for (const item of boxes) item.div.classList.toggle("active", item === b);
  el("typeTools").hidden = !!b.pic;
  el("replace").hidden = !b.pic;
  el("remove").disabled = boxes.length === 1;
  if (b.pic) return;
  font.value = b.font;
  size.value = b.pt;
  align.value = b.align;
  picker.value = b.color;
  rgb.forEach(
    (n, i) => (n.value = parseInt(b.color.slice(1 + i * 2, 3 + i * 2), 16)),
  );
  el("remove").disabled = boxes.length === 1;
}
function applyStyle() {
  Object.assign(current, {
    font: font.value,
    pt: +size.value,
    align: align.value,
    color: picker.value,
  });
  place(current);
  if (!render()) preview(false);
}
function drag(b, node, resize) {
  node.onpointerdown = (e) => {
    e.preventDefault();
    selectBox(b);
    node.setPointerCapture(e.pointerId);
    const { x, y, w, h } = b,
      k = W / card.getBoundingClientRect().width;
    node.onpointermove = (m) => {
      const dx = (m.clientX - e.clientX) * k,
        dy = (m.clientY - e.clientY) * k;
      if (resize) {
        b.w = limit(w + dx, 12, W - x);
        b.h = limit(h + dy, 5, H - y);
      } else {
        b.x = limit(x + dx, 0, W - w);
        b.y = limit(y + dy, 0, H - h);
      }
      place(b);
    };
    node.onlostpointercapture = () => {
      node.onpointermove = null;
      render();
    };
  };
}
function addBox(
  name,
  x,
  y,
  w,
  h,
  pt = 12,
  f = font.options[0].value,
  color = "#252525",
  a = "left",
) {
  const div = document.createElement("div");
  div.className = "box";
  div.innerHTML =
    '<textarea spellcheck="false"></textarea><b></b><i title="サイズ変更"></i>';
  const [input, handle, corner] = div.children;
  input.placeholder = name + "を入力";
  input.setAttribute("aria-label", name);
  handle.textContent = "✥ " + name;
  const b = {
    name,
    x,
    y,
    w,
    h,
    pt,
    font: f,
    color,
    align: a,
    div,
    input,
    handle,
  };
  boxes.push(b);
  card.append(div);
  which.add(new Option(name, name));
  input.onfocus = input.onpointerdown = () => selectBox(b);
  input.oninput = render;
  drag(b, handle, false);
  drag(b, corner, true);
  place(b);
  selectBox(b);
  return b;
}
which.onchange = () => {
  preview(false);
  selectBox(boxes[which.selectedIndex]);
};
el("add").onclick = () => {
  preview(false);
  const b = addBox(
    "追加 " + ++serial,
    10,
    H - 40 - ((serial - 1) % 4) * 15,
    75,
    14,
  );
  b.input.focus();
  render();
};
el("remove").onclick = () => {
  if (
    boxes.length < 2 ||
    ((current.pic ? current.img : current.input.value) &&
      !confirm(current.name + "の内容と枠を削除しますか？"))
  )
    return;
  preview(false);
  const i = boxes.indexOf(current);
  if (current.url) URL.revokeObjectURL(current.url);
  current.div.remove();
  boxes.splice(i, 1);
  which.remove(i);
  selectBox(boxes[0]);
  render();
};
function render() {
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, cv.width, cv.height);
  const bad = [];
  for (const b of boxes) {
    if (!b.pic || !b.img) continue;
    const r = Math.min(b.w / b.img.width, b.h / b.img.height),
      w = b.img.width * r,
      h = b.img.height * r;
    ctx.drawImage(
      b.img,
      (b.x + (b.w - w) / 2) * 24,
      (b.y + (b.h - h) / 2) * 24,
      w * 24,
      h * 24,
    );
  }
  for (const b of boxes) {
    if (b.pic || !b.input.value) continue;
    const px = ((b.pt * 25.4) / 72) * 24,
      lh = px * 1.4,
      w = b.w * 24;
    ctx.font = px + "px " + b.font;
    ctx.fillStyle = b.color;
    ctx.textAlign = b.align;
    ctx.textBaseline = "middle";
    const lines = [];
    for (const para of b.input.value.replaceAll("\t", "　").split("\n")) {
      let line = "";
      for (const ch of para) {
        if (line && ctx.measureText(line + ch).width > w) {
          let tail = "";
          if (
            (/[、。，．！？）」』】ー]/.test(ch) || /[（「『【]$/.test(line)) &&
            Array.from(line).length > 1
          ) {
            let arr = Array.from(line);
            tail = arr.pop();
            line = arr.join("");
          }
          lines.push(line);
          line = tail;
        }
        line += ch;
      }
      lines.push(line);
    }
    if (
      lines.length * lh > b.h * 24 + 0.01 ||
      lines.some((s) => ctx.measureText(s).width > w)
    ) {
      bad.push(b.name);
      continue;
    }
    const left = b.x * 24 + { left: 0, center: w / 2, right: w }[b.align];
    lines.forEach((s, i) => ctx.fillText(s, left, b.y * 24 + (i + 0.5) * lh));
  }
  const ok = !bad.length;
  el("status").textContent = ok
    ? ""
    : bad.join("、") +
      "が枠に収まりません。枠を広げるか文字を小さくしてください。";
  for (const id of ["save", "printBtn"]) el(id).disabled = !ok;
  return ok;
}
function preview(on) {
  card.classList.toggle("preview", on);
  el("toggle").textContent = on ? "入力に戻る" : "仕上がりを確認";
}
el("toggle").onclick = () =>
  preview(!card.classList.contains("preview") && render());
for (const field of [font, size, align]) field.oninput = applyStyle;
function addPicture(x, y, w, h, savedName) {
  const div = document.createElement("div");
  div.className = "box picture";
  div.innerHTML = '<span>＋ 画像を選択</span><b></b><i title="サイズ変更"></i>';
  const [prompt, handle, corner] = div.children,
    name = savedName || "画像 " + ++num;
  const b = { pic: true, x, y, w, h, div, handle, name, prompt };
  handle.textContent = "✥ " + name;
  boxes.push(b);
  card.append(div);
  which.add(new Option(name, name));
  drag(b, handle, false);
  drag(b, corner, true);
  div.onclick = (e) => {
    if (e.target === div || e.target === prompt) {
      selectBox(b);
      choose();
    }
  };
  place(b);
  selectBox(b);
  return b;
}
function choose() {
  target = current;
  el("file").value = "";
  el("file").click();
}
el("replace").onclick = choose;
el("addPic").onclick = () => {
  preview(false);
  addPicture((W - 48) / 2, (H - 35) / 2, 48, 35);
  render();
};
function assignPic(b, img, url, blob) {
  if (b.url) URL.revokeObjectURL(b.url);
  b.img = img;
  b.blob = blob;
  b.url = url;
  b.prompt.hidden = true;
  b.div.style.backgroundImage = 'url("' + url + '")';
  render();
}
el("file").onchange = async (e) => {
  const file = e.target.files[0],
    b = target;
  if (!file) return;
  const url = URL.createObjectURL(file),
    img = new Image();
  img.src = url;
  try {
    await img.decode();
    if (boxes.includes(b)) assignPic(b, img, url, file);
    else URL.revokeObjectURL(url);
  } catch {
    URL.revokeObjectURL(url);
    alert("画像を開けません。JPEG、PNG、WebPを選んでください。");
  }
};
function orient(wide) {
  preview(false);
  const prevW = W,
    prevH = H;
  W = wide ? 148 : 100;
  H = wide ? 100 : 148;
  card.classList.toggle("wide", wide);
  cv.width = W * 24;
  cv.height = H * 24;
  el("paper").textContent = "@page{size:" + W + "mm " + H + "mm;margin:0}";
  document.body.style.setProperty("--pw", W + "mm");
  document.body.style.setProperty("--ph", H + "mm");
  el("dims").textContent = W + " × " + H + " mm";
  for (const b of boxes) {
    b.layouts ??= {};
    b.layouts[prevW] = [b.x, b.y, b.w, b.h];
    [b.x, b.y, b.w, b.h] = b.layouts[W] ||
      b.wide || [
        (b.x * W) / prevW,
        (b.y * H) / prevH,
        (b.w * W) / prevW,
        (b.h * H) / prevH,
      ];
    place(b);
  }
  render();
}
el("portrait").onchange = () => orient(false);
el("land").onchange = () => orient(true);
// Default layouts in millimetres
const first = addPicture(2.5, 5, 95, 1612 / 24);
first.wide = [3, 24, 70, 52];
const heading = addBox(
  "見出し",
  4,
  78,
  92,
  13,
  22,
  Array.from(font.options).find((o) => o.text === "Monotype Corsiva")?.value,
  "#376941",
  "center",
);
const bodyBox = addBox("本文", 8, 95, 84, 30);
const addressBox = addBox("住所", 8, 129, 84, 14.5, 9);
addressBox.input.placeholder = "〒000-0000\n住所（番地・建物名など）\n氏名";
addressBox.input.setAttribute("aria-label", "差出人の郵便番号・住所・氏名");
selectBox(heading);
heading.wide = [74, 10, 72, 23];
bodyBox.wide = [77, 39, 66, 30];
addressBox.wide = [77, 78, 66, 16];
render();
el("printBtn").onclick = () => {
  if (render()) window.print();
};
window.onbeforeprint = render;
el("save").onclick = () => {
  if (!render()) return;
  cv.toBlob(async (blob) => {
    // PNG pHYs: 24,000 pixels per metre on both axes.
    const a = new Uint8Array(await blob.arrayBuffer()),
      chunk = new Uint8Array([
        0, 0, 0, 9, 112, 72, 89, 115, 0, 0, 93, 192, 0, 0, 93, 192, 1, 0, 0, 0,
        0,
      ]);
    let crc = -1;
    for (let b of chunk.slice(4, 17)) {
      crc ^= b;
      for (let j = 0; j < 8; j++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    new DataView(chunk.buffer).setUint32(17, ~crc);
    const parts = [a.slice(0, 33), chunk],
      v = new DataView(a.buffer);
    for (let p = 33; p < a.length; ) {
      let end = p + 12 + v.getUint32(p);
      if (v.getUint32(p + 4) !== 0x70485973) parts.push(a.slice(p, end));
      p = end;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(parts, { type: "image/png" }));
    link.download = "はがき文面.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
};
const notice = el("notice"),
  projectFile = el("projectFile");
function dataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
// Editable project format: hagaki-1
async function snapshot() {
  const doc = {
    format: "hagaki-1",
    width: W,
    selected: boxes.indexOf(current),
  };
  doc.items = await Promise.all(
    boxes.map(async (b) => {
      const layouts = { ...b.layouts, [W]: [b.x, b.y, b.w, b.h] };
      if (!layouts[148] && b.wide) layouts[148] = b.wide;
      const base = { name: b.name, layouts };
      if (!b.pic)
        return {
          ...base,
          type: "text",
          text: b.input.value,
          font: b.font,
          pt: b.pt,
          color: b.color,
          align: b.align,
        };

      return {
        ...base,
        type: "image",
        data: b.blob ? await dataURL(b.blob) : null,
      };
    }),
  );
  return doc;
}
function check(ok) {
  if (!ok) throw Error("はがきの編集データを確認できませんでした。");
}
async function prepare(d) {
  check(
    d?.format === "hagaki-1" &&
      [100, 148].includes(d.width) &&
      Array.isArray(d.items) &&
      d.items.length &&
      Number.isInteger(d.selected) &&
      d.items[d.selected],
  );
  const names = new Set();
  for (const t of d.items) {
    check(
      typeof t.name === "string" && !names.has(t.name) && t.layouts?.[d.width],
    );
    names.add(t.name);
    for (const [key, r] of Object.entries(t.layouts)) {
      check(
        ["100", "148"].includes(key) &&
          Array.isArray(r) &&
          r.length === 4 &&
          r.every(Number.isFinite),
      );
      const [x, y, w, h] = r;
      check(
        x >= 0 &&
          y >= 0 &&
          w > 0 &&
          h > 0 &&
          x + w <= Number(key) + 0.001 &&
          y + h <= 248 - key + 0.001,
      );
    }
    if (t.type === "text") {
      check(
        /^(見出し|本文|住所|追加 [0-9]{1,8})$/.test(t.name) &&
          typeof t.text === "string" &&
          typeof t.font === "string" &&
          t.font.length < 500 &&
          Number.isInteger(t.pt) &&
          t.pt >= 6 &&
          t.pt <= 48 &&
          /^#[0-9a-f]{6}$/i.test(t.color) &&
          ["left", "center", "right"].includes(t.align),
      );
    } else
      check(
        t.type === "image" &&
          /^画像 [0-9]{1,8}$/.test(t.name) &&
          (t.data === null ||
            (typeof t.data === "string" &&
              /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(
                t.data,
              ))),
      );
  }
  const pics = new Map();
  try {
    for (const t of d.items)
      if (t.type === "image" && t.data) {
        const blob = await (await fetch(t.data)).blob(),
          url = URL.createObjectURL(blob),
          img = new Image();
        pics.set(t, { blob, url, img });
        img.src = url;
        await img.decode();
      }
    return pics;
  } catch {
    for (const p of pics.values()) URL.revokeObjectURL(p.url);
    throw Error("保存された画像を読み込めませんでした。");
  }
}
function restore(d, pics) {
  for (const b of boxes) {
    b.div.remove();
    if (b.url) URL.revokeObjectURL(b.url);
  }
  boxes.length = 0;
  which.options.length = 0;
  num = serial = 0;
  el("portrait").checked = d.width === 100;
  el("land").checked = d.width === 148;
  orient(d.width === 148);
  for (const t of d.items) {
    const r = t.layouts[W];
    let b;
    if (t.type === "image") {
      b = addPicture(...r, t.name);
      const pic = pics.get(t);
      if (pic) assignPic(b, pic.img, pic.url, pic.blob);
      num = Math.max(num, Number(t.name.split(" ")[1]));
    } else {
      if (!Array.from(font.options).some((o) => o.value === t.font))
        font.add(new Option(t.font, t.font));
      b = addBox(t.name, ...r, t.pt, t.font, t.color, t.align);
      b.input.value = t.text;
      if (t.name === "住所")
        b.input.placeholder = "〒000-0000\n住所（番地・建物名など）\n氏名";
      serial = Math.max(serial, Number(t.name.split(" ")[1]) || 0);
    }
    b.layouts = t.layouts;
  }
  selectBox(boxes[d.selected]);
  render();
}
async function runProject(task) {
  const main = document.querySelector("main");
  main.inert = true;
  try {
    await task();
  } catch (e) {
    notice.textContent =
      e instanceof SyntaxError
        ? "ファイル形式が違います。編集用JSONを選んでください。"
        : e.message;
  } finally {
    main.inert = false;
  }
}
el("projectSave").onclick = () =>
  runProject(async () => {
    notice.textContent = "編集データを作成中…";
    const doc = await snapshot(),
      a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(doc)], { type: "application/json" }),
    );
    a.download =
      "はがき_" +
      new Date().toLocaleString("sv-SE").replace(/[^0-9]/g, "") +
      ".hagaki.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    notice.textContent = "ダウンロード先の .hagaki.json を保管してください。";
  });
el("projectOpen").onclick = () => {
  projectFile.value = "";
  projectFile.click();
};
projectFile.onchange = () =>
  runProject(async () => {
    const file = projectFile.files[0];
    if (!file) return;
    notice.textContent = "ファイルを確認中…";
    const doc = JSON.parse(await file.text()),
      pics = await prepare(doc);
    if (
      !confirm(
        "現在の編集内容を「" +
          file.name +
          "」に置き換えますか？ 未保存の変更は失われます。",
      )
    ) {
      for (const p of pics.values()) URL.revokeObjectURL(p.url);
      notice.textContent = "読み込みを取り消しました。";
      return;
    }
    restore(doc, pics);
    notice.textContent = file.name + " を読み込みました。";
  });
