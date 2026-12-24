const $ = id => document.getElementById(id);
const columns = [["waybill","البوليصة"],["sender","المرسل"],["weight","الوزن"],["shipping","الشحن"],["commission","العمولة"],["total","الإجمالي"],["profit","الربح"],["collectionName","التحصيل"],["supply","التوريد"],["receiver","إسم المرسل إليه"],["type","Type"]];
let all = [], shown = [], page = 0, file = "";
const SIZE = 50;
const cell = (tag, text) => Object.assign(document.createElement(tag), { textContent: text ?? "" });
document.querySelector("thead tr").append(...columns.map(c => cell("th", c[1])));

function draw() {
  const pages = Math.max(1, Math.ceil(shown.length / SIZE));
  page = Math.min(Math.max(page, 0), pages - 1);
  document.querySelector("tbody").replaceChildren(...shown.slice(page * SIZE, (page + 1) * SIZE).map(row => {
    const tr = document.createElement("tr");
    tr.append(...columns.map(([key]) => cell("td", row[key])));
    tr.lastChild.className = "type " + row.typeColor;
    return tr;
  }));
  $("page").textContent = shown.length ? `${page + 1} / ${pages}` : "لا توجد نتائج";
}
function filter() {
  const sender = $("sender").value, q = $("search").value.trim().toLowerCase();
  shown = all.filter(r => (!sender || r.sender === sender) && (!q || `${r.waybill} ${r.sender} ${r.receiver}`.toLowerCase().includes(q)));
  const t = totals(shown);
  for (const k of ["supply", "profit", "collection"]) $(k).textContent = t[k].toFixed(2);
  page = 0; draw();
}
$("sender").onchange = $("search").oninput = filter;
$("prev").onclick = () => { page--; draw(); };
$("next").onclick = () => { page++; draw(); };
$("download").onclick = () => {
  const bytes = Uint8Array.from(atob(file), c => c.charCodeAt(0));
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([bytes])), download: "processed.xlsx" });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
document.querySelectorAll(".drop").forEach(zone => {
  zone.ondragover = e => e.preventDefault();
  zone.ondrop = e => { e.preventDefault(); zone.querySelector("input").files = e.dataTransfer.files; };
});
$("upload-form").onsubmit = e => {
  e.preventDefault();
  const xhr = new XMLHttpRequest(), bar = $("progress");
  const done = message => { $("status").textContent = message; bar.hidden = true; $("send").disabled = false; };
  $("send").disabled = true; bar.hidden = false; $("result").hidden = true; $("status").textContent = "جارٍ الرفع…";
  xhr.upload.onprogress = p => { bar.value = p.loaded / p.total; };
  xhr.upload.onload = () => { bar.removeAttribute("value"); $("status").textContent = "جارٍ المعالجة…"; };
  xhr.onerror = () => done("تعذر الاتصال بالخادم.");
  xhr.onload = () => {
    let res = {};
    try { res = JSON.parse(xhr.responseText); } catch {}
    if (xhr.status !== 200 || !res.data) return done(res.error || "حدث خطأ غير معروف");
    all = res.data; file = res.buffer;
    $("sender").replaceChildren(new Option("كل العملاء", ""), ...[...new Set(all.map(r => r.sender))].map(s => new Option(s, s)));
    $("search").value = ""; $("result").hidden = false; filter();
    done(`تمت معالجة ${all.length} شحنة مطابقة.`);
    $("download").click();
  };
  xhr.open("POST", "/upload"); xhr.send(new FormData(e.target));
};
