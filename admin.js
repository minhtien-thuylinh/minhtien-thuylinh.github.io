const $ = (id) => document.getElementById(id),
  area = $("controls"),
  preview = document.querySelector("iframe"),
  nav = document.querySelector("nav");
function loadDraft(data) {
  const d = structuredClone(data);
  d.qrDaiDien ??= d.qrChuRe || d.qrCoDau || "";
  d.nguoiNhan ??= d.qrChuRe ? d.chuRe : d.qrCoDau ? d.coDau : "";
  delete d.qrChuRe;
  delete d.qrCoDau;
  return d;
}
const names = {
  //   intro: "Lời mời",
  //   top: "Ảnh bìa",
  //   lichle: "Hai gia đình",
  //   V: "Lễ Vu Quy",
  //   H: "Lễ Thành Hôn",
  //   tiec: "Tiệc cưới",
  //   venue: "Trang phục",
  //   album: "Album ảnh",
  //   thanks: "Hộp quà & QR",
  //   style: "Giao diện",
  //   sound: "Nhạc & hiệu ứng",
  //   sort: "Bố cục",
  guests: "Khách mời",
  //   rsvp: "Sổ lưu bút",
  //   history: "Phiên bản",
};
let db,
  page = "guests",
  wide = false,
  timer,
  dirty = false,
  pending = 0;
window.focusSection = "guests";
const status = (s) => ($("status").textContent = s);
function el(tag, txt, parent = area, cls = "") {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = txt;
  parent.append(e);
  return e;
}
function btn(txt, fn, p = area, cls = "") {
  const b = el("button", txt, p, cls);
  b.onclick = fn;
  return b;
}
const row = () => el("div", "", area, "row");
async function api(path, data) {
  //   const r = await fetch(
  //     "/" + path,
  //     data === undefined
  //       ? {}
  //       : {
  //           method: "POST",
  //           body: data instanceof File ? data : JSON.stringify(data),
  //           headers: data instanceof File ? {} : { "Content-Type": "application/json" },
  //         },
  //   );
  //   if (!r.ok) throw Error("Không lưu được. Kiểm tra dữ liệu và định dạng tệp.");
  //   return r.json();
  {
  }
}
window.onunhandledrejection = (e) => status(e.reason.message);
window.onbeforeunload = (e) => {
  if (dirty || pending) {
    e.preventDefault();
    e.returnValue = true;
  }
};
function fit() {
  const a = $("space"),
    w = wide ? 1240 : 390,
    h = wide ? 844 : Math.max(740, Math.min(844, a.clientHeight)),
    scale = Math.min(a.clientWidth / w, a.clientHeight / h, 1);
  Object.assign(preview.style, { width: w + "px", height: h + "px", transform: "translateX(-50%) scale(" + scale + ")" });
  $("wide").classList.toggle("active", wide);
  $("mobile").classList.toggle("active", !wide);
}
new ResizeObserver(fit).observe($("space"));
function render() {
  clearTimeout(timer);
  preview.src = "/?preview=1";
}
function changed() {
  dirty = true;
  status("Chưa lưu");
  clearTimeout(timer);
  timer = setTimeout(render, 380);
}
function field(title, key, type = "text", list = null) {
  //   const [a, i] = key.split("."),
  //     ref = i === undefined ? draft : draft[a],
  //     k = i ?? a;
  //   const label = el("label", title),
  //     x = el(type === "textarea" ? "textarea" : list ? "select" : "input", "", label);
  //   x.id = "field-" + key;
  //   if (list) for (const v of list) x.add(new Option(v, v));
  //   else if (type !== "textarea") x.type = type;
  //   if (type === "checkbox") {
  //     x.checked = ref[k];
  //     label.prepend(x);
  //   } else x.value = ref[k];
  //   if (type === "number") {
  //     x.min = a === "coChu" ? 70 : 10;
  //     x.max = a === "coChu" ? 125 : 150;
  //   }
  //   x.oninput = () => {
  //     ref[k] = type === "checkbox" ? x.checked : type === "number" ? Math.max(+x.min, Math.min(+x.max, +x.value)) : x.value;
  //     changed();
  //   };
  //   return x;
  return "";
}
function upload(label, key) {
  const album = key === "album",
    audio = key === "nhac",
    l = el("label", label),
    x = el("input", "", l);
  x.type = "file";
  x.multiple = album;
  x.accept = audio ? ".mp3" : ".jpg,.jpeg,.png,.webp";
  x.onchange = async () => {
    const target = draft,
      files = [...x.files];
    if (!files.length) return;
    pending++;
    $("save").disabled = true;
    try {
      for (const f of files) {
        if (f.size > 30000000 || f.size < 8) throw Error("Mỗi tệp tối đa 30 MB.");
        status("Đang tải tệp…");
        const { name } = await api("upload", f);
        if (target !== draft) return;
        if (album) draft.album.push(name);
        else draft[key] = name;
        changed();
      }
      draw();
    } finally {
      pending--;
      $("save").disabled = pending > 0;
    }
  };
  if (!album && draft[key]) {
    const a = el(audio ? "audio" : "img", "");
    a.src = "/" + draft[key];
    if (audio) a.controls = true;
    btn("Bỏ tệp", () => {
      draft[key] = "";
      changed();
      draw();
    });
  }
}
function move(list, i, delta) {
  const j = i + delta;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  changed();
  draw();
}
function order(list, i, r) {
  dragOrder(list, i, r);
  btn("↑", () => move(list, i, -1), r);
  btn("↓", () => move(list, i, 1), r);
}
const hint = (s) => el("p", s),
  heading = (s) => el("h3", s);
function draw() {
  area.replaceChildren();
  $("title").textContent = names[page];
  for (const child of nav.children) child.classList.toggle("active", child.dataset.key === page);
  if (page === "intro") {
    field("Chú rể", "chuRe");
    field("Cô dâu", "coDau");
    field("Tên khách mặc định", "daiDien");
    field("Lời mời", "loiMoi", "textarea");
    field("Ngày trên bìa và ngày tiệc", "ngay", "date");
    hint("Chọn một mục bên trái hoặc bấm vào phần muốn sửa trên thiệp. Lưu trên máy chỉ cập nhật bản cục bộ. Cần đăng lại để khách thấy thay đổi.");
  }
  if (page === "top") {
    field("Dòng chữ trên ảnh", "tieuDe");
    upload("Ảnh trong phong bì", "anhBia");
    hint("Nên chọn ảnh dọc. Nếu để trống, thiệp dùng ảnh mẫu Hồng Phong.");
  }
  if (page === "lichle")
    for (const side of ["Trai", "Gai"]) {
      heading(side === "Trai" ? "Nhà trai" : "Nhà gái");
      field("Tên bố", "nha" + side + ".0");
      field("Tên mẹ", "nha" + side + ".1");
    }
  if (["V", "H", "tiec"].includes(page)) {
    const [d, t, p, addr, map, lunar] =
      page === "V"
        ? ["ngayVuQuy", "gioVuQuy", "noiVuQuy", "diaChiVuQuy", "mapVuQuy", "amVuQuy"]
        : page === "H"
          ? ["ngayThanhHon", "gioLe", "noiLe", "diaChiLe", "mapThanhHon", "amThanhHon"]
          : ["ngay", "gioTiec", "noiTiec", "diaChiTiec", "mapTiec", "amTiec"];
    field("Ngày dương lịch", d, "date");
    field("Giờ bắt đầu", t, "time");
    field("Ngày âm lịch (tuỳ chọn)", lunar);
    if (page !== "tiec") field("Địa điểm", p);
    field("Địa chỉ", addr, "textarea");
    field("Liên kết Google Maps", map, "url");
    hint("Để trống để tìm trên Google Maps theo địa chỉ.");
  }
  if (page === "venue") draft.dress.forEach((_, i) => field("Màu " + (i + 1), "dress." + i, "color"));
  if (page === "thanks") {
    field("Lời cảm ơn cuối thiệp", "camOn", "textarea");
    hint("Cả hai phong bì mở cùng một mã QR.");
    field("Tên người nhận", "nguoiNhan");
    upload("QR đại diện", "qrDaiDien");
  }
  if (page === "album") {
    upload("Thêm ảnh vào album", "album");
    hint("Ảnh tải lên sẽ thay album mẫu. Dùng mũi tên để đổi vị trí.");
    draft.album.forEach((url, i) => {
      const r = row();
      el("img", "", r).src = "/" + url;
      order(draft.album, i, r);
      btn(
        "Bỏ",
        () => {
          draft.album.splice(i, 1);
          changed();
          draw();
        },
        r,
      );
    });
  }
  if (page === "style") {
    field("Nền mở thiệp", "mauNen", "color");
    field("Khung thông tin", "mau", "color");
    field("Chữ trong khung", "mauChu", "color");
    field("Phông tên hai bạn", "font", "select", ["Viaoda", "Lora", "Script", "Georgia", "Romance"]);
    field("Cỡ tên (%)", "coChu", "number");
    field("Hiện hoa trang trí", "hoa", "checkbox");
  }
  if (page === "sound") {
    field("Phát nhạc khi mở", "nhacBat", "checkbox");
    upload("Nhạc MP3", "nhac");
    field("Hiệu ứng động", "hieuUng", "checkbox");
    field("Tự cuộn", "tuCuon", "checkbox");
    field("Tốc độ cuộn (px/giây)", "tocDo", "number");
    hint("Chọn Từ đầu rồi nhấn Mở thiệp để thử nhạc và tự cuộn. Chạm vào thiệp để dừng cuộn.");
  }
  if (page === "sort") {
    hint("Đổi thứ tự và bật tắt từng phần. Sau khi lưu trên máy, cần đăng lại để cập nhật link khách.");
    draft.thuTu.forEach((k, i) => {
      const r = row(),
        a = el("label", names[k], r),
        x = el("input", "", a);
      x.type = "checkbox";
      x.checked = !draft.an.includes(k);
      a.prepend(x);
      x.onchange = () => {
        draft.an = x.checked ? draft.an.filter((v) => v !== k) : draft.an.concat(k);
        changed();
      };
      order(draft.thuTu, i, r);
    });
  }
  if (page === "guests") {
    const key = "hp-public",
      saved = localStorage.getItem(key) ?? "https://minhtien-thuylinh.github.io";
    const l = el("label", "Địa chỉ thiệp đã đăng"),
      url = el("input", "", l);
    url.type = "url";
    url.placeholder = "https://…";
    url.value = saved;
    function valid() {
      try {
        const u = new URL(url.value.trim());
        if (
          u.protocol !== "https:" ||
          u.username ||
          u.password ||
          u.pathname !== "/" ||
          u.search ||
          u.hash ||
          /localhost|^127\.|^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\.|^\[/.test(u.hostname)
        )
          return "";
        return u.origin;
      } catch {
        return "";
      }
    }
    btn("Lưu địa chỉ", () => {
      if (url.value && !valid()) return status("Nhập tên miền HTTPS của thiệp, không kèm đường dẫn.");
      localStorage.setItem(key, valid());
      draw();
    });
    hint(
      saved
        ? "Tên khách đổi ngay trên link. Nếu sửa ảnh, địa chỉ hoặc nội dung thiệp trên máy, cần đăng lại để cập nhật bản online."
        : "Nhập địa chỉ thiệp đã đăng để chép link.",
    );
    const label = el("label", "Tên in trên thiệp"),
      x = el("textarea", "", label);
    x.placeholder = "Anh Tuấn & chị Hương\nGia đình cô Lan\nBạn Quỳnh";
    x.id = "guestInput";
    const link = (n, base = saved) => base + "/?khach=" + encodeURIComponent(n);
    const first = () => x.value.trim().split(/\r?\n/)[0].trim();
    const copy = async (t) => {
      try {
        await navigator.clipboard.writeText(t);
        status("Đã sao chép");
      } catch {
        prompt("Sao chép nội dung", t);
      }
    };
    const invite = (n) =>
      "Trân trọng kính mời " +
      n +
      " đến chung vui cùng " +
      (db.versions[0]?.data || base).chuRe +
      " và " +
      (db.versions[0]?.data || base).coDau +
      ". 💌\n" +
      link(n);
    function quick(n, kind) {
      if (!n || n.length > 100) return status("Nhập tên từ 1 đến 100 ký tự.");
      if (kind === "test") return window.open(link(n, saved || location.origin), "_blank", "noopener,noreferrer");
      if (!saved || url.value !== saved) return status("Hãy lưu địa chỉ công khai trước.");
      return copy(kind === "msg" ? invite(n) : link(n));
    }
    const r = row();
    btn("Xem thử", () => quick(first(), "test"), r);
    if (saved) {
      btn("Chép link", () => quick(first(), "link"), r);
      //   btn("Chép lời mời", () => quick(first(), "msg"), r);
    }
    hint("Dán một cột từ Excel, mỗi dòng một khách. Nút xem thử dùng tên đầu tiên.");
    // btn(
    //   "Thêm vào danh sách",
    //   async () => {
    //     const lines = x.value
    //       .split(/\r?\n/)
    //       .map((n) => n.trim())
    //       .filter(Boolean);
    //     if (!lines.length || lines.some((n) => n.length > 100)) return status("Mỗi tên từ 1 đến 100 ký tự.");
    //     const next = db.guests.slice(),
    //       seen = new Set(next.map((g) => g.name));
    //     for (const name of lines)
    //       if (!seen.has(name)) {
    //         next.push({ name, state: "Chưa rõ" });
    //         seen.add(name);
    //       }
    //     await api("guests", next);
    //     // status("Đã thêm " + (next.length - db.guests.length) + " khách, bỏ qua tên trùng");
    //     db.guests = next;
    //     draw();
    //   },
    //   area,
    //   "primary",
    // );
    // heading("Danh sách khách · " + db.guests.length);
    // if (saved && db.guests.length)
    //   btn("Chép bảng tên và link", () =>
    //     copy(db.guests.map((g) => g.name.replace(/^[=+@-]/, "'$&").replace(/\t/g, " ") + "\t" + link(g.name)).join("\n")),
    //   );
    const search = el("input", "");
    search.placeholder = "Tìm khách…";
    const cards = [];
    // for (const g of db.guests) {
    //   const item = el("div", "");
    //   cards.push([item, g.name]);
    //   const line = el("div", "", item, "row");
    //   el("b", g.name, line);
    //   btn(
    //     "Sửa tên",
    //     async () => {
    //       const n = prompt("Tên trên thiệp", g.name)?.trim();
    //       if (!n || n === g.name) return;
    //       if (n.length > 100 || db.guests.some((a) => a.name === n)) return status("Tên quá dài hoặc trùng.");
    //       const next = db.guests.map((a) => (a === g ? { ...a, name: n } : a));
    //       await api("guests", next);
    //       db.guests = next;
    //       draw();
    //     },
    //     line,
    //   );
    //   const s = el("select", "", item);
    //   for (const opt of ["Chưa rõ", "Tham dự", "Vắng mặt"]) s.add(new Option(opt, opt));
    //   s.value = g.state;
    //   s.onchange = async () => {
    //     g.state = s.value;
    //     await api("guests", db.guests);
    //     status("Đã lưu khách");
    //   };
    //   const rr = el("div", "", item, "row");
    //   btn("Xem thử", () => quick(g.name, "test"), rr);
    //   if (saved) {
    //     btn("Chép link", () => quick(g.name, "link"), rr);
    //     btn("Chép lời mời", () => quick(g.name, "msg"), rr);
    //   }
    // }
    search.oninput = () => cards.forEach(([e, n]) => (e.hidden = !n.toLowerCase().includes(search.value.trim().toLowerCase())));
  }

  if (page === "history" || page === "rsvp") {
    btn("Làm mới", async () => {
      db = await api("state");
      draw();
    });
    if (page === "history") {
      hint("Chọn bản cũ để xem trước rồi nhấn Lưu trên máy để khôi phục.");
      for (const v of [...db.versions, { data: base }]) {
        heading(v.time ? new Date(v.time).toLocaleString("vi-VN") : "Mẫu ban đầu");
        hint(v.data.chuRe + " & " + v.data.coDau);
        btn("Dùng bản này", () => {
          //   window.draft = loadDraft(v.data);
          changed();
          editSection("intro");
        });
      }
    } else {
      hint(db.notes.length + " lời chúc");
      for (const n of db.notes) {
        heading(n.name);
        hint(n.wish);
        btn(n.hidden ? "Hiện lại" : "Ẩn lời chúc", async () => {
          await api("toggle", { id: n.id });
          //   db = await api("state");
          draw();
          render();
        });
      }
    }
  }
}
window.editSection = (k) => {
  page = k;
  window.focusSection = { V: "vuquy", H: "thanhhon", sound: "intro", style: "lichle", sort: "top", guests: "intro", history: "intro" }[k] || k;
  draw();
  render();
  area.parentElement.scrollTop = 0;
};
$("save").onclick = async () => {
  if (
    ["mapVuQuy", "mapThanhHon", "mapTiec"].some(
      (k) => draft[k] && !/^https:\/\/([a-z0-9-]+\.)*(google\.com|goo\.gl|google\.com\.vn)\//i.test(draft[k]),
    )
  )
    return status("Kiểm tra lại liên kết HTTPS Google Maps.");
  await api("save", draft);
  dirty = false;
  status("Đã lưu trên máy · Chưa đăng lại");
  db = await api("state");
  if (page === "history") draw();
};
$("mobile").onclick = () => {
  wide = false;
  fit();
};
$("wide").onclick = () => {
  wide = true;
  fit();
};
$("restart").onclick = () => {
  window.focusSection = "intro";
  render();
};
(async () => {
  db = await api("state");
  //   window.draft = loadDraft(db.versions[0]?.data || base);
  Object.keys(names).forEach((k, i) => {
    const b = btn(names[k], () => editSection(k), nav);
    b.dataset.key = k;
    const num = el("small", String(i + 1).padStart(2, "0"), b);
    b.prepend(num);
  });
  editSection(location.hash === "#guests" ? "guests" : "intro");
  fit();
})();

function dragOrder(list, i, r) {
  r.draggable = true;
  r.title = "Kéo để sắp xếp";
  r.ondragstart = (e) => e.dataTransfer.setData("text/plain", String(i));
  r.ondragover = (e) => e.preventDefault();
  r.ondrop = (e) => {
    e.preventDefault();
    const j = Number(e.dataTransfer.getData("text/plain"));
    if (!Number.isInteger(j) || j < 0 || j >= list.length || j === i) return;
    list.splice(i, 0, list.splice(j, 1)[0]);
    changed();
    draw();
  };
}

setTimeout(() => {
  $("guestInput").addEventListener("change", (e) => {
    document.getElementById("to").innerText = e.target.value;
  });
}, 2000);
