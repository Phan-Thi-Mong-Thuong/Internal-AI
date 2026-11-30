(function () {
  var $ = function (s, r) {
      return (r || document).querySelector(s);
    },
    $$ = function (s, r) {
      return Array.prototype.slice.call((r || document).querySelectorAll(s));
    };
  var loggedIn = false,
    route = "login",
    editOn = false,
    editing = null;
  var vLogin = $("#view-login"),
    vInbox = $("#view-inbox"),
    uc1Main = $("#uc1-main"),
    scrMain = $("#scr-main"),
    inboxMain = $("main", vInbox),
    wipMain = $("#wip-main");
  var toastEl = $("#toast"),
    toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    toastEl.classList.remove("opacity-0");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.add("opacity-0");
      setTimeout(function () {
        toastEl.hidden = true;
      }, 200);
    }, 2600);
  }
  var navLinks = $$("aside nav a");
  var logoutLink = $$("aside a").filter(function (a) {
    return /Đăng xuất/.test(a.textContent);
  })[0];
  var ACT_OFF = "bg-[#20406E] text-white font-bold border-l-4 border-blue-400 shadow-sm".split(" ");
  navLinks.forEach(function (a) {
    ACT_OFF.forEach(function (c) {
      a.classList.remove(c);
    });
    if (!/font-semibold/.test(a.className)) a.classList.add("text-slate-200", "font-semibold");
  });
  function ucOf(a) {
    return a.getAttribute("data-uc");
  }
  function setNav(uc) {
    navLinks.forEach(function (a) {
      a.classList.toggle("nav-active", ucOf(a) === uc);
    });
  }
  var crumb = $$("header > div:first-child > span", vInbox);
  function go(r, ctx) {
    if (r !== "login" && !loggedIn) r = "login";
    if (r === "UC_1" && !(ctx && ctx.tr)) r = "inbox";
    if (r !== "inbox" && r !== "login" && r !== "UC_1" && !SCR[r]) r = "inbox";
    if (!allowed(r)) r = "inbox";
    closeModal();
    route = r;
    vLogin.hidden = r !== "login";
    vInbox.hidden = r === "login";
    uc1Main.hidden = true;
    inboxMain.hidden = true;
    wipMain.hidden = true;
    scrMain.hidden = true;
    crumbReset();
    placeFab();
    if (r === "inbox") {
      inboxMain.hidden = false;
      syncFilters();
      regroup();
      setNav("UC_3");
      crumb[2].textContent = "Hộp thư";
      crumb[4].textContent = "Quản lý ticket";
    } else if (r === "UC_1") {
      uc1Main.hidden = false;
      setNav("UC_3");
      crumb[2].textContent = "Hộp thư";
      crumb[4].textContent = "Xử lý ticket";
      crumbUC1();
      uc1Open(ctx.tr);
      placeFab();
    } else if (r !== "login") {
      scrMain.hidden = false;
      setNav(r);
      crumb[2].textContent = SCR[r].c2;
      crumb[4].textContent = SCR[r].c4;
      showScr(r);
    }
    onRoute(r, ctx);
    if (typeof applyEdits === "function" && r === "inbox") applyEdits();
    if (r !== "inbox" && typeof setEdit === "function" && editOn) setEdit(false);
    if (r === "login") {
      closeChat();
      resetChat();
    }
    var sc = r === "login" ? vLogin : r === "inbox" ? inboxMain : r === "UC_1" ? uc1Main : scrMain;
    sc.scrollTop = 0;
  }
  navLinks.forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var uc = ucOf(a);
      go(uc === "UC_3" ? "inbox" : uc);
    });
  });
  $("#wip-back").addEventListener("click", function () {
    go("inbox");
  });
  // ----- Đăng nhập (UC_10) / Đăng xuất (UC_11)
  window.togglePasswordVisibility = function () {
    var p = $("#password"),
      ic = $("#password-icon");
    if (p.type === "password") {
      p.type = "text";
      ic.textContent = "visibility_off";
    } else {
      p.type = "password";
      ic.textContent = "visibility";
    }
  };
  window.handleLogin = function (e) {
    e.preventDefault();
    var email = $("#email").value.trim(),
      pw = $("#password").value.trim(),
      eb = $("#error-banner"),
      btn = $("#submit-btn");
    $("#logout-note").classList.add("hidden");
    var showErr = function (m, f) {
      eb.lastElementChild.textContent = m;
      eb.classList.remove("hidden");
      $(f).focus();
      return false;
    };
    if (!email && !pw) return showErr("Vui lòng nhập Email và Mật khẩu.", "#email");
    if (!email) return showErr("Vui lòng nhập Email.", "#email");
    if (email.toLowerCase() !== "admin" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return showErr(
        email.indexOf("@") < 0
          ? "Email chưa đúng định dạng: thiếu ký tự @."
          : "Email chưa đúng định dạng, ví dụ ten@congty.com.",
        "#email",
      );
    if (!pw) return showErr("Vui lòng nhập Mật khẩu.", "#password");
    var au = authUser(email, pw);
    if (!au) return showErr("Sai Email / Mật khẩu hoặc tài khoản đã tắt hoạt động.", "#password");
    eb.classList.add("hidden");
    btn.disabled = true;
    btn.textContent = "Đang đăng nhập...";
    btn.classList.add("opacity-80");
    setTimeout(function () {
      loggedIn = true;
      setIdentity(au);
      resetFab();
      btn.disabled = false;
      btn.textContent = "Đăng nhập";
      btn.classList.remove("opacity-80");
      go("inbox");
      toast("Đăng nhập thành công");
    }, 450);
    return false;
  };
  ["email", "password"].forEach(function (id) {
    $("#" + id).addEventListener("input", function () {
      $("#error-banner").classList.add("hidden");
    });
  });
  function logout(e) {
    e.preventDefault();
    loggedIn = false;
    curUser = null;
    vInbox.classList.remove("staff-workspace");
    resetFab();
    $("#login-form").reset();
    $("#error-banner").classList.add("hidden");
    $("#logout-note").classList.remove("hidden");
    go("login");
  }
  logoutLink.addEventListener("click", logout);
  $("#header-logout").addEventListener("click", logout);
  // ----- Bộ lọc thả xuống
  var filterNames = {};
  var groups = $$(".filter-dropdown-group");
  groups.forEach(function (g) {
    var t = g.getAttribute("data-filter-type");
    filterNames[t] = $(".filter-btn-name", g).textContent.trim();
    var clr = document.createElement("span");
    clr.className =
      "filter-clear material-symbols-outlined text-[16px] text-blue-700 hover:text-blue-950 shrink-0 hidden";
    clr.setAttribute("role", "button");
    clr.setAttribute("aria-label", "Bỏ bộ lọc " + filterNames[t]);
    clr.textContent = "close";
    $(".filter-btn", g).appendChild(clr);
    clr.addEventListener("click", function (e) {
      e.stopPropagation();
      setFilter(t, "Tất cả");
      closeMenus();
    });
  });
  function closeMenus(except) {
    groups.forEach(function (g) {
      if (g !== except) {
        $(".filter-menu", g).classList.add("hidden");
        $(".dropdown-arrow", g).classList.remove("rotate-180");
      }
    });
  }
  var ON = ["border-blue-600", "bg-blue-50", "text-blue-950"],
    OFF = ["border-slate-300", "bg-white", "text-slate-800"];
  function setFilter(k, v) {
    var g = groups.filter(function (x) {
        return x.getAttribute("data-filter-type") === k;
      })[0],
      on = v !== "Tất cả",
      btn = $(".filter-btn", g);
    $$(".filter-option", g).forEach(function (o) {
      var sel = o.getAttribute("data-value") === v;
      o.classList.toggle("active", sel);
      $(".check-icon", o).classList.toggle("hidden", !sel);
      o.classList.toggle("font-semibold", sel);
    });
    $(".filter-btn-label", g).textContent = v;
    btn.title = filterNames[k] + ": " + v;
    ON.forEach(function (c) {
      btn.classList.toggle(c, on);
    });
    OFF.forEach(function (c) {
      btn.classList.toggle(c, !on);
    });
    $(".filter-btn-label", g).classList.toggle("font-bold", on);
    $(".filter-btn-name", g).classList.toggle("text-blue-700", on);
    $(".filter-btn-name", g).classList.toggle("text-slate-500", !on);
    $(".filter-clear", g).classList.toggle("hidden", !on);
    $(".dropdown-arrow", g).classList.toggle("hidden", on);
    window.__tf.set(k, v);
  }
  function fitFilterMenu(g) {
    var m = $(".filter-menu", g);
    if (m.classList.contains("hidden")) return;
    m.style.left = "0px";
    var rect = m.getBoundingClientRect();
    var edge = document.documentElement.clientWidth - 8;
    var offset = Math.min(0, edge - rect.right);
    offset = Math.max(offset, 8 - rect.left);
    m.style.left = offset + "px";
  }
  window.addEventListener("resize", function () {
    groups.forEach(fitFilterMenu);
  });
  if (typeof ResizeObserver !== "undefined") {
    var filterResizeObserver = new ResizeObserver(function () {
      groups.forEach(fitFilterMenu);
    });
    groups.forEach(function (g) { filterResizeObserver.observe(g); });
  }
  groups.forEach(function (g) {
    $(".filter-btn", g).addEventListener("click", function (e) {
      e.stopPropagation();
      var m = $(".filter-menu", g),
        open = m.classList.contains("hidden");
      closeMenus(g);
      m.classList.toggle("hidden", !open);
      if (open) fitFilterMenu(g);
      $(".dropdown-arrow", g).classList.toggle("rotate-180", open);
    });
    $$(".filter-option", g).forEach(function (o) {
      o.addEventListener("click", function (e) {
        e.stopPropagation();
        setFilter(g.getAttribute("data-filter-type"), o.getAttribute("data-value"));
        closeMenus();
      });
    });
  });
  // hai ô lọc ngoài cùng bên phải: mở menu về phía trái để không tràn khung
  groups.slice(-2).forEach(function (g) {
    var m = $(".filter-menu", g);
    m.classList.remove("left-0");
    m.classList.add("right-0");
  });
  document.addEventListener("click", function () {
    closeMenus();
  });
  $("#btn-empty-reset-filters").addEventListener("click", function () {
    Object.keys(filterNames).forEach(function (k) {
      setFilter(k, "Tất cả");
    });
    $("#table-search").value = "";
    $("#table-search").dispatchEvent(new Event("input"));
  });
  // ----- Danh sách ticket: Nhận / Xử lý / mở chi tiết
  var tbody = $("#ticket-list");
  function cells(tr) {
    return tr.children;
  }
  var procRow = $('tr.ticket-row[data-status="processing"]');
  var procStatusCls = procRow
    ? cells(procRow)[10].firstElementChild.className
    : "px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px]";
  var procAssignCls = procRow
    ? cells(procRow)[9].firstElementChild.className
    : "text-slate-800 font-semibold text-[11.5px]";
  var ME = "Nguyễn Văn A";
  function claim(tr) {
    var c = cells(tr);
    c[10].firstElementChild.className = procStatusCls;
    c[10].firstElementChild.textContent = "Đang xử lý";
    c[9].firstElementChild.className = procAssignCls;
    c[9].firstElementChild.textContent = ME;
    tr.setAttribute("data-status", "processing");
    tr.setAttribute("data-assignee", ME);
    tr.classList.remove("bg-blue-50/30");
    var b = $("button", c[12]);
    b.textContent = "Xử lý";
    b.className =
      "px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-300 font-semibold text-[11.5px]";
    window.__tf.refresh();
    toast("Đã nhận " + c[1].textContent.trim() + ", trạng thái chuyển sang Đang xử lý");
  }
  function openTicket(tr) {
    var c = cells(tr);
    go("UC_1", { code: c[1].textContent.trim(), title: $("span", c[2]).textContent.trim(), tr: tr });
  }
  tbody.addEventListener("click", function (e) {
    var tr = e.target.closest("tr.ticket-row");
    if (!tr || e.target.closest("input")) return;
    var b = e.target.closest("button");
    var label = b ? b.textContent.trim() : "";
    if (label === "Nhận") {
      e.stopPropagation();
      claim(tr);
      return;
    }
    openTicket(tr);
  });
  // dòng ticket mới tạo từ drawer: bổ sung thuộc tính để bộ lọc hoạt động
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      m.addedNodes.forEach(function (n) {
        if (n.nodeType === 1 && n.classList.contains("ticket-row") && !n.hasAttribute("data-brand")) {
          var c = cells(n);
          n.setAttribute("data-brand", c[4].textContent.trim());
          n.setAttribute("data-platform", c[5].textContent.trim());
          n.setAttribute("data-type", c[6].textContent.trim());
          n.setAttribute("data-category", c[7].textContent.trim());
          n.setAttribute("data-assignee", c[9].textContent.trim());
          n.setAttribute("data-tag", c[8].textContent.trim());
        }
      });
    });
  }).observe(tbody, { childList: true });
  // chọn tất cả
  var selAll = $("thead input[type=checkbox]", vInbox);
  selAll.addEventListener("change", function () {
    $$("tr.ticket-row", tbody).forEach(function (tr) {
      if (tr.style.display !== "none") {
        var cb = $("input[type=checkbox]", tr);
        if (cb) cb.checked = selAll.checked;
      }
    });
  });
  // ----- Nút khác
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!chat.hidden) closeChat();
    else if (editOn && !editing && $("#edit-ph").hidden) setEdit(false);
  });

  // ===================== UC_2: Hỏi AI Agent =====================
  var chat = $("#ai-chat"),
    chatBody = $("#chat-body"),
    chatInput = $("#chat-input"),
    chatSend = $("#chat-send"),
    chatBusy = false,
    ctxTicket = null;
  function h(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function ico(name, cls) {
    return h("span", "material-symbols-outlined " + (cls || ""), name);
  }
  function rich(parent, str) {
    String(str)
      .split("**")
      .forEach(function (p, i) {
        if (!p) return;
        if (i % 2) parent.appendChild(h("strong", "font-bold text-slate-900", p));
        else parent.appendChild(document.createTextNode(p));
      });
    return parent;
  }
  function norm(t) {
    return (
      " " +
      String(t)
        .toLowerCase()
        .replace(/đ/g, "d")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9#\- ]+/g, " ")
        .replace(/\s+/g, " ")
        .trim() +
      " "
    );
  }
  var STL = {
    new: "Mới",
    "pending-cs": "Chờ CS",
    processing: "Đang xử lý",
    "customer-replied": "Khách trả lời",
    "waiting-customer": "Chờ khách",
    closed: "Đã đóng",
  };
  var STKEY = [
    ["cho khach", "waiting-customer"],
    ["cho cs", "pending-cs"],
    ["khach tra loi", "customer-replied"],
    ["dang xu ly", "processing"],
    ["da dong", "closed"],
    ["moi", "new"],
  ];
  var DIMLAB = {
    brand: "Brand",
    platform: "Platform",
    type: "Loại thư",
    category: "Nhóm SP",
    tag: "Tag",
    assignee: "Phụ trách",
  };
  var ALIAS = {
    "Chưa gán": ["chua gan", "chua ai nhan", "chua nhan", "chua co nguoi"],
    "AI Auto Bot": ["ai auto bot", "auto bot", "bot"],
  };
  function T(tr) {
    var c = cells(tr),
      box = c[2].firstElementChild,
      id = c[1].textContent.trim();
    return {
      tr: tr,
      id: id,
      num: id.replace(/\D/g, ""),
      title: (box && box.children[0] ? box.children[0].textContent : "").trim(),
      sum: (function () {
        var x = box && box.children[1];
        if (!x) return "";
        var sp = x.querySelectorAll("span");
        var tx = (sp.length ? sp[sp.length - 1] : x).textContent;
        return tx.replace(/^AI tóm tắt:\s*/, "").trim();
      })(),
      name: c[3].children[0] ? c[3].querySelector("span").textContent.trim() : "",
      email: c[3].querySelectorAll("span")[1] ? c[3].querySelectorAll("span")[1].textContent.trim() : "",
      brand: tr.getAttribute("data-brand"),
      platform: tr.getAttribute("data-platform"),
      type: tr.getAttribute("data-type"),
      category: tr.getAttribute("data-category"),
      tag: tr.getAttribute("data-tag"),
      assignee: tr.getAttribute("data-assignee"),
      status: tr.getAttribute("data-status"),
      time: c[11].textContent.trim(),
      stCls: c[10].firstElementChild.className,
    };
  }
  function all() {
    return $$("tr.ticket-row", tbody).map(T);
  }
  function tick() {
    var n = $$("tr.ticket-row", tbody).length;
    $("#chat-scope").textContent = ctxTicket
      ? "Ticket đang mở " + ctxTicket.code + " · phạm vi toàn bộ " + n + " ticket"
      : "Phạm vi: toàn bộ " + n + " ticket trong Hộp thư";
  }
  function scrollEnd() {
    chatBody.scrollTo({ top: chatBody.scrollHeight, behavior: "smooth" });
  }
  function aiShell() {
    var w = h("div", "flex items-start gap-2 max-w-full");
    var av = h("div", "w-6 h-6 rounded-lg bg-[#162B4D] flex items-center justify-center shrink-0 mt-0.5");
    av.appendChild(ico("smart_toy", "text-[15px] text-blue-300"));
    var bub = h("div", "min-w-0 flex-1 flex flex-col gap-2");
    w.appendChild(av);
    w.appendChild(bub);
    return { w: w, bub: bub };
  }
  function addUser(t) {
    var m = h(
      "div",
      "self-end max-w-[85%] bg-[#162B4D] text-white rounded-2xl rounded-br-md px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words",
      t,
    );
    chatBody.appendChild(m);
    scrollEnd();
  }
  var SUG = [
    ["mark_email_unread", "Có bao nhiêu ticket mới chưa ai nhận?"],
    ["priority_high", "Ticket nào cần xử lý gấp?"],
    ["summarize", "Tóm tắt ticket #TK-8942"],
    ["groups", "Ai đang xử lý nhiều ticket nhất?"],
    ["storefront", "Brand nào có nhiều ticket nhất?"],
    ["hourglass_top", "Ticket nào đang chờ khách phản hồi?"],
  ];
  function welcome() {
    chatBody.innerHTML = "";
    var s = aiShell();
    var b = h(
      "div",
      "bg-white border border-slate-200 rounded-2xl rounded-tl-md px-3 py-2.5 text-xs text-slate-700 leading-relaxed",
    );
    rich(
      b,
      "Xin chào, mình là **AI Agent**. Mình tra cứu được theo mã ticket (ví dụ #TK-8942) và trả lời câu hỏi về toàn bộ dữ liệu trong Hộp thư.",
    );
    s.bub.appendChild(b);
    chatBody.appendChild(s.w);
    var box = h("div", "flex flex-col gap-1.5", null);
    box.id = "chat-sug";
    box.appendChild(h("p", "text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5", "Gợi ý cho bạn"));
    SUG.forEach(function (q) {
      var bt = h(
        "button",
        "text-left w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-xs text-slate-800 font-medium transition-colors",
      );
      bt.type = "button";
      bt.appendChild(ico(q[0], "text-[17px] text-blue-700"));
      bt.appendChild(h("span", "flex-1 min-w-0", q[1]));
      bt.addEventListener("click", function () {
        ask(q[1]);
      });
      box.appendChild(bt);
    });
    chatBody.appendChild(box);
    tick();
  }
  function stChip(t) {
    return h(
      "span",
      "px-1.5 py-0.5 rounded-full text-[10px] shrink-0 " + t.stCls.replace(/text-\[11px\]|animate-pulse/g, ""),
      STL[t.status],
    );
  }
  function card(t) {
    var b = h(
      "button",
      "w-full text-left rounded-xl border border-slate-200 bg-white hover:border-blue-400 px-3 py-2 flex flex-col gap-1 transition-colors",
    );
    b.type = "button";
    var top = h("div", "flex items-center justify-between gap-2");
    top.appendChild(h("span", "font-mono font-bold text-[11.5px] text-[#162B4D]", t.id));
    top.appendChild(stChip(t));
    b.appendChild(top);
    b.appendChild(h("span", "text-[12px] font-semibold text-slate-900 leading-snug line-clamp-2", t.title));
    b.appendChild(h("span", "text-[10.5px] text-slate-500 truncate", t.brand + " · " + t.assignee + " · " + t.time));
    b.addEventListener("click", function () {
      openTicket(t.tr);
    });
    return b;
  }
  function bars(list) {
    var mx = Math.max.apply(
      null,
      list
        .map(function (x) {
          return x.v;
        })
        .concat([1]),
    );
    var w = h("div", "flex flex-col gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2.5");
    list.forEach(function (x, i) {
      var r = h("div", "flex items-center gap-2 text-[11px]");
      r.appendChild(h("span", "w-[88px] shrink-0 truncate text-slate-700 font-medium", x.l));
      var tr = h("div", "flex-1 h-2 rounded-full bg-slate-100 overflow-hidden");
      var f = h("div", "h-full rounded-full " + (i === 0 ? "bg-[#162B4D]" : "bg-blue-400"));
      f.style.width = Math.max(4, Math.round((x.v / mx) * 100)) + "%";
      tr.appendChild(f);
      r.appendChild(tr);
      r.appendChild(h("span", "w-6 text-right font-mono font-bold text-slate-800", String(x.v)));
      w.appendChild(r);
    });
    return w;
  }
  function kv(rows) {
    var w = h(
      "div",
      "bg-white border border-slate-200 rounded-xl px-3 py-2 grid grid-cols-[84px_1fr] gap-x-2 gap-y-1 text-[11.5px]",
    );
    rows.forEach(function (r) {
      w.appendChild(h("span", "text-slate-500", r[0]));
      w.appendChild(h("span", "text-slate-900 font-medium break-words", r[1]));
    });
    return w;
  }
  function chipBtn(label, icon, fn) {
    var b = h(
      "button",
      "inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-blue-300 text-blue-800 hover:bg-blue-600 hover:text-white text-[11px] font-semibold transition-colors",
    );
    b.type = "button";
    b.appendChild(ico(icon, "text-[14px]"));
    b.appendChild(document.createTextNode(label));
    b.addEventListener("click", fn);
    return b;
  }
  function showInInbox(o) {
    go("inbox");
    Object.keys(filterNames).forEach(function (k) {
      setFilter(k, (o.f && o.f[k]) || "Tất cả");
    });
    $("#table-search").value = "";
    $("#table-search").dispatchEvent(new Event("input"));
    var tab = $('#status-tabs-container .status-tab[data-status="' + (o.tab || "all") + '"]');
    if (tab) tab.click();
    window.__tf.refresh();
  }
  function render(a, plain) {
    var s = aiShell(),
      b = h(
        "div",
        "bg-white border border-slate-200 rounded-2xl rounded-tl-md px-3 py-2.5 text-xs text-slate-700 leading-relaxed",
      );
    rich(b, a.text);
    s.bub.appendChild(b);
    plain.push(a.text.replace(/\*\*/g, ""));
    if (a.kv) s.bub.appendChild(kv(a.kv));
    if (a.bars) s.bub.appendChild(bars(a.bars));
    if (a.cards && a.cards.length) {
      var l = h("div", "flex flex-col gap-1.5");
      a.cards.slice(0, 5).forEach(function (t) {
        l.appendChild(card(t));
        plain.push(t.id + " " + t.title);
      });
      if (a.cards.length > 5)
        l.appendChild(h("p", "text-[11px] text-slate-500 px-1", "và " + (a.cards.length - 5) + " ticket khác"));
      s.bub.appendChild(l);
    }
    if (a.more)
      rich(
        s.bub.appendChild(
          h(
            "div",
            "text-xs text-slate-700 leading-relaxed bg-white border border-slate-200 rounded-2xl px-3 py-2.5 whitespace-pre-line",
          ),
        ),
        a.more,
      );
    if (a.acts && a.acts.length) {
      var r = h("div", "flex flex-wrap gap-1.5");
      a.acts.forEach(function (x) {
        r.appendChild(chipBtn(x[0], x[1], x[2]));
      });
      s.bub.appendChild(r);
    }
    var f = h("div", "flex items-center gap-1 text-slate-400");
    f.appendChild(
      h(
        "span",
        "text-[10px] flex-1 truncate",
        "Nguồn: Hộp thư Ticket, " + $$("tr.ticket-row", tbody).length + " bản ghi",
      ),
    );
    var up = h("button", "w-6 h-6 rounded-md hover:bg-slate-200 flex items-center justify-center");
    up.type = "button";
    up.title = "Câu trả lời hữu ích";
    up.setAttribute("aria-label", "Hữu ích");
    up.appendChild(ico("thumb_up", "text-[15px]"));
    var dn = h("button", "w-6 h-6 rounded-md hover:bg-slate-200 flex items-center justify-center");
    dn.type = "button";
    dn.title = "Chưa chính xác";
    dn.setAttribute("aria-label", "Chưa chính xác");
    dn.appendChild(ico("thumb_down", "text-[15px]"));
    var cp = h("button", "w-6 h-6 rounded-md hover:bg-slate-200 flex items-center justify-center");
    cp.type = "button";
    cp.title = "Sao chép";
    cp.setAttribute("aria-label", "Sao chép");
    cp.appendChild(ico("content_copy", "text-[15px]"));
    up.addEventListener("click", function () {
      up.classList.add("text-emerald-600");
      dn.classList.remove("text-rose-600");
      toast("Cảm ơn bạn, AI sẽ ghi nhận câu trả lời này là hữu ích");
    });
    dn.addEventListener("click", function () {
      dn.classList.add("text-rose-600");
      up.classList.remove("text-emerald-600");
      toast("Đã ghi nhận phản hồi, AI sẽ không dùng câu trả lời này để học");
    });
    cp.addEventListener("click", function () {
      var t = plain.join("\n");
      try {
        navigator.clipboard.writeText(t).then(
          function () {
            toast("Đã sao chép câu trả lời");
          },
          function () {
            toast("Trình duyệt chặn sao chép, hãy bôi đen để chép thủ công");
          },
        );
      } catch (e) {
        toast("Trình duyệt chặn sao chép, hãy bôi đen để chép thủ công");
      }
    });
    f.appendChild(up);
    f.appendChild(dn);
    f.appendChild(cp);
    s.bub.appendChild(f);
    return s.w;
  }
  var NEXT = {
    new: "Nhận ticket và phản hồi khách đầu tiên.",
    "pending-cs": "CS cần soạn và gửi phản hồi cho khách.",
    processing: "Theo dõi tiến độ xử lý và cập nhật cho khách.",
    "customer-replied": "Khách vừa phản hồi, nên trả lời sớm.",
    "waiting-customer": "Chờ khách phản hồi, nhắc lại nếu quá 24 giờ.",
    closed: "Ticket đã hoàn tất, không cần thao tác thêm.",
  };
  function lookup(id) {
    var t = all().filter(function (x) {
      return x.num === id;
    })[0];
    if (!t)
      return {
        text: "Mình không tìm thấy ticket **#TK-" + id + "** trong Hộp thư. Bạn kiểm tra lại mã giúp mình nhé.",
      };
    var urgent = t.tag === "Khẩn cấp" && t.status !== "closed";
    return {
      text: "**" + t.id + "**: " + t.title,
      kv: [
        ["Khách hàng", t.name + " (" + t.email + ")"],
        ["Brand / kênh", t.brand + " · " + t.platform],
        ["Loại thư", t.type + " · " + t.category],
        ["Phụ trách", t.assignee],
        ["Trạng thái", STL[t.status] + " · " + t.time],
        ["Tag", t.tag],
      ],
      more:
        "**Tóm tắt:** " +
        (t.sum || "Chưa có tóm tắt cho ticket này.") +
        "\n**Bước tiếp theo:** " +
        NEXT[t.status] +
        (urgent ? " Ticket gắn tag Khẩn cấp nên ưu tiên xử lý trước." : ""),
      acts: [
        [
          "Mở ticket",
          "open_in_new",
          function () {
            openTicket(t.tr);
          },
        ],
      ],
    };
  }
  function listAns(list, intro, state) {
    var n = list.length;
    if (!n) return { text: intro.zero };
    return {
      text: "Có **" + n + "** ticket " + intro.what + ".",
      cards: list,
      acts: state
        ? [
            [
              "Xem trong Hộp thư",
              "filter_alt",
              function () {
                showInInbox(state);
              },
            ],
          ]
        : null,
    };
  }
  function parseQ(q) {
    var nq = norm(q),
      f = {},
      used = [],
      st = null,
      labels = [];
    STKEY.some(function (k) {
      if (new RegExp(" " + k[0] + " ").test(nq)) {
        st = k[1];
        nq = nq.replace(" " + k[0] + " ", " ");
        return true;
      }
      return false;
    });
    var opts = {};
    groups.forEach(function (g) {
      opts[g.getAttribute("data-filter-type")] = $$(".filter-option", g)
        .map(function (o) {
          return o.getAttribute("data-value");
        })
        .filter(function (v) {
          return v !== "Tất cả";
        });
    });
    ["brand", "platform", "type", "category", "tag", "assignee"].forEach(function (k) {
      opts[k].some(function (v) {
        var al = [norm(v).trim()].concat(ALIAS[v] || []);
        if (k === "brand") al.push(norm(v).trim().split(" ")[0]);
        return al.some(function (a) {
          if (a && new RegExp(" " + a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " ").test(nq)) {
            f[k] = v;
            nq = nq.replace(" " + a + " ", " ");
            return true;
          }
          return false;
        });
      });
    });
    if (/ (cua toi|cua minh|toi dang|minh dang) /.test(nq) && !f.assignee) f.assignee = ME;
    return { st: st, f: f };
  }
  function answer(q) {
    var nq = norm(q),
      m = q.match(/#?TK[-\s]?(\d{3,5})/i);
    if (m) return lookup(m[1]);
    if (ctxTicket && / (ticket nay|tom tat nay|ticket dang mo|tom tat ticket) /.test(nq) && !/ (ai|brand) /.test(nq))
      return lookup(ctxTicket.code.replace(/\D/g, ""));
    if (/ (xin chao|chao|hello|hi) /.test(nq) && nq.trim().split(" ").length <= 3)
      return { text: "Chào bạn. Bạn muốn tra cứu ticket nào, hoặc cần thống kê gì trong Hộp thư?" };
    var rows = all();
    if (
      / (ai|nhan vien|nguoi) /.test(nq.replace(" chua ai ", " ")) &&
      / (nhieu nhat|phu trach|dang lam|dang xu ly nhieu|xu ly nhieu) /.test(nq)
    ) {
      var c = {};
      rows.forEach(function (t) {
        if (t.status !== "closed" && t.assignee !== "Chưa gán") c[t.assignee] = (c[t.assignee] || 0) + 1;
      });
      var l = Object.keys(c)
        .map(function (k) {
          return { l: k, v: c[k] };
        })
        .sort(function (a, b) {
          return b.v - a.v;
        });
      return {
        text:
          "**" +
          l[0].l +
          "** đang giữ nhiều ticket chưa đóng nhất (" +
          l[0].v +
          " ticket). Số liệu không tính ticket đã đóng và ticket chưa gán.",
        bars: l,
        acts: [
          [
            "Lọc theo " + l[0].l,
            "filter_alt",
            function () {
              showInInbox({ f: { assignee: l[0].l } });
            },
          ],
        ],
      };
    }
    if (
      / (brand|thuong hieu|shop|cua hang) /.test(nq) &&
      / (nhieu nhat|nhieu ticket nhat|top|xep hang|cao nhat) /.test(nq)
    ) {
      var b = {};
      rows.forEach(function (t) {
        b[t.brand] = (b[t.brand] || 0) + 1;
      });
      var lb = Object.keys(b)
        .map(function (k) {
          return { l: k, v: b[k] };
        })
        .sort(function (x, y) {
          return y.v - x.v;
        });
      var kn = {};
      rows.forEach(function (t) {
        if (t.type === "Khiếu nại") kn[t.brand] = (kn[t.brand] || 0) + 1;
      });
      var kt = Object.keys(kn).sort(function (x, y) {
        return kn[y] - kn[x];
      })[0];
      return {
        text:
          "**" +
          lb[0].l +
          "** có nhiều ticket nhất (" +
          lb[0].v +
          "/" +
          rows.length +
          ")." +
          (kt ? " Riêng khiếu nại thì **" + kt + "** dẫn đầu với " + kn[kt] + " ticket." : ""),
        bars: lb,
        acts: [
          [
            "Lọc theo " + lb[0].l,
            "filter_alt",
            function () {
              showInInbox({ f: { brand: lb[0].l } });
            },
          ],
        ],
      };
    }
    if (/ (tong quan|thong ke|tong hop|tinh hinh|overview) /.test(nq)) {
      var l2 = Object.keys(STL).map(function (k) {
        return {
          l: STL[k],
          v: rows.filter(function (t) {
            return t.status === k;
          }).length,
        };
      });
      return { text: "Hộp thư hiện có **" + rows.length + "** ticket. Phân bổ theo trạng thái:", bars: l2 };
    }
    if (/ (gap|khan|sla|qua han|uu tien) /.test(nq)) {
      var u = rows.filter(function (t) {
        return t.tag === "Khẩn cấp" && t.status !== "closed";
      });
      return listAns(
        u,
        {
          what: "gắn tag **Khẩn cấp** và chưa đóng. Nên xử lý theo thứ tự từ trên xuống",
          zero: "Hiện không có ticket khẩn cấp nào đang mở.",
        },
        { f: { tag: "Khẩn cấp" } },
      );
    }
    var p = parseQ(q),
      keys = Object.keys(p.f);
    if (p.st || keys.length) {
      var list = rows.filter(function (t) {
        if (p.st && t.status !== p.st) return false;
        return keys.every(function (k) {
          return t[k] === p.f[k];
        });
      });
      var crit = [];
      if (p.st) crit.push("trạng thái **" + STL[p.st] + "**");
      keys.forEach(function (k) {
        crit.push(DIMLAB[k] + " **" + p.f[k] + "**");
      });
      return listAns(
        list,
        { what: "có " + crit.join(", "), zero: "Không có ticket nào có " + crit.join(", ") + "." },
        { tab: p.st || "all", f: p.f },
      );
    }
    if (/ (bao nhieu|tong so|so luong|dem) /.test(nq)) return answer("thong ke");
    return {
      text: "Mình chưa hiểu rõ câu hỏi này. Bạn thử nhập mã ticket (ví dụ #TK-8942), hoặc hỏi theo trạng thái, brand, kênh, loại thư và nhân viên phụ trách. Ví dụ:",
      acts: [
        [
          "Ticket của tôi đang xử lý",
          "person",
          function () {
            ask("Ticket của tôi đang xử lý");
          },
        ],
        [
          "Khiếu nại trên Shopee",
          "chat",
          function () {
            ask("Khiếu nại trên Shopee");
          },
        ],
        [
          "Thống kê tổng quan",
          "bar_chart",
          function () {
            ask("Thống kê tổng quan");
          },
        ],
      ],
    };
  }
  function ask(q) {
    q = q.trim();
    if (!q || chatBusy) return;
    var sg = $("#chat-sug");
    if (sg) sg.remove();
    addUser(q);
    chatInput.value = "";
    chatInput.style.height = "auto";
    chatBusy = true;
    chatSend.disabled = true;
    var ty = aiShell();
    var dots = h(
      "div",
      "bg-white border border-slate-200 rounded-2xl rounded-tl-md px-3 py-3 inline-flex gap-1 self-start",
    );
    for (var i = 0; i < 3; i++) {
      dots.appendChild(h("span", "chat-dot w-1.5 h-1.5 rounded-full bg-slate-400"));
    }
    ty.bub.appendChild(dots);
    chatBody.appendChild(ty.w);
    scrollEnd();
    setTimeout(function () {
      var a;
      try {
        a = answer(q);
      } catch (e) {
        a = { text: "Có lỗi khi truy vấn dữ liệu, bạn thử lại giúp mình." };
      }
      var node = render(a, []);
      ty.w.replaceWith(node);
      chatBusy = false;
      chatSend.disabled = false;
      scrollEnd();
      chatInput.focus();
    }, 650);
  }
  function openChat() {
    $("#chat-fab-wrap").hidden = true;
    chat.hidden = false;
    chat.classList.remove("chat-out");
    chat.classList.add("chat-in");
    tick();
    setTimeout(function () {
      chatInput.focus();
    }, 50);
  }
  function closeChat() {
    chat.hidden = true;
    $("#chat-fab-wrap").hidden = false;
  }
  function resetChat() {
    chatBusy = false;
    chatSend.disabled = false;
    chatInput.value = "";
    welcome();
  }
  function onRoute(r, ctx) {
    ctxTicket = r === "UC_1" && ctx && ctx.code ? ctx : null;
    var b = $("#chat-ctx");
    if (ctxTicket) {
      b.hidden = false;
      $("#chat-ctx-text").textContent = "Tóm tắt " + ctxTicket.code + " đang mở";
    } else b.hidden = true;
    tick();
  }
  $("#chat-ctx").addEventListener("click", function () {
    if (ctxTicket) ask("Tóm tắt " + ctxTicket.code);
  });
  $("#chat-close").addEventListener("click", closeChat);
  $("#chat-new").addEventListener("click", resetChat);
  $("#chat-form").addEventListener("submit", function (e) {
    e.preventDefault();
    ask(chatInput.value);
  });
  chatInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      ask(chatInput.value);
    }
  });
  chatInput.addEventListener("input", function () {
    chatInput.style.height = "auto";
    chatInput.style.height = Math.min(chatInput.scrollHeight, 96) + "px";
  });
  $$('[data-act="ai"]').forEach(function (b) {
    b.addEventListener("click", function () {
      if (chat.hidden) openChat();
      else closeChat();
    });
  });
  welcome();

  // ===================== UC_1: Xử lý ticket =====================
  var uc1Main = $("#uc1-main"),
    U = {},
    cur = null;
  var ST_CLS = {
    new: "bg-blue-100 text-blue-900",
    "pending-cs": "bg-rose-100 text-rose-800",
    processing: "bg-amber-100 text-amber-900",
    "customer-replied": "bg-indigo-100 text-indigo-900",
    "waiting-customer": "bg-slate-100 text-slate-700",
    closed: "bg-slate-200 text-slate-600",
  };
  var TAG_CLS = {
    "Khẩn cấp": "bg-red-100 text-red-800 font-bold",
    "Thanh toán": "bg-blue-100 text-blue-900 font-bold",
    VIP: "bg-blue-100 text-blue-900 font-bold",
    "Đổi trả": "bg-amber-50 text-amber-900 border border-amber-200 font-semibold",
  };
  var BRP = {
    "Nike Store VN": "NK",
    Coolmate: "CM",
    "Uniqlo VN": "UQ",
    "Adidas Hub": "AD",
    "Zara Official": "ZR",
    "Etsy Global": "ET",
  };
  var PROD = {
    "Áo khoác": ["Áo khoác gió Windrunner", "Áo măng tô dạ dáng dài"],
    "Áo thun": ["Áo thun Compact Cotton", "Áo thun AIRism"],
    Giày: ["Giày Pegasus 40", "Giày Ultraboost"],
    "Phụ kiện": ["Ví da handmade", "Túi tote canvas"],
  };
  var ORST = ["Đang giao", "Đã giao", "Đã giao", "Chờ xử lý"];
  var MACRO = {
    "/doisize":
      "Chào bạn,\n\nShop đã nhận được yêu cầu đổi size. Bạn vui lòng gửi lại sản phẩm còn nguyên tem mác, shop sẽ gửi size mới trong 2 đến 3 ngày làm việc.\n\nCảm ơn bạn.",
    "/stk":
      "Chào bạn,\n\nBạn vui lòng cung cấp số tài khoản ngân hàng (tên chủ tài khoản, số tài khoản, ngân hàng) để shop hoàn tiền trong 1 đến 2 ngày làm việc.\n\nCảm ơn bạn.",
    "/xinchao":
      "Chào bạn,\n\nCảm ơn bạn đã liên hệ shop. Shop đã nhận được thông tin và sẽ phản hồi chi tiết trong thời gian sớm nhất.\n\nCảm ơn bạn.",
    "/refund":
      "Chào bạn,\n\nShop xác nhận đủ điều kiện hoàn tiền cho đơn hàng của bạn. Số tiền sẽ được hoàn về phương thức thanh toán ban đầu trong 3 đến 5 ngày làm việc.\n\nCảm ơn bạn.",
  };
  function hn(s) {
    var x = 0;
    for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0;
    return x;
  }
  function money(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "đ";
  }
  function nowT() {
    return dtf(Date.now());
  }
  function tAt(hh, mm, dayAgo) {
    var d = new Date();
    d.setDate(d.getDate() - (dayAgo || 0));
    d.setHours(hh, mm, (hh * 7 + mm * 13) % 60, 0);
    return dtf(d.getTime());
  }
  function ordersOf(t) {
    var x = hn(t.email),
      p = BRP[t.brand] || "OD",
      pr = PROD[t.category] || PROD["Áo thun"],
      l = [];
    for (var i = 0; i < 2; i++) {
      l.push({
        code: "#" + p + "-" + (9000 + ((x >>> (i * 3)) % 900) + i * 7),
        item: pr[(x + i) % pr.length] + " (size " + ["S", "M", "L", "XL"][(x >>> (i + 2)) % 4] + ")",
        total: money((1 + ((x >>> (i * 2)) % 28)) * 100000 + 90000),
        st: ORST[(x >>> (i + 1)) % 4],
        email: t.email,
        name: t.name,
      });
    }
    return l;
  }
  function rowFor(id) {
    return $$("tr.ticket-row", tbody).filter(function (r) {
      return cells(r)[1].textContent.trim() === id;
    })[0];
  }
  function setRowStatus(tr, st) {
    var c = cells(tr),
      chip = c[10].firstElementChild;
    chip.className = "px-2 py-0.5 rounded-full font-bold text-[11px] " + ST_CLS[st];
    chip.textContent = STL[st];
    tr.setAttribute("data-status", st);
    tr.classList.remove("bg-blue-50/30");
    var b = $("button", c[12]);
    if (st === "new") {
      b.textContent = "Nhận";
      b.className = "px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11.5px]";
    } else if (st === "closed") {
      b.textContent = "Chi tiết";
      b.className = "px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11.5px]";
    } else {
      b.textContent = "Xử lý";
      b.className =
        "px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-300 font-semibold text-[11.5px]";
    }
    window.__tf.refresh();
  }
  function setRowAssignee(tr, name) {
    var c = cells(tr);
    c[9].firstElementChild.className =
      name === "Chưa gán" ? "text-rose-700 font-semibold text-[11.5px]" : "font-medium text-slate-800";
    c[9].firstElementChild.textContent = name;
    tr.setAttribute("data-assignee", name);
    window.__tf.refresh();
  }
  function setRowTag(tr, tag) {
    var c = cells(tr);
    c[8].firstElementChild.className = "px-1.5 py-0.5 rounded text-[10.5px] " + (TAG_CLS[tag] || "text-slate-500");
    c[8].firstElementChild.textContent = tag;
    tr.setAttribute("data-tag", tag);
    window.__tf.refresh();
  }
  var TV = {
    "Đổi trả": "yêu cầu đổi hoặc trả sản phẩm",
    "Khiếu nại": "khiếu nại về sản phẩm hoặc dịch vụ",
    "Bảo hành": "yêu cầu bảo hành sản phẩm",
    "Hoàn tiền": "yêu cầu hoàn tiền",
    "Tư vấn": "cần tư vấn sản phẩm",
  };
  var TD = {
    "Đổi trả": "Chấp nhận đổi, còn hàng. Hướng dẫn khách gửi lại sản phẩm.",
    "Khiếu nại": "Xin lỗi khách và xử lý ưu tiên, chuyển bộ phận liên quan kiểm tra.",
    "Bảo hành": "Còn trong hạn bảo hành. Yêu cầu khách bổ sung ảnh và hóa đơn.",
    "Hoàn tiền": "Đủ điều kiện hoàn tiền. Chuyển kế toán duyệt.",
    "Tư vấn": "Tư vấn theo thông số khách cung cấp và gửi bảng size.",
  };
  var TB = {
    "Đổi trả":
      "Shop đã nhận được yêu cầu đổi sản phẩm của bạn và xác nhận còn hàng. Bạn vui lòng gửi lại sản phẩm còn nguyên tem mác, shop sẽ gửi sản phẩm mới trong 2 đến 3 ngày làm việc.",
    "Khiếu nại":
      "Shop thành thật xin lỗi vì trải nghiệm chưa tốt của bạn. Shop đã chuyển trường hợp này cho bộ phận liên quan kiểm tra và sẽ phản hồi kết quả trong 24 giờ.",
    "Bảo hành":
      "Sản phẩm của bạn vẫn còn trong thời hạn bảo hành. Bạn vui lòng gửi thêm ảnh lỗi và hóa đơn mua hàng để shop xử lý nhanh nhất.",
    "Hoàn tiền":
      "Shop xác nhận yêu cầu hoàn tiền của bạn đủ điều kiện. Số tiền sẽ được hoàn về phương thức thanh toán ban đầu trong 3 đến 5 ngày làm việc.",
    "Tư vấn":
      "Dựa trên thông tin bạn cung cấp, shop gợi ý chọn size phù hợp theo bảng size đính kèm. Nếu cần, bạn cho shop biết thêm chiều cao và cân nặng để tư vấn chính xác hơn.",
  };
  function mkAnalysis(t) {
    return {
      summary:
        "Khách " +
        t.name +
        " (" +
        t.brand +
        ", qua " +
        t.platform +
        ") " +
        (TV[t.type] || "cần hỗ trợ") +
        ". " +
        (t.sum || t.title + "."),
      decision: TD[t.type] || "Phản hồi và theo dõi.",
      draft:
        "Chào " +
        t.name +
        ",\n\n" +
        (TB[t.type] || "Shop đã nhận được yêu cầu của bạn.") +
        "\n\nTrân trọng,\n" +
        t.brand +
        " Support Team",
      revised: false,
    };
  }
  function mkThread(t) {
    var o = ordersOf(t)[0],
      th = [],
      sig = "\n\n" + t.brand + " Support Team";
    th.push({
      who: "kh",
      name: t.name,
      time: tAt(8, 12),
      text:
        "Chào shop,\n\n" +
        t.title.replace(/[.\s]+$/, "") +
        ".\n\n" +
        (t.sum ? t.sum + "\n\n" : "") +
        "Đơn hàng của mình là " +
        o.code +
        ", đặt qua " +
        t.platform +
        ". Mình đã xem thông tin trên website nhưng chưa thấy hướng dẫn cụ thể nên nhắn shop để được hỗ trợ.\n\nMong shop phản hồi sớm giúp mình. Cảm ơn shop!\n" +
        t.name,
    });
    if (["waiting-customer", "customer-replied", "closed"].indexOf(t.status) > -1)
      th.push({
        who: "nv",
        name: t.assignee === "Chưa gán" ? "Nguyễn Văn A" : t.assignee,
        time: tAt(9, 5),
        text:
          "Chào " +
          t.name +
          ",\n\nShop đã nhận được yêu cầu và đang xử lý. " +
          (TB[t.type] || "") +
          "\n\nTrân trọng," +
          sig,
      });
    if (t.status === "customer-replied")
      th.push({
        who: "kh",
        name: t.name,
        time: tAt(10, 40),
        text: "Cảm ơn shop, mình đã gửi thêm thông tin như shop yêu cầu. Shop kiểm tra giúp mình nhé.\n" + t.name,
      });
    if (t.status === "processing")
      th.push({
        who: "note",
        name: t.assignee,
        time: tAt(9, 30),
        text: "Đã kiểm tra đơn hàng, đang chờ bộ phận kho xác nhận.",
      });
    th.forEach(function (m, i) {
      m.id = i + 1;
    });
    return th;
  }
  function noteStore() {
    try {
      return JSON.parse(localStorage.getItem("tkhub_notes_v1") || "{}") || {};
    } catch (e) {
      return {};
    }
  }
  function saveNotes(t) {
    var s = U[t.id];
    if (!s) return;
    var all = noteStore();
    all[t.id] = s.thread
      .filter(function (m) {
        return m.who === "note" && m.mine;
      })
      .map(function (m) {
        return { name: m.name, time: m.time, text: m.text };
      });
    try {
      localStorage.setItem("tkhub_notes_v1", JSON.stringify(all));
    } catch (e) {}
  }
  function focusMsg(m) {
    var st = uState(T1()),
      i = st.thread.indexOf(m),
      box = $("#uc1-thread"),
      el = box.children[i];
    if (!el) return;
    var sc = box.parentNode;
    sc.scrollTop = Math.max(0, el.offsetTop - box.offsetTop - 8);
    el.classList.add("ring-2", "ring-blue-400");
    setTimeout(function () {
      el.classList.remove("ring-2", "ring-blue-400");
    }, 2500);
  }
  function uState(t) {
    if (!U[t.id]) {
      var n = +t.num;
      U[t.id] = {
        thread: mkThread(t),
        analysis: n >= 8946 || n === 8940 ? null : mkAnalysis(t),
        expanded: false,
        orders: null,
        pick: {},
      };
      (noteStore()[t.id] || []).forEach(function (x) {
        var th = U[t.id].thread;
        th.push({ who: "note", name: x.name, time: x.time, text: x.text, mine: 1, id: th.length + 1 });
      });
    }
    return U[t.id];
  }
  function safeHtml(el) {
    var out = "";
    el.childNodes.forEach(function (n) {
      if (n.nodeType === 3) {
        out += n.nodeValue.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      } else if (n.nodeType === 1) {
        var tg = n.tagName.toLowerCase(),
          inner = safeHtml(n);
        if (["b", "strong", "i", "em", "ul", "ol", "li", "p", "div"].indexOf(tg) > -1)
          out += "<" + tg + ">" + inner + "</" + tg + ">";
        else if (tg === "br") out += "<br>";
        else out += inner;
      }
    });
    return out;
  }
  function T1() {
    return T(cur);
  }
  // ---- hiển thị
  function renderHead() {
    var t = T1();
    $("#uc1-code").textContent = t.id;
    if (route === "UC_1") crumbs()[4].textContent = t.id;
    $("#uc1-title").textContent = t.title;
    $("#uc1-status").value = t.status;
    $("#uc1-assignee").value = t.assignee;
    $("#uc1-tag").value = t.tag;
    $("#uc1-assign").hidden = t.assignee !== "Chưa gán";
  }
  function phoneOf(t) {
    var x = hn(t.email + "|tel"),
      p = ["090", "093", "097", "086", "038", "070", "079"][x % 7];
    return p + " " + String(100 + ((x >>> 3) % 900)) + " " + String(100 + ((x >>> 9) % 900));
  }
  function addrOf(t) {
    var x = hn(t.email + "|addr"),
      S = [
        "Lê Lợi",
        "Nguyễn Huệ",
        "Trần Hưng Đạo",
        "Hai Bà Trưng",
        "Điện Biên Phủ",
        "Cách Mạng Tháng Tám",
        "Nguyễn Trãi",
        "Lý Thường Kiệt",
      ],
      D = [
        ["P. Bến Nghé, Q.1", "TP. Hồ Chí Minh"],
        ["P. 25, Q. Bình Thạnh", "TP. Hồ Chí Minh"],
        ["P. Dịch Vọng, Q. Cầu Giấy", "Hà Nội"],
        ["P. Hàng Bài, Q. Hoàn Kiếm", "Hà Nội"],
        ["P. Hải Châu 1, Q. Hải Châu", "Đà Nẵng"],
        ["P. An Hòa, Q. Ninh Kiều", "Cần Thơ"],
      ],
      d = D[(x >>> 4) % D.length];
    return 1 + (x % 190) + " " + S[(x >>> 6) % S.length] + ", " + d[0] + ", " + d[1];
  }
  function renderCust() {
    var t = T1();
    $("#uc1-cname").textContent = t.name;
    $("#uc1-cemail").textContent = t.email;
    $("#uc1-cphone").textContent = phoneOf(t);
    $("#uc1-caddr").textContent = addrOf(t);
    $("#uc1-caddr").title = addrOf(t);
    $("#uc1-cbrand").textContent = t.brand;
    $("#uc1-cplat").textContent = t.platform;
  }
  function orderLi(o, showWho) {
    var li = h("li", "rounded-lg border border-slate-200 px-3 py-2 flex flex-col gap-0.5");
    var a = h("div", "flex items-center justify-between gap-2");
    a.appendChild(h("span", "font-mono font-bold text-[12px] text-[#162B4D]", o.code));
    a.appendChild(
      h(
        "span",
        "text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full " +
          (o.st === "Đã giao"
            ? "bg-emerald-50 text-emerald-800"
            : o.st === "Đang giao"
              ? "bg-blue-50 text-blue-800"
              : "bg-amber-50 text-amber-900"),
        o.st,
      ),
    );
    li.appendChild(a);
    li.appendChild(h("span", "text-xs text-slate-800", o.item));
    li.appendChild(h("span", "text-[11px] text-slate-500", o.total + (showWho ? " · " + o.email : "")));
    return li;
  }
  function renderOrders() {
    var st = uState(T1()),
      l = $("#uc1-orders");
    l.innerHTML = "";
    var os = st.orders || ordersOf(T1());
    if (!os.length) {
      l.appendChild(h("li", "text-xs text-slate-500", "Không tìm thấy đơn hàng."));
      return;
    }
    os.forEach(function (o) {
      l.appendChild(orderLi(o, !!st.orders));
    });
  }
  function allOrders() {
    var seen = {},
      out = [];
    all().forEach(function (t) {
      if (!seen[t.email]) {
        seen[t.email] = 1;
        out = out.concat(ordersOf(t));
      }
    });
    return out;
  }
  function others() {
    var t = T1();
    return all().filter(function (x) {
      return x.email === t.email && x.id !== t.id;
    });
  }
  function renderOthers() {
    var st = uState(T1()),
      l = $("#uc1-others"),
      os = others();
    l.innerHTML = "";
    var anyPick = false;
    if (!os.length) l.appendChild(h("li", "text-xs text-slate-500", "Không có ticket khác của khách này."));
    os.forEach(function (o) {
      var li = h("li", "flex items-start gap-2");
      var cb = h("input", "mt-0.5 w-4 h-4 rounded accent-[#162B4D]");
      cb.type = "checkbox";
      cb.checked = !!st.pick[o.id];
      cb.id = "uc1-pick-" + o.num;
      cb.setAttribute("aria-label", "Chọn " + o.id + " để gộp");
      cb.addEventListener("change", function () {
        st.pick[o.id] = cb.checked;
        renderOthers();
      });
      var lb = h("label", "min-w-0 flex-1 flex flex-col gap-0.5 cursor-pointer");
      lb.setAttribute("for", cb.id);
      lb.appendChild(h("span", "font-mono font-bold text-[11.5px] text-[#162B4D]", o.id + " · " + STL[o.status]));
      lb.appendChild(h("span", "text-xs text-slate-700 line-clamp-2", o.title));
      li.appendChild(cb);
      li.appendChild(lb);
      l.appendChild(li);
      if (cb.checked) anyPick = true;
    });
    $("#uc1-merge").disabled = !anyPick;
  }
  function msgEl(m, exp) {
    if (m.who === "merge") {
      return h(
        "div",
        "text-center text-[11px] font-semibold text-slate-500 py-1 border-y border-dashed border-slate-300",
        "Gộp từ " + m.from,
      );
    }
    var cl =
      m.who === "note"
        ? "bg-amber-50 border-amber-200"
        : m.who === "nv"
          ? "bg-blue-50/60 border-blue-200"
          : "bg-white border-slate-200";
    var w = h("div", "rounded-xl border p-3.5 flex flex-col gap-2 " + cl);
    var hd = h("div", "flex items-center justify-between gap-2");
    var nm = h("span", "text-xs font-bold text-slate-900", m.name);
    var lab = h(
      "span",
      "ml-2 text-[10.5px] font-semibold " +
        (m.who === "note" ? "text-amber-800" : m.who === "nv" ? "text-blue-800" : "text-slate-500"),
      m.who === "note" ? "Ghi chú nội bộ (khách không thấy)" : m.who === "nv" ? "Đã gửi" : "Khách hàng",
    );
    var l = h("div", "min-w-0");
    l.appendChild(nm);
    l.appendChild(lab);
    hd.appendChild(l);
    hd.appendChild(h("span", "text-[11px] text-slate-500 shrink-0", m.time));
    w.appendChild(hd);
    var b = h(
      "div",
      "text-[13px] leading-relaxed text-slate-800 break-words " +
        (m.html ? "" : "whitespace-pre-line ") +
        (exp ? "" : "line-clamp-3"),
    );
    if (m.html) b.innerHTML = m.html;
    else b.textContent = m.text;
    w.appendChild(b);

    return w;
  }
  function renderThread() {
    var st = uState(T1()),
      box = $("#uc1-thread");
    box.innerHTML = "";
    st.thread.forEach(function (m) {
      box.appendChild(msgEl(m, st.expanded));
    });
    var vb = $("#uc1-viewall");
    vb.hidden = false;
    vb.textContent = st.expanded ? "Thu gọn" : "Xem toàn bộ";
    vb.setAttribute("aria-expanded", st.expanded ? "true" : "false");
  }
  function renderAI() {
    var st = uState(T1()),
      a = st.analysis,
      b = $("#uc1-ai-body");
    b.innerHTML = "";
    $("#uc1-ai-run").textContent = a ? "Chạy lại AI" : "Tạo phân tích";
    if (!a) {
      b.appendChild(h("p", "text-xs text-slate-500", "Chưa có phân tích cho ticket này."));
      return;
    }
    var sec = function (t, txt, cls) {
      var d = h("div", "flex flex-col gap-1");
      d.appendChild(h("span", "text-[11px] font-bold text-slate-500", t));
      d.appendChild(h("p", cls || "text-xs leading-relaxed text-slate-800 whitespace-pre-line", txt));
      return d;
    };
    b.appendChild(sec("Tóm tắt yêu cầu", a.summary));
    b.appendChild(sec("Quyết định", a.decision));
    var d = h("div", "flex flex-col gap-2");
    d.appendChild(
      h("span", "text-[11px] font-bold text-slate-500", a.revised ? "Gợi ý đã chỉnh lại" : "Bản nháp gợi ý"),
    );
    d.appendChild(
      h(
        "div",
        "rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs leading-relaxed text-slate-800 whitespace-pre-line",
        a.draft,
      ),
    );
    var u = h("button", "self-start h-8 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold");
    u.type = "button";
    u.id = "uc1-ai-use";
    u.textContent = "Dùng trong trình soạn";
    u.addEventListener("click", useDraft);
    d.appendChild(u);
    b.appendChild(d);
  }
  function renderAll() {
    renderHead();
    renderCust();
    renderOrders();
    renderOthers();
    renderThread();
    renderAI();
  }
  // ---- hành động
  function useDraft() {
    var a = uState(T1()).analysis;
    if (!a) return;
    showTab("reply");
    var ed = $("#uc1-editor");
    ed.focus();
    var r = document.createRange();
    r.selectNodeContents(ed);
    r.collapse(false);
    var s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
    document.execCommand("insertText", false, (ed.textContent.trim() ? "\n\n" : "") + a.draft);
    toast("Đã chèn nội dung AI gợi ý vào trình soạn");
    ed.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function showTab(w) {
    var r = w === "reply";
    $("#uc1-reply").hidden = !r;
    $("#uc1-note").hidden = r;
    [
      ["reply", r],
      ["note", !r],
    ].forEach(function (x) {
      var b = $("#uc1-tab-" + x[0]);
      b.setAttribute("aria-selected", x[1] ? "true" : "false");
      b.className =
        "px-3.5 h-8 rounded-md text-xs font-semibold " +
        (x[1] ? "bg-white text-[#162B4D] shadow-xs" : "text-slate-600");
    });
  }
  function revise(d, q) {
    var n = norm(q),
      s = d;
    var body = d.split("\n\nTrân trọng,")[0],
      sig = d.indexOf("\n\nTrân trọng,") > -1 ? "\n\nTrân trọng," + d.split("\n\nTrân trọng,")[1] : "";
    if (/ (ngan|gon|ngan gon) /.test(n)) {
      var ps = body.split("\n\n");
      s = ps[0] + "\n\n" + (ps[1] || "").split(". ")[0].replace(/\.$/, "") + "." + sig;
    } else if (/ (lich su|trang trong) /.test(n)) {
      s = d
        .replace(/^Chào /, "Kính chào quý khách ")
        .replace("\n\nTrân trọng,", "\n\nRất mong được tiếp tục phục vụ quý khách.\n\nTrân trọng,");
    } else if (/ (than thien|gan gui) /.test(n)) {
      s = d
        .replace(/^Chào ([^,]+),/, "Chào $1 ạ,")
        .replace("\n\nTrân trọng,", "\n\nCần gì cứ nhắn shop nhé!\n\nThân mến,");
    } else if (/ xin loi /.test(n)) {
      s = d.replace(/^(Chào [^\n]+\n\n)/, "$1Shop xin lỗi vì sự bất tiện này. ");
    } else {
      s = d.replace("\n\nTrân trọng,", "\n\n(Đã điều chỉnh theo yêu cầu: " + q.trim() + ")\n\nTrân trọng,");
    }
    return s;
  }
  function ucErr(id, msg, el) {
    var x = $("#" + id);
    x.innerHTML = '<span class="material-symbols-outlined text-[14px]" aria-hidden="true">error</span><span></span>';
    x.lastChild.textContent = msg;
    x.hidden = false;
    if (el) {
      el.style.borderColor = "#fb7185";
      el.setAttribute("aria-invalid", "true");
    }
  }
  function ucClr(id, el) {
    var x = $("#" + id);
    x.hidden = true;
    el.style.borderColor = "";
    el.removeAttribute("aria-invalid");
  }
  function crumbs() {
    return $$("header > div:first-child > span", vInbox);
  }
  function crumbReset() {
    var c = crumbs(),
      a = c[2],
      z = c[4];
    a.className = "text-[#162B4D] font-semibold";
    ["role", "tabindex", "id", "title"].forEach(function (k) {
      a.removeAttribute(k);
    });
    z.className = "text-[#162B4D] font-semibold";
  }
  function crumbUC1() {
    var c = crumbs(),
      a = c[2],
      z = c[4];
    a.className = "text-[#162B4D] font-semibold cursor-pointer hover:text-blue-700 hover:underline";
    a.setAttribute("role", "link");
    a.setAttribute("tabindex", "0");
    a.id = "uc1-back";
    a.title = "Quay lại Hộp thư";
    z.className =
      "px-2 py-0.5 rounded-md border border-blue-200 bg-blue-50 text-blue-800 font-mono font-bold tracking-wide";
  }
  function placeFab() {
    var w = $("#chat-fab-wrap");
    if (w) {
      w.style.right = "";
      w.style.bottom = "";
    }
  }
  function wireUC1() {
    var c2 = crumbs()[2];
    c2.addEventListener("click", function () {
      if (route === "UC_1") go("inbox");
    });
    c2.addEventListener("keydown", function (e) {
      if (route === "UC_1" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        go("inbox");
      }
    });
    $("#uc1-back-btn").addEventListener("click", function () {
      if (route === "UC_1") go("inbox");
    });
    window.addEventListener("resize", placeFab);
    $("#sb-toggle") &&
      $("#sb-toggle").addEventListener("click", function () {
        setTimeout(placeFab, 260);
      });
    $("#uc1-assign").addEventListener("click", function () {
      setRowAssignee(cur, ME);
      setRowStatus(cur, "processing");
      renderHead();
      toast("Đã giao ticket cho bạn, trạng thái chuyển sang Đang xử lý");
    });
    $("#uc1-status").addEventListener("change", function () {
      setRowStatus(cur, this.value);
      renderHead();
      toast(this.value === "closed" ? "Đã đóng ticket" : "Đã cập nhật trạng thái: " + STL[this.value]);
    });
    $("#uc1-assignee").addEventListener("change", function () {
      setRowAssignee(cur, this.value);
      renderHead();
      toast("Đã đổi người phụ trách và cập nhật Hộp thư");
    });
    $("#uc1-tag").addEventListener("change", function () {
      setRowTag(cur, this.value);
      toast("Đã gắn tag " + this.value);
    });
    $("#uc1-viewall").addEventListener("click", function () {
      var st = uState(T1());
      st.expanded = !st.expanded;
      renderThread();
      $("#uc1-thread").parentNode.scrollTop = 0;
    });
    $("#uc1-order-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var q = norm($("#uc1-order-q").value).trim(),
        st = uState(T1());
      if (!q) {
        st.orders = null;
        renderOrders();
        return;
      }
      st.orders = allOrders().filter(function (o) {
        return norm(o.code).indexOf(q) > -1 || norm(o.email).indexOf(q) > -1;
      });
      renderOrders();
    });
    $("#uc1-merge").addEventListener("click", function () {
      var st = uState(T1()),
        ids = Object.keys(st.pick).filter(function (k) {
          return st.pick[k];
        });
      if (!ids.length) return;
      ids.forEach(function (id) {
        var tr = rowFor(id);
        if (!tr) return;
        var o = uState(T(tr));
        st.thread.push({ who: "merge", from: id });
        o.thread.forEach(function (m) {
          if (m.who !== "merge") {
            var c = JSON.parse(JSON.stringify(m));
            st.thread.push(c);
          }
        });
        tr.remove();
        delete U[id];
      });
      st.thread.forEach(function (m, i) {
        m.id = i + 1;
      });
      st.pick = {};
      window.__tf.refresh();
      renderThread();
      renderOthers();
      toast("Đã gộp " + ids.length + " ticket vào " + T1().id);
    });
    $("#uc1-sim").addEventListener("click", function () {
      var t = T1(),
        st = uState(t);
      st.thread.push({
        who: "kh",
        name: t.name,
        time: nowT(),
        text: "Cảm ơn shop đã phản hồi. Mình đã xem và có thêm một câu hỏi nhỏ, shop hỗ trợ giúp mình nhé.\n" + t.name,
        id: st.thread.length + 1,
      });
      setRowStatus(cur, "customer-replied");
      renderHead();
      renderThread();
      focusMsg(st.thread[st.thread.length - 1]);
      toast("Khách vừa trả lời, ticket chuyển sang Khách trả lời");
    });
    $("#uc1-tab-reply").addEventListener("click", function () {
      showTab("reply");
    });
    $("#uc1-tab-note").addEventListener("click", function () {
      showTab("note");
    });
    $$("[data-fmt]", uc1Main).forEach(function (b) {
      b.addEventListener("mousedown", function (e) {
        e.preventDefault();
      });
      b.addEventListener("click", function () {
        $("#uc1-editor").focus();
        document.execCommand(b.getAttribute("data-fmt"));
      });
    });
    Object.keys(MACRO).forEach(function (k) {
      var o = document.createElement("option");
      o.value = k;
      o.textContent = k + "  " + MACRO[k].split("\n")[2].slice(0, 28) + "…";
      $("#uc1-tpl").appendChild(o);
    });
    $("#uc1-tpl").addEventListener("change", function () {
      var k = this.value;
      if (!k) return;
      var ed = $("#uc1-editor");
      ed.focus();
      var r = document.createRange();
      r.selectNodeContents(ed);
      r.collapse(false);
      var s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
      document.execCommand("insertText", false, (ed.textContent.trim() ? "\n\n" : "") + MACRO[k]);
      this.value = "";
    });
    (function () {
      var btn = $("#uc1-tpl-btn"),
        ul = $("#uc1-tpl-list"),
        sel = $("#uc1-tpl");
      function close() {
        ul.hidden = true;
        btn.setAttribute("aria-expanded", "false");
      }
      function open() {
        ul.innerHTML = "";
        var opts = $$("option", sel).filter(function (o) {
          return o.value;
        });
        if (!opts.length) {
          var e = h("li", "px-3 py-2 text-xs text-slate-500", "Brand này chưa có câu trả lời mẫu");
          ul.appendChild(e);
        }
        opts.forEach(function (o) {
          var li = h("li", "");
          var b = h(
            "button",
            "w-full text-left px-3 py-2 hover:bg-blue-50 focus:bg-blue-50 outline-none flex flex-col gap-0.5",
          );
          b.type = "button";
          b.setAttribute("role", "option");
          b.setAttribute("data-v", o.value);
          b.appendChild(h("span", "font-mono text-[11.5px] font-bold text-[#162B4D]", o.value));
          b.appendChild(h("span", "text-xs text-slate-600 truncate", o.textContent.slice(o.value.length).trim()));
          b.addEventListener("click", function () {
            sel.value = o.value;
            sel.dispatchEvent(new Event("change", { bubbles: true }));
            close();
          });
          li.appendChild(b);
          ul.appendChild(li);
        });
        ul.hidden = false;
        btn.setAttribute("aria-expanded", "true");
        var f = ul.querySelector("button");
        if (f) f.focus();
      }
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (ul.hidden) open();
        else close();
      });
      document.addEventListener("click", function (e) {
        if (!ul.hidden && !ul.contains(e.target)) close();
      });
      $("#uc1-tpl-wrap").addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !ul.hidden) {
          close();
          btn.focus();
        }
      });
    })();
    $("#uc1-send").addEventListener("click", function () {
      var ed = $("#uc1-editor");
      if (!ed.textContent.trim()) {
        ucErr("uc1-reply-err", "Vui lòng nhập nội dung trả lời", ed);
        ed.focus();
        return;
      }
      var t = T1(),
        st = uState(t),
        html = safeHtml(ed);
      st.thread.push({
        who: "nv",
        name: ME,
        time: nowT(),
        html:
          html +
          "<div><br></div>" +
          (brandOf(t.brand).sig || t.brand + " Support Team")
            .split("\n")
            .map(function (l) {
              return "<div>" + E(l) + "</div>";
            })
            .join(""),
        id: st.thread.length + 1,
      });
      ed.innerHTML = "";
      $("#uc1-cc").value = "";
      setRowStatus(cur, "waiting-customer");
      renderHead();
      renderThread();
      focusMsg(st.thread[st.thread.length - 1]);
      toast("Đã gửi email cho khách, ticket chuyển sang Chờ khách");
    });
    $("#uc1-editor").addEventListener("input", function () {
      ucClr("uc1-reply-err", this);
    });
    $("#uc1-note-text").addEventListener("input", function () {
      ucClr("uc1-note-err", this);
    });
    $("#uc1-note-save").addEventListener("click", function () {
      var v = $("#uc1-note-text").value.trim();
      if (!v) {
        ucErr("uc1-note-err", "Vui lòng nhập nội dung ghi chú", $("#uc1-note-text"));
        $("#uc1-note-text").focus();
        return;
      }
      var st = uState(T1());
      var nm = { who: "note", name: ME, time: nowT(), text: v, id: st.thread.length + 1, mine: 1 };
      st.thread.push(nm);
      saveNotes(T1());
      $("#uc1-note-text").value = "";
      renderThread();
      focusMsg(nm);
      toast("Đã lưu ghi chú nội bộ, hiển thị trong luồng email");
    });
    $("#uc1-ai-run").addEventListener("click", function () {
      var btn = this,
        t = T1(),
        st = uState(t);
      btn.disabled = true;
      btn.textContent = "Đang chạy...";
      setTimeout(function () {
        if (cur && T1().id === t.id) {
          st.analysis = mkAnalysis(t);
        }
        btn.disabled = false;
        if (cur && T1().id === t.id) renderAI();
        toast("AI đã cập nhật quyết định và bản nháp");
      }, 700);
    });
    $("#uc1-ai-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var q = $("#uc1-ai-ask").value.trim(),
        st = uState(T1());
      if (!q) return;
      if (!st.analysis) {
        toast('Hãy bấm "Tạo phân tích" trước');
        return;
      }
      var btn = $("#uc1-ai-form button");
      btn.disabled = true;
      setTimeout(function () {
        st.analysis.draft = revise(st.analysis.draft, q);
        st.analysis.revised = true;
        btn.disabled = false;
        $("#uc1-ai-ask").value = "";
        renderAI();
      }, 600);
    });
  }
  function uc1Open(tr) {
    cur = tr;
    var t = T(tr);
    var sel = $("#uc1-from");
    sel.innerHTML = "";
    var mb = D.conn
        .filter(function (c) {
          return c.brand === t.brand;
        })
        .map(function (c) {
          return c.email;
        }),
      cm = tr.getAttribute("data-mailbox");
    if (cm && mb.indexOf(cm) < 0) mb.push(cm);
    if (!mb.length) mb = ["Brand chưa kết nối email"];
    mb.forEach(function (x) {
      var op = document.createElement("option");
      op.value = x;
      op.textContent = x;
      sel.appendChild(op);
    });
    sel.value = cm && mb.indexOf(cm) > -1 ? cm : mb[0];
    syncMacros(t.brand);
    $("#uc1-order-q").value = "";
    showTab("reply");
    renderAll();
    uc1Main.scrollTop = 0;
    $$("section", uc1Main).forEach(function (s) {
      s.scrollTop = 0;
    });
    var tb = $("#uc1-thread").parentNode;
    tb.scrollTop = tb.scrollHeight;
  }
  wireUC1();

  // ===================== Các màn Quản lý và Cấu hình (UC_4 đến UC_8, 9.1 đến 9.4) =====================
  var SCR = {},
    scrInner = $("#scr-inner"),
    openMod = null;
  var E = function (s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  };
  var BP =
      "inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed",
    BG =
      "inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed",
    BL = "text-xs font-semibold text-blue-700 hover:underline",
    BD = "text-xs font-semibold text-rose-700 hover:underline",
    INP =
      "h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 w-full placeholder:text-slate-400",
    SEL =
      "h-9 py-0 pl-3 pr-8 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 cursor-pointer",
    CARD = "bg-white border border-slate-200 rounded-xl",
    LBL = "text-[11px] font-bold uppercase tracking-wider text-slate-500";
  function iso(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function addD(n) {
    var d = new Date();
    d.setDate(d.getDate() + n);
    return d;
  }
  function fmtD(s) {
    var p = s.split("-"),
      d = new Date(+p[0], +p[1] - 1, +p[2]);
    return ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getDay()] + " " + p[2] + "/" + p[1] + "/" + p[0];
  }
  function stamp() {
    return dtf(Date.now());
  }
  function plus(t) {
    return (
      '<span class="inline-flex items-center gap-1.5"><span class="material-symbols-outlined text-[18px]">add_circle</span>' +
      t +
      "</span>"
    );
  }
  function pill(t, c) {
    return '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold ' + c + '">' + E(t) + "</span>";
  }
  function sw(on, attrs, label) {
    return (
      '<button type="button" role="switch" aria-checked="' +
      !!on +
      '" ' +
      (attrs || "") +
      ' class="sw" aria-label="' +
      E(label || "") +
      '"></button>'
    );
  }
  function tbl(cols, rows, empty) {
    return (
      '<div class="' +
      CARD +
      ' overflow-x-auto"><table class="w-full text-left text-xs"><thead class="bg-[#162B4D] text-slate-200 text-[11px] uppercase tracking-wider font-semibold border-b border-[#10203A]"><tr>' +
      cols
        .map(function (c) {
          return '<th class="py-3 px-4 bg-[#162B4D] ' + (c.cls || "") + '">' + c.h + "</th>";
        })
        .join("") +
      '</tr></thead><tbody class="divide-y divide-slate-100">' +
      (rows.length
        ? rows.join("")
        : '<tr><td colspan="' +
          cols.length +
          '" class="px-4 py-8 text-center text-slate-500">' +
          (empty || "Chưa có dữ liệu") +
          "</td></tr>") +
      "</tbody></table></div>"
    );
  }
  function head(t, act) {
    return (
      '<div class="flex items-center justify-between gap-4 mb-4"><h1 class="text-2xl font-bold text-[#162B4D] tracking-tight">' +
      t +
      '</h1><div class="flex items-center gap-2">' +
      (act || "") +
      "</div></div>"
    );
  }
  function fsel(k, l, o, v) {
    return (
      '<label class="flex flex-col gap-1 min-w-[150px]"><span class="' +
      LBL +
      '">' +
      l +
      '</span><select data-f="' +
      k +
      '" class="' +
      SEL +
      '">' +
      o
        .map(function (x) {
          return "<option" + (x === v ? " selected" : "") + ">" + E(x) + "</option>";
        })
        .join("") +
      "</select></label>"
    );
  }
  function fsw(k, l, o, v) {
    return (
      '<label class="flex flex-col gap-1 min-w-0"><span class="' +
      LBL +
      '">' +
      l +
      '</span><select data-f="' +
      k +
      '" class="' +
      SEL +
      '">' +
      o
        .map(function (x) {
          return "<option" + (x === v ? " selected" : "") + ">" + E(x) + "</option>";
        })
        .join("") +
      "</select></label>"
    );
  }
  function sbind(sec, fn, sel) {
    sec.addEventListener("click", function (e) {
      var b = e.target.closest("[data-a]");
      if (b && sec.contains(b)) fn(b.getAttribute("data-a"), b, e);
    });
  }

  // ---------- Dữ liệu mẫu dùng chung ----------
  var D = {
    teams: ["Team CS 1", "Team CS 2"],
    brands: [
      { name: "Nike Store VN", platform: "Shopify", domain: "nikestore.vn", team: "Team CS 1", active: true },
      { name: "Coolmate", platform: "Shopee", domain: "coolmate.me", team: "Team CS 1", active: true },
      { name: "Uniqlo VN", platform: "Website", domain: "uniqlo.com.vn", team: "Team CS 1", active: true },
      { name: "Adidas Hub", platform: "Shopify", domain: "adidashub.vn", team: "Team CS 2", active: true },
      { name: "Zara Official", platform: "Shopee", domain: "zara-official.vn", team: "Team CS 2", active: true },
      { name: "Etsy Global", platform: "Etsy", domain: "etsyglobal.com", team: "Team CS 2", active: true },
    ],
    users: [
      { name: "Nguyễn Văn A", email: "nguyenvana@miramedia.vn", role: "Lead / Admin", team: "Team CS 1", active: true },
      { name: "Trần Thị B", email: "tranthib@miramedia.vn", role: "Nhân viên", team: "Team CS 1", active: true },
      { name: "Lê Minh C", email: "leminhc@miramedia.vn", role: "Nhân viên", team: "Team CS 2", active: true },
      { name: "Phạm Thu D", email: "phamthud@miramedia.vn", role: "Nhân viên", team: "Team CS 2", active: true },
      { name: "Hoàng Quốc E", email: "hoangquoce@miramedia.vn", role: "Nhân viên", team: "Team CS 2", active: true },
    ],
    tags: [
      { name: "Đổi trả", color: "amber" },
      { name: "Khẩn cấp", color: "red" },
      { name: "Thanh toán", color: "blue" },
      { name: "VIP", color: "blue" },
    ],
    macros: [],
    off: [
      { id: 1, who: "Trần Thị B", date: iso(addD(1)), part: "Cả ngày", note: "Việc gia đình", by: "Nguyễn Văn A" },
      { id: 2, who: "Lê Minh C", date: iso(addD(3)), part: "Chiều", note: "Khám sức khỏe", by: "Lê Minh C" },
    ],
    conn: [
      {
        brand: "Nike Store VN",
        email: "support@nikestore.vn",
        rtype: "IMAP",
        rhost: "imap.nikestore.vn",
        rst: "Sẵn sàng",
        stype: "Amazon SES",
        sparam: "ap-southeast-1",
        sst: "Sẵn sàng",
        sync: ago(2, 34),
      },
      {
        brand: "Coolmate",
        email: "support@coolmate.me",
        rtype: "Gmail",
        rhost: "",
        rst: "Sẵn sàng",
        stype: "SMTP",
        sparam: "smtp.coolmate.me",
        sst: "Sẵn sàng",
        sync: ago(5, 17),
      },
      {
        brand: "Uniqlo VN",
        email: "cskh@uniqlo.com.vn",
        rtype: "IMAP",
        rhost: "mail.uniqlo.com.vn",
        rst: "Sẵn sàng",
        stype: "Amazon SES",
        sparam: "ap-southeast-1",
        sst: "Sẵn sàng",
        sync: ago(8, 52),
      },
      {
        brand: "Adidas Hub",
        email: "help@adidashub.vn",
        rtype: "Gmail",
        rhost: "",
        rst: "Sẵn sàng",
        stype: "SMTP",
        sparam: "smtp.adidashub.vn",
        sst: "Sẵn sàng",
        sync: ago(3, 9),
      },
      {
        brand: "Zara Official",
        email: "support@zara-official.vn",
        rtype: "IMAP",
        rhost: "imap.zara-official.vn",
        rst: "Sẵn sàng",
        stype: "Amazon SES",
        sparam: "ap-southeast-1",
        sst: "Sẵn sàng",
        sync: ago(12, 41),
      },
    ],
    cfg: {},
  };
  D.conn.forEach(function (c) {
    c.rpass = "secret";
    c.spass = "secret";
  });
  var MNAME = {
    "/doisize": "Hướng dẫn đổi size",
    "/stk": "Xin số tài khoản hoàn tiền",
    "/xinchao": "Chào khách",
    "/refund": "Xác nhận hoàn tiền",
  };
  Object.keys(MACRO).forEach(function (k) {
    D.macros.push({ name: MNAME[k] || k, key: k, scope: "Tất cả brand", text: MACRO[k] });
  });
  var TCOL = {
    red: ["Đỏ", "bg-red-100 text-red-800 font-bold"],
    amber: ["Cam", "bg-amber-50 text-amber-900 border border-amber-200 font-semibold"],
    blue: ["Xanh dương", "bg-blue-100 text-blue-900 font-bold"],
    green: ["Xanh lá", "bg-emerald-100 text-emerald-800 font-bold"],
    violet: ["Tím", "bg-violet-100 text-violet-800 font-bold"],
    slate: ["Xám", "bg-slate-100 text-slate-700 font-bold"],
  };
  function inT(u, t) {
    return !!t && u.team === t;
  }
  function brandOf(n) {
    return (
      D.brands.filter(function (b) {
        return b.name === n;
      })[0] || { name: n, team: "", active: true, platform: "" }
    );
  }
  function userOf(n) {
    return D.users.filter(function (u) {
      return u.name === n;
    })[0];
  }
  function teamOfBrand(n) {
    return brandOf(n).team || "Chưa giao team";
  }
  function bnames() {
    return D.brands.map(function (b) {
      return b.name;
    });
  }
  function unames() {
    return D.users.map(function (u) {
      return u.name;
    });
  }
  function isOff(n) {
    var t = iso(new Date()),
      hr = new Date().getHours();
    return D.off.some(function (o) {
      return (
        o.who === n &&
        o.date === t &&
        (o.part === "Cả ngày" || (o.part === "Sáng" && hr < 12) || (o.part === "Chiều" && hr >= 12))
      );
    });
  }
  function ago(m, sec) {
    return Date.now() - (m * 60 + sec) * 1000;
  }
  function dtf(t) {
    var d = new Date(t),
      p = function (n) {
        return ("0" + n).slice(-2);
      };
    return (
      p(d.getHours()) +
      ":" +
      p(d.getMinutes()) +
      ":" +
      p(d.getSeconds()) +
      "\u00a0" +
      d.getDate() +
      "/" +
      (d.getMonth() + 1) +
      "/" +
      d.getFullYear()
    );
  }
  function syncTags() {
    Object.keys(TAG_CLS).forEach(function (k) {
      delete TAG_CLS[k];
    });
    D.tags.forEach(function (t) {
      TAG_CLS[t.name] = TCOL[t.color][1];
    });
    var s = $("#uc1-tag"),
      v = s.value;
    s.textContent = "";
    ["Chưa gắn"]
      .concat(
        D.tags.map(function (t) {
          return t.name;
        }),
      )
      .forEach(function (n) {
        var o = document.createElement("option");
        o.textContent = n;
        s.appendChild(o);
      });
    if (
      v &&
      $$("option", s).some(function (o) {
        return o.textContent === v;
      })
    )
      s.value = v;
  }
  function syncUsers() {
    var s = $("#uc1-assignee"),
      v = s.value;
    s.textContent = "";
    unames()
      .concat(["AI Auto Bot", "Chưa gán"])
      .forEach(function (n) {
        var o = document.createElement("option");
        o.textContent = n;
        s.appendChild(o);
      });
    s.value = v;
  }
  function syncMacros(brand) {
    Object.keys(MACRO).forEach(function (k) {
      delete MACRO[k];
    });
    D.macros.forEach(function (m) {
      MACRO[m.key] = m.text;
    });
    var s = $("#uc1-tpl");
    $$("option", s).forEach(function (o) {
      if (o.value) o.remove();
    });
    D.macros
      .filter(function (m) {
        return !brand || macroFits(m, brand);
      })
      .forEach(function (m) {
        var o = document.createElement("option");
        o.value = m.key;
        o.textContent = m.key + "  " + m.name;
        s.appendChild(o);
      });
  }
  syncTags();
  syncUsers();
  syncMacros();

  // ---------- Hộp thoại và biểu mẫu ----------
  function closeModal() {
    if (openMod) {
      openMod.ov.remove();
      document.removeEventListener("keydown", openMod.esc, true);
      openMod = null;
    }
  }
  function modal(title, w) {
    closeModal();
    var ov = h("div", "fixed inset-0 z-[65] bg-slate-900/40 flex items-center justify-center p-4");
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", title);
    var box = h(
      "div",
      "bg-white rounded-xl border border-slate-200 w-full " +
        (w || "max-w-md") +
        " max-h-[88vh] flex flex-col shadow-xl",
    );
    var hd = h("div", "px-5 py-3.5 flex items-center justify-between border-b border-slate-200");
    hd.appendChild(h("h2", "text-sm font-bold text-[#162B4D]", title));
    var x = h("button", "w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center text-slate-500");
    x.type = "button";
    x.setAttribute("aria-label", "Đóng hộp thoại");
    x.appendChild(ico("close", "text-[18px]"));
    hd.appendChild(x);
    var body = h("div", "px-5 py-4 overflow-y-auto flex flex-col gap-3"),
      ft = h("div", "px-5 py-3 border-t border-slate-200 flex justify-end gap-2");
    box.appendChild(hd);
    box.appendChild(body);
    box.appendChild(ft);
    ov.appendChild(box);
    vInbox.appendChild(ov);
    var m = {
      ov: ov,
      body: body,
      ft: ft,
      close: closeModal,
      esc: function (e) {
        if (e.key === "Escape") {
          e.stopPropagation();
          closeModal();
        }
      },
    };
    document.addEventListener("keydown", m.esc, true);
    x.addEventListener("click", closeModal);
    ov.addEventListener("mousedown", function (e) {
      if (e.target === ov) closeModal();
    });
    ov.addEventListener("click", function (e) {
      var s = e.target.closest(".sw");
      if (s && ov.contains(s) && !s.hasAttribute("data-a"))
        s.setAttribute("aria-checked", s.getAttribute("aria-checked") !== "true");
    });
    openMod = m;
    return m;
  }
  function inlineHost(o) {
    var host = o.host;
    host.innerHTML = "";
    var box = h("div", CARD + " mt-4 flex flex-col");
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", o.title);
    var hd = h("div", "px-5 py-3.5 border-b border-slate-200");
    hd.appendChild(h("h2", "text-sm font-bold text-[#162B4D]", o.title));
    var body = h("div", "px-5 py-4 grid gap-3", null);
    body.style.gridTemplateColumns = "repeat(2,minmax(0,1fr))";
    var ft = h("div", "px-5 py-3 border-t border-slate-200 flex justify-end gap-2");
    box.appendChild(hd);
    box.appendChild(body);
    box.appendChild(ft);
    host.appendChild(box);
    if (!o.noScroll)
      setTimeout(function () {
        host.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 30);
    return {
      body: body,
      ft: ft,
      close: function () {
        host.innerHTML = "";
      },
    };
  }
  function btn(t, cls, fn) {
    var b = h("button", cls, t);
    b.type = "button";
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  function fld(f) {
    var v = f.v == null ? "" : f.v,
      k = 'data-k="' + f.k + '"',
      inner;
    if (f.t === "select")
      inner =
        "<select " +
        k +
        ' class="' +
        SEL +
        ' w-full">' +
        f.o
          .map(function (o) {
            return "<option" + (o === v ? " selected" : "") + ">" + E(o) + "</option>";
          })
          .join("") +
        "</select>";
    else if (f.t === "textarea")
      inner =
        "<textarea " +
        k +
        ' rows="' +
        (f.rows || 5) +
        '" placeholder="' +
        E(f.ph || "") +
        '" class="' +
        INP.replace("h-9 ", "") +
        ' py-2 leading-5 resize-y">' +
        E(v) +
        "</textarea>";
    else if (f.t === "static")
      return (
        '<div class="flex flex-col gap-1"><span class="' +
        LBL +
        '">' +
        f.l +
        '</span><div class="text-xs font-semibold text-slate-800">' +
        E(v) +
        "</div></div>"
      );
    else if (f.t === "color")
      return (
        '<div class="flex flex-col gap-1"><span class="' +
        LBL +
        '">' +
        f.l +
        '</span><div class="flex flex-wrap gap-2">' +
        Object.keys(TCOL)
          .map(function (c) {
            return (
              '<label class="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"><input type="radio" name="color" ' +
              k +
              ' value="' +
              c +
              '"' +
              (c === v ? " checked" : "") +
              ">" +
              TCOL[c][0] +
              "</label>"
            );
          })
          .join("") +
        "</div></div>"
      );
    else if (f.t === "switch")
      return (
        '<div class="flex items-center justify-between"><span class="' +
        LBL +
        '">' +
        f.l +
        "</span>" +
        sw(v, k, f.l) +
        "</div>"
      );
    else if (f.t === "raw") return f.html;
    else if (f.t === "checks")
      return (
        '<div data-fw class="flex flex-col gap-1 col-span-full"><span class="' +
        LBL +
        '">' +
        f.l +
        '</span><div class="flex flex-wrap gap-x-4 gap-y-1.5">' +
        (f.o.length
          ? f.o
              .map(function (o) {
                return (
                  '<label class="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"><input type="checkbox" ' +
                  k +
                  ' value="' +
                  E(o) +
                  '"' +
                  ((v || []).indexOf(o) > -1 ? " checked" : "") +
                  ">" +
                  E(o) +
                  "</label>"
                );
              })
              .join("")
          : '<span class="text-xs text-slate-500">Chưa có Team</span>') +
        '</div><span data-fe hidden role="alert" class="flex items-center gap-1 text-[11px] font-semibold text-rose-600"></span></div>'
      );
    else
      inner =
        "<input " +
        k +
        ' type="' +
        (f.t || "text") +
        '" value="' +
        E(v) +
        '" placeholder="' +
        E(f.ph || "") +
        '" class="' +
        INP +
        '">';
    return (
      '<label class="flex flex-col gap-1"><span class="' +
      LBL +
      '">' +
      f.l +
      (f.req ? ' <span class="text-rose-600" aria-hidden="true">*</span>' : "") +
      "</span>" +
      inner +
      '<span data-fe hidden role="alert" class="flex items-center gap-1 text-[11px] font-semibold text-rose-600"></span></label>'
    );
  }
  function feClear(el) {
    if (!el || !el.classList) return;
    el.style.borderColor = "";
    el.removeAttribute("aria-invalid");
    var l = el.closest("[data-fw]") || el.closest("label"),
      x = l && $("[data-fe]", l);
    if (x) {
      x.hidden = true;
      x.textContent = "";
    }
  }
  function feSet(root, k, msg) {
    var el = $('[data-k="' + k + '"]', root);
    if (!el) return false;
    var l = el.closest("[data-fw]") || el.closest("label"),
      x = l && $("[data-fe]", l);
    if (!x) return false;
    if (el.type !== "checkbox" && el.type !== "radio") el.style.borderColor = "#fb7185";
    el.setAttribute("aria-invalid", "true");
    x.innerHTML = '<span class="material-symbols-outlined text-[14px]" aria-hidden="true">error</span><span></span>';
    x.lastChild.textContent = msg;
    x.hidden = false;
    return true;
  }
  function vals(body) {
    var o = {};
    $$("[data-k]", body).forEach(function (e) {
      var k = e.getAttribute("data-k");
      if (e.type === "checkbox") {
        o[k] = o[k] || [];
        if (e.checked) o[k].push(e.value);
      } else if (e.type === "radio") {
        if (e.checked) o[k] = e.value;
      } else if (e.getAttribute("role") === "switch") o[k] = e.getAttribute("aria-checked") === "true";
      else o[k] = e.value;
    });
    return o;
  }
  function form(o) {
    var m = o.host ? inlineHost(o) : modal(o.title, o.w);
    m.body.innerHTML =
      o.fields.map(fld).join("") +
      '<p data-err hidden class="text-xs font-semibold text-rose-700"></p><div data-done hidden class="rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold px-3 py-2"></div>';
    var err = $("[data-err]", m.body),
      done = $("[data-done]", m.body),
      cancel = btn("Hủy", BG, o.onCancel || m.close),
      ok = btn(o.submit, BP);
    m.ft.appendChild(cancel);
    m.ft.appendChild(ok);
    m.body.addEventListener("input", function (e) {
      err.hidden = true;
      feClear(e.target);
    });
    m.body.addEventListener("change", function (e) {
      err.hidden = true;
      feClear(e.target);
    });
    ok.addEventListener("click", function () {
      var v = vals(m.body),
        n = 0,
        first = null,
        flag = function (k, msg) {
          if (!k || !feSet(m.body, k, msg)) {
            err.textContent = msg;
            err.hidden = false;
            n++;
            return;
          }
          if (!first) first = $('[data-k="' + k + '"]', m.body);
          n++;
        };
      $$("[data-k]", m.body).forEach(feClear);
      err.hidden = true;
      var seen = {};
      o.fields.forEach(function (f) {
        if (f.req && f.k && !String(v[f.k] == null ? "" : v[f.k]).trim()) {
          seen[f.k] = 1;
          flag(f.k, "Vui lòng nhập " + f.l.toLowerCase());
        }
      });
      var c = o.check && o.check(v);
      if (typeof c === "string") flag(null, c);
      else if (c)
        Object.keys(c).forEach(function (k) {
          if (!seen[k]) flag(k, c[k]);
        });
      if (n) {
        if (first && first.focus) first.focus();
        return;
      }
      err.hidden = true;
      var r = o.onSubmit(v, m);
      if (o.persist) return;
      if (r && r.done) {
        done.textContent = r.done;
        done.hidden = false;
        ok.remove();
        cancel.textContent = "Đóng";
      } else m.close();
    });
    var first = $("input:not([type=radio]),textarea,select", m.body);
    if (first && !first.disabled && !o.noScroll) first.focus();
    if (o.after) o.after(m);
    return m;
  }
  function mk(route, c2, c4, fn) {
    var s = h("section", "pb-20");
    s.id = "scr-" + route.replace(".", "_");
    s.hidden = true;
    scrInner.appendChild(s);
    SCR[route] = { sec: s, c2: c2, c4: c4, fn: fn };
  }
  function showScr(r) {
    Object.keys(SCR).forEach(function (k) {
      SCR[k].sec.hidden = true;
    });
    var o = SCR[r],
      n = h("section", "pb-20");
    n.id = "scr-" + r.replace(".", "_");
    o.sec.replaceWith(n);
    o.sec = n;
    o.fn(n);
  }
  function has(hay, q) {
    q = norm(q).trim();
    return !q || norm(hay).indexOf(q) > -1;
  }
  function gotoTicket(id) {
    var tr = rowFor(id);
    if (tr) openTicket(tr);
    else toast("Ticket " + id + " không còn trong Hộp thư");
  }

  // ---------- UC_5 Kết nối email ----------
  function stB(s) {
    return pill(
      s,
      s === "Sẵn sàng"
        ? "bg-emerald-100 text-emerald-800"
        : s === "Lỗi"
          ? "bg-rose-100 text-rose-800"
          : "bg-slate-200 text-slate-600",
    );
  }
  function chkRecv(c) {
    return (c.rtype === "IMAP" ? /\./.test(c.rhost) : true) && c.rpass !== "" ? "Sẵn sàng" : "Lỗi";
  }
  function chkSend(c) {
    return (c.stype === "SMTP" ? /\./.test(c.sparam) : !!c.sparam) && c.spass !== "" ? "Sẵn sàng" : "Lỗi";
  }
  function connForm(c, mode) {
    var add = mode === "add",
      send = mode === "send",
      free = bnames().filter(function (n) {
        return !D.conn.some(function (x) {
          return x.brand === n;
        });
      }),
      f = [];
    f.push(add ? { k: "brand", l: "Brand", t: "select", o: free } : { l: "Brand", t: "static", v: c.brand });
    if (!send) {
      f.push(
        { k: "email", l: "Tài khoản email", v: c.email, ph: "support@brand.com", req: 1 },
        { k: "rtype", l: "Kênh nhận", t: "select", o: ["IMAP", "Gmail"], v: c.rtype },
        { k: "rhost", l: "Máy chủ nhận (IMAP)", v: c.rhost, ph: "imap.brand.com" },
        { k: "rpass", l: "Mật khẩu / mật khẩu ứng dụng", t: "password", v: c.rpass == null ? "" : c.rpass, req: 1 },
      );
    }
    if (add || send) {
      f.push(
        { k: "stype", l: "Kênh gửi", t: "select", o: ["Amazon SES", "SMTP"], v: c.stype },
        {
          k: "sparam",
          l: "Thông số gửi (SES region / SMTP host)",
          v: c.sparam,
          ph: "ap-southeast-1 hoặc smtp.brand.com",
          req: 1,
        },
        { k: "spass", l: "Khóa / mật khẩu gửi", t: "password", v: c.spass == null ? "" : c.spass, req: 1 },
      );
    }
    return f;
  }
  function conn5(sec) {
    var st = { msg: "" };
    var CHK = function (v) {
      var e = {};
      if (v.rtype === "IMAP" && !v.rhost.trim()) e.rhost = "Vui lòng nhập máy chủ nhận (IMAP)";
      if (v.email.trim() && !/^\S+@\S+\.\S+$/.test(v.email.trim()))
        e.email = "Tài khoản email chưa hợp lệ, ví dụ support@brand.com";
      return Object.keys(e).length ? e : null;
    };
    function drawForm(scroll) {
      var H = $("[data-form]", sec),
        free = bnames().filter(function (n) {
          return !D.conn.some(function (x) {
            return x.brand === n;
          });
        }),
        m;
      if (!free.length) {
        H.innerHTML =
          '<div class="' +
          CARD +
          ' mt-4 px-5 py-4"><h2 class="text-sm font-bold text-[#162B4D]">Thêm kết nối email</h2><p class="text-xs text-slate-500 mt-1">Mọi Brand đã có kết nối email (mỗi Brand chỉ có một kết nối). Chọn "Sửa" ở một dòng để thay đổi.</p>' +
          (st.msg
            ? '<div data-done class="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold px-3 py-2">' +
              E(st.msg) +
              "</div>"
            : "") +
          "</div>";
        m = null;
      } else
        m = form({
          host: H,
          persist: 1,
          noScroll: !scroll,
          onCancel: function () {
            st.msg = "";
            drawForm(false);
          },
          title: "Thêm kết nối email",
          submit: "Lưu và kiểm tra kết nối",
          fields: connForm({ rtype: "IMAP", stype: "Amazon SES" }, "add"),
          check: CHK,
          onSubmit: function (v) {
            var n = {
              brand: v.brand,
              email: v.email.trim(),
              rtype: v.rtype,
              rhost: v.rhost.trim(),
              rpass: v.rpass,
              stype: v.stype,
              sparam: v.sparam.trim(),
              spass: v.spass,
              sync: Date.now(),
            };
            n.rst = chkRecv(n);
            n.sst = chkSend(n);
            D.conn.push(n);
            st = { msg: 'Đã thêm kết nối "' + n.brand + '". Nhận: ' + n.rst + " · Gửi: " + n.sst };
            draw();
          },
        });
      if (m && st.msg) {
        var dn = $("[data-done]", H);
        dn.textContent = st.msg;
        dn.hidden = false;
      }
      if (m) {
        H.addEventListener("input", function once() {
          var dn2 = $("[data-done]", H);
          if (dn2) dn2.hidden = true;
          st.msg = "";
          H.removeEventListener("input", once);
        });
      }
    }
    function draw() {
      sec.innerHTML =
        head("Kết nối email") +
        tbl(
          [
            { h: "Brand / Team" },
            { h: "Nhận (IMAP / Gmail)" },
            { h: "Gửi (Amazon SES / SMTP)" },
            { h: "Đồng bộ cuối" },
            { h: "Thao tác" },
          ],
          D.conn.map(function (c, i) {
            var b = brandOf(c.brand),
              off = !b.active;
            return (
              '<tr class="' +
              (off ? "bg-slate-50 text-slate-400" : "") +
              '"><td class="px-4 py-3"><div class="font-semibold ' +
              (off ? "" : "text-slate-900") +
              '">' +
              E(c.brand) +
              '</div><div class="text-[11px] text-slate-500">' +
              E(teamOfBrand(c.brand)) +
              " · " +
              E(c.email) +
              "</div></td>" +
              '<td class="px-4 py-3"><div class="flex items-center gap-2"><span class="font-semibold">' +
              c.rtype +
              "</span>" +
              (off ? stB("Ngừng") : stB(c.rst)) +
              "</div></td>" +
              '<td class="px-4 py-3"><div class="flex items-center gap-2"><button type="button" data-a="send" data-i="' +
              i +
              '" class="' +
              BL +
              '" aria-label="Cấu hình kênh gửi ' +
              E(c.brand) +
              '">' +
              c.stype +
              "</button>" +
              (off ? stB("Ngừng") : stB(c.sst)) +
              "</div></td>" +
              '<td class="px-4 py-3 text-slate-600 whitespace-nowrap tabular-nums">' +
              dtf(c.sync) +
              "</td>" +
              '<td class="px-4 py-3"><div class="flex items-center gap-4"><button type="button" data-a="edit" data-i="' +
              i +
              '" class="' +
              BL +
              '" aria-label="Sửa kết nối ' +
              E(c.brand) +
              '">Sửa</button>' +
              sw(b.active, 'data-a="tog" data-i="' + i + '"', "Active / Deactivate " + c.brand) +
              "</div></td></tr>"
            );
          }),
          "Chưa có kết nối email",
        ) +
        "<div data-form></div>";
      drawForm(false);
    }
    sbind(sec, function (a, b) {
      var i = +b.getAttribute("data-i"),
        c = D.conn[i];
      if (a === "edit")
        form({
          w: "max-w-lg",
          title: "Sửa kết nối email · " + c.brand,
          submit: "Lưu thay đổi",
          fields: connForm(c, "edit"),
          check: CHK,
          onSubmit: function (v) {
            c.email = v.email.trim();
            c.rtype = v.rtype;
            c.rhost = v.rhost.trim();
            c.rpass = v.rpass;
            c.rst = chkRecv(c);
            c.sync = Date.now();
            st.msg = "";
            draw();
            toast('Đã lưu "' + c.brand + '". Nhận: ' + c.rst);
          },
        });
      else if (a === "send")
        form({
          w: "max-w-lg",
          title: "Sửa cấu hình chiều gửi · " + c.brand,
          submit: "Lưu và kiểm tra gửi",
          fields: connForm(c, "send"),
          onSubmit: function (v) {
            c.stype = v.stype;
            c.sparam = v.sparam.trim();
            c.spass = v.spass;
            c.sst = chkSend(c);
            st.msg = "";
            draw();
            toast('Đã lưu chiều gửi "' + c.brand + '". Gửi: ' + c.sst);
          },
        });
      else if (a === "tog") {
        var br = brandOf(c.brand);
        br.active = !br.active;
        draw();
        toast(br.active ? "Đã bật lại " + br.name : "Đã ngừng nhận và gửi của " + br.name + " (giữ cấu hình)");
      }
    });
    SCR.UC_5.draw = draw;
    draw();
  }

  // ---------- UC_7 Người dùng & Teams ----------
  function users7(sec) {
    var q = "",
      OM = -1;
    document.addEventListener("click", function (e) {
      if (OM > -1 && sec.isConnected && !e.target.closest("[data-menu]")) {
        OM = -1;
        draw();
      }
    });
    function members(t) {
      var sel = {};
      D.users.forEach(function (u) {
        if (inT(u, t)) sel[u.name] = 1;
      });
      var m = modal("Thành viên · " + t, "max-w-md");
      m.body.innerHTML =
        '<input data-q type="search" placeholder="Tìm tên hoặc email" class="' +
        INP +
        '" aria-label="Tìm thành viên"><div data-l class="flex flex-col divide-y divide-slate-100 max-h-72 overflow-y-auto"></div>';
      function dl() {
        var qv = $("[data-q]", m.body).value;
        $("[data-l]", m.body).innerHTML =
          D.users
            .filter(function (u) {
              return has(u.name + " " + u.email, qv);
            })
            .map(function (u) {
              return (
                '<label class="flex items-center gap-3 py-2 text-xs cursor-pointer"><input type="checkbox" data-u="' +
                E(u.name) +
                '"' +
                (sel[u.name] ? " checked" : "") +
                '><span class="font-semibold text-slate-900 whitespace-nowrap">' +
                E(u.name) +
                "</span>" +
                (u.team ? '<span class="text-slate-700 whitespace-nowrap" data-in>(' + E(u.team) + ")</span>" : "") +
                '<span class="text-slate-500 truncate">' +
                E(u.email) +
                "</span></label>"
              );
            })
            .join("") || '<p class="py-4 text-xs text-slate-500">Không tìm thấy tài khoản</p>';
      }
      $("[data-q]", m.body).addEventListener("input", dl);
      m.body.addEventListener("change", function (e) {
        var c = e.target.closest("[data-u]");
        if (c) {
          if (c.checked) sel[c.getAttribute("data-u")] = 1;
          else delete sel[c.getAttribute("data-u")];
        }
      });
      dl();
      m.ft.appendChild(btn("Hủy", BG, closeModal));
      m.ft.appendChild(
        btn("Lưu thành viên", BP, function () {
          D.users.forEach(function (u) {
            if (sel[u.name]) u.team = t;
            else if (u.team === t) u.team = "";
          });
          closeModal();
          draw();
          toast("Đã cập nhật thành viên " + t);
        }),
      );
    }
    function giao(t) {
      var m = modal("Giao Brand · " + t);
      m.body.innerHTML =
        '<div class="flex flex-col divide-y divide-slate-100">' +
        D.brands
          .map(function (b) {
            return (
              '<label class="flex items-center gap-3 py-2 text-xs cursor-pointer"><input type="checkbox" data-b="' +
              E(b.name) +
              '"' +
              (b.team === t ? " checked" : "") +
              '><span class="font-semibold text-slate-900">' +
              E(b.name) +
              '</span><span class="text-slate-700" data-in>' +
              (b.team ? "(" + E(b.team) + ")" : "") +
              "</span></label>"
            );
          })
          .join("") +
        "</div>";
      m.body.addEventListener("change", function (e) {
        var c = e.target.closest("[data-b]");
        if (!c) return;
        var b = brandOf(c.getAttribute("data-b"));
        b.team = c.checked ? t : "";
        var si = $("[data-in]", c.parentNode);
        if (si) si.textContent = b.team ? "(" + b.team + ")" : "";
        draw();
        toast("Đã cập nhật Brand được giao cho " + t);
      });
      m.ft.appendChild(btn("Đóng", BG, closeModal));
    }
    function uform(u) {
      var add = !u;
      form({
        title: add ? "Thêm người dùng" : "Sửa người dùng",
        submit: add ? "Tạo người dùng" : "Lưu",
        fields: (add
          ? [
              { k: "name", l: "Họ tên", req: 1 },
              { k: "email", l: "Email", t: "email", req: 1 },
              { k: "pw", l: "Mật khẩu", t: "password", req: 1, ph: "Tối thiểu 4 ký tự" },
            ]
          : [
              { l: "Họ tên", t: "static", v: u.name },
              { l: "Email", t: "static", v: u.email },
            ]
        ).concat([
          { k: "role", l: "Vai trò", t: "select", o: ["Nhân viên", "Lead / Admin"], v: add ? "Nhân viên" : u.role },
          {
            k: "team",
            l: "Team (mỗi người chỉ thuộc 1 Team)",
            t: "select",
            o: ["(Chưa có team)"].concat(D.teams),
            v: add ? "(Chưa có team)" : u.team || "(Chưa có team)",
          },
        ]),
        check: function (v) {
          var e = {};
          if (add) {
            if (v.email.trim() && !/^\S+@\S+\.\S+$/.test(v.email.trim()))
              e.email = "Email chưa hợp lệ, ví dụ ten@congty.vn";
            else if (
              D.users.some(function (x) {
                return x.email.toLowerCase() === v.email.trim().toLowerCase();
              })
            )
              e.email = "Email đã tồn tại";
            if (v.pw && v.pw.length < 4) e.pw = "Mật khẩu tối thiểu 4 ký tự";
          }
          return Object.keys(e).length ? e : null;
        },
        onSubmit: function (v) {
          var tm = v.team === "(Chưa có team)" ? "" : v.team;
          if (add) {
            D.users.push({
              name: v.name.trim(),
              email: v.email.trim(),
              pw: v.pw,
              role: v.role,
              team: tm,
              active: true,
            });
            syncUsers();
            toast("Đã tạo tài khoản " + v.name.trim());
          } else {
            u.role = v.role;
            u.team = tm;
            toast("Đã cập nhật tài khoản " + u.name);
          }
          draw();
        },
      });
    }
    function placeMenu() {
      if (OM < 0 || !sec.isConnected) return;
      var bt = $('[data-a=menu][data-i="' + OM + '"]', sec),
        pp = bt && $("[data-pop]", bt.parentNode);
      if (!pp) return;
      var r = bt.getBoundingClientRect();
      if (r.bottom < 60 || r.top > innerHeight - 4) {
        OM = -1;
        draw();
        return;
      }
      var ph = pp.offsetHeight || 130,
        up = r.bottom + 4 + ph > innerHeight - 8 && r.top - 4 - ph > 8;
      pp.style.top = (up ? r.top - 4 - ph : r.bottom + 4) + "px";
      pp.style.left = Math.max(8, Math.min(innerWidth - 152, r.right - 144)) + "px";
    }
    document.addEventListener(
      "scroll",
      function () {
        if (OM > -1) placeMenu();
      },
      true,
    );
    window.addEventListener("resize", placeMenu);
    function draw() {
      var tr = D.teams.map(function (t, i) {
        var ms = D.users.filter(function (u) {
            return inT(u, t);
          }),
          bs = D.brands
            .filter(function (b) {
              return b.team === t;
            })
            .map(function (b) {
              return b.name;
            });
        var mi = function (a, l, cls) {
          return (
            '<button type="button" role="menuitem" data-a="' +
            a +
            '" data-i="' +
            i +
            '" aria-label="' +
            l +
            " " +
            E(t) +
            '" class="w-full text-left px-3 py-1.5 text-xs font-medium hover:bg-slate-50 ' +
            (cls || "text-slate-700") +
            '">' +
            l +
            "</button>"
          );
        };
        return (
          '<tr><td class="px-4 py-3 align-top whitespace-nowrap"><span class="font-semibold text-slate-900">' +
          E(t) +
          '</span><span class="ml-2 text-[11px] text-slate-500">' +
          ms.length +
          " thành viên · " +
          bs.length +
          " brand</span></td>" +
          '<td class="px-4 py-3 align-top"><ul class="flex flex-col gap-1" data-mem>' +
          (ms.length
            ? ms
                .map(function (u) {
                  return (
                    '<li class="' +
                    (u.active ? "text-slate-800" : "text-slate-400 line-through") +
                    '">' +
                    E(u.name) +
                    "</li>"
                  );
                })
                .join("")
            : '<li class="text-slate-500">Chưa có thành viên</li>') +
          "</ul></td>" +
          '<td class="px-4 py-3 align-top"><ul class="flex flex-col gap-1" data-bnd>' +
          (bs.length
            ? bs
                .map(function (n) {
                  return '<li class="text-slate-800">' + E(n) + "</li>";
                })
                .join("")
            : '<li class="text-slate-500">Chưa giao Brand</li>') +
          "</ul></td>" +
          '<td class="px-4 py-3 align-top"><div class="relative inline-block" data-menu><button type="button" data-a="menu" data-i="' +
          i +
          '" aria-haspopup="menu" aria-expanded="' +
          (OM === i) +
          '" aria-label="Thao tác ' +
          E(t) +
          '" class="' +
          BG +
          ' !px-2.5 gap-1 inline-flex items-center">Thao tác<span class="material-symbols-outlined text-[16px]" aria-hidden="true">expand_more</span></button>' +
          '<div role="menu" ' +
          (OM === i ? "" : "hidden ") +
          'class="fixed z-40 w-36 py-1 rounded-lg border border-slate-200 bg-white shadow-lg" data-pop>' +
          mi("mem", "Thành viên") +
          mi("brand", "Giao Brand") +
          mi("ren", "Đổi tên") +
          mi("del", "Xoá", "text-rose-700") +
          "</div></div></td></tr>"
        );
      });
      var ur = D.users
        .map(function (u, i) {
          return [u, i];
        })
        .filter(function (p) {
          return has(p[0].name + " " + p[0].email, q);
        })
        .map(function (p) {
          var u = p[0];
          return (
            '<tr class="' +
            (u.active ? "" : "text-slate-400") +
            '"><td class="px-4 py-3"><div class="font-semibold ' +
            (u.active ? "text-slate-900" : "") +
            '">' +
            E(u.name) +
            '</div><div class="text-[11px] text-slate-500">' +
            E(u.email) +
            '</div></td><td class="px-4 py-3">' +
            E(u.role) +
            '</td><td class="px-4 py-3">' +
            E(u.team || "—") +
            '</td><td class="px-4 py-3"><div class="flex items-center gap-2">' +
            sw(u.active, 'data-a="utog" data-i="' + p[1] + '"', "Trạng thái " + u.name) +
            '<span class="text-[11px] font-semibold">' +
            (u.active ? "Hoạt động" : "Đã tắt") +
            '</span></div></td><td class="px-4 py-3"><button type="button" data-a="uedit" data-i="' +
            p[1] +
            '" class="' +
            BL +
            '" aria-label="Sửa ' +
            E(u.name) +
            '">Sửa</button></td></tr>'
          );
        });
      var act = D.users.filter(function (u) {
          return u.active;
        }).length,
        ad = D.users.filter(function (u) {
          return u.role === "Lead / Admin";
        }).length;
      $("[data-stat]", sec).innerHTML =
        '<div class="rounded-xl border border-slate-200 bg-white px-4 py-2 leading-tight"><div class="text-sm font-bold text-[#162B4D]"><span data-total>' +
        D.users.length +
        '</span> người dùng</div><div class="text-[11px] text-slate-500">' +
        act +
        " đang hoạt động · " +
        (D.users.length - act) +
        " đã tắt · " +
        ad +
        " Lead / Admin</div></div>";
      placeMenu();
      $("[data-teams]", sec).innerHTML = tbl(
        [{ h: "Team" }, { h: "Thành viên" }, { h: "Brand được giao" }, { h: "Thao tác" }],
        tr,
        "Chưa có Team",
      );
      $("[data-users]", sec).innerHTML = tbl(
        [{ h: "Người dùng" }, { h: "Vai trò" }, { h: "Team" }, { h: "Trạng thái" }, { h: "Thao tác" }],
        ur,
        "Không tìm thấy người dùng",
      );
    }
    SCR.UC_7.draw = draw;
    sec.innerHTML =
      head("Người dùng &amp; Teams", "<div data-stat></div>") +
      '<div class="flex flex-col gap-6"><div><div class="flex items-center justify-between mb-2"><h2 class="' +
      LBL +
      '">Teams</h2><button type="button" data-a="addteam" class="' +
      BP +
      '">' +
      plus("Thêm Team") +
      "</button></div><div data-teams></div></div>" +
      '<div><div class="flex items-center justify-between gap-4 mb-2"><h2 class="' +
      LBL +
      ' shrink-0">Người dùng</h2><div class="flex items-center gap-2 flex-1 min-w-0"><input data-q type="search" placeholder="Tìm theo tên hoặc email" aria-label="Tìm người dùng" class="' +
      INP +
      ' flex-1 min-w-0"><button type="button" data-a="adduser" class="' +
      BP +
      '">' +
      plus("Thêm người dùng") +
      "</button></div></div><div data-users></div></div></div>";
    $("[data-q]", sec).addEventListener("input", function () {
      q = this.value;
      draw();
    });
    sbind(sec, function (a, b) {
      var i = +b.getAttribute("data-i"),
        t = D.teams[i];
      if (a === "menu") {
        OM = OM === i ? -1 : i;
        draw();
        return;
      }
      if (OM > -1) {
        OM = -1;
        draw();
      }
      if (a === "addteam")
        form({
          title: "Thêm Team",
          submit: "Tạo Team",
          fields: [{ k: "name", l: "Tên Team", req: 1 }],
          check: function (v) {
            if (D.teams.indexOf(v.name.trim()) > -1) return { name: "Tên Team đã tồn tại" };
          },
          onSubmit: function (v) {
            D.teams.push(v.name.trim());
            draw();
            toast("Đã tạo " + v.name.trim());
          },
        });
      else if (a === "mem") members(t);
      else if (a === "brand") giao(t);
      else if (a === "ren")
        form({
          title: "Đổi tên Team",
          submit: "Lưu",
          fields: [{ k: "name", l: "Tên mới", v: t, req: 1 }],
          check: function (v) {
            if (v.name.trim() !== t && D.teams.indexOf(v.name.trim()) > -1) return { name: "Tên Team đã tồn tại" };
          },
          onSubmit: function (v) {
            var n = v.name.trim();
            D.users.forEach(function (u) {
              if (u.team === t) u.team = n;
            });
            D.brands.forEach(function (x) {
              if (x.team === t) x.team = n;
            });
            D.teams[i] = n;
            draw();
            toast("Đã đổi tên thành " + n);
          },
        });
      else if (a === "del") {
        D.users.forEach(function (u) {
          if (u.team === t) u.team = "";
        });
        D.brands.forEach(function (x) {
          if (x.team === t) x.team = "";
        });
        D.teams.splice(i, 1);
        draw();
        toast("Đã xoá " + t);
      } else if (a === "adduser") uform(null);
      else if (a === "uedit") uform(D.users[i]);
      else if (a === "utog") {
        var u = D.users[i];
        u.active = !u.active;
        draw();
        toast(u.active ? "Đã bật lại tài khoản " + u.name : "Đã tắt tài khoản " + u.name);
      }
    });
    draw();
  }

  // ---------- 9.1 Tag ----------
  function tag91(sec) {
    var q = "";
    function draw() {
      $("[data-list]", sec).innerHTML = tbl(
        [{ h: "Tên tag" }, { h: "Màu" }, { h: "Thao tác" }],
        D.tags
          .map(function (t, i) {
            return [t, i];
          })
          .filter(function (p) {
            return has(p[0].name, q);
          })
          .map(function (p) {
            var t = p[0];
            return (
              '<tr><td class="px-4 py-3"><span class="px-1.5 py-0.5 rounded text-[11px] ' +
              TCOL[t.color][1] +
              '">' +
              E(t.name) +
              '</span></td><td class="px-4 py-3 text-slate-700">' +
              TCOL[t.color][0] +
              '</td><td class="px-4 py-3"><div class="flex items-center gap-4"><button type="button" data-a="edit" data-i="' +
              p[1] +
              '" class="' +
              BL +
              '" aria-label="Sửa tag ' +
              E(t.name) +
              '">Sửa</button><button type="button" data-a="del" data-i="' +
              p[1] +
              '" class="' +
              BD +
              '" aria-label="Xoá tag ' +
              E(t.name) +
              '">Xoá</button></div></td></tr>'
            );
          }),
        "Không tìm thấy tag",
      );
    }
    function tf(t) {
      var add = !t;
      form({
        title: add ? "Thêm tag" : "Sửa tag",
        submit: add ? "Tạo tag" : "Lưu",
        fields: [
          { k: "name", l: "Tên tag", v: add ? "" : t.name, req: 1 },
          { k: "color", l: "Màu", t: "color", v: add ? "blue" : t.color },
          {
            l: "Xem trước tag",
            t: "raw",
            html:
              '<div class="flex flex-col gap-1"><span class="' +
              LBL +
              '">Xem trước tag</span><div><span data-prev class="px-1.5 py-0.5 rounded text-[11px]"></span></div></div>',
          },
        ],
        check: function (v) {
          if (
            D.tags.some(function (x) {
              return x !== t && x.name.toLowerCase() === v.name.trim().toLowerCase();
            })
          )
            return { name: "Tên tag đã tồn tại" };
        },
        after: function (m) {
          function pv() {
            var v = vals(m.body),
              p = $("[data-prev]", m.body);
            p.className = "px-1.5 py-0.5 rounded text-[11px] " + TCOL[v.color][1];
            p.textContent = v.name.trim() || "Tên tag";
          }
          m.body.addEventListener("input", pv);
          m.body.addEventListener("change", pv);
          pv();
        },
        onSubmit: function (v) {
          if (add) D.tags.push({ name: v.name.trim(), color: v.color });
          else {
            t.name = v.name.trim();
            t.color = v.color;
          }
          syncTags();
          draw();
          toast(add ? "Đã tạo tag " + v.name.trim() : "Đã cập nhật tag");
        },
      });
    }
    sec.innerHTML =
      head("Tag") +
      '<div class="flex items-center justify-between gap-3 mb-3"><input data-q type="search" placeholder="Tìm theo tên tag" aria-label="Tìm tag" class="' +
      INP +
      ' max-w-xs"><button type="button" data-a="add" class="' +
      BP +
      '">' +
      plus("Thêm tag") +
      "</button></div><div data-list></div>";
    $("[data-q]", sec).addEventListener("input", function () {
      q = this.value;
      draw();
    });
    sbind(sec, function (a, b) {
      var i = +b.getAttribute("data-i");
      if (a === "add") tf(null);
      else if (a === "edit") tf(D.tags[i]);
      else if (a === "del") {
        var n = D.tags[i].name;
        D.tags.splice(i, 1);
        syncTags();
        draw();
        toast("Đã xoá tag " + n);
      }
    });
    draw();
  }

  // ---------- 9.2 Brand & Platform ----------
  function brand92(sec) {
    var PL = ["Shopify", "Shopee", "Etsy", "Amazon", "TikTok Shop", "Website"];
    function draw() {
      $("[data-list]", sec).innerHTML = tbl(
        [{ h: "Shop / Brand" }, { h: "Team sở hữu" }, { h: "Platform" }, { h: "Trạng thái" }, { h: "Thao tác" }],
        D.brands.map(function (b, i) {
          return (
            '<tr class="' +
            (b.active ? "" : "bg-slate-50 text-slate-400") +
            '"><td class="px-4 py-3"><div class="font-semibold ' +
            (b.active ? "text-slate-900" : "") +
            '">' +
            E(b.name) +
            '</div><div class="text-[11px] text-slate-500">' +
            E(b.domain) +
            '</div></td><td class="px-4 py-3">' +
            E(b.team || "Chưa giao team") +
            '</td><td class="px-4 py-3">' +
            E(b.platform) +
            '</td><td class="px-4 py-3"><div class="flex items-center gap-2">' +
            sw(b.active, 'data-a="tog" data-i="' + i + '"', "Trạng thái " + b.name) +
            '<span class="text-[11px] font-semibold">' +
            (b.active ? "Active" : "Deactivate") +
            '</span></div></td><td class="px-4 py-3"><div class="flex items-center gap-4"><button type="button" data-a="edit" data-i="' +
            i +
            '" class="' +
            BL +
            '" aria-label="Sửa ' +
            E(b.name) +
            '">Sửa</button><button type="button" data-a="move" data-i="' +
            i +
            '" class="' +
            BL +
            '" aria-label="Chuyển team ' +
            E(b.name) +
            '">Chuyển team</button></div></td></tr>'
          );
        }),
        "Chưa có Brand",
      );
    }
    function bf(b) {
      var add = !b,
        tm = ["(Chưa giao team)"].concat(D.teams);
      form({
        title: add ? "Thêm Brand" : "Sửa Brand",
        submit: add ? "Tạo Brand" : "Lưu",
        w: "max-w-lg",
        fields: [
          { k: "name", l: "Tên shop / Brand", v: add ? "" : b.name, req: 1 },
          { k: "platform", l: "Platform", t: "select", o: PL, v: add ? PL[0] : b.platform },
          { k: "domain", l: "Domain", v: add ? "" : b.domain, ph: "brand.com", req: 1 },
          { k: "sig", l: "Chữ ký email", t: "textarea", rows: 3, v: add ? "" : b.sig, ph: "Brand Support Team" },
        ].concat(add ? [{ k: "team", l: "Team sở hữu", t: "select", o: tm, v: tm[0] }] : []),
        check: function (v) {
          if (
            D.brands.some(function (x) {
              return x !== b && x.name.toLowerCase() === v.name.trim().toLowerCase();
            })
          )
            return { name: "Tên Brand đã tồn tại" };
        },
        onSubmit: function (v) {
          if (add) {
            D.brands.push({
              name: v.name.trim(),
              platform: v.platform,
              domain: v.domain.trim(),
              sig: v.sig.trim() || v.name.trim() + " Support Team",
              team: v.team === tm[0] ? "" : v.team,
              active: true,
            });
            toast("Đã tạo Brand " + v.name.trim());
          } else {
            b.name = v.name.trim();
            b.platform = v.platform;
            b.domain = v.domain.trim();
            b.sig = v.sig.trim();
            toast("Đã cập nhật Brand");
          }
          draw();
        },
      });
    }
    sec.innerHTML =
      head(
        "Brand &amp; Platform",
        '<button type="button" data-a="add" class="' + BP + '">' + plus("Thêm Brand") + "</button>",
      ) + "<div data-list></div>";
    sbind(sec, function (a, b) {
      var i = +b.getAttribute("data-i"),
        br = D.brands[i];
      if (a === "add") bf(null);
      else if (a === "edit") bf(br);
      else if (a === "move")
        form({
          title: "Chuyển team",
          submit: "Chuyển team",
          fields: [
            { l: "Brand", t: "static", v: br.name },
            { l: "Team hiện tại", t: "static", v: br.team || "Chưa giao team" },
            {
              k: "team",
              l: "Team mới",
              t: "select",
              o: D.teams.filter(function (t) {
                return t !== br.team;
              }).length
                ? D.teams.filter(function (t) {
                    return t !== br.team;
                  })
                : D.teams,
            },
          ],
          onSubmit: function (v) {
            br.team = v.team;
            draw();
            toast("Đã chuyển " + br.name + " sang " + v.team);
          },
        });
      else if (a === "tog") {
        br.active = !br.active;
        draw();
        toast(br.active ? "Đã bật lại " + br.name : "Đã ngừng nhận và gửi của " + br.name + " (giữ cấu hình)");
      }
    });
    SCR["9.2"].draw = draw;
    draw();
  }

  // ---------- 9.3 Lịch nghỉ ----------
  function off93(sec) {
    function draw() {
      var t = iso(new Date());
      var list = D.off
        .filter(function (o) {
          return o.date >= t;
        })
        .sort(function (a, b) {
          return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
        });
      $("[data-list]", sec).innerHTML = tbl(
        [{ h: "Ngày" }, { h: "Người nghỉ" }, { h: "Buổi" }, { h: "Ghi chú" }, { h: "Người ghi" }, { h: "Thao tác" }],
        list.map(function (o) {
          return (
            '<tr><td class="px-4 py-3 font-semibold text-slate-900">' +
            fmtD(o.date) +
            '</td><td class="px-4 py-3">' +
            E(o.who) +
            '</td><td class="px-4 py-3">' +
            o.part +
            '</td><td class="px-4 py-3 text-slate-600">' +
            E(o.note || "—") +
            '</td><td class="px-4 py-3 text-slate-600">' +
            E(o.by) +
            '</td><td class="px-4 py-3"><button type="button" data-a="del" data-i="' +
            o.id +
            '" class="' +
            BD +
            '" aria-label="Huỷ ngày nghỉ ' +
            E(o.who) +
            " " +
            fmtD(o.date) +
            '">Huỷ</button></td></tr>'
          );
        }),
        "Chưa có ngày nghỉ sắp tới",
      );
    }
    sec.innerHTML =
      head("Lịch nghỉ") +
      '<div class="flex flex-col gap-4"><div class="' +
      CARD +
      ' p-4 flex flex-col gap-3"><h2 class="' +
      LBL +
      '">Báo nghỉ</h2><div class="grid gap-3 items-end" style="grid-template-columns:repeat(4,minmax(0,1fr))">' +
      fld({ k: "who", l: "Người nghỉ", t: "select", o: isLead() ? unames() : [ME], v: ME }) +
      fld({ k: "date", l: "Ngày", t: "date", v: iso(addD(1)) }) +
      fld({ k: "part", l: "Buổi", t: "select", o: ["Cả ngày", "Sáng", "Chiều"], v: "Cả ngày" }) +
      fld({ k: "note", l: "Ghi chú", v: "", ph: "Lý do nghỉ" }) +
      '</div><div><button type="button" data-a="save" class="' +
      BP +
      '">Lưu ngày nghỉ</button></div></div><div><h2 class="' +
      LBL +
      ' mb-2">Sắp tới</h2><div data-list></div></div></div>';
    sec.addEventListener("input", function (e) {
      feClear(e.target);
    });
    sec.addEventListener("change", function (e) {
      feClear(e.target);
    });
    sbind(sec, function (a, b) {
      if (a === "save") {
        var v = vals(sec);
        $$("[data-k]", sec).forEach(feClear);
        if (!v.date || v.date < iso(new Date())) {
          feSet(sec, "date", !v.date ? "Vui lòng chọn ngày nghỉ" : "Ngày nghỉ phải từ hôm nay trở đi");
          $('[data-k="date"]', sec).focus();
          return;
        }
        D.off.push({ id: Date.now(), who: v.who, date: v.date, part: v.part, note: v.note.trim(), by: ME });
        $('[data-k="note"]', sec).value = "";
        draw();
        toast("Đã lưu ngày nghỉ của " + v.who);
      } else if (a === "del") {
        var id = +b.getAttribute("data-i");
        D.off = D.off.filter(function (o) {
          return o.id !== id;
        });
        draw();
        toast("Đã huỷ ngày nghỉ");
      }
    });
    draw();
  }

  // ---------- 9.4 Câu trả lời mẫu ----------
  function clean(s) {
    return String(s)
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
      .split("\n")
      .map(function (l) {
        return l.replace(/\s+$/, "");
      })
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  function macro94(sec) {
    var q = "",
      br = "Tất cả brand";
    function draw() {
      var list = D.macros
        .map(function (m, i) {
          return [m, i];
        })
        .filter(function (p) {
          var m = p[0];
          return (
            has(m.name + " " + m.key + " " + m.text, q) &&
            (br === "Tất cả brand" || m.scope === "Tất cả brand" || m.scope === br)
          );
        });
      $("[data-list]", sec).innerHTML = tbl(
        [{ h: "Tên" }, { h: "Phím tắt" }, { h: "Phạm vi" }, { h: "Nội dung" }, { h: "Thao tác" }],
        list.map(function (p) {
          var m = p[0];
          return (
            '<tr><td class="px-4 py-3 font-semibold text-slate-900">' +
            E(m.name) +
            '</td><td class="px-4 py-3 font-mono text-[11.5px]">' +
            E(m.key) +
            '</td><td class="px-4 py-3">' +
            E(m.scope) +
            '</td><td class="px-4 py-3 text-slate-600 max-w-md"><div class="line-clamp-2">' +
            E(m.text.replace(/\s+/g, " ")) +
            '</div></td><td class="px-4 py-3"><div class="flex items-center gap-4"><button type="button" data-a="edit" data-i="' +
            p[1] +
            '" class="' +
            BL +
            '" aria-label="Sửa ' +
            E(m.name) +
            '">Sửa</button><button type="button" data-a="del" data-i="' +
            p[1] +
            '" class="' +
            BD +
            '" aria-label="Xoá ' +
            E(m.name) +
            '">Xoá</button></div></td></tr>'
          );
        }),
        "Không tìm thấy câu trả lời",
      );
    }
    function mf(m) {
      var add = !m,
        sc = ["Tất cả brand"].concat(bnames());
      form({
        title: add ? "Thêm câu trả lời" : "Sửa câu trả lời",
        submit: add ? "Tạo câu trả lời" : "Lưu",
        w: "max-w-lg",
        fields: add
          ? [
              { k: "name", l: "Tên", req: 1 },
              { k: "key", l: "Phím tắt", ph: "/doisize", req: 1 },
              { k: "scope", l: "Phạm vi", t: "select", o: sc, v: sc[0] },
              { k: "text", l: "Nội dung", t: "textarea", rows: 6, req: 1 },
            ]
          : [
              { l: "Tên", t: "static", v: m.name },
              { l: "Phím tắt", t: "static", v: m.key },
              { l: "Phạm vi", t: "static", v: m.scope },
              { k: "text", l: "Nội dung", t: "textarea", rows: 7, v: m.text, req: 1 },
            ],
        check: function (v) {
          if (!add) return;
          var key = v.key.trim();
          if (key.charAt(0) !== "/") key = "/" + key;
          if (
            D.macros.some(function (x) {
              return x.key === key;
            })
          )
            return { key: "Phím tắt đã tồn tại" };
        },
        onSubmit: function (v) {
          var t = clean(v.text);
          if (add) {
            var key = v.key.trim();
            if (key.charAt(0) !== "/") key = "/" + key;
            D.macros.push({ name: v.name.trim(), key: key, scope: v.scope, text: t });
            toast("Đã làm sạch nội dung và lưu câu trả lời");
          } else {
            m.text = t;
            toast("Đã cập nhật câu trả lời");
          }
          syncMacros();
          draw();
        },
      });
    }
    sec.innerHTML =
      head("Câu trả lời mẫu") +
      '<div class="flex items-end gap-3 mb-3"><label class="flex flex-col gap-1 flex-1 max-w-sm"><span class="' +
      LBL +
      '">Tìm câu trả lời</span><input data-q type="search" placeholder="Tên, phím tắt hoặc nội dung" class="' +
      INP +
      '"></label>' +
      fsel("brand", "Phạm vi", ["Tất cả brand"].concat(bnames()), br) +
      '<button type="button" data-a="add" class="' +
      BP +
      ' ml-auto">' +
      plus("Thêm câu trả lời") +
      "</button></div><div data-list></div>";
    $("[data-q]", sec).addEventListener("input", function () {
      q = this.value;
      draw();
    });
    $('[data-f="brand"]', sec).addEventListener("change", function () {
      br = this.value;
      draw();
    });
    sbind(sec, function (a, b) {
      var i = +b.getAttribute("data-i");
      if (a === "add") mf(null);
      else if (a === "edit") mf(D.macros[i]);
      else if (a === "del") {
        var n = D.macros[i].name;
        D.macros.splice(i, 1);
        syncMacros();
        draw();
        toast("Đã xoá " + n);
      }
    });
    draw();
  }

  // ---------- UC_4 Chia ticket ----------
  var CH = { brand: "Zara Official", draft: null, msg: "" };
  function eq(cs) {
    var o = {},
      n = cs.length,
      b = Math.floor(100 / n),
      r = 100 - b * n;
    cs.forEach(function (x, i) {
      o[x] = b + (i < r ? 1 : 0);
    });
    return o;
  }
  function csOf(brand) {
    var t = brandOf(brand).team;
    return D.users
      .filter(function (u) {
        return u.active && t && inT(u, t);
      })
      .map(function (u) {
        return u.name;
      });
  }
  function cfgOf(brand) {
    var c =
        D.cfg[brand] ||
        (D.cfg[brand] = { byRatio: false, auto: false, weekOwn: false, nextOwn: false, hist: [], key: null }),
      cs = csOf(brand),
      key = cs.join("|");
    if (c.key !== key) {
      c.key = key;
      c.ratio = cs.length ? eq(cs) : {};
      c.week = [0, 1, 2, 3, 4].map(function () {
        return cs.length ? eq(cs) : {};
      });
      c.next = cs.length ? eq(cs) : {};
      if (!c.hist.length && cs.length > 1)
        c.hist = [{ t: tAt(13, 20, 1), k: "Tự động", n: 4, d: cs[0] + ": 2 · " + cs[1] + ": 2" }];
    }
    return c;
  }
  function pendingRows(brand) {
    return $$("tr.ticket-row", tbody).filter(function (r) {
      return (
        r.getAttribute("data-brand") === brand &&
        r.getAttribute("data-assignee") === "Chưa gán" &&
        r.getAttribute("data-status") !== "closed"
      );
    });
  }
  function sum(o) {
    var s = 0;
    Object.keys(o).forEach(function (k) {
      s += +o[k] || 0;
    });
    return s;
  }
  function nextRun() {
    var n = new Date(),
      t = [
        [7, 50],
        [13, 20],
      ]
        .map(function (p) {
          var d = new Date(n);
          d.setHours(p[0], p[1], 0, 0);
          return d;
        })
        .filter(function (d) {
          return d > n;
        })[0];
    if (!t) {
      t = new Date(n);
      t.setDate(t.getDate() + 1);
      t.setHours(7, 50, 0, 0);
    }
    return dtf(t.getTime());
  }
  function chia4(sec) {
    var DIS = "";
    function ratioTbl(title, get, attr) {
      var cs = csOf(CH.brand);
      return (
        '<table class="w-full text-xs"><tbody>' +
        cs
          .map(function (n) {
            return (
              '<tr><td class="py-1.5 pr-3 text-slate-800 font-medium">' +
              E(n) +
              '</td><td class="py-1.5 w-28"><div class="flex items-center gap-1"><input type="number" min="0" max="100" ' +
              attr +
              ' data-n="' +
              E(n) +
              '" value="' +
              (get()[n] || 0) +
              '" aria-label="' +
              E(title + " " + n) +
              '"' +
              DIS +
              ' class="' +
              INP +
              ' !w-20"><span class="text-slate-500">%</span></div></td></tr>'
            );
          })
          .join("") +
        '<tr><td class="pt-2 font-bold text-slate-600">Tổng</td><td class="pt-2 font-bold" data-tot="' +
        attr.replace(/"/g, "&quot;") +
        '"></td></tr></tbody></table>'
      );
    }
    function tot() {
      var d = CH.draft;
      $$("[data-tot]", sec).forEach(function (e) {
        var a = e.getAttribute("data-tot"),
          s;
        if (a === "data-r") s = sum(d.ratio);
        else if (a === "data-x") s = sum(d.next);
        else s = sum(d.week[+a.replace("data-w", "")]);
        e.textContent = s + "%" + (CH.chk && s !== 100 ? " — tổng phải bằng 100%" : "");
        e.className =
          e.className.replace(/ ?text-(rose|emerald)-\d+/g, "") + (s === 100 ? " text-emerald-700" : " text-rose-700");
      });
    }
    function draw() {
      var c = cfgOf(CH.brand),
        cs = csOf(CH.brand),
        pend = pendingRows(CH.brand).length;
      DIS = c.byRatio ? "" : " disabled";
      if (!CH.draft)
        CH.draft = {
          ratio: Object.assign({}, c.ratio),
          week: c.week.map(function (w) {
            return Object.assign({}, w);
          }),
          next: Object.assign({}, c.next),
        };
      var days = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6"];
      sec.innerHTML =
        head("Chia ticket") +
        '<div class="flex items-end gap-3 mb-4">' +
        fsel("brand", "Brand", bnames(), CH.brand) +
        '<div class="ml-auto flex items-center gap-2"><button type="button" data-a="off" class="' +
        BG +
        '">Lịch nghỉ</button><button type="button" data-a="save" class="' +
        BP +
        '">Lưu cấu hình</button></div></div>' +
        (CH.msg
          ? '<p role="alert" class="mb-3 text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">' +
            E(CH.msg) +
            "</p>"
          : "") +
        (cs.length
          ? ""
          : '<p class="mb-3 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">Brand này chưa có nhân viên CS. Hãy giao Brand cho Team ở màn Người dùng &amp; Teams.</p>') +
        '<div class="flex flex-col gap-4"><div class="grid gap-4 items-stretch" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="' +
        CARD +
        ' p-4 flex flex-col gap-3"><h2 class="' +
        LBL +
        '">Chế độ chia</h2>' +
        '<div class="flex items-center justify-between text-xs font-semibold text-slate-800"><span>Chia ticket theo tỷ lệ</span>' +
        sw(c.byRatio, 'data-a="byratio"', "Chia ticket theo tỷ lệ") +
        "</div>" +
        '<div class="flex items-center justify-between text-xs font-semibold text-slate-800"><span>Tự chia theo lịch 7:50 và 13:20</span>' +
        sw(c.auto, 'data-a="auto"', "Tự chia theo lịch 7:50 và 13:20") +
        "</div>" +
        (c.auto ? '<p class="text-[11px] text-slate-500" data-next>Lần chạy tới: ' + nextRun() + "</p>" : "") +
        "</div>" +
        '<div class="' +
        CARD +
        ' p-4 flex items-center justify-between gap-3"><div><h2 class="' +
        LBL +
        '">Ticket đang chờ chia</h2><p class="text-2xl font-bold text-[#162B4D]" data-pend>' +
        pend +
        '</p></div><div class="flex items-center gap-2"><button type="button" data-a="run" class="' +
        BG +
        '"' +
        (pend && cs.length ? "" : " disabled") +
        '>Chạy ngay</button><button type="button" data-a="mine" class="' +
        BP +
        '"' +
        (pend ? "" : " disabled") +
        ">Giao hết cho tôi</button></div></div>" +
        "</div>" +
        (true
          ? '<div class="grid gap-4 items-start' +
            (c.byRatio ? "" : " opacity-60") +
            '" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
            '<div class="' +
            CARD +
            ' p-4 flex flex-col gap-2"><div class="flex items-center justify-between"><h2 class="' +
            LBL +
            '">Tỷ lệ theo CS</h2><button type="button" data-a="equal"' +
            DIS +
            ' class="' +
            BL +
            '">Chia đều</button></div>' +
            ratioTbl(
              "Tỷ lệ",
              function () {
                return CH.draft.ratio;
              },
              "data-r",
            ) +
            "</div>" +
            '<div class="' +
            CARD +
            ' p-4 flex flex-col gap-2"><div class="flex items-center justify-between"><h2 class="' +
            LBL +
            '">Lượt tới</h2></div><div class="flex items-center justify-between text-xs font-semibold text-slate-800"><span>Dùng tỷ lệ riêng cho lượt tới</span>' +
            sw(c.nextOwn, 'data-a="nextown"' + DIS, "Dùng tỷ lệ riêng cho lượt tới") +
            "</div>" +
            (c.nextOwn
              ? ratioTbl(
                  "Lượt tới",
                  function () {
                    return CH.draft.next;
                  },
                  "data-x",
                )
              : '<p class="text-[11px] text-slate-500">Mặc định lượt tới dùng tỷ lệ theo CS ở bên cạnh.</p>') +
            "</div>" +
            '<div class="' +
            CARD +
            ' p-4 flex flex-col gap-2 col-span-2"><div class="flex items-center justify-between"><h2 class="' +
            LBL +
            '">Lịch tuần</h2><div class="flex items-center gap-2 text-xs font-semibold text-slate-800"><span>Tỷ lệ riêng</span>' +
            sw(c.weekOwn, 'data-a="weekown"' + DIS, "Tỷ lệ riêng theo ngày") +
            "</div></div>" +
            (c.weekOwn
              ? '<table class="w-full text-xs"><thead><tr><th class="text-left py-1 ' +
                LBL +
                '">CS</th>' +
                days
                  .map(function (d) {
                    return '<th class="text-left py-1 ' + LBL + '">' + d + "</th>";
                  })
                  .join("") +
                "</tr></thead><tbody>" +
                cs
                  .map(function (n) {
                    return (
                      '<tr><td class="py-1.5 pr-3 font-medium text-slate-800">' +
                      E(n) +
                      "</td>" +
                      days
                        .map(function (d, i) {
                          return (
                            '<td class="py-1.5 pr-2"><input type="number" min="0" max="100" data-w' +
                            i +
                            ' data-n="' +
                            E(n) +
                            '" value="' +
                            (CH.draft.week[i][n] || 0) +
                            '" aria-label="' +
                            d +
                            " " +
                            E(n) +
                            '"' +
                            DIS +
                            ' class="' +
                            INP +
                            ' !w-20"></td>'
                          );
                        })
                        .join("") +
                      "</tr>"
                    );
                  })
                  .join("") +
                '<tr><td class="pt-2 font-bold text-slate-600">Tổng</td>' +
                days
                  .map(function (d, i) {
                    return '<td class="pt-2 font-bold" data-tot="data-w' + i + '"></td>';
                  })
                  .join("") +
                "</tr></tbody></table>"
              : '<p class="text-[11px] text-slate-500">Đang dùng chung một tỷ lệ cho Thứ 2 đến Thứ 6.</p>') +
            "</div></div>"
          : "") +
        '<div data-hist><h2 class="' +
        LBL +
        ' mb-2">Lịch sử chia</h2>' +
        tbl(
          [{ h: "Thời gian" }, { h: "Cách chia" }, { h: "Số ticket" }, { h: "Người nhận" }],
          c.hist.map(function (x) {
            return (
              '<tr><td class="px-4 py-2.5">' +
              E(x.t) +
              '</td><td class="px-4 py-2.5">' +
              E(x.k) +
              '</td><td class="px-4 py-2.5 font-semibold">' +
              x.n +
              '</td><td class="px-4 py-2.5 text-slate-600">' +
              E(x.d) +
              "</td></tr>"
            );
          }),
          "Chưa có lượt chia",
        ) +
        "</div></div>";
      tot();
    }
    function run(mode) {
      var c = cfgOf(CH.brand),
        rows = pendingRows(CH.brand);
      if (!rows.length) return;
      if (mode === "mine") {
        rows.forEach(function (r) {
          setRowAssignee(r, ME);
          setRowStatus(r, "processing");
        });
        c.hist.unshift({ t: stamp(), k: "Giao hết cho tôi", n: rows.length, d: ME + ": " + rows.length });
        toast("Đã giao " + rows.length + " ticket cho bạn");
        CH.msg = "";
        draw();
        return;
      }
      var cs = csOf(CH.brand).filter(function (n) {
        return !isOff(n);
      });
      if (!cs.length) {
        CH.msg = "Tất cả CS của Brand đang nghỉ, chưa thể chia ticket.";
        draw();
        return;
      }
      var dow = (new Date().getDay() + 6) % 7,
        w = {},
        tt = 0,
        useNext = c.byRatio && c.nextOwn;
      cs.forEach(function (n) {
        w[n] = !c.byRatio ? 1 : useNext ? c.next[n] || 0 : c.weekOwn && dow < 5 ? c.week[dow][n] || 0 : c.ratio[n] || 0;
        tt += w[n];
      });
      if (!tt) {
        cs.forEach(function (n) {
          w[n] = 1;
        });
        tt = cs.length;
      }
      var cnt = {};
      cs.forEach(function (n) {
        cnt[n] = 0;
      });
      rows.forEach(function (r, i) {
        var best = null,
          bs = -1e9;
        cs.forEach(function (n) {
          var s = (w[n] / tt) * (i + 1) - cnt[n];
          if (s > bs) {
            bs = s;
            best = n;
          }
        });
        cnt[best]++;
        setRowAssignee(r, best);
        setRowStatus(r, "pending-cs");
      });
      c.hist.unshift({
        t: stamp(),
        k: useNext ? "Chạy ngay (tỷ lệ lượt tới)" : "Chạy ngay",
        n: rows.length,
        d: cs
          .filter(function (n) {
            return cnt[n];
          })
          .map(function (n) {
            return n + ": " + cnt[n];
          })
          .join(" · "),
      });
      if (useNext) c.nextOwn = false;
      CH.msg = "";
      toast("Đã chia " + rows.length + " ticket theo " + (c.byRatio ? "tỷ lệ" : "đều"));
      draw();
    }
    sec.addEventListener("input", function (e) {
      var i = e.target;
      if (!i.matches("input[type=number]")) return;
      var n = i.getAttribute("data-n"),
        v = Math.max(0, Math.min(100, +i.value || 0));
      if (i.hasAttribute("data-r")) CH.draft.ratio[n] = v;
      else if (i.hasAttribute("data-x")) CH.draft.next[n] = v;
      else {
        var m = i.getAttributeNames().filter(function (a) {
          return /^data-w\d$/.test(a);
        })[0];
        CH.draft.week[+m.slice(-1)][n] = v;
      }
      tot();
    });
    sec.addEventListener("change", function (e) {
      if (e.target.matches('[data-f="brand"]')) {
        CH.brand = e.target.value;
        CH.draft = null;
        CH.msg = "";
        draw();
      }
    });
    sbind(sec, function (a) {
      var c = cfgOf(CH.brand),
        cs = csOf(CH.brand);
      if (a === "off") go("9.3");
      else if (a === "run") run("run");
      else if (a === "mine") run("mine");
      else if (a === "byratio") {
        c.byRatio = !c.byRatio;
        toast(c.byRatio ? "Đã bật chia theo tỷ lệ" : "Đã tắt chia theo tỷ lệ");
        draw();
      } else if (a === "auto") {
        c.auto = !c.auto;
        toast(c.auto ? "Đã bật tự chia theo lịch 7:50 và 13:20" : "Đã tắt tự chia theo lịch");
        draw();
      } else if (a === "weekown") {
        c.weekOwn = !c.weekOwn;
        draw();
      } else if (a === "nextown") {
        c.nextOwn = !c.nextOwn;
        draw();
      } else if (a === "equal") {
        CH.draft.ratio = eq(cs);
        CH.msg = "";
        CH.chk = false;
        draw();
      } else if (a === "save") {
        var d = CH.draft,
          bad = [];
        if (c.byRatio) {
          if (sum(d.ratio) !== 100) bad.push("Tỷ lệ theo CS");
          if (c.weekOwn)
            d.week.forEach(function (w, i) {
              if (sum(w) !== 100) bad.push("Thứ " + (i + 2));
            });
          if (c.nextOwn && sum(d.next) !== 100) bad.push("Lượt tới");
        }
        if (bad.length) {
          CH.chk = true;
          CH.msg = "";
          draw();
          var fb = $("[data-tot]", sec);
          $$("[data-tot]", sec).some(function (e) {
            if (/phải bằng/.test(e.textContent)) {
              var inp = $("input", e.closest("table"));
              if (inp) inp.focus();
              return true;
            }
          });
          return;
        }
        CH.chk = false;
        c.ratio = Object.assign({}, d.ratio);
        c.week = d.week.map(function (w) {
          return Object.assign({}, w);
        });
        c.next = Object.assign({}, d.next);
        CH.msg = "";
        draw();
        toast("Đã lưu cấu hình chia ticket của " + CH.brand);
      }
    });
    CH.draft = null;
    CH.msg = "";
    CH.chk = false;
    draw();
  }

  // ---------- UC_6 Hoạt động AI: kiểm soát token và chi phí AI ----------
  var AI6 = null,
    A6 = null,
    AUDIT_FAIL = 2;
  var TR = { "Hôm nay": 0, "7 ngày qua": 6, "30 ngày qua": 29, "90 ngày qua": 89 };
  function seeded(s) {
    return function () {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var AIST = ["Bỏ qua", "Đã gửi", "Chuyển người", "Lỗi", "Đã dừng"],
    AIRS = {
      "Bỏ qua": ["Thư rác", "Thư tự động trả lời", "Thông báo hệ thống"],
      "Đã gửi": ["Đã có nội dung trả lời phù hợp", "Ngoài giờ làm việc"],
      "Chuyển người": ["Thiếu thông tin để trả lời", "Khách muốn gặp nhân viên", "Nội dung nhạy cảm"],
      Lỗi: ["Gửi thư thất bại", "AI phản hồi quá thời gian"],
      "Đã dừng": ["Quản lý tạm dừng AI"],
    };
  var CLST = ["Đã phân loại", "Cần kiểm tra", "Lỗi"],
    CLLB = ["Thông báo hệ thống", "SPAM", "Khách hàng", "Đối tác", "Khác"],
    CLSRC = ["Quy tắc", "Model"];
  function A6def() {
    return {
      tab: "Trả lời AI",
      f: {
        ai: { time: "7 ngày qua", brand: "Tất cả brand", status: "Tất cả trạng thái", reason: "Tất cả lý do" },
        cl: {
          time: "7 ngày qua",
          brand: "Tất cả brand",
          status: "Tất cả trạng thái",
          label: "Tất cả nhãn",
          src: "Tất cả nguồn",
        },
      },
    };
  }
  function genAI() {
    var rnd = seeded(77),
      ts = all(),
      now = Date.now(),
      DAY = 864e5;
    AI6 = { ai: [], cl: [] };
    function stamp() {
      return now - Math.pow(rnd(), 1.6) * 90 * DAY;
    }
    for (var i = 0; i < 900; i++) {
      var t = ts[Math.floor(rnd() * ts.length)],
        r = rnd(),
        st = r < 0.62 ? "Bỏ qua" : r < 0.84 ? "Đã gửi" : r < 0.96 ? "Chuyển người" : r < 0.99 ? "Lỗi" : "Đã dừng",
        rs = AIRS[st],
        call = st !== "Bỏ qua" && st !== "Đã dừng",
        pt = call ? 900 + Math.floor(rnd() * 2600) : 0,
        ct = call ? 60 + Math.floor(rnd() * 420) : 0,
        cache = call && rnd() < 0.7 ? Math.floor(pt * (0.3 + rnd() * 0.5)) : 0;
      AI6.ai.push({
        ts: stamp(),
        t: t,
        status: st,
        reason: rs[Math.floor(rnd() * rs.length)],
        cost: call ? +(pt * 0.0000006 + ct * 0.0000024).toFixed(4) : 0,
        pt: pt,
        ct: ct,
        cache: cache,
        lat: call ? 600 + Math.floor(rnd() * 2200) : null,
        draft: st === "Chuyển người" && rnd() < 0.4,
      });
    }
    for (var j = 0; j < 900; j++) {
      var u = ts[Math.floor(rnd() * ts.length)],
        rr = rnd(),
        src = rnd() < 0.6 ? "Quy tắc" : "Model",
        calls = src === "Quy tắc" ? 0 : rnd() < 0.15 ? 2 : 1,
        tk = calls ? 150 + Math.floor(rnd() * 500) : 0;
      AI6.cl.push({
        ts: stamp(),
        t: u,
        label: CLLB[Math.floor(rnd() * CLLB.length)],
        src: src,
        status: rr < 0.88 ? "Đã phân loại" : rr < 0.97 ? "Cần kiểm tra" : "Lỗi",
        calls: calls,
        tok: tk * calls,
        cost: calls ? (rnd() < 0.04 ? null : +(tk * calls * 0.0000011).toFixed(4)) : 0,
        lat: calls ? 400 + Math.floor(rnd() * 1500) : null,
        conf: 60 + Math.floor(rnd() * 39),
      });
    }
    [AI6.ai, AI6.cl].forEach(function (l) {
      l.sort(function (a, b) {
        return b.ts - a.ts;
      });
    });
  }
  function usd(v) {
    return "$" + v.toFixed(4);
  }
  function nfmt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  function pct(a, p) {
    if (!a.length) return null;
    a = a.slice().sort(function (x, y) {
      return x - y;
    });
    return a[Math.min(a.length - 1, Math.ceil(a.length * p) - 1)];
  }
  function ai6(sec) {
    if (!AI6) genAI();
    A6 = A6def();
    function cut(label) {
      var d = new Date();
      d.setHours(0, 0, 0, 0);
      return d.getTime() - TR[label] * 864e5;
    }
    function stPill(s) {
      return pill(
        s,
        s === "Bỏ qua"
          ? "bg-slate-100 text-slate-600 border border-slate-300"
          : s === "Đã gửi"
            ? "bg-emerald-100 text-emerald-800"
            : s === "Chuyển người"
              ? "bg-amber-100 text-amber-800"
              : s === "Lỗi"
                ? "bg-rose-100 text-rose-800"
                : "bg-slate-200 text-slate-700",
      );
    }
    function open(x, kind) {
      var t = x.t,
        ai = kind === "ai",
        m = modal(ai ? "Chi tiết lượt AI" : "Chi tiết lượt phân loại");
      var rows = [
        ["Ticket", t.id + " · " + t.title],
        ["Brand", t.brand],
        ["Thời gian", dtf(x.ts)],
      ];
      if (ai)
        rows = rows.concat([
          ["Trạng thái", x.status],
          ["Lý do", x.reason],
          ["Chi phí", usd(x.cost)],
          [
            "Token",
            x.pt || x.ct
              ? nfmt(x.pt) + " prompt · " + nfmt(x.ct) + " trả lời · " + nfmt(x.cache) + " từ cache"
              : "Không gọi model — không tốn token",
          ],
        ]);
      else
        rows = rows.concat([
          ["Nhãn", x.label],
          ["Nguồn", x.src],
          ["Trạng thái", x.status],
          ["Lượt gọi model", x.calls ? x.calls + " lượt · " + nfmt(x.tok) + " token" : "0 — không tốn token"],
          ["Chi phí", x.cost == null ? "Chưa báo chi phí" : usd(x.cost)],
          ["Độ tin cậy", x.conf + "%"],
        ]);
      m.body.innerHTML = rows
        .map(function (p) {
          return (
            '<div class="flex flex-col gap-0.5"><span class="' +
            LBL +
            '">' +
            p[0] +
            '</span><span class="text-xs font-medium text-slate-800 leading-5">' +
            E(p[1]) +
            "</span></div>"
          );
        })
        .join("");
      m.ft.appendChild(btn("Đóng", BG, closeModal));
      m.ft.appendChild(
        btn("Mở ticket", BP, function () {
          closeModal();
          gotoTicket(t.id);
        }),
      );
    }
    function sel(k, l, opts, v) {
      return (
        '<label class="flex flex-col gap-1 min-w-0"><span class="text-xs font-semibold text-slate-700">' +
        l +
        '</span><select data-f="' +
        k +
        '" class="' +
        SEL +
        '">' +
        opts
          .map(function (o) {
            var a = Array.isArray(o) ? o : [o, o];
            return '<option value="' + E(a[0]) + '"' + (a[0] === v ? " selected" : "") + ">" + E(a[1]) + "</option>";
          })
          .join("") +
        "</select></label>"
      );
    }
    var card = function (l, v, s) {
      return (
        '<div class="' +
        CARD +
        ' px-4 py-3 flex flex-col gap-1"><span class="' +
        LBL +
        '">' +
        l +
        '</span><span class="text-2xl font-bold text-[#162B4D] leading-tight">' +
        v +
        "</span>" +
        (s ? '<span class="text-[11px] text-slate-500 leading-snug">' + s + "</span>" : "") +
        "</div>"
      );
    };
    var tk = function (i, x) {
      return (
        '<button type="button" data-a="tk" data-i="' +
        i +
        '" class="font-mono font-semibold inline-flex items-center gap-1 ' +
        BL +
        '">' +
        x.t.id +
        '<span class="material-symbols-outlined text-[14px]" aria-hidden="true">open_in_new</span></button>'
      );
    };
    var detail = function (i) {
      return (
        '<button type="button" data-a="det" data-i="' +
        i +
        '" class="text-xs font-bold text-slate-900 hover:underline">Chi tiết</button>'
      );
    };
    function draw() {
      var ai = A6.tab === "Trả lời AI",
        f = A6.f[ai ? "ai" : "cl"],
        from = cut(f.time),
        src = ai ? AI6.ai : AI6.cl;
      var base = src.filter(function (x) {
          return x.ts >= from && (f.brand === "Tất cả brand" || x.t.brand === f.brand);
        }),
        list,
        cards,
        fl,
        cols,
        rows,
        banner = "";
      if (ai) {
        var cnt = function (s) {
          return base.filter(function (x) {
            return x.status === s;
          }).length;
        };
        list = base.filter(function (x) {
          return (
            (f.status === "Tất cả trạng thái" || x.status === f.status) &&
            (f.reason === "Tất cả lý do" || x.reason === f.reason)
          );
        });
        var tokens = list.reduce(function (s, x) {
            return s + x.pt + x.ct;
          }, 0),
          ptot = list.reduce(function (s, x) {
            return s + x.pt;
          }, 0),
          ctot = list.reduce(function (s, x) {
            return s + x.cache;
          }, 0),
          cost = list.reduce(function (s, x) {
            return s + x.cost;
          }, 0);
        var tt = list.length,
          sk = list.filter(function (x) {
            return x.status === "Bỏ qua";
          }).length,
          sp = list.filter(function (x) {
            return x.status === "Đã dừng";
          }).length,
          sent = list.filter(function (x) {
            return x.status === "Đã gửi";
          }).length,
          hand = list.filter(function (x) {
            return x.status === "Chuyển người";
          }),
          er = list.filter(function (x) {
            return x.status === "Lỗi";
          }).length;
        banner = AUDIT_FAIL
          ? '<div class="' +
            CARD +
            ' px-4 py-3 mb-4 text-sm text-slate-700" role="status">Đường audit đang trục trặc: ' +
            AUDIT_FAIL +
            " lần gửi lỗi trong 24h.</div>"
          : "";
        cards =
          card("Tổng run", tt, sk + " bỏ qua · " + sp + " đã dừng") +
          card("Đã gửi", sent, "chưa phải “khách đã nhận”") +
          card(
            "Chuyển người",
            hand.length,
            hand.filter(function (x) {
              return x.draft;
            }).length + " draft đang chờ duyệt",
          ) +
          card("Lỗi", er, "") +
          card("Chi phí đã biết", usd(cost), nfmt(tokens) + " token") +
          card(
            "Token cache",
            ptot ? Math.round((ctot / ptot) * 100) + "%" : "—",
            ptot ? "token prompt lấy từ cache" : "Chưa có bước nào báo số token prompt.",
          ) +
          "";
        fl =
          sel("time", "Khoảng thời gian", Object.keys(TR), f.time) +
          sel("brand", "Brand", ["Tất cả brand"].concat(bnames()), f.brand) +
          sel(
            "status",
            "Trạng thái",
            [["Tất cả trạng thái", "Tất cả trạng thái"]].concat(
              AIST.filter(function (s) {
                return cnt(s);
              }).map(function (s) {
                return [s, s + " (" + cnt(s) + ")"];
              }),
            ),
            f.status,
          ) +
          sel(
            "reason",
            "Lý do",
            ["Tất cả lý do"].concat(
              [].concat.apply(
                [],
                AIST.map(function (s) {
                  return AIRS[s];
                }),
              ),
            ),
            f.reason,
          );
        cols = [
          { h: "Thời gian" },
          { h: "Brand" },
          { h: "Trạng thái" },
          { h: "Lý do" },
          { h: "Chi phí" },
          { h: "Ticket" },
          { h: '<span class="sr-only">Thao tác</span>' },
        ];
        rows = list.slice(0, 100).map(function (x, i) {
          return (
            '<tr><td class="px-4 py-2.5 text-slate-600 whitespace-nowrap tabular-nums">' +
            dtf(x.ts) +
            '</td><td class="px-4 py-2.5">' +
            E(x.t.brand) +
            '</td><td class="px-4 py-2.5">' +
            stPill(x.status) +
            '</td><td class="px-4 py-2.5">' +
            x.reason +
            '</td><td class="px-4 py-2.5 tabular-nums">' +
            usd(x.cost) +
            '</td><td class="px-4 py-2.5">' +
            tk(i, x) +
            '</td><td class="px-4 py-2.5">' +
            detail(i) +
            "</td></tr>"
          );
        });
      } else {
        list = base.filter(function (x) {
          return (
            (f.status === "Tất cả trạng thái" || x.status === f.status) &&
            (f.label === "Tất cả nhãn" || x.label === f.label) &&
            (f.src === "Tất cả nguồn" || x.src === f.src)
          );
        });
        var nc = list.reduce(function (s, x) {
            return s + x.calls;
          }, 0),
          unk = list.filter(function (x) {
            return x.calls && x.cost == null;
          }).length,
          cost2 = list.reduce(function (s, x) {
            return s + (x.cost || 0);
          }, 0);
        cards =
          card(
            "Thư đã phân loại",
            list.length,
            list.filter(function (x) {
              return x.status !== "Lỗi";
            }).length + " có kết quả · mỗi thư đếm một lần, retry không nhân đôi",
          ) +
          card("Lượt gọi model", nc, "retry tính ở đây — số thư không đổi") +
          card(
            "Không cần gọi AI",
            list.filter(function (x) {
              return !x.calls;
            }).length,
            "thư không có lượt gọi nào trong sổ",
          ) +
          card(
            "Chi phí đã biết",
            (unk ? "≥ " : "") + usd(cost2),
            unk ? unk + " thư có lượt gọi chưa báo chi phí" : "mọi lượt gọi đều đã báo chi phí",
          ) +
          "";
        fl =
          sel("time", "Khoảng thời gian", Object.keys(TR), f.time) +
          sel("brand", "Brand", ["Tất cả brand"].concat(bnames()), f.brand) +
          sel("status", "Trạng thái", ["Tất cả trạng thái"].concat(CLST), f.status) +
          sel("label", "Nhãn", ["Tất cả nhãn"].concat(CLLB), f.label) +
          sel("src", "Nguồn", ["Tất cả nguồn"].concat(CLSRC), f.src);
        cols = [
          { h: "Thời gian" },
          { h: "Brand" },
          { h: "Nhãn" },
          { h: "Nguồn" },
          { h: "Lượt gọi model" },
          { h: "Ticket" },
          { h: '<span class="sr-only">Thao tác</span>' },
        ];
        rows = list.slice(0, 100).map(function (x, i) {
          return (
            '<tr><td class="px-4 py-2.5 text-slate-600 whitespace-nowrap tabular-nums">' +
            dtf(x.ts) +
            '</td><td class="px-4 py-2.5">' +
            E(x.t.brand) +
            '</td><td class="px-4 py-2.5"><span class="px-2 py-0.5 rounded border border-slate-300 bg-white text-[11px] font-semibold text-slate-800 whitespace-nowrap">' +
            E(x.label) +
            '</span></td><td class="px-4 py-2.5">' +
            x.src +
            '</td><td class="px-4 py-2.5">' +
            (x.calls ? x.calls + " lượt · " + nfmt(x.tok) + " token" : "0 — không tốn token") +
            '</td><td class="px-4 py-2.5">' +
            tk(i, x) +
            '</td><td class="px-4 py-2.5">' +
            detail(i) +
            "</td></tr>"
          );
        });
      }
      var seg =
        '<div class="flex rounded-xl border border-slate-300 bg-slate-100 p-1 gap-1 mb-4" role="tablist">' +
        [
          ["Trả lời AI", "reply"],
          ["Phân loại thư", "sell"],
        ]
          .map(function (t) {
            var on = t[0] === A6.tab;
            return (
              '<button type="button" role="tab" aria-selected="' +
              on +
              '" data-a="tab" data-t="' +
              t[0] +
              '" class="flex-1 h-9 inline-flex items-center justify-center gap-2 rounded-lg text-xs font-bold transition-colors ' +
              (on ? "bg-[#D6E4F5] text-[#162B4D]" : "text-slate-600 hover:bg-white") +
              '"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">' +
              t[1] +
              "</span>" +
              t[0] +
              "</button>"
            );
          })
          .join("") +
        "</div>";
      sec.innerHTML =
        '<div class="flex items-start justify-between gap-4 mb-4"><div><h1 class="text-2xl font-bold text-[#162B4D] tracking-tight">Hoạt động AI</h1><p class="text-xs text-slate-500 mt-1">AI đang xử lý gì, vì sao một lá thư được chuyển người hoặc không được trả lời. Thời gian hiển thị theo giờ máy của bạn.</p></div></div>' +
        seg +
        banner +
        '<div class="grid gap-3 mb-4" style="grid-template-columns:repeat(' +
        (ai ? 6 : 4) +
        ',minmax(0,1fr))">' +
        cards +
        '</div><div class="grid items-end gap-3 mb-4" style="grid-template-columns:repeat(' +
        (ai ? 4 : 5) +
        ',minmax(0,1fr))">' +
        fl +
        "</div>" +
        tbl(cols, rows, "Không có lượt nào khớp điều kiện lọc");
      sec._list = list;
    }
    sec.addEventListener("change", function (e) {
      var s = e.target.closest("[data-f]");
      if (!s) return;
      A6.f[A6.tab === "Trả lời AI" ? "ai" : "cl"][s.getAttribute("data-f")] = s.value;
      draw();
    });
    sbind(sec, function (a, b) {
      if (a === "tab") {
        A6.tab = b.getAttribute("data-t");
        draw();
      } else {
        var x = sec._list[+b.getAttribute("data-i")];
        if (a === "tk") gotoTicket(x.t.id);
        else open(x, A6.tab === "Trả lời AI" ? "ai" : "cl");
      }
    });
    SCR.UC_6.draw = draw;
    draw();
  }

  // ---------- UC_8 Dashboard ----------
  var DB = null,
    D8 = {
      tab: "Tổng quan",
      f: {
        ov: { brand: "Tất cả brand" },
        st: { time: "7 ngày qua", who: "Tất cả nhân viên", team: "Tất cả team", brand: "Tất cả brand" },
        tk: {
          time: "30 ngày qua",
          group: "Tự động (ngày)",
          who: "Tất cả người",
          team: "Tất cả team",
          brand: "Tất cả brand",
        },
      },
    };
  function genDB() {
    var rnd = seeded(20260901),
      r = [];
    DB = r;
    for (var i = 0; i < 700; i++) {
      var b = D.brands[Math.floor(rnd() * D.brands.length)],
        cs = D.users.filter(function (u) {
          return inT(u, b.team);
        }),
        ago = Math.floor(rnd() * 90),
        ai = rnd() < 0.28,
        un = rnd() < 0.06 || !cs.length,
        closed = rnd() < (ago > 4 ? 0.9 : ago > 1 ? 0.6 : 0.25),
        cd = ai ? 0.1 : 0.3 + rnd() * 5;
      r.push({
        ago: ago,
        brand: b.name,
        who: ai ? "AI Auto Bot" : un ? "Chưa gán" : cs[Math.floor(rnd() * cs.length)].name,
        ai: ai,
        closed: closed,
        cago: closed ? Math.max(0, ago - Math.round(cd)) : null,
        cd: cd,
        resp: ai ? 1 + Math.floor(rnd() * 3) : 5 + Math.floor(rnd() * 75),
        reopen: closed && rnd() < 0.03,
      });
    }
  }
  function rng(label) {
    var n = label === "Tháng này" ? new Date().getDate() - 1 : TR[label];
    return n;
  }
  function dash8(sec) {
    if (!DB) genDB();
    var TRS = ["Hôm nay", "7 ngày qua", "Tháng này", "30 ngày qua", "90 ngày qua"];
    function match(x, f) {
      return (
        (!f.brand || f.brand === "Tất cả brand" || x.brand === f.brand) &&
        (!f.team || f.team === "Tất cả team" || teamOfBrand(x.brand) === f.team) &&
        (!f.who || /^Tất cả/.test(f.who) || x.who === f.who)
      );
    }
    function made(lo, hi, f) {
      return DB.filter(function (x) {
        return x.ago >= lo && x.ago <= hi && match(x, f);
      });
    }
    function shut(lo, hi, f) {
      return DB.filter(function (x) {
        return x.closed && x.cago >= lo && x.cago <= hi && match(x, f);
      });
    }
    function avg(a) {
      return a.length
        ? a.reduce(function (s, x) {
            return s + x;
          }, 0) / a.length
        : null;
    }
    function fm(m) {
      if (m == null) return "—";
      if (m < 60) return Math.round(m) + " phút";
      return Math.floor(m / 60) + " giờ " + Math.round(m % 60) + " phút";
    }
    function fd(d) {
      if (d == null) return "—";
      if (d < 1) return Math.max(1, Math.round(d * 24)) + " giờ";
      var k = Math.floor(d),
        h = Math.round((d - k) * 24);
      return k + " ngày" + (h ? " " + h + " giờ" : "");
    }
    function M(rs) {
      return {
        n: rs.length,
        resp: avg(
          rs.map(function (x) {
            return x.resp;
          }),
        ),
      };
    }
    function live(f) {
      return $$("tr.ticket-row", tbody).filter(function (r) {
        var b = r.getAttribute("data-brand"),
          a = r.getAttribute("data-assignee");
        return (
          (f.brand === "Tất cả brand" || b === f.brand) &&
          (!f.team || f.team === "Tất cả team" || teamOfBrand(b) === f.team) &&
          (!f.who || /^Tất cả/.test(f.who) || a === f.who)
        );
      });
    }
    function st(r) {
      return r.getAttribute("data-status");
    }
    var kpi = function (l, v, sub, chip) {
      return (
        '<div class="' +
        CARD +
        ' px-4 py-3 flex flex-col gap-1"><span class="' +
        LBL +
        '">' +
        l +
        '</span><div class="flex items-baseline gap-2 flex-wrap"><span class="text-2xl font-bold text-[#162B4D]">' +
        v +
        "</span>" +
        (chip || "") +
        "</div>" +
        (sub ? '<span class="text-[11px] text-slate-500 leading-snug">' + sub + "</span>" : "") +
        "</div>"
      );
    };
    function chip(d, unit, upGood) {
      if (d == null || !isFinite(d)) return "";
      var z = Math.round(d) === 0,
        up = d > 0,
        good = z ? null : up === upGood;
      return (
        '<span class="px-1.5 py-0.5 rounded-full text-[11px] font-bold ' +
        (z ? "bg-slate-100 text-slate-600" : good ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800") +
        '">' +
        (z ? "=" : up ? "↑ " : "↓ ") +
        Math.abs(Math.round(d)) +
        unit +
        "</span>"
      );
    }
    function dlt(a, b) {
      return a == null || b == null ? null : a - b;
    }
    var bars = function (items, max, cls) {
      return (
        '<div class="flex flex-col gap-2">' +
        items
          .map(function (p) {
            return (
              '<div class="flex items-center gap-3 text-xs"><span class="w-28 shrink-0 text-slate-700 font-medium truncate">' +
              E(p[0]) +
              '</span><div class="flex-1 h-2.5 rounded-full bg-slate-100"><div class="h-2.5 rounded-full ' +
              (p[2] || cls || "bg-blue-600") +
              '" style="width:' +
              (max ? Math.round((p[1] / max) * 100) : 0) +
              '%"></div></div><span class="w-8 text-right font-bold text-slate-800">' +
              p[1] +
              "</span></div>"
            );
          })
          .join("") +
        "</div>"
      );
    };
    var head3 = function (t, note) {
      return (
        '<div class="mb-3"><h2 class="' +
        LBL +
        '">' +
        t +
        "</h2>" +
        (note ? '<p class="text-[11px] text-slate-500 mt-0.5">' + note + "</p>" : "") +
        "</div>"
      );
    };
    function tabOv() {
      var f = D8.f.ov,
        rows = live(f),
        open = rows.filter(function (r) {
          return st(r) !== "closed";
        }),
        cur = M(made(0, 6, f)),
        prv = M(made(7, 13, f)),
        un = open.filter(function (r) {
          return r.getAttribute("data-assignee") === "Chưa gán";
        }).length;
      var cnt = function (s) {
        return rows.filter(function (r) {
          return st(r) === s;
        }).length;
      };
      var SC = {
        new: "bg-blue-500",
        "pending-cs": "bg-rose-500",
        processing: "bg-amber-500",
        "customer-replied": "bg-indigo-500",
        "waiting-customer": "bg-slate-400",
        closed: "bg-slate-300",
      };
      var byS = [
        ["Mới", cnt("new"), SC["new"]],
        ["Chờ CS", cnt("pending-cs"), SC["pending-cs"]],
        ["Đang xử lý", cnt("processing"), SC.processing],
        ["Khách trả lời", cnt("customer-replied"), SC["customer-replied"]],
        ["Chờ khách", cnt("waiting-customer"), SC["waiting-customer"]],
        ["Đã đóng", cnt("closed"), SC.closed],
      ];
      var KS = [
        ["new", "Mới", "bg-blue-500"],
        ["pending-cs", "Chờ CS", "bg-rose-500"],
        ["processing", "Đang xử lý", "bg-amber-500"],
        ["customer-replied", "Khách trả lời", "bg-indigo-500"],
        ["waiting-customer", "Chờ khách", "bg-slate-400"],
      ];
      var people = unames()
        .concat(["AI Auto Bot", "Chưa gán"])
        .map(function (n) {
          var m = open.filter(function (r) {
              return r.getAttribute("data-assignee") === n;
            }),
            o = { n: n, t: m.length, c: {} };
          KS.forEach(function (k) {
            o.c[k[0]] = m.filter(function (r) {
              return st(r) === k[0];
            }).length;
          });
          return o;
        })
        .filter(function (p) {
          return p.t > 0 || (p.n !== "AI Auto Bot" && p.n !== "Chưa gán");
        })
        .sort(function (a, b) {
          return b.t - a.t;
        });
      var mx = Math.max.apply(
        null,
        people
          .map(function (p) {
            return p.t;
          })
          .concat([1]),
      );
      var seg = function (v, c, l) {
        return v
          ? '<div class="h-2.5 ' + c + '" style="width:' + (v / mx) * 100 + '%" title="' + l + ": " + v + '"></div>'
          : "";
      };
      var bb = {};
      open.forEach(function (r) {
        var b = r.getAttribute("data-brand");
        bb[b] = (bb[b] || 0) + 1;
      });
      var bl = Object.keys(bb)
        .map(function (k) {
          return [k, bb[k]];
        })
        .sort(function (a, b) {
          return b[1] - a[1];
        });
      var attn = open
        .filter(function (r) {
          return (
            r.getAttribute("data-tag") === "Khẩn cấp" ||
            (st(r) === "new" && r.getAttribute("data-assignee") === "Chưa gán")
          );
        })
        .slice(0, 5);
      return (
        '<div class="grid gap-3 mb-4" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
        kpi("Ticket đang mở", open.length, cnt("new") + " ticket mới · " + un + " chưa giao") +
        kpi(
          "Phản hồi đầu TB",
          fm(cur.resp),
          cur.n + " ticket trong 7 ngày",
          chip(dlt(cur.resp, prv.resp), " phút", false),
        ) +
        "</div>" +
        '<div class="grid items-end gap-3 mb-1" style="grid-template-columns:repeat(1,minmax(0,1fr))">' +
        fsw("brand", "Brand", ["Tất cả brand"].concat(bnames()), f.brand) +
        '</div><p class="text-[11px] text-slate-500 mb-4">Tình trạng hiện tại; chỉ số phản hồi tính 7 ngày gần nhất, so với 7 ngày trước đó</p>' +
        '<div class="grid gap-4 mb-4" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="' +
        CARD +
        ' p-4">' +
        head3("Ticket theo trạng thái", "Tất cả ticket trong Hộp thư") +
        bars(
          byS,
          Math.max.apply(
            null,
            byS
              .map(function (p) {
                return p[1];
              })
              .concat([1]),
          ),
        ) +
        "</div>" +
        '<div class="' +
        CARD +
        ' p-4">' +
        head3("Ticket của nhân viên", "Ticket đang mở theo người phụ trách") +
        '<div class="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2 text-[11px] text-slate-600">' +
        KS.map(function (k) {
          return (
            '<span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm ' +
            k[2] +
            '"></i>' +
            k[1] +
            "</span>"
          );
        }).join("") +
        '</div><div class="flex flex-col gap-2">' +
        people
          .map(function (p) {
            return (
              '<div class="flex items-center gap-3 text-xs"><span class="w-28 shrink-0 text-slate-700 font-medium truncate">' +
              E(p.n) +
              '</span><div class="flex-1 flex h-2.5 rounded-full bg-slate-100 overflow-hidden">' +
              KS.map(function (k) {
                return seg(p.c[k[0]], k[2], k[1]);
              }).join("") +
              '</div><span class="w-8 text-right font-bold text-slate-800">' +
              p.t +
              "</span></div>"
            );
          })
          .join("") +
        "</div></div></div>" +
        '<div class="grid gap-4" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="' +
        CARD +
        ' p-4">' +
        head3("Ticket đang mở theo brand", "Brand nào đang tồn nhiều nhất") +
        (bl.length
          ? bars(bl, bl[0][1], "bg-teal-500")
          : '<p class="text-xs text-slate-500">Không có ticket đang mở.</p>') +
        "</div>" +
        '<div class="' +
        CARD +
        ' p-4">' +
        head3("Cần chú ý", "Ticket Khẩn cấp đang mở và ticket mới chưa ai nhận") +
        (attn.length
          ? '<ul class="flex flex-col divide-y divide-slate-100">' +
            attn
              .map(function (r) {
                var c = cells(r),
                  id = c[1].textContent.trim();
                return (
                  '<li class="py-2 flex items-center justify-between gap-3"><div class="min-w-0"><button type="button" data-a="tk" data-id="' +
                  E(id) +
                  '" class="font-mono font-semibold ' +
                  BL +
                  '">' +
                  E(id) +
                  '</button><span class="ml-2 text-xs text-slate-700">' +
                  E($("span", c[2]).textContent.trim().slice(0, 46)) +
                  '</span></div><span class="shrink-0 text-[11px] text-slate-500">' +
                  E(r.getAttribute("data-brand")) +
                  "</span></li>"
                );
              })
              .join("") +
            "</ul>"
          : '<p class="text-xs text-slate-500">Không có ticket cần chú ý.</p>') +
        "</div></div>"
      );
    }
    function tabSt() {
      var f = D8.f.st,
        n = rng(f.time),
        who = D.users.filter(function (u) {
          return (
            (f.who === "Tất cả nhân viên" || u.name === f.who) && (f.team === "Tất cả team" || inT(u, f.team) || true)
          );
        }),
        all = live(f),
        c = function (a, rs) {
          return (rs || all).filter(function (r) {
            return a.indexOf(st(r)) > -1;
          }).length;
        };
      var done = shut(0, n, f).filter(function (x) {
          return !x.ai;
        }),
        rsp = made(0, n, f).filter(function (x) {
          return !x.ai;
        }),
        mm = M(rsp),
        unassigned = live({ brand: f.brand, team: f.team, who: "Chưa gán" }).filter(function (r) {
          return st(r) !== "closed";
        }).length;
      var rows = who.map(function (u) {
        var ff = { brand: f.brand, team: f.team, who: u.name },
          d = shut(0, n, ff),
          m = M(made(0, n, ff)),
          lv = live(ff);
        return (
          '<tr><td class="px-4 py-2.5"><div class="font-semibold text-slate-900">' +
          E(u.name) +
          '</div><div class="text-[11px] text-slate-500">' +
          E(u.email) +
          '</div></td><td class="px-4 py-2.5">' +
          d.length +
          '</td><td class="px-4 py-2.5">' +
          fm(m.resp) +
          '</td><td class="px-4 py-2.5">' +
          c(["pending-cs", "customer-replied", "new"], lv) +
          '</td><td class="px-4 py-2.5">' +
          c(["processing"], lv) +
          '</td><td class="px-4 py-2.5">' +
          c(["waiting-customer"], lv) +
          "</td></tr>"
        );
      });
      return (
        '<div class="grid gap-3 mb-4" style="grid-template-columns:repeat(5,minmax(0,1fr))">' +
        kpi("Ticket đã xử lý", done.length, "nhân viên đã đóng trong kỳ") +
        kpi("Phản hồi đầu TB", fm(mm.resp), mm.n + " ticket trong kỳ") +
        kpi("Chờ CS", c(["new", "pending-cs", "customer-replied"]), "cần nhân viên trả lời") +
        kpi("Chờ khách", c(["waiting-customer"]), "đang chờ khách phản hồi") +
        kpi("Chưa giao", unassigned, "ticket mở chưa có người phụ trách") +
        "</div>" +
        '<div class="grid items-end gap-3 mb-4" style="grid-template-columns:repeat(4,minmax(0,1fr))">' +
        fsw("time", "Khoảng thời gian", TRS, f.time) +
        fsw("who", "Người", ["Tất cả nhân viên"].concat(unames()), f.who) +
        fsw("team", "Team của ticket", ["Tất cả team"].concat(D.teams), f.team) +
        fsw("brand", "Brand", ["Tất cả brand"].concat(bnames()), f.brand) +
        "</div>" +
        head3(
          "Theo người",
          "Đã xử lý và Phản hồi đầu TB theo kỳ đã chọn; Chờ CS, Đang xử lý, Chờ khách là tình trạng hiện tại",
        ) +
        tbl(
          [
            { h: "Người" },
            { h: "Đã xử lý" },
            { h: "Phản hồi đầu TB" },
            { h: "Chờ CS" },
            { h: "Đang xử lý" },
            { h: "Chờ khách" },
          ],
          rows,
          "Không có nhân viên",
        )
      );
    }
    function tabTk() {
      var f = D8.f.tk,
        n = rng(f.time),
        g = f.group === "Tự động (ngày)" ? (n > 31 ? "Tuần" : "Ngày") : f.group,
        size = g === "Ngày" ? 1 : g === "Tuần" ? 7 : 30,
        nb = Math.floor(n / size) + 1,
        bk = [],
        i;
      for (i = 0; i < nb; i++) {
        var d = new Date();
        d.setDate(d.getDate() - i * size);
        bk.push({
          l:
            g === "Tháng"
              ? "T" + (d.getMonth() + 1)
              : ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2),
          a: 0,
          c: 0,
        });
      }
      var mk = made(0, n, f),
        sk = shut(0, n, f);
      mk.forEach(function (x) {
        var k = Math.floor(x.ago / size);
        if (bk[k]) bk[k].a++;
      });
      sk.forEach(function (x) {
        var k = Math.floor(x.cago / size);
        if (bk[k]) bk[k].c++;
      });
      bk.reverse();
      var pn = n + 1,
        pm = made(pn, pn + n, f),
        ps = shut(pn, pn + n, f),
        m = M(mk),
        lv = live({ brand: f.brand, team: f.team, who: f.who === "Tất cả người" ? "Tất cả" : f.who }).filter(
          function (r) {
            return st(r) !== "closed";
          },
        );
      var cr = mk.length ? Math.round((sk.length / mk.length) * 100) : null,
        ct = avg(
          sk.map(function (x) {
            return x.cd;
          }),
        ),
        cpt = avg(
          ps.map(function (x) {
            return x.cd;
          }),
        ),
        ro = sk.filter(function (x) {
          return x.reopen;
        }).length;
      bk[bk.length - 1].o = lv.length;
      for (i = bk.length - 2; i >= 0; i--) {
        bk[i].o = Math.max(0, bk[i + 1].o - bk[i + 1].a + bk[i + 1].c);
      }
      var mx0 = Math.max.apply(
          null,
          bk
            .map(function (b) {
              return Math.max(b.a, b.c, b.o);
            })
            .concat([1]),
        ),
        mx = mx0 <= 5 ? 5 : Math.ceil(mx0 / 5) * 5,
        step = Math.ceil(bk.length / 12),
        nbk = bk.length;
      var pts = bk
        .map(function (b, i) {
          return (((i + 0.5) / nbk) * 100).toFixed(2) + "," + (100 - (b.o / mx) * 100).toFixed(2);
        })
        .join(" ");
      var cols = bk
        .map(function (b, i) {
          var side = i < nbk / 2 ? "left:100%;margin-left:2px" : "right:100%;margin-right:2px";
          return (
            '<div class="bk relative flex-1 min-w-0 h-full flex items-end justify-center gap-0.5 px-0.5" tabindex="0" aria-label="' +
            b.l +
            ": " +
            b.a +
            " mới, " +
            b.c +
            " đã đóng, tồn " +
            b.o +
            '">' +
            '<div class="flex-1 max-w-[18px] rounded-t bg-blue-600" style="height:' +
            (b.a ? Math.max(2, (b.a / mx) * 100) : 0) +
            '%"></div><div class="flex-1 max-w-[18px] rounded-t bg-emerald-600" style="height:' +
            (b.c ? Math.max(2, (b.c / mx) * 100) : 0) +
            '%"></div>' +
            '<i class="absolute left-1/2 w-2 h-2 rounded-full bg-[#162B4D] ring-2 ring-white" style="bottom:calc(' +
            ((b.o / mx) * 100).toFixed(2) +
            '% - 4px);transform:translateX(-50%)"></i>' +
            '<div class="tip absolute top-1 z-20 rounded-lg bg-[#162B4D] text-white text-[11px] leading-snug px-2.5 py-1.5 shadow-lg whitespace-nowrap" style="' +
            side +
            '" role="tooltip"><div class="font-bold mb-0.5">' +
            b.l +
            '</div><div><i class="inline-block w-2 h-2 rounded-sm bg-blue-400 mr-1.5"></i>Ticket mới: <b>' +
            b.a +
            '</b></div><div><i class="inline-block w-2 h-2 rounded-sm bg-emerald-400 mr-1.5"></i>Đã đóng: <b>' +
            b.c +
            '</b></div><div><i class="inline-block w-2 h-2 rounded-full bg-white mr-1.5"></i>Tồn cuối kỳ: <b>' +
            b.o +
            "</b></div></div></div>"
          );
        })
        .join("");
      var grp = function (label, rows) {
        var th = [
          { h: label },
          { h: "Mới" },
          { h: "Đã đóng" },
          { h: "Tỉ lệ đóng" },
          { h: "Thời gian đóng TB" },
          { h: "Đang mở" },
        ];
        return tbl(
          th,
          rows.map(function (r) {
            var a = made(0, n, r.ff),
              c = shut(0, n, r.ff);
            return (
              '<tr><td class="px-4 py-2.5 font-semibold text-slate-900">' +
              E(r.name) +
              '</td><td class="px-4 py-2.5">' +
              a.length +
              '</td><td class="px-4 py-2.5">' +
              c.length +
              '</td><td class="px-4 py-2.5">' +
              (a.length ? Math.round((c.length / a.length) * 100) + "%" : "—") +
              '</td><td class="px-4 py-2.5">' +
              fd(
                avg(
                  c.map(function (x) {
                    return x.cd;
                  }),
                ),
              ) +
              '</td><td class="px-4 py-2.5">' +
              r.open +
              "</td></tr>"
            );
          }),
          "Không có dữ liệu",
        );
      };
      var brs = (f.brand === "Tất cả brand" ? bnames() : [f.brand]).map(function (b) {
        var ff = { brand: b, team: f.team, who: f.who };
        return {
          name: b,
          ff: ff,
          open: live(ff).filter(function (r) {
            return st(r) !== "closed";
          }).length,
        };
      });
      var ppl = (f.who === "Tất cả người" ? unames().concat(["AI Auto Bot", "Chưa gán"]) : [f.who]).map(function (p) {
        var ff = { brand: f.brand, team: f.team, who: p };
        return {
          name: p,
          ff: ff,
          open: live(ff).filter(function (r) {
            return st(r) !== "closed";
          }).length,
        };
      });
      return (
        '<div class="grid gap-3 mb-4" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
        kpi("Ticket mới", mk.length, "so với kỳ trước " + pm.length, chip(dlt(mk.length, pm.length), "", false)) +
        kpi("Đã đóng", sk.length, "tỉ lệ đóng " + (cr == null ? "—" : cr + "%") + " so với ticket mới") +
        kpi("Thời gian đóng TB", fd(ct), "kỳ trước " + fd(cpt)) +
        kpi(
          "Mở lại",
          ro,
          sk.length
            ? Math.round((ro / sk.length) * 1000) / 10 + "% ticket đã đóng bị khách mở lại"
            : "chưa có ticket đóng",
        ) +
        kpi("Phản hồi đầu TB", fm(m.resp), m.n + " ticket trong kỳ") +
        kpi("Đang mở hiện tại", lv.length, "ảnh chụp tại thời điểm xem") +
        "</div>" +
        '<div class="grid items-end gap-3 mb-4" style="grid-template-columns:repeat(5,minmax(0,1fr))">' +
        fsw("time", "Khoảng thời gian", TRS, f.time) +
        fsw("group", "Gom theo", ["Tự động (ngày)", "Ngày", "Tuần", "Tháng"], f.group) +
        fsw("who", "Người được giao", ["Tất cả người", "Chưa gán", "AI Auto Bot"].concat(unames()), f.who) +
        fsw("team", "Team của ticket", ["Tất cả team"].concat(D.teams), f.team) +
        fsw("brand", "Brand", ["Tất cả brand"].concat(bnames()), f.brand) +
        "</div>" +
        '<div class="' +
        CARD +
        ' p-4 mb-4"><style>.bk .tip{display:none}.bk:hover .tip,.bk:focus .tip{display:block}.bk:hover,.bk:focus{background:rgb(241 245 249);outline:none}</style>' +
        head3(
          "Ticket mới, đã đóng và tồn theo " + g.toLowerCase(),
          "Rê chuột vào một mốc để xem số liệu. Cột: ticket mới và đã đóng. Đường: số ticket đang mở cuối mỗi mốc.",
        ) +
        '<div class="flex gap-2"><div class="flex flex-col justify-between h-44 w-6 text-right text-[10px] text-slate-500" aria-hidden="true"><span>' +
        mx +
        "</span><span>" +
        Math.round(mx / 2) +
        '</span><span>0</span></div><div class="flex-1 min-w-0"><div class="relative h-44 border-b border-slate-200"><div class="absolute inset-x-0 top-0 border-t border-slate-100"></div><div class="absolute inset-x-0 top-1/2 border-t border-slate-100"></div>' +
        '<div role="img" aria-label="Biểu đồ cột và đường: ticket mới, đã đóng và tồn theo ' +
        g.toLowerCase() +
        '" class="absolute inset-0 flex items-end">' +
        cols +
        "</div>" +
        '<svg class="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="' +
        pts +
        '" fill="none" stroke="#162B4D" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></div>' +
        '<div class="flex mt-1.5" aria-hidden="true">' +
        bk
          .map(function (b, i) {
            return (
              '<span class="flex-1 min-w-0 text-center text-[10px] text-slate-500 truncate">' +
              ((nbk - 1 - i) % step === 0 ? b.l : "") +
              "</span>"
            );
          })
          .join("") +
        "</div></div></div>" +
        '<div class="flex flex-wrap items-center gap-4 mt-2 text-[11px] text-slate-600"><span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-blue-600"></i>Ticket mới</span><span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-emerald-600"></i>Đã đóng</span><span class="flex items-center gap-1"><i class="w-4 h-0.5 bg-[#162B4D]"></i>Tồn cuối kỳ</span></div></div>' +
        '<div class="flex flex-col gap-4"><div>' +
        head3("Theo brand", "Cột Đang mở là tình trạng hiện tại") +
        grp("Brand", brs) +
        "</div><div>" +
        head3("Theo người được giao", "Ticket chưa giao nằm ở dòng Chưa gán") +
        grp("Người", ppl) +
        "</div></div>"
      );
    }
    function draw() {
      var t = D8.tab;
      crumb[4].textContent = t;
      sec.innerHTML =
        head("Dashboard") +
        '<div class="flex rounded-xl border border-slate-300 bg-slate-100 p-1 gap-1 mb-4" role="tablist">' +
        [
          ["Tổng quan", "dashboard"],
          ["Nhân viên", "badge"],
          ["Ticket", "confirmation_number"],
        ]
          .map(function (x) {
            var on = x[0] === t;
            return (
              '<button type="button" role="tab" aria-selected="' +
              on +
              '" data-a="tab" data-t="' +
              x[0] +
              '" class="flex-1 h-9 inline-flex items-center justify-center gap-2 rounded-lg text-xs font-bold transition-colors ' +
              (on ? "bg-[#D6E4F5] text-[#162B4D]" : "text-slate-600 hover:bg-white") +
              '"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">' +
              x[1] +
              "</span>" +
              x[0] +
              "</button>"
            );
          })
          .join("") +
        "</div><div data-body>" +
        (t === "Tổng quan" ? tabOv() : t === "Nhân viên" ? tabSt() : tabTk()) +
        '</div><p class="mt-3 text-[11px] text-slate-500">Tình trạng hiện tại (Chờ CS, Chờ khách, Đang mở) lấy từ Hộp thư; số liệu theo kỳ (phản hồi đầu, ticket mới và đóng) là dữ liệu mô phỏng.</p>';
    }
    sec.addEventListener("change", function (e) {
      var s = e.target.closest("[data-f]");
      if (!s) return;
      D8.f[D8.tab === "Tổng quan" ? "ov" : D8.tab === "Nhân viên" ? "st" : "tk"][s.getAttribute("data-f")] = s.value;
      draw();
    });
    sbind(sec, function (a, b) {
      if (a === "tab") {
        D8.tab = b.getAttribute("data-t");
        draw();
      } else if (a === "tk") gotoTicket(b.getAttribute("data-id"));
    });
    SCR.UC_8.draw = draw;
    draw();
  }

  // ---------- Khởi tạo các màn ----------
  [
    ["UC_4", "Cấu hình", "Chia ticket", chia4],
    ["UC_8", "Dashboard", "Tổng quan", dash8],
    ["UC_5", "Cấu hình", "Kết nối email", conn5],
    ["UC_7", "Cấu hình", "Người dùng & Teams", users7],
    ["UC_6", "Cấu hình", "Hoạt động AI", ai6],
    ["9.1", "Cấu hình", "Tag", tag91],
    ["9.2", "Cấu hình", "Brand & Platform", brand92],
    ["9.3", "Cấu hình", "Lịch nghỉ", off93],
    ["9.4", "Cấu hình", "Câu trả lời mẫu", macro94],
  ].forEach(function (p) {
    mk(p[0], p[1], p[2], p[3]);
  });
  window.__scr = { D: D, CH: CH };

  // ===================== Bổ sung bám sát Activity Diagram: UC_2, UC_3, UC_3.1, UC_10, UC_11 =====================
  var fabGone = false,
    curUser = null,
    PASS = "1234",
    EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
  function isLead() {
    return !curUser || curUser.role !== "Nhân viên";
  }
  function allowed(r) {
    return r === "login" || r === "inbox" || r === "UC_1" || isLead();
  }
  function authUser(email, pw) {
    var q = String(email).trim().toLowerCase(),
      u =
        q === "admin"
          ? D.users[0]
          : D.users.filter(function (x) {
              return x.email.toLowerCase() === q;
            })[0];
    return u && u.active && pw === (u.pw || PASS) ? u : null;
  }
  function ini(n) {
    var p = String(n).trim().split(/\s+/);
    return ((p[0] || "").charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : "")).toUpperCase();
  }
  function setIdentity(u) {
    curUser = u;
    ME = u ? u.name : ME;
    if (!u) return;
    vInbox.classList.toggle("staff-workspace", u.role === "Nhân viên");
    $("#hdr-av").textContent = ini(u.name);
    $("#hdr-name").textContent = u.name;
    $("#side-av").textContent = ini(u.name);
    $("#side-name").textContent = u.name;
    $("#side-email").textContent = u.email;
    navLinks.forEach(function (a) {
      var uc = ucOf(a);
      a.hidden = !allowed(uc === "UC_3" ? "inbox" : uc);
    });
  }
  function macroFits(m, brand) {
    return m.scope === "Tất cả brand" || m.scope === brand;
  }

  // ---------- UC_2: ẩn nút nổi Hỏi AI Agent ----------
  function resetFab() {
    $("#chat-fab-wrap").classList.remove("mini");
    $("#chat-fab-wrap").hidden = false;
  }
  $("#chat-fab-x").addEventListener("click", function (e) {
    e.stopPropagation();
    $("#chat-fab-wrap").classList.add("mini");
  });

  // ---------- UC_3: danh sách ticket nhóm theo Brand ----------
  function regroup() {
    $$("tr.brand-group", tbody).forEach(function (r) {
      r.remove();
    });
    var order = bnames(),
      rows = $$("tr.ticket-row", tbody),
      empty = $("#empty-ticket-state"),
      emptyRow = empty ? empty.closest("tr") : null;
    rows
      .map(function (r, i) {
        var k = order.indexOf(r.getAttribute("data-brand"));
        return { r: r, i: i, k: k < 0 ? 999 : k };
      })
      .sort(function (a, b) {
        return a.k - b.k || a.i - b.i;
      })
      .forEach(function (o) {
        tbody.appendChild(o.r);
      });
    if (emptyRow) tbody.appendChild(emptyRow);
    var seen = {};
    $$("tr.ticket-row", tbody).forEach(function (r) {
      var b = r.getAttribute("data-brand");
      if (seen[b]) return;
      seen[b] = 1;
      var g = document.createElement("tr");
      g.className = "brand-group";
      g.setAttribute("data-g", b);
      g.innerHTML =
        '<td colspan="13" class="px-4 py-1.5 bg-slate-100 border-y border-slate-200"><span class="text-[11px] font-bold uppercase tracking-wider text-slate-600">' +
        E(b) +
        '</span> <span data-gc class="ml-1.5 text-[11px] font-semibold text-slate-500"></span></td>';
      tbody.insertBefore(g, r);
    });
    window.__grp();
  }
  window.__grp = function () {
    var cnt = {};
    $$("tr.ticket-row", tbody).forEach(function (r) {
      if (r.style.display !== "none") {
        var b = r.getAttribute("data-brand");
        cnt[b] = (cnt[b] || 0) + 1;
      }
    });
    $$("tr.brand-group", tbody).forEach(function (g) {
      var n = cnt[g.getAttribute("data-g")] || 0;
      g.style.display = n ? "" : "none";
      $("[data-gc]", g).textContent = "(" + n + ")";
    });
  };

  // ---------- Bộ lọc Hộp thư lấy dữ liệu từ Brand, Người dùng, Tag đang cấu hình ----------
  function syncFilters() {
    var src = {
      brand: D.brands
        .filter(function (b) {
          return b.active;
        })
        .map(function (b) {
          return b.name;
        }),
      assignee: unames().concat(["AI Auto Bot", "Chưa gán"]),
      tag: D.tags.map(function (t) {
        return t.name;
      }),
    };
    Object.keys(src).forEach(function (k) {
      var g = groups.filter(function (x) {
          return x.getAttribute("data-filter-type") === k;
        })[0],
        menu = $(".filter-menu", g),
        opts = $$(".filter-option", g),
        tpl = opts[1].cloneNode(true);
      var cur = $(".filter-btn-label", g).textContent;
      opts.slice(1).forEach(function (o) {
        o.remove();
      });
      src[k].forEach(function (v) {
        var o = tpl.cloneNode(true);
        o.setAttribute("data-value", v);
        $("span", o).textContent = v;
        $(".check-icon", o).classList.add("hidden");
        o.classList.remove("active", "font-semibold");
        menu.appendChild(o);
        o.addEventListener("click", function (e) {
          e.stopPropagation();
          setFilter(k, v);
          closeMenus();
        });
      });
      if (cur !== "Tất cả" && src[k].indexOf(cur) < 0) setFilter(k, "Tất cả");
      else if (cur !== "Tất cả") setFilter(k, cur);
    });
  }

  // ---------- UC_3.1: Tạo ticket ----------
  function nextNum() {
    var mx = 8945;
    $$("tr.ticket-row", tbody).forEach(function (r) {
      var n = +cells(r)[1].textContent.replace(/\D/g, "");
      if (n > mx) mx = n;
    });
    return mx + 1;
  }
  function newRow(o) {
    var tr = document.createElement("tr"),
      id = "#TK-" + o.num,
      c =
        o.status === "closed"
          ? ["Chi tiết", "bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"]
          : o.status === "new"
            ? ["Nhận", "bg-blue-600 hover:bg-blue-700 text-white font-bold"]
            : ["Xử lý", "bg-blue-50 text-blue-700 border border-blue-300 font-semibold"];
    tr.className =
      "ticket-row hover:bg-slate-50/80 transition-colors cursor-pointer group" +
      (o.status === "new" ? " bg-blue-50/30" : "");
    var at = {
      "data-status": o.status,
      "data-brand": o.brand,
      "data-platform": "Email",
      "data-type": "Chưa phân loại",
      "data-category": "Chưa phân loại",
      "data-assignee": o.assignee,
      "data-tag": o.tag,
      "data-mailbox": o.mailbox,
    };
    Object.keys(at).forEach(function (k) {
      tr.setAttribute(k, at[k]);
    });
    var sum = o.body.replace(/\s+/g, " ").trim();
    if (sum.length > 110) sum = sum.slice(0, 107) + "...";
    tr.innerHTML =
      '<td class="py-3 px-3 text-center"><input type="checkbox" class="w-4 h-4 rounded accent-[#162B4D]"></td>' +
      '<td class="py-3 px-3"><span class="font-mono font-bold text-[#162B4D] text-[12.5px]">' +
      id +
      "</span></td>" +
      '<td class="py-3 px-4"><div class="flex flex-col gap-0.5"><span class="font-semibold text-slate-900 text-[13px]">' +
      E(o.subject) +
      '</span><span class="text-slate-600 text-[11px]">' +
      E(sum) +
      "</span></div></td>" +
      '<td class="py-3 px-4"><div class="flex flex-col"><span class="font-semibold text-slate-900">' +
      E(o.name) +
      '</span><span class="text-slate-500 font-mono text-[11px]">' +
      E(o.email) +
      "</span></div></td>" +
      '<td class="py-3 px-3"><span class="px-2 py-0.5 rounded font-semibold text-slate-800 bg-slate-100 border border-slate-200 text-[11px]">' +
      E(o.brand) +
      "</span></td>" +
      '<td class="py-3 px-3"><span class="text-slate-700 font-medium">Email</span></td>' +
      '<td class="py-3 px-3"><span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700">Chưa phân loại</span></td>' +
      '<td class="py-3 px-3"><span class="text-slate-700 font-medium">Chưa phân loại</span></td>' +
      '<td class="py-3 px-3"><span class="px-1.5 py-0.5 rounded text-[10.5px] ' +
      (TAG_CLS[o.tag] || "text-slate-500") +
      '">' +
      E(o.tag) +
      "</span></td>" +
      '<td class="py-3 px-3"><span class="' +
      (o.assignee === "Chưa gán" ? "text-rose-700 font-semibold text-[11.5px]" : "font-medium text-slate-800") +
      '">' +
      E(o.assignee) +
      "</span></td>" +
      '<td class="py-3 px-3 text-center"><span class="px-2 py-0.5 rounded-full font-bold text-[11px] ' +
      ST_CLS[o.status] +
      '">' +
      STL[o.status] +
      "</span></td>" +
      '<td class="py-3 px-3 text-right text-slate-500 text-[11px]">' +
      dtf(Date.now()) +
      "</td>" +
      '<td class="py-3 px-3 text-center sticky right-0 bg-white group-hover:bg-slate-50"><button class="px-2.5 py-1 rounded-md text-[11.5px] ' +
      c[1] +
      '">' +
      c[0] +
      "</button></td>";
    return tr;
  }
  function openCreate() {
    var bs = D.brands
        .filter(function (b) {
          return b.active;
        })
        .map(function (b) {
          return b.name;
        }),
      fb = window.__tf.get().brand,
      b0 = bs.indexOf(fb) > -1 ? fb : bs[0];
    var m = modal("Tạo ticket", "max-w-2xl"),
      stKeys = Object.keys(STL),
      as = ["Chưa gán"].concat(
        D.users
          .filter(function (u) {
            return u.active;
          })
          .map(function (u) {
            return u.name;
          }),
      ),
      tg = ["Chưa gắn"].concat(
        D.tags.map(function (t) {
          return t.name;
        }),
      );
    m.body.className = "px-5 py-4 overflow-y-auto grid grid-cols-2 gap-x-4 gap-y-3 content-start";
    var F = function (f, full) {
      return '<div class="' + (full ? "col-span-2" : "") + '">' + fld(f) + "</div>";
    };
    m.body.innerHTML =
      F({ k: "brand", l: "Brand", t: "select", o: bs, v: b0 }) +
      F({ k: "mailbox", l: "Hộp thư gửi", t: "select", o: ["-"], v: "-", req: 1, inl: 1 }) +
      F({ k: "email", l: "Email khách", ph: "khach@email.com", req: 1, inl: 1 }) +
      F({ k: "name", l: "Tên khách", ph: "Nguyễn Văn B (nếu có)" }) +
      F({ k: "subject", l: "Tiêu đề", ph: "Tiêu đề email gửi khách", req: 1, inl: 1 }, 1) +
      F({ k: "cc", l: "CC", ph: "Nhiều email, cách nhau bằng dấu phẩy", inl: 1 }, 1) +
      F({
        k: "assignee",
        l: "Người phụ trách",
        t: "select",
        o: as,
        v: curUser && as.indexOf(curUser.name) > -1 ? curUser.name : "Chưa gán",
      }) +
      F({
        k: "status",
        l: "Trạng thái ban đầu",
        t: "select",
        o: stKeys.map(function (k) {
          return STL[k];
        }),
        v: STL["waiting-customer"],
      }) +
      '<div class="col-span-2 relative"><label class="flex flex-col gap-1"><span class="' +
      LBL +
      '">Câu trả lời mẫu</span><input data-k="macroq" id="ct-macro" type="text" autocomplete="off" placeholder="Gõ tên, phím tắt hoặc nội dung rồi chọn" class="' +
      INP +
      '"></label><ul id="ct-macro-list" hidden class="absolute left-0 right-0 top-full mt-1 z-10 max-h-44 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-xs"></ul></div>' +
      F({ k: "body", l: "Nội dung email", t: "textarea", rows: 7, ph: "Nội dung gửi cho khách", req: 1, inl: 1 }, 1) +
      F({ k: "tag", l: "Tag", t: "select", o: tg, v: "Chưa gắn" });
    var bsel = $("[data-k=brand]", m.body),
      msel = $("[data-k=mailbox]", m.body),
      mq = $("#ct-macro", m.body),
      ml = $("#ct-macro-list", m.body),
      body = $("[data-k=body]", m.body);
    function boxes() {
      var br = bsel.value,
        l = D.conn
          .filter(function (c) {
            return c.brand === br;
          })
          .map(function (c) {
            return c.email;
          });
      msel.innerHTML = "";
      (l.length ? l : [""]).forEach(function (x) {
        var o = document.createElement("option");
        o.value = x;
        o.textContent = x || "Brand chưa kết nối email";
        msel.appendChild(o);
      });
    }
    function macros() {
      var br = bsel.value,
        q = mq.value;
      return D.macros
        .filter(function (x) {
          return macroFits(x, br) && has(x.name + " " + x.key + " " + x.text, q);
        })
        .slice(0, 8);
    }
    function showMacros() {
      var l = macros();
      ml.innerHTML = "";
      l.forEach(function (x) {
        var li = h("li", "px-3 py-1.5 cursor-pointer hover:bg-blue-50 flex flex-col");
        li.setAttribute("role", "option");
        li.appendChild(h("span", "font-semibold text-slate-900", x.key + "  " + x.name));
        li.appendChild(h("span", "text-[11px] text-slate-500 truncate", x.text.replace(/\s+/g, " ")));
        li.addEventListener("mousedown", function (e) {
          e.preventDefault();
          body.value = x.text;
          mq.value = x.key + "  " + x.name;
          ml.hidden = true;
          clearFe(body);
        });
        ml.appendChild(li);
      });
      if (!l.length) ml.appendChild(h("li", "px-3 py-2 text-slate-500", "Không có câu trả lời mẫu phù hợp"));
      ml.hidden = false;
    }
    bsel.addEventListener("change", function () {
      boxes();
      mq.value = "";
      ml.hidden = true;
    });
    boxes();
    mq.addEventListener("input", showMacros);
    mq.addEventListener("focus", showMacros);
    mq.addEventListener("blur", function () {
      ml.hidden = true;
    });
    function clearFe(el) {
      if (!el || !el.classList) return;
      el.classList.remove("border-rose-400");
      var l = el.closest("label"),
        x = l && $("[data-fe]", l);
      if (x) {
        x.hidden = true;
        x.textContent = "";
      }
    }
    function setFe(k, msg) {
      var el = $("[data-k=" + k + "]", m.body);
      el.classList.add("border-rose-400");
      var x = $("[data-fe]", el.closest("label"));
      x.innerHTML = '<span class="material-symbols-outlined text-[14px]">error</span><span></span>';
      x.lastChild.textContent = msg;
      x.hidden = false;
    }
    m.body.addEventListener("input", function (e) {
      clearFe(e.target);
    });
    m.body.addEventListener("change", function (e) {
      clearFe(e.target);
    });
    m.ft.appendChild(btn("Hủy", BG, closeModal));
    var ok = btn("Tạo và gửi", BP);
    m.ft.appendChild(ok);
    ok.addEventListener("click", function () {
      var v = vals(m.body),
        bad = 0;
      $$("[data-k]", m.body).forEach(clearFe);
      var chk = function (k, msg) {
        bad++;
        setFe(k, msg);
      };
      if (!String(v.mailbox || "").trim()) chk("mailbox", "Brand chưa kết nối email, chưa có Hộp thư gửi");
      if (!v.email.trim()) chk("email", "Vui lòng nhập Email khách");
      else if (!EMAIL_RE.test(v.email.trim())) chk("email", "Email không đúng định dạng, ví dụ khach@email.com");
      if (!v.subject.trim()) chk("subject", "Vui lòng nhập Tiêu đề");
      var cc = v.cc
        .split(/[,;]/)
        .map(function (x) {
          return x.trim();
        })
        .filter(Boolean);
      var ccBad = cc.filter(function (x) {
        return !EMAIL_RE.test(x);
      });
      if (ccBad.length) chk("cc", "Email CC không đúng định dạng: " + ccBad.join(", "));
      if (!v.body.trim()) chk("body", "Vui lòng nhập Nội dung email");
      if (bad) {
        var f1 = $(".border-rose-400", m.body);
        if (f1) f1.focus();
        return;
      }
      var st = stKeys.filter(function (k) {
          return STL[k] === v.status;
        })[0],
        num = nextNum(),
        br = brandOf(v.brand),
        sig = br.sig || v.brand + " Support Team";
      var tr = newRow({
        num: num,
        status: st,
        brand: v.brand,
        mailbox: v.mailbox,
        assignee: v.assignee,
        tag: v.tag,
        subject: v.subject.trim(),
        body: v.body,
        name: v.name.trim() || v.email.trim().split("@")[0],
        email: v.email.trim(),
      });
      tbody.insertBefore(tr, tbody.firstChild);
      U["#TK-" + num] = {
        thread: [
          {
            who: "nv",
            name: v.assignee === "Chưa gán" ? ME : v.assignee,
            time: nowT(),
            text: v.body.replace(/\s+$/, "") + "\n\n" + sig,
            id: 1,
          },
        ],
        analysis: null,
        expanded: false,
        orders: null,
        pick: {},
      };
      regroup();
      window.__tf.refresh();
      // theo AD UC_3.1: tạo ticket, đưa email đầu tiên vào hàng gửi -> đóng form và hiển thị ticket mới trong Hộp thư
      closeModal();
      showInInbox({});
      regroup();
      window.__tf.refresh();
      tr.classList.add("ring-2", "ring-inset", "ring-blue-400");
      setTimeout(function () {
        tr.classList.remove("ring-2", "ring-inset", "ring-blue-400");
      }, 3000);
      tr.scrollIntoView({ block: "nearest" });
      toast("Đã tạo ticket #TK-" + num + " và đưa email đầu tiên vào hàng gửi");
      setTimeout(function () {
        toast("Đã gửi email #TK-" + num + " cho " + v.email.trim());
      }, 2200);
    });
    $("[data-k=email]", m.body).focus();
  }
  $("#btn-open-create-drawer").addEventListener("click", openCreate);
  regroup();

  // ---------- Thu gọn / mở rộng thanh bên (mọi màn hình trừ đăng nhập) ----------
  (function () {
    var as = $("aside");
    if (!as) return;
    var hd = as.firstElementChild.firstElementChild;
    hd.classList.add("sb-head");
    hd.firstElementChild.lastElementChild.classList.add("sb-txt");
    var sec = $$("div", as).filter(function (d) {
      return d.textContent.trim() === "Cấu hình" && !d.children.length;
    })[0];
    if (sec) sec.classList.add("sb-sec");
    var us = $("#side-av", as).parentNode;
    us.classList.add("sb-user");
    us.lastElementChild.classList.add("sb-txt");
    var lo = $$("a", as).filter(function (a) {
      return /Đăng xuất/.test(a.textContent);
    })[0];
    lo.classList.add("sb-logout");
    lo.title = "Đăng xuất";
    $$("span", lo).forEach(function (x) {
      if (x.textContent.trim() === "Đăng xuất") x.classList.add("sb-txt");
    });
    $$("nav a", as).forEach(function (a) {
      a.title = a.lastElementChild.textContent.trim();
    });
    var b = h(
      "button",
      "sidebar-edge-toggle",
    );
    b.type = "button";
    b.id = "sb-toggle";
    function paint(min) {
      as.classList.toggle("sb-min", min);
      b.setAttribute("aria-expanded", String(!min));
      b.setAttribute("aria-label", min ? "Mở rộng thanh bên" : "Thu gọn thanh bên");
      b.title = min ? "Mở rộng thanh bên" : "Thu gọn thanh bên";
      b.innerHTML =
        '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">' +
        (min ? "chevron_right" : "chevron_left") +
        "</span>";
    }
    b.addEventListener("click", function () {
      paint(!as.classList.contains("sb-min"));
    });
    as.appendChild(b);
    paint(false);
  })();

  // ---------- Cột Thời gian của Hộp thư: hiển thị giờ + ngày cụ thể ----------
  $$("tr.ticket-row", tbody).forEach(function (r, i) {
    var c = r.children[11];
    if (!c) return;
    var m = /(\d+)\s*(phút|giờ|ngày)/.exec(c.textContent),
      ms = m ? +m[1] * { phút: 60000, giờ: 3600000, ngày: 86400000 }[m[2]] : 0;
    c.textContent = dtf(Date.now() - ms - (((i * 37) % 50) + 5) * 1000);
  });

  go("login");
  window.__proto = {
    go: go,
    state: function () {
      return { route: route, loggedIn: loggedIn };
    },
  };
})();
