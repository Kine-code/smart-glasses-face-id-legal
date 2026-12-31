/*
 * Tự điền thông tin phiên bản cho trang web từ:
 *   - version.json (do GitHub Action tạo khi phát hành Release): số phiên bản, SHA-256, dung lượng
 *   - GitHub Releases API: lịch sử phiên bản ("Có gì mới")
 * Nếu không tải được, trang vẫn hiển thị nội dung tĩnh sẵn có trong HTML.
 */
(function () {
  "use strict";

  var REPO = "Kine-code/smart-glasses-face-id-legal";

  function fill(name, value) {
    if (value === undefined || value === null || value === "") return;
    var nodes = document.querySelectorAll('[data-v="' + name + '"]');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = String(value);
  }

  fetch("version.json?t=" + Date.now(), { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (v) {
      if (!v || typeof v.latest !== "string") return;
      fill("version", v.latest);
      fill("sha256", v.sha256);
      if (typeof v.sizeMB === "number") fill("size", Math.round(v.sizeMB) + " MB");
    })
    .catch(function () {});

  var list = document.getElementById("release-list");
  if (!list) return;

  /* Nội dung viết sẵn trong HTML cho từng bản – dùng khi mô tả Release cũ không có dòng "- ". */
  var staticNotes = {};
  var staticItems = list.children;
  for (var s = 0; s < staticItems.length; s++) {
    var h = staticItems[s].querySelector("h3");
    if (!h) continue;
    var ver = (h.firstChild && h.firstChild.textContent ? h.firstChild.textContent : "").trim();
    var texts = [];
    var lis = staticItems[s].querySelectorAll("ul li");
    for (var t = 0; t < lis.length; t++) texts.push(lis[t].textContent.trim());
    var para = staticItems[s].querySelector("p");
    if (texts.length === 0 && para) texts.push(para.textContent.trim());
    if (ver && texts.length > 0) staticNotes[ver] = texts;
  }

  /** Lấy các dòng gạch đầu dòng trong mô tả Release (bỏ dòng SHA, cảnh báo, tiêu đề). */
  function releaseNotes(body) {
    var lines = String(body || "").split(/\r?\n/);
    var bullets = [];
    for (var i = 0; i < lines.length; i++) {
      var m = /^\s*[-*]\s+(.+)$/.exec(lines[i]);
      if (m) bullets.push(m[1].trim());
    }
    return bullets;
  }

  fetch("https://api.github.com/repos/" + REPO + "/releases?per_page=20")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (releases) {
      if (!Array.isArray(releases)) return;
      releases = releases.filter(function (r) { return !r.draft && !r.prerelease; });
      if (releases.length === 0) return;

      var frag = document.createDocumentFragment();
      releases.forEach(function (rel, idx) {
        var li = document.createElement("li");
        var h3 = document.createElement("h3");
        h3.appendChild(document.createTextNode(String(rel.tag_name || "").replace(/^v/i, "") + " "));
        if (idx === 0) {
          var badge = document.createElement("span");
          badge.className = "badge new";
          badge.textContent = "Mới nhất";
          h3.appendChild(badge);
        }
        li.appendChild(h3);

        var version = String(rel.tag_name || "").replace(/^v/i, "");
        var notes = releaseNotes(rel.body);
        if (notes.length === 0 && staticNotes[version]) notes = staticNotes[version];
        if (notes.length > 0) {
          var ul = document.createElement("ul");
          notes.forEach(function (n) {
            var item = document.createElement("li");
            item.textContent = n;
            ul.appendChild(item);
          });
          li.appendChild(ul);
        } else if (rel.name) {
          var p = document.createElement("p");
          p.textContent = rel.name;
          li.appendChild(p);
        }
        frag.appendChild(li);
      });
      list.innerHTML = "";
      list.appendChild(frag);
    })
    .catch(function () {});
})();
