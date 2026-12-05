"use strict";

//konfig
const FONT_CONFIG = {
  familyName: "SelFont",
  styleName: "Regular",
  unitsPerEm: 1000,
  ascender: 800,
  descender: -200,
  glyphHeight: 700,   
  maxGlyphWidth: 900, 
  sideBearing: 50,    
  spaceWidth: 300,
  notdefWidth: 600
};

const TRACE_MAX_SIZE = 500;   
const TRACE_TIMEOUT  = 20000; 

const TRACE_OPTIONS = {
  pal: [{ r: 0, g: 0, b: 0, a: 255 }, { r: 0, g: 0, b: 0, a: 0 }],
  numberofcolors: 2,
  colorsampling: 0,
  colorquantcycles: 1,
  layering: 0,
  ltres: 1,
  qtres: 1,
  pathomit: 8,
  blurradius: 0,
  roundcoords: 1,
  strokewidth: 0,
  viewbox: false,
  desc: false
};

//elemen DOM
const toastEl           = document.getElementById("toast");
const btnUpload         = document.getElementById("btnUpload");
const fileInput         = document.getElementById("fileInput");
const letterSelect      = document.getElementById("letterSelect");
const btnGenerate       = document.getElementById("btn-generate") || document.getElementById("btnGenerate");
const btnDownload       = document.getElementById("btn-download") || document.getElementById("btnDownload");
const warningEl         = document.getElementById("warning");
const listBox           = document.getElementById("listBox");
const previewSelect     = document.getElementById("previewSelect");
const previewBox        = document.getElementById("previewBox");
const inputArea         = document.getElementById("inputArea");
const customTextInput   = document.getElementById("customTextInput");
const fontNameInput     = document.getElementById("fontNameInput"); // ELEMEN BARU

//state
const uploadedFiles = new Map(); 
let generatedFont = null;        
let previewFace   = null;        
let isGenerated   = false;
let isDownloaded  = false;
let toastTimer    = null;

//custom alert
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

//dropdown alfabet
(function fillLetterOptions() {
  letterSelect.add(new Option("-- Pilih huruf --", ""));
  for (let i = 65; i <= 90; i++) {
    const ch = String.fromCharCode(i);
    letterSelect.add(new Option(ch, ch));
  }
})();

//ui
function updateUI() {
  btnDownload.disabled = !isGenerated;
  warningEl.hidden = !(isGenerated && !isDownloaded);
}

function renderList() {
  listBox.innerHTML = "";

  if (uploadedFiles.size === 0) {
    const li = document.createElement("li");
    li.className = "list-empty";
    li.textContent = "Belum ada file.";
    listBox.appendChild(li);
    return;
  }

  [...uploadedFiles.keys()].sort().forEach((letter) => {
    const li = document.createElement("li");
    li.textContent = `[${letter}] - ${uploadedFiles.get(letter).name}`;
    listBox.appendChild(li);
  });
}

//bagian preview
function renderPreview() {
  previewBox.innerHTML = "";
  
  
  if (previewSelect.value === "input") {
    inputArea.style.display = "block";
  } else {
    inputArea.style.display = "none";
  }

  const note = (text) => {
    const p = document.createElement("p");
    p.className = "preview-empty";
    p.textContent = text;
    previewBox.appendChild(p);
  };

  if (!isGenerated) return note("Preview muncul setelah font di-generate.");
  if (!previewFace) return note("Font berhasil dibuat, tetapi preview tidak tersedia di browser ini.");

  const el = document.createElement("div");
  el.className = "preview-text";

  if (previewSelect.value === "sample") {
    el.textContent = "THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG";
    el.style.fontSize = "42px";
    previewBox.appendChild(el);
  } else if (previewSelect.value === "grid") {
    el.textContent = [...uploadedFiles.keys()].sort().join(" ");
    el.style.fontSize = "64px";
    previewBox.appendChild(el);
  } else if (previewSelect.value === "input") {
    const teksUser = customTextInput.value || "CONTOH TEKS";
    
    const bgWrapper = document.createElement("div");
    bgWrapper.className = "preview-bg";
    
    el.textContent = teksUser;
    el.style.fontSize = "72px";
    el.style.marginTop = "20px"; 
    
    bgWrapper.appendChild(el);
    previewBox.appendChild(bgWrapper);
  }
}

previewSelect.addEventListener("change", renderPreview);

customTextInput.addEventListener("input", (event) => {
  const start = event.target.selectionStart;
  const end = event.target.selectionEnd;
  event.target.value = event.target.value.toUpperCase();
  event.target.setSelectionRange(start, end);

  if (previewSelect.value === "input" && isGenerated) {
    renderPreview();
  }
});

// bagian upload
btnUpload.addEventListener("click", () => {
  if (!letterSelect.value) {
    showToast("Pilih huruf dulu di dropdown!");
    return;
  }
  fileInput.click();
});

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  const letter = letterSelect.value;
  fileInput.value = "";

  if (!file) return;
  if (!letter) {
    showToast("Pilih huruf dulu di dropdown!");
    return;
  }

  const isPng = file.type === "image/png" || file.name.toLowerCase().endsWith(".png");
  if (!isPng) {
    showToast("Hanya file PNG yang diterima!");
    return;
  }

  if (uploadedFiles.has(letter)) URL.revokeObjectURL(uploadedFiles.get(letter).url);
  uploadedFiles.set(letter, { name: file.name, url: URL.createObjectURL(file), file });

  generatedFont = null;
  isGenerated = false;
  isDownloaded = false;

  renderList();
  renderPreview();
  updateUI();
});

// main
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 30));

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gambar tidak dapat dibaca."));
    img.src = url;
  });
}

async function pngToBinaryDataUrl(url) {
  const img = await loadImage(url);
  if (!img.naturalWidth || !img.naturalHeight) throw new Error("Ukuran gambar tidak valid.");

  const ratio = TRACE_MAX_SIZE / Math.max(img.naturalWidth, img.naturalHeight);
  const w = Math.max(1, Math.round(img.naturalWidth * ratio));
  const h = Math.max(1, Math.round(img.naturalHeight * ratio));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const px = imageData.data;
  for (let i = 0; i < px.length; i += 4) {
    const solid = px[i + 3] >= 128;
    px[i] = px[i + 1] = px[i + 2] = 0;
    px[i + 3] = solid ? 255 : 0;
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/png");
}

function traceToSvg(dataUrl) {
  const tracing = new Promise((resolve, reject) => {
    try {
      ImageTracer.imageToSVG(dataUrl, resolve, TRACE_OPTIONS);
    } catch (err) {
      reject(err);
    }
  });
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error("Tracing terlalu lama.")), TRACE_TIMEOUT)
  );
  return Promise.race([tracing, timeout]);
}

function extractPathData(svgString) {
  const tags = svgString.match(/<path[^>]*>/g) || [];
  const parts = [];

  tags.forEach((tag) => {
    const opacity = /\sopacity="([\d.]+)"/.exec(tag);
    if (opacity && parseFloat(opacity[1]) === 0) return;
    const d = /\sd="([^"]+)"/.exec(tag);
    if (d) parts.push(d[1]);
  });

  if (parts.length === 0) throw new Error("Tidak ada bentuk huruf yang terdeteksi.");
  return parts.join(" ");
}

function parseSvgPath(d) {
  const path = new opentype.Path();
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+(?:[eE][-+]?\d+)?/g) || [];
  let i = 0;
  let cmd = null;
  const num = () => parseFloat(tokens[i++]);

  while (i < tokens.length) {
    if (/[A-Za-z]/.test(tokens[i])) cmd = tokens[i++];

    switch (cmd) {
      case "M": path.moveTo(num(), num()); cmd = "L"; break;
      case "L": path.lineTo(num(), num()); break;
      case "Q": path.quadraticCurveTo(num(), num(), num(), num()); break;
      case "C": path.curveTo(num(), num(), num(), num(), num(), num()); break;
      case "Z": path.closePath(); cmd = null; break;
      default: throw new Error("Perintah SVG tidak didukung: " + cmd);
    }
  }
  return path;
}

function svgToOpentypePath(d) {
  if (typeof opentype.Path.fromSVG === "function") {
    try {
      const p = opentype.Path.fromSVG(d, { flipY: false, x: 0, y: 0, scale: 1 });
      if (p && p.commands && p.commands.length > 0) return p;
    } catch (err) {
      console.warn("Path.fromSVG gagal, memakai parser cadangan.", err);
    }
  }
  return parseSvgPath(d);
}

function normalizeGlyphPath(path) {
  const pairs = [["x", "y"], ["x1", "y1"], ["x2", "y2"]];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

  path.commands.forEach((c) => {
    pairs.forEach(([kx, ky]) => {
      if (typeof c[kx] === "number" && typeof c[ky] === "number") {
        minX = Math.min(minX, c[kx]); maxX = Math.max(maxX, c[kx]);
        minY = Math.min(minY, c[ky]); maxY = Math.max(maxY, c[ky]);
      }
    });
  });

  const w = maxX - minX;
  const h = maxY - minY;
  if (!isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) {
    throw new Error("Bentuk huruf tidak valid.");
  }

  const { glyphHeight, maxGlyphWidth, sideBearing } = FONT_CONFIG;
  const scale = Math.min(glyphHeight / h, maxGlyphWidth / w);

  path.commands.forEach((c) => {
    pairs.forEach(([kx, ky]) => {
      if (typeof c[kx] === "number" && typeof c[ky] === "number") {
        c[kx] = Math.round((c[kx] - minX) * scale + sideBearing);
        c[ky] = Math.round((maxY - c[ky]) * scale); 
      }
    });
  });

  return Math.round(w * scale + sideBearing * 2);
}

async function buildFont(items) {
  if (typeof opentype === "undefined" || typeof ImageTracer === "undefined") {
    throw new Error("Library opentype.js / ImageTracer gagal dimuat.");
  }

  const namaFontBaru = fontNameInput.value.trim() || "SelFont";
  FONT_CONFIG.familyName = namaFontBaru; 

  const glyphs = [
    new opentype.Glyph({
      name: ".notdef",
      unicode: 0,
      advanceWidth: FONT_CONFIG.notdefWidth,
      path: new opentype.Path()
    }),
    new opentype.Glyph({
      name: "space",
      unicode: 32,
      advanceWidth: FONT_CONFIG.spaceWidth,
      path: new opentype.Path()
    })
  ];

  for (const item of items) {
    const binaryUrl = await pngToBinaryDataUrl(item.url);   
    const svgString = await traceToSvg(binaryUrl);          
    const pathData  = extractPathData(svgString);
    const path      = svgToOpentypePath(pathData);          
    const advance   = normalizeGlyphPath(path);

    glyphs.push(new opentype.Glyph({
      name: item.letter,
      unicode: item.letter.charCodeAt(0),
      advanceWidth: advance,
      path
    }));

    await nextFrame(); 
  }

  return new opentype.Font({
    familyName: FONT_CONFIG.familyName,
    styleName: FONT_CONFIG.styleName,
    version: "1.0", 
    unitsPerEm: FONT_CONFIG.unitsPerEm,
    ascender: FONT_CONFIG.ascender,
    descender: FONT_CONFIG.descender,
    glyphs
  });
}

async function loadPreviewFont(font) {
  try {
    if (previewFace) document.fonts.delete(previewFace);
    const face = new FontFace("SelFontPreview", font.toArrayBuffer());
    await face.load();
    document.fonts.add(face);
    previewFace = face;
  } catch (err) {
    console.warn("Preview font gagal dimuat.", err);
    previewFace = null;
  }
}

// bagian tombol generate
btnGenerate.addEventListener("click", async () => {
  if (uploadedFiles.size === 0) {
    showToast("Belum ada file yang terupload!");
    return;
  }

  const originalText = btnGenerate.textContent;
  btnGenerate.textContent = "Memproses...";
  btnGenerate.disabled = true;
  btnDownload.disabled = true;

  try {
    await nextFrame(); 

   
    const namaFontBaru = fontNameInput.value.trim() || "SelFont";
    FONT_CONFIG.familyName = namaFontBaru; 

    const items = [...uploadedFiles.entries()]
      .map(([letter, data]) => ({ letter, name: data.name, url: data.url, file: data.file }))
      .sort((a, b) => a.letter.localeCompare(b.letter));

    generatedFont = await buildFont(items);
    await loadPreviewFont(generatedFont);

    isGenerated = true;
    isDownloaded = false;
    showToast("Font berhasil diproses! Jangan lupa download.");
  } catch (err) {
    console.error(err);
    generatedFont = null;
    isGenerated = false;
    showToast("Gagal memproses font. Pastikan gambar PNG valid.");
  } finally {
    btnGenerate.textContent = originalText;
    btnGenerate.disabled = false;
    renderPreview();
    updateUI();
  }
});

// bagian download
function downloadFont(font) {
  const blob = new Blob([font.toArrayBuffer()], { type: "font/otf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${FONT_CONFIG.familyName}-${FONT_CONFIG.styleName}.otf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

btnDownload.addEventListener("click", () => {
  if (!generatedFont) {
    showToast("Generate font terlebih dahulu");
    return;
  }

  try {
    downloadFont(generatedFont);
    isDownloaded = true;
    showToast("File .OTF berhasil didownload.");
    updateUI();
  } catch (err) {
    console.error(err);
    showToast("Gagal mendownload font.");
  }
});

//alert tab refresh
window.addEventListener("beforeunload", (event) => {
  if (uploadedFiles.size > 0 && !isDownloaded) {
    event.preventDefault();
    event.returnValue = "";
  }
});


renderList();
renderPreview();
updateUI();