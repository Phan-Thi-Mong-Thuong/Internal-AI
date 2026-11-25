document.addEventListener("DOMContentLoaded", function () {
  var currentTab = "all";
  var activeFilters = {
    brand: "Tất cả",
    platform: "Tất cả",
    type: "Tất cả",
    category: "Tất cả",
    assignee: "Tất cả",
    tag: "Tất cả",
  };
  var searchKeyword = "";
  window.__tf = {
    set: function (k, v) {
      activeFilters[k] = v;
      applyAllFilters();
    },
    get: function () {
      return activeFilters;
    },
    refresh: function () {
      updateTabCounts();
      applyAllFilters();
    },
  };
  function updateTabCounts() {
    var rows = document.querySelectorAll("#ticket-list tr.ticket-row");
    var counts = {
      all: rows.length,
      new: 0,
      "pending-cs": 0,
      processing: 0,
      "customer-replied": 0,
      "waiting-customer": 0,
      closed: 0,
    };
    rows.forEach(function (row) {
      var st = row.getAttribute("data-status");
      if (counts[st] !== undefined) {
        counts[st]++;
      }
    });
    for (var key in counts) {
      var el = document.getElementById("count-tab-" + key);
      if (el) el.textContent = counts[key];
    }
    var activeBadge = document.getElementById("active-tickets-count");
    if (activeBadge) activeBadge.textContent = counts.all;
  }
  function getTabName(tabKey) {
    switch (tabKey) {
      case "new":
        return "Mới";
      case "pending-cs":
        return "Chờ CS";
      case "processing":
        return "Đang xử lý";
      case "customer-replied":
        return "Khách trả lời";
      case "waiting-customer":
        return "Chờ khách";
      case "closed":
        return "Đã đóng";
      default:
        return "Tất cả";
    }
  }
  function applyAllFilters() {
    var rows = document.querySelectorAll("#ticket-list tr.ticket-row");
    var visibleCount = 0;
    rows.forEach(function (row) {
      var status = row.getAttribute("data-status") || "";
      var brand = row.getAttribute("data-brand") || "";
      var platform = row.getAttribute("data-platform") || "";
      var type = row.getAttribute("data-type") || "";
      var category = row.getAttribute("data-category") || "";
      var assignee = row.getAttribute("data-assignee") || "";
      var tag = row.getAttribute("data-tag") || "";
      var text = row.innerText.toLowerCase();
      var matchTab = currentTab === "all" || status === currentTab;
      var matchBrand =
        activeFilters.brand === "Tất cả" || brand.includes(activeFilters.brand) || activeFilters.brand.includes(brand);
      var matchPlatform =
        activeFilters.platform === "Tất cả" ||
        platform.includes(activeFilters.platform) ||
        activeFilters.platform.includes(platform);
      var matchType =
        activeFilters.type === "Tất cả" || type.includes(activeFilters.type) || activeFilters.type.includes(type);
      var matchCategory =
        activeFilters.category === "Tất cả" ||
        category.includes(activeFilters.category) ||
        activeFilters.category.includes(category);
      var matchAssignee =
        activeFilters.assignee === "Tất cả" ||
        assignee.includes(activeFilters.assignee) ||
        activeFilters.assignee.includes(assignee);
      var matchTag =
        activeFilters.tag === "Tất cả" || tag.includes(activeFilters.tag) || activeFilters.tag.includes(tag);
      var matchSearch = !searchKeyword || text.includes(searchKeyword);
      if (
        matchTab &&
        matchBrand &&
        matchPlatform &&
        matchType &&
        matchCategory &&
        matchAssignee &&
        matchTag &&
        matchSearch
      ) {
        row.style.display = "";
        visibleCount++;
      } else {
        row.style.display = "none";
      }
    });
    if (window.__grp) window.__grp();
    var emptyState = document.getElementById("empty-ticket-state");
    if (emptyState) {
      if (visibleCount === 0) {
        emptyState.classList.remove("hidden");
        var emptyTitle = document.getElementById("empty-state-title");
        var emptyDesc = document.getElementById("empty-state-desc");
        if (emptyTitle) {
          emptyTitle.textContent =
            currentTab !== "all"
              ? 'Không có ticket ở trạng thái "' + getTabName(currentTab) + '"'
              : "Không có ticket phù hợp";
        }
        if (emptyDesc) {
          emptyDesc.textContent =
            "Hiện tại không tìm thấy phiếu hỗ trợ nào thỏa mãn bộ lọc hiện tại. Vui lòng chuyển tab hoặc đặt lại bộ lọc.";
        }
      } else {
        emptyState.classList.add("hidden");
      }
    }
    var summary = document.getElementById("pagination-summary");
    var totalRows = rows.length;
    if (summary) {
      if (visibleCount > 0) {
        summary.innerHTML =
          "Hiển thị <strong>1 - " +
          visibleCount +
          "</strong> trên tổng <strong>" +
          totalRows +
          "</strong> ticket" +
          (currentTab !== "all" ? " (Trạng thái: <strong>" + getTabName(currentTab) + "</strong>)" : "");
      } else {
        summary.innerHTML = "Hiển thị <strong>0</strong> trên tổng <strong>" + totalRows + "</strong> ticket";
      }
    }
  }
  var tabs = document.querySelectorAll("#status-tabs-container .status-tab");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) {
        t.classList.remove("active", "bg-[#D6E4F5]", "text-[#162B4D]", "font-bold", "shadow-xs");
        t.classList.add("text-slate-700", "font-medium", "hover:bg-white");
        var badge = t.querySelector("span:nth-child(2)");
        if (badge) {
          badge.classList.remove("!bg-white", "!text-[#162B4D]");
          if (t.getAttribute("data-status") === "all") {
            badge.classList.add("bg-slate-100", "text-slate-700");
          }
        }
      });
      tab.classList.add("active", "bg-[#D6E4F5]", "text-[#162B4D]", "font-bold", "shadow-xs");
      tab.classList.remove("text-slate-700", "font-medium", "hover:bg-slate-100", "hover:bg-white");
      var activeBadge = tab.querySelector("span:nth-child(2)");
      if (activeBadge) {
        activeBadge.classList.add("!bg-white", "!text-[#162B4D]");
      }
      currentTab = tab.getAttribute("data-status");
      applyAllFilters();
    });
  });
  var searchInput = document.getElementById("table-search");
  var btnClearSearch = document.getElementById("btn-clear-search");
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      searchKeyword = this.value.trim().toLowerCase();
      if (btnClearSearch) {
        if (searchKeyword) btnClearSearch.classList.remove("hidden");
        else btnClearSearch.classList.add("hidden");
      }
      applyAllFilters();
    });
  }
  if (btnClearSearch) {
    btnClearSearch.addEventListener("click", function () {
      searchInput.value = "";
      searchKeyword = "";
      btnClearSearch.classList.add("hidden");
      applyAllFilters();
    });
  }
  var emptyResetBtn = document.getElementById("btn-empty-reset-filters");
  if (emptyResetBtn) {
    emptyResetBtn.addEventListener("click", function () {
      var allTab = document.querySelector('#status-tabs-container .status-tab[data-status="all"]');
      if (allTab) allTab.click();
    });
  }
  var originalSubmitBtn = document.getElementById("btn-submit-ticket");
  if (originalSubmitBtn) {
    originalSubmitBtn.addEventListener("click", function () {
      setTimeout(function () {
        updateTabCounts();
        applyAllFilters();
      }, 300);
    });
  }
  updateTabCounts();
  applyAllFilters();
});
