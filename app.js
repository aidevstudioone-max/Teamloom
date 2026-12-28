const EMPLOYEES_KEY = "teamloom_employees";
const ATTENDANCE_KEY = "teamloom_attendance";
const LEAVE_KEY = "teamloom_leave_requests";
const PAYROLL_KEY = "teamloom_payroll";
const FORMER_KEY = "teamloom_former_employees";
const LAST_NUMBERS_KEY = "teamloom_last_numbers";
const REPAIRED_KEY = "teamloom_repaired";

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const DAY_LABELS = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" };
const AVATAR_COLORS = ["#4F46E5", "#0EA5A0", "#E0A030", "#DC4C4C", "#8B5CF6", "#059669", "#DB2777", "#2563EB"];
const STATUS_CYCLE = { P: "A", A: "L", L: "P" };

let currentDeptFilter = "All";
let viewWeek = null; // Monday of the week shown in Attendance; null = this week
let viewMonth = null; // YYYY-MM shown in Payroll; null = this month
let editingId = null;

// ---------- Date helpers ----------
// Builds YYYY-MM-DD from local date fields (not toISOString, which converts
// to UTC and shifts the date back a day in any timezone ahead of UTC).
function isoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
function todayISO() {
  return isoDate(new Date());
}
function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sun
  const diff = day === 0 ? -6 : 1 - day; // back to Monday
  return addDays(d, diff);
}
function getWeekStartISO(date) {
  return isoDate(getWeekStart(date));
}
function getDayKey(date) {
  const idx = new Date(date).getDay(); // 0=Sun..6=Sat
  return DAY_KEYS[(idx + 6) % 7]; // shift so 0=mon..6=sun
}
function dayKeyToDate(weekStartISO, dayKey) {
  const offset = DAY_KEYS.indexOf(dayKey);
  return isoDate(addDays(new Date(weekStartISO + "T00:00:00"), offset));
}
function formatDateRange(start, end) {
  const opts = { day: "numeric", month: "short" };
  const s = new Date(start + "T00:00:00").toLocaleDateString("en-IN", opts);
  const e = new Date(end + "T00:00:00").toLocaleDateString("en-IN", opts);
  return start === end ? s : `${s} – ${e}`;
}
function formatCurrency(n) {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}
function getCurrentMonthKey() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}
function monthLabel(key) {
  return new Date(key + "-01T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}
// Names go into quoted attributes too, so quotes must not close them.
function attr(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

// ---------- localStorage ----------
function loadEmployees() {
  return JSON.parse(localStorage.getItem(EMPLOYEES_KEY) || "[]");
}
function saveEmployees(list) {
  localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(list));
}
function loadAttendance() {
  return JSON.parse(localStorage.getItem(ATTENDANCE_KEY) || "{}");
}
function saveAttendance(obj) {
  localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(obj));
}
function loadLeaveRequests() {
  return JSON.parse(localStorage.getItem(LEAVE_KEY) || "[]");
}
function saveLeaveRequests(list) {
  localStorage.setItem(LEAVE_KEY, JSON.stringify(list));
}
function loadPayroll() {
  return JSON.parse(localStorage.getItem(PAYROLL_KEY) || "{}");
}
function savePayroll(obj) {
  localStorage.setItem(PAYROLL_KEY, JSON.stringify(obj));
}

// People who left. Kept so that their old payslips, leave and attendance still open.
function loadFormer() {
  return JSON.parse(localStorage.getItem(FORMER_KEY) || "[]");
}
function findPerson(id) {
  return loadEmployees().find((e) => e.id === id) || loadFormer().find((e) => e.id === id);
}
const idNumber = (id) => parseInt(String(id).replace(/\D/g, ""), 10) || 0;
// Numbers only go up, so nobody is ever given a number that was used before.
function nextId(prefix, usedIds) {
  const last = JSON.parse(localStorage.getItem(LAST_NUMBERS_KEY) || "{}");
  const n = Math.max(99, last[prefix] || 0, ...usedIds.map(idNumber)) + 1;
  last[prefix] = n;
  localStorage.setItem(LAST_NUMBERS_KEY, JSON.stringify(last));
  return prefix + "-" + n;
}
function nextEmployeeId() {
  return nextId("EMP", [...loadEmployees(), ...loadFormer()].map((e) => e.id));
}

// ---------- Seeding ----------
function seedEmployeesIfEmpty() {
  if (localStorage.getItem(EMPLOYEES_KEY) !== null) return;
  const T = new Date();
  const seed = [
    { name: "Aditi Kulkarni", role: "Senior Engineer", department: "Engineering", email: "aditi.kulkarni@example.com" },
    { name: "Rohan Sharma", role: "Sales Executive", department: "Sales", email: "rohan.sharma@example.com" },
    { name: "Meera Joshi", role: "Product Designer", department: "Design", email: "meera.joshi@example.com" },
    { name: "Karthik Reddy", role: "Backend Engineer", department: "Engineering", email: "karthik.reddy@example.com" },
    { name: "Simran Kaur", role: "Sales Manager", department: "Sales", email: "simran.kaur@example.com" },
    { name: "Devansh Patel", role: "Operations Lead", department: "Operations", email: "devansh.patel@example.com" },
    { name: "Ananya Iyer", role: "UX Designer", department: "Design", email: "ananya.iyer@example.com" },
    { name: "Vikram Nair", role: "Frontend Engineer", department: "Engineering", email: "vikram.nair@example.com" },
    { name: "Pooja Menon", role: "Operations Associate", department: "Operations", email: "pooja.menon@example.com" },
    { name: "Arjun Malhotra", role: "Sales Executive", department: "Sales", email: "arjun.malhotra@example.com" },
  ].map((e, i) => ({ id: "EMP-" + (100 + i), joinDate: isoDate(addDays(T, -200 + i * 11)), ...e }));
  saveEmployees(seed);
}

const isWeekend = (dk) => dk === "sat" || dk === "sun";
// Makes sure a week has a row for everyone. Days start as "not marked"; only approved leave is filled in.
function ensureWeek(weekKey) {
  const attendance = loadAttendance();
  const week = attendance[weekKey] || (attendance[weekKey] = {});
  let changed = false;
  loadEmployees().forEach((emp) => {
    if (week[emp.id]) return;
    const days = {};
    DAY_KEYS.forEach((dk) => { days[dk] = isWeekend(dk) ? "-" : "U"; });
    week[emp.id] = days;
    fillLeave(week, weekKey, emp.id);
    changed = true;
  });
  if (changed) saveAttendance(attendance);
}
function fillLeave(week, weekKey, empId) {
  loadLeaveRequests().filter((r) => r.status === "approved" && r.employeeId === empId).forEach((r) => {
    DAY_KEYS.forEach((dk) => {
      const d = dayKeyToDate(weekKey, dk);
      if (!isWeekend(dk) && d >= r.startDate && d <= r.endDate) week[empId][dk] = "L";
    });
  });
}
// Sample marks for the demo: last week and this week up to today, on the very first visit only.
function seedSampleAttendance() {
  if (localStorage.getItem(ATTENDANCE_KEY) !== null) return;
  const thisWeek = getWeekStartISO(new Date());
  const today = todayISO();
  [isoDate(addDays(new Date(thisWeek + "T00:00:00"), -7)), thisWeek].forEach((weekKey, w) => {
    ensureWeek(weekKey);
    const attendance = loadAttendance();
    loadEmployees().forEach((emp, i) => DAY_KEYS.forEach((dk, d) => {
      const cell = attendance[weekKey][emp.id];
      if (cell[dk] === "U" && dayKeyToDate(weekKey, dk) <= today) cell[dk] = (i * 3 + d + w) % 13 === 5 ? "A" : "P";
    }));
    saveAttendance(attendance);
  });
}
// Puts right, once, what earlier versions saved in this browser. No person or payment is removed.
function repairSavedData() {
  if (localStorage.getItem(REPAIRED_KEY)) return;
  const employees = loadEmployees();
  let seen = new Set();
  employees.forEach((e) => {
    if (seen.has(e.id)) e.id = nextId("EMP", employees.map((x) => x.id));
    seen.add(e.id);
  });
  saveEmployees(employees);
  const leave = loadLeaveRequests();
  seen = new Set();
  leave.forEach((r) => {
    if (seen.has(r.id)) r.id = nextId("LV", leave.map((x) => x.id));
    seen.add(r.id);
  });
  saveLeaveRequests(leave);
  // Days that have not happened yet cannot be present or absent.
  const attendance = loadAttendance();
  const today = todayISO();
  Object.keys(attendance).forEach((weekKey) => Object.keys(attendance[weekKey]).forEach((empId) => {
    DAY_KEYS.forEach((dk) => {
      if (!isWeekend(dk) && dayKeyToDate(weekKey, dk) > today) attendance[weekKey][empId][dk] = "U";
    });
    fillLeave(attendance[weekKey], weekKey, empId);
  }));
  saveAttendance(attendance);
  localStorage.setItem(REPAIRED_KEY, "1");
}

function seedLeaveRequestsIfEmpty(employees) {
  if (localStorage.getItem(LEAVE_KEY) !== null) return;
  const T = new Date();
  const byIdx = (i) => employees[i].id;
  const seed = [
    { employeeId: byIdx(2), startDate: todayISO(), endDate: isoDate(addDays(T, 1)), reason: "Family function", status: "approved" },
    { employeeId: byIdx(6), startDate: isoDate(addDays(T, 2)), endDate: isoDate(addDays(T, 2)), reason: "Doctor's appointment", status: "approved" },
    { employeeId: byIdx(5), startDate: isoDate(addDays(T, 5)), endDate: isoDate(addDays(T, 6)), reason: "Personal travel", status: "pending" },
    { employeeId: byIdx(8), startDate: isoDate(addDays(T, 10)), endDate: isoDate(addDays(T, 11)), reason: "Wedding", status: "pending" },
    { employeeId: byIdx(1), startDate: isoDate(addDays(T, -8)), endDate: isoDate(addDays(T, -7)), reason: "Sick leave", status: "rejected" },
  ].map((r, i) => ({ id: "LV-" + (300 + i), requestedAt: isoDate(addDays(T, -5 + i)), ...r }));
  saveLeaveRequests(seed);
}

// ---------- Avatar helpers ----------
function initials(name) {
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}
function avatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// ---------- Directory ----------
function renderDeptFilters(employees) {
  const depts = ["All", ...new Set(employees.map((e) => e.department))];
  const wrap = document.getElementById("deptFilters");
  wrap.innerHTML = depts
    .map((d) => `<button class="filter-pill ${d === currentDeptFilter ? "active" : ""}" data-dept="${d}">${d}</button>`)
    .join("");
  wrap.querySelectorAll(".filter-pill").forEach((btn) =>
    btn.addEventListener("click", () => {
      currentDeptFilter = btn.dataset.dept;
      renderDirectory();
    })
  );
}

function isEmployeeOnLeaveToday(empId) {
  const weekKey = getWeekStartISO(new Date());
  const attendance = loadAttendance();
  const todayKey = getDayKey(new Date());
  const cell = attendance[weekKey] && attendance[weekKey][empId] ? attendance[weekKey][empId][todayKey] : null;
  return cell === "L";
}

function renderDirectory() {
  const employees = loadEmployees();
  renderDeptFilters(employees);
  const filtered = currentDeptFilter === "All" ? employees : employees.filter((e) => e.department === currentDeptFilter);
  const grid = document.getElementById("employeeGrid");

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state">${employees.length ? "No employees in this department yet." : "No employees yet. Press Add Employee to add your first one."}</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((e) => {
      const onLeave = isEmployeeOnLeaveToday(e.id);
      return `
      <div class="employee-card">
        <div class="employee-top">
          <span class="avatar" style="background:${avatarColor(e.name)}; color:${avatarColor(e.name)}"><b style="color:#fff">${initials(e.name)}</b></span>
          <div>
            <div class="employee-name">${e.name}</div>
            <div class="employee-role">${e.role}</div>
          </div>
        </div>
        <div class="employee-meta">
          <span class="dept-pill">${e.department}</span>
          <span class="status-pill ${onLeave ? "on_leave" : "active"}">${onLeave ? "On Leave" : "Active"}</span>
        </div>
        <div class="employee-actions">
          <button class="btn btn-outline btn-sm" data-edit="${e.id}" aria-label="Edit ${attr(e.name)}">Edit</button>
          <button class="btn btn-outline btn-sm" data-remove="${e.id}" aria-label="Remove ${attr(e.name)}">Remove</button>
        </div>
      </div>`;
    })
    .join("");
  grid.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => openAddForm(findPerson(b.dataset.edit))));
  grid.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => removeEmployee(b.dataset.remove)));
}

function setFormMode(emp) {
  editingId = emp ? emp.id : null;
  const title = document.querySelector("#addForm h3");
  const submit = document.querySelector("#employeeForm button[type=submit]");
  if (title) title.textContent = emp ? `Edit ${emp.name}` : "Add a new employee";
  if (submit) submit.textContent = emp ? "Save changes" : "Add Employee";
}
function openAddForm(emp) {
  document.getElementById("employeeForm").reset();
  setFormMode(emp);
  const panel = document.getElementById("addForm");
  if (emp) {
    document.getElementById("empName").value = emp.name;
    document.getElementById("empRole").value = emp.role;
    document.getElementById("empDept").value = emp.department;
    document.getElementById("empEmail").value = emp.email;
    document.getElementById("empSalary").value = emp.salary || "";
  }
  panel.classList.add("open");
  if (emp) panel.scrollIntoView({ block: "center" });
}
function closeAddForm() {
  document.getElementById("addForm").classList.remove("open");
  document.getElementById("employeeForm").reset();
  setFormMode(null);
}
function refreshPeople() {
  if (!loadEmployees().some((e) => e.department === currentDeptFilter)) currentDeptFilter = "All";
  populateLeaveEmployeeSelect();
  renderDirectory();
  renderAttendanceGrid();
  renderLeaveRequests();
  renderPayroll();
  renderDashboard();
}
function handleAddEmployeeSubmit(e) {
  e.preventDefault();
  const name = document.getElementById("empName").value.trim();
  const role = document.getElementById("empRole").value.trim();
  const department = document.getElementById("empDept").value;
  const email = document.getElementById("empEmail").value.trim();
  const salaryInput = document.getElementById("empSalary");
  const salary = salaryInput ? Math.round(Number(salaryInput.value)) : 0;
  if (!name || !role || !/^\S+@\S+\.\S+$/.test(email)) {
    showToast("Please fill in all fields with a valid email");
    return;
  }
  if (!(salary >= 1)) {
    showToast("Enter the monthly salary before deductions");
    return;
  }
  const employees = loadEmployees();
  const same = employees.find((x) => x.id !== editingId && x.email.toLowerCase() === email.toLowerCase());
  if (same) {
    showToast(`${same.name} already uses that email`);
    return;
  }
  const editing = editingId && employees.find((x) => x.id === editingId);
  if (editing) Object.assign(editing, { name, role, department, email, salary });
  else employees.push({ id: nextEmployeeId(), name, role, department, email, salary, joinDate: todayISO() });
  saveEmployees(employees);
  closeAddForm();
  if (!editing) currentDeptFilter = "All";
  refreshPeople();
  showToast(editing ? `${name}'s details updated` : `${name} added to the directory`);
}
function removeEmployee(id) {
  const employees = loadEmployees();
  const emp = employees.find((e) => e.id === id);
  if (!emp) return;
  const unpaid = !(loadPayroll()[getCurrentMonthKey()] || {})[id];
  if (!confirm(`Remove ${emp.name}? Their past payslips and attendance are kept.${unpaid ? " They have not been paid for this month, and will no longer be on the payroll list." : ""}`)) return;
  localStorage.setItem(FORMER_KEY, JSON.stringify([...loadFormer(), { ...emp, leftOn: todayISO() }]));
  saveEmployees(employees.filter((e) => e.id !== id));
  saveLeaveRequests(loadLeaveRequests().map((r) => (r.employeeId === id && r.status === "pending" ? { ...r, status: "cancelled" } : r)));
  if (editingId === id) closeAddForm();
  refreshPeople();
  showToast(`${emp.name} removed`);
}

// ---------- Attendance ----------
function shiftWeek(weekKey, weeks) {
  return isoDate(addDays(new Date(weekKey + "T00:00:00"), weeks * 7));
}
function renderAttendanceGrid() {
  const thisWeek = getWeekStartISO(new Date());
  const today = todayISO();
  const weekStart = viewWeek || thisWeek;
  ensureWeek(thisWeek);
  ensureWeek(weekStart);
  const week = loadAttendance()[weekStart];
  const active = loadEmployees();
  const lastDay = dayKeyToDate(weekStart, "sun");
  const people = [
    ...active.filter((e) => !e.joinDate || e.joinDate <= lastDay),
    ...loadFormer().filter((e) => week[e.id] && e.leftOn >= weekStart),
  ];
  const oldest = [...active, ...loadFormer()].map((e) => e.joinDate || today).sort()[0] || today;
  const firstWeek = getWeekStartISO(new Date(oldest + "T00:00:00"));

  document.getElementById("attWeekLabel").textContent =
    `Week of ${formatDateRange(weekStart, lastDay)}. Click a day to change it: Present → Absent → Leave.`;
  const lbl = document.getElementById("attWeekLabel");
  if (lbl && !document.getElementById("attLegend")) {
    lbl.insertAdjacentHTML("afterend", '<div class="att-nav" id="attNav"></div><div class="att-legend" id="attLegend"><span><i class="att-pill P"></i>Present</span><span><i class="att-pill A"></i>Absent</span><span><i class="att-pill L"></i>On leave</span><span><i class="att-pill U"></i>Not marked</span><span><i class="att-pill dash"></i>Weekend / not yet</span></div>');
  }
  const todayKey = getDayKey(new Date());
  const unmarked = weekStart === thisWeek && !isWeekend(todayKey) ? active.filter((e) => week[e.id] && week[e.id][todayKey] === "U").length : 0;
  const nav = document.getElementById("attNav");
  nav.innerHTML = `
    <button class="btn btn-outline btn-sm" data-week="-1" ${weekStart <= firstWeek ? "disabled" : ""}>← Earlier</button>
    <button class="btn btn-outline btn-sm" data-week="0" ${weekStart === thisWeek ? "disabled" : ""}>This week</button>
    <button class="btn btn-outline btn-sm" data-week="1" ${weekStart >= shiftWeek(thisWeek, 4) ? "disabled" : ""}>Later →</button>
    ${unmarked ? `<button class="btn btn-primary btn-sm" id="markAll">Mark ${unmarked} present today</button>` : ""}`;
  nav.querySelectorAll("[data-week]").forEach((b) => b.addEventListener("click", () => {
    const step = Number(b.dataset.week);
    viewWeek = step ? shiftWeek(weekStart, step) : null;
    renderAttendanceGrid();
  }));
  const markAll = document.getElementById("markAll");
  if (markAll) markAll.addEventListener("click", () => {
    const attendance = loadAttendance();
    active.forEach((e) => { if (attendance[thisWeek][e.id][todayKey] === "U") attendance[thisWeek][e.id][todayKey] = "P"; });
    saveAttendance(attendance);
    renderAttendanceGrid();
    renderDashboard();
    showToast("Everyone not yet marked is now present today");
  });
  if (!people.length) {
    document.getElementById("attendanceTable").innerHTML = `<tbody><tr><td>No employees yet. Go to Directory and press Add Employee.</td></tr></tbody>`;
    return;
  }

  const header = `<tr><th>Employee</th>${DAY_KEYS.map((dk) => `<th class="day-col">${DAY_LABELS[dk]}</th>`).join("")}</tr>`;
  const rows = people
    .map((emp) => {
      const days = week[emp.id] || {};
      const cells = DAY_KEYS.map((dk) => {
        const val = days[dk] || "-";
        const d = dayKeyToDate(weekStart, dk);
        const outside = d < (emp.joinDate || "") || (emp.leftOn && d > emp.leftOn);
        if (d > today && val === "L" && !outside) return `<td class="att-cell"><span class="att-pill L" title="Approved leave"></span></td>`;
        if (val === "-" || outside || d > today) return `<td class="att-cell"><span class="att-pill dash">–</span></td>`;
        const word = val === "P" ? "Present" : val === "A" ? "Absent" : val === "L" ? "On leave" : "Not marked";
        return `<td class="att-cell"><button class="att-pill ${val}" data-emp="${emp.id}" data-day="${dk}" title="${word}" aria-label="${attr(emp.name)}, ${DAY_LABELS[dk]}: ${word}">${val}</button></td>`;
      }).join("");
      return `<tr><td><div class="emp-cell"><span class="avatar" style="background:${avatarColor(emp.name)}; width:28px; height:28px; font-size:.68rem">${initials(emp.name)}</span> ${emp.name}</div></td>${cells}</tr>`;
    })
    .join("");

  document.getElementById("attendanceTable").innerHTML = `<thead>${header}</thead><tbody>${rows}</tbody>`;
  if (lastStitch) {
    const [le, ld] = lastStitch.split("|");
    const b = document.querySelector(`#attendanceTable [data-emp="${le}"][data-day="${ld}"]`);
    if (b) b.classList.add("pop");
    lastStitch = null;
  }
  document.querySelectorAll("#attendanceTable button.att-pill").forEach((btn) =>
    btn.addEventListener("click", () => cycleAttendanceStatus(btn.dataset.emp, btn.dataset.day))
  );
}

let lastStitch = null;
function cycleAttendanceStatus(employeeId, dayKey) {
  lastStitch = employeeId + "|" + dayKey;
  const weekStart = viewWeek || getWeekStartISO(new Date());
  const attendance = loadAttendance();
  const row = attendance[weekStart] && attendance[weekStart][employeeId];
  if (!row || dayKeyToDate(weekStart, dayKey) > todayISO()) return;
  row[dayKey] = STATUS_CYCLE[row[dayKey]] || "P";
  saveAttendance(attendance);
  renderAttendanceGrid();
  renderDirectory();
  renderDashboard();
}

// ---------- Leave requests ----------
function populateLeaveEmployeeSelect() {
  const select = document.getElementById("leaveEmp");
  const employees = loadEmployees();
  select.innerHTML = employees.map((e) => `<option value="${e.id}">${e.name}</option>`).join("");
}

// Writes a leave request into every week already on record. Weeks opened later pick it up in ensureWeek.
function setLeaveDays(request, on) {
  const attendance = loadAttendance();
  Object.keys(attendance).forEach((weekKey) => {
    const row = attendance[weekKey][request.employeeId];
    if (!row) return;
    DAY_KEYS.forEach((dk) => {
      const d = dayKeyToDate(weekKey, dk);
      if (isWeekend(dk) || d < request.startDate || d > request.endDate) return;
      if (on) row[dk] = "L";
      else if (row[dk] === "L") row[dk] = "U";
    });
    if (!on) fillLeave(attendance[weekKey], weekKey, request.employeeId);
  });
  saveAttendance(attendance);
}
function overlappingLeave(requests, req, statuses) {
  return requests.find((r) => r.id !== req.id && r.employeeId === req.employeeId && statuses.includes(r.status) && r.startDate <= req.endDate && req.startDate <= r.endDate);
}

function renderLeaveList(targetEl, requests, employees, compact) {
  if (!requests.length) {
    targetEl.innerHTML = `<div class="empty-state">No leave requests${compact ? " pending" : ""}.</div>`;
    return;
  }
  targetEl.innerHTML = requests
    .map((r) => {
      const emp = findPerson(r.employeeId);
      const actions =
        !compact && r.status === "pending"
          ? `<div class="leave-actions">
               <button class="btn btn-outline btn-sm" data-reject="${r.id}">Reject</button>
               <button class="btn btn-primary btn-sm" data-approve="${r.id}">Approve</button>
             </div>`
          : !compact && r.status === "approved"
          ? `<div class="leave-actions"><button class="btn btn-outline btn-sm" data-undo="${r.id}">Cancel this leave</button></div>`
          : "";
      return `
      <div class="leave-card">
        <div class="leave-card-top">
          <span class="emp-name">${emp ? emp.name : r.employeeId}</span>
          <span class="leave-status ${r.status}">${r.status}</span>
        </div>
        <div class="date-range">${formatDateRange(r.startDate, r.endDate)}</div>
        ${compact ? "" : `<div class="reason">${r.reason}</div>`}
        ${actions}
      </div>`;
    })
    .join("");
  targetEl.querySelectorAll("[data-approve]").forEach((btn) => btn.addEventListener("click", () => approveLeaveRequest(btn.dataset.approve)));
  targetEl.querySelectorAll("[data-undo]").forEach((btn) => btn.addEventListener("click", () => cancelLeave(btn.dataset.undo)));
  targetEl.querySelectorAll("[data-reject]").forEach((btn) => btn.addEventListener("click", () => rejectLeaveRequest(btn.dataset.reject)));
}

function renderLeaveRequests() {
  const requests = [...loadLeaveRequests()].sort((a, b) => (a.requestedAt < b.requestedAt ? 1 : -1));
  const employees = loadEmployees();
  renderLeaveList(document.getElementById("leaveList"), requests, employees, false);
}

function handleLeaveRequestSubmit(e) {
  e.preventDefault();
  const employeeId = document.getElementById("leaveEmp").value;
  const startDate = document.getElementById("leaveStart").value;
  const endDate = document.getElementById("leaveEnd").value;
  const reason = document.getElementById("leaveReason").value.trim();
  if (!employeeId || !startDate || !endDate || !reason) {
    showToast("Please fill in all fields");
    return;
  }
  if (endDate < startDate) {
    showToast("End date must be on or after the start date");
    return;
  }
  const requests = loadLeaveRequests();
  const clash = overlappingLeave(requests, { employeeId, startDate, endDate }, ["pending", "approved"]);
  if (clash) {
    showToast(`There is already ${clash.status === "approved" ? "approved" : "requested"} leave for ${formatDateRange(clash.startDate, clash.endDate)}`);
    return;
  }
  const id = nextId("LV", requests.map((r) => r.id));
  requests.push({ id, employeeId, startDate, endDate, reason, status: "pending", requestedAt: todayISO() });
  saveLeaveRequests(requests);
  document.getElementById("leaveForm").reset();
  renderLeaveRequests();
  renderDashboard();
  showToast("Leave request submitted");
}

function approveLeaveRequest(id) {
  const requests = loadLeaveRequests();
  const req = requests.find((r) => r.id === id);
  if (!req || req.status !== "pending") return;
  const clash = overlappingLeave(requests, req, ["approved"]);
  if (clash) {
    showToast(`Leave is already approved for ${formatDateRange(clash.startDate, clash.endDate)}. Reject this one.`);
    return;
  }
  req.status = "approved";
  saveLeaveRequests(requests);
  setLeaveDays(req, true);
  renderLeaveRequests();
  renderAttendanceGrid();
  renderDirectory();
  renderDashboard();
  showToast("Leave request approved");
}

function cancelLeave(id) {
  const requests = loadLeaveRequests();
  const req = requests.find((r) => r.id === id);
  if (!req || req.status !== "approved") return;
  if (!confirm("Cancel this approved leave? Those days go back to not marked.")) return;
  req.status = "cancelled";
  saveLeaveRequests(requests);
  setLeaveDays(req, false);
  renderLeaveRequests();
  renderAttendanceGrid();
  renderDirectory();
  renderDashboard();
  showToast("Leave cancelled");
}

function rejectLeaveRequest(id) {
  const requests = loadLeaveRequests();
  const req = requests.find((r) => r.id === id);
  if (!req || req.status !== "pending") return;
  req.status = "rejected";
  saveLeaveRequests(requests);
  renderLeaveRequests();
  renderDashboard();
  showToast("Leave request rejected");
}

// ---------- Dashboard ----------
function countAll(sel) {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(sel + " [data-count]").forEach((el) => {
    const to = Number(el.dataset.count) || 0;
    const fmt = el.dataset.cur ? (v) => formatCurrency(Math.round(v)) : (v) => String(Math.round(v));
    if (reduce) { el.textContent = fmt(to); return; }
    let t0 = null;
    const step = (t) => { t0 = t0 || t; const p = Math.min(1, (t - t0) / 900); el.textContent = fmt(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
function computeDashboardStats() {
  const employees = loadEmployees();
  const weekStart = getWeekStartISO(new Date());
  ensureWeek(weekStart);
  const attendance = loadAttendance();
  const week = attendance[weekStart] || {};
  const todayKey = getDayKey(new Date());

  const presentToday = employees.filter((e) => week[e.id] && week[e.id][todayKey] === "P").length;
  const onLeaveToday = employees.filter((e) => week[e.id] && week[e.id][todayKey] === "L").length;
  const departmentCount = new Set(employees.map((e) => e.department)).size;

  return { totalEmployees: employees.length, presentToday, onLeaveToday, departmentCount };
}

function renderDashboard() {
  const stats = computeDashboardStats();
  document.getElementById("dashStats").innerHTML = `
    <div class="stat-card"><div class="stat-label"><svg class="icon"><use href="#icon-people"/></svg> Total Employees</div><div class="stat-value" data-count="${stats.totalEmployees}">${stats.totalEmployees}</div></div>
    <div class="stat-card"><div class="stat-label"><svg class="icon"><use href="#icon-check"/></svg> Present Today</div><div class="stat-value" data-count="${stats.presentToday}">${stats.presentToday}</div></div>
    <div class="stat-card"><div class="stat-label"><svg class="icon"><use href="#icon-calendar"/></svg> On Leave Today</div><div class="stat-value" data-count="${stats.onLeaveToday}">${stats.onLeaveToday}</div></div>
    <div class="stat-card"><div class="stat-label"><svg class="icon"><use href="#icon-briefcase"/></svg> Departments</div><div class="stat-value" data-count="${stats.departmentCount}">${stats.departmentCount}</div></div>`;
  countAll("#dashStats");

  const employees = loadEmployees();
  const pending = loadLeaveRequests().filter((r) => r.status === "pending");
  renderLeaveList(document.getElementById("dashLeavePreview"), pending.slice(0, 3), employees, true);
}

// ---------- Payroll ----------
const ROLE_SALARY = {
  "Senior Engineer": 95000, "Sales Executive": 42000, "Product Designer": 68000,
  "Backend Engineer": 88000, "Sales Manager": 72000, "Operations Lead": 65000,
  "UX Designer": 60000, "Frontend Engineer": 80000, "Operations Associate": 38000,
};
const BANK_NAMES = ["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank", "Kotak Mahindra Bank"];
const UPI_PROVIDERS = ["okhdfcbank", "okaxis", "oksbi", "okicici"];

function hashStr(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return Math.abs(h);
}
function ensureSalaries(employees) {
  let changed = false;
  employees.forEach((e) => {
    if (!e.salary) {
      e.salary = ROLE_SALARY[e.role] || 50000;
      changed = true;
    }
  });
  if (changed) saveEmployees(employees);
  return employees;
}
function bankNameForEmployee(emp) {
  return BANK_NAMES[hashStr(emp.id) % BANK_NAMES.length];
}
function maskedAccountForEmployee(emp) {
  const digits = String(1000 + (hashStr(emp.id + "acct") % 9000));
  return "•••• •••• " + digits;
}
function ifscForEmployee(emp) {
  const bank = bankNameForEmployee(emp);
  const prefix = bank.split(" ")[0].slice(0, 4).toUpperCase();
  return prefix + "0" + String(100000 + (hashStr(emp.id + "ifsc") % 899999));
}
function upiForEmployee(emp) {
  const handle = emp.name.toLowerCase().replace(/[^a-z]/g, ".");
  return handle + (hashStr(emp.id + "upi") % 99) + "@" + UPI_PROVIDERS[hashStr(emp.id) % UPI_PROVIDERS.length];
}
// This demo moves no money, so the reference says so.
function generateReference() {
  return "DEMO-" + Date.now().toString().slice(-8) + Math.floor(10 + Math.random() * 90);
}
const netSalary = (emp) => computeSalaryBreakdown(emp.salary).netPay;
const recordBreakdown = (rec) => rec.breakdown || computeSalaryBreakdown(rec.amount);

// Standard Indian payslip structure: Basic 50% of gross, HRA 40% of Basic,
// remainder as Special Allowance so earnings always sum back to gross.
// PF is 12% of Basic, capped at the statutory PF wage ceiling (₹15,000).
function computeSalaryBreakdown(gross) {
  const basic = Math.round(gross * 0.5);
  const hra = Math.round(basic * 0.4);
  const special = gross - basic - hra;
  const pfWage = Math.min(basic, 15000);
  const pf = Math.round(pfWage * 0.12);
  const professionalTax = gross > 15000 ? 200 : 0;
  const grossEarnings = basic + hra + special;
  const totalDeductions = pf + professionalTax;
  const netPay = grossEarnings - totalDeductions;
  return { basic, hra, special, grossEarnings, pf, professionalTax, totalDeductions, netPay };
}

function previousMonthKey() {
  const d = new Date();
  return isoDate(new Date(d.getFullYear(), d.getMonth() - 1, 1)).slice(0, 7);
}
// Everyone employed in that month, plus anyone paid in it who has left since.
function payrollPeople(monthKey) {
  const paid = loadPayroll()[monthKey] || {};
  return [
    ...ensureSalaries(loadEmployees()).filter((e) => paid[e.id] || !e.joinDate || e.joinDate.slice(0, 7) <= monthKey),
    ...loadFormer().filter((e) => paid[e.id]),
  ];
}
function renderPayroll() {
  const monthKey = viewMonth || getCurrentMonthKey();
  const payroll = loadPayroll();
  const employees = payrollPeople(monthKey);
  const paidMap = payroll[monthKey] || {};
  const netFor = (e) => (paidMap[e.id] ? recordBreakdown(paidMap[e.id]).netPay : netSalary(e));

  const totalPayroll = employees.reduce((s, e) => s + netFor(e), 0);
  const paidAmount = employees.reduce((s, e) => s + (paidMap[e.id] ? netFor(e) : 0), 0);
  const pendingCount = employees.filter((e) => !paidMap[e.id]).length;

  const months = [...new Set([getCurrentMonthKey(), previousMonthKey(), ...Object.keys(payroll)])].sort().reverse();
  const label = document.getElementById("payrollMonthLabel");
  label.innerHTML = `<select id="payrollMonth" aria-label="Month">${months.map((m) => `<option value="${m}" ${m === monthKey ? "selected" : ""}>${monthLabel(m)}</option>`).join("")}</select>`;
  document.getElementById("payrollMonth").addEventListener("change", (e) => { viewMonth = e.target.value; renderPayroll(); });
  document.getElementById("payrollStats").innerHTML = `
    <div class="stat-card"><div class="stat-label"><svg class="icon"><use href="#icon-cash"/></svg> Total Net Pay</div><div class="stat-value" data-count="${totalPayroll}" data-cur="1">${formatCurrency(totalPayroll)}</div></div>
    <div class="stat-card"><div class="stat-label"><svg class="icon"><use href="#icon-check"/></svg> Paid</div><div class="stat-value" data-count="${paidAmount}" data-cur="1">${formatCurrency(paidAmount)}</div></div>
    <div class="stat-card"><div class="stat-label"><svg class="icon"><use href="#icon-calendar"/></svg> Pending Payouts</div><div class="stat-value" data-count="${pendingCount}">${pendingCount}</div></div>`;
  countAll("#payrollStats");

  const table = document.getElementById("payrollTable");
  table.innerHTML = `
    <thead><tr><th>Employee</th><th>Department</th><th>Salary</th><th>Net pay</th><th>Status</th><th></th></tr></thead>
    <tbody>${employees
      .map((e) => {
        const rec = paidMap[e.id];
        return `<tr>
          <td><div class="emp-cell"><span class="avatar" style="background:${avatarColor(e.name)}; width:28px; height:28px; font-size:.68rem">${initials(e.name)}</span> ${e.name}</div></td>
          <td>${e.department}</td>
          <td>${formatCurrency(rec ? recordBreakdown(rec).grossEarnings : e.salary)}</td>
          <td>${formatCurrency(netFor(e))}</td>
          <td><span class="status-pill ${rec ? "active" : "on_leave"}">${rec ? "Paid" : "Pending"}</span></td>
          <td>${rec ? `<div class="payroll-paid-cell"><span class="payroll-utr">${rec.utr}</span><button class="btn btn-outline btn-sm" data-payslip="${e.id}">View Payslip</button></div>` : `<button class="btn btn-primary btn-sm" data-payout="${e.id}">Pay Now</button>`}</td>
        </tr>`;
      })
      .join("") || `<tr><td colspan="6">No employees yet. Go to Directory and press Add Employee.</td></tr>`}</tbody>`;

  table.querySelectorAll("[data-payout]").forEach((btn) =>
    btn.addEventListener("click", () => openPayoutModal(btn.dataset.payout, monthKey))
  );
  table.querySelectorAll("[data-payslip]").forEach((btn) =>
    btn.addEventListener("click", () => openPayslipModal(btn.dataset.payslip, monthKey))
  );
}

function closePayrollModal() {
  if (document.querySelector("#modalBody .pay-btn-pay.loading")) return; // a payout is being recorded
  document.getElementById("modalOverlay").classList.remove("open");
}

function openPayoutModal(empId, monthKey) {
  const employees = ensureSalaries(loadEmployees());
  const emp = employees.find((e) => e.id === empId);
  if (!emp) return;
  const b = computeSalaryBreakdown(emp.salary);
  const bank = bankNameForEmployee(emp);
  const acct = maskedAccountForEmployee(emp);
  const ifsc = ifscForEmployee(emp);
  const upi = upiForEmployee(emp);

  document.getElementById("modalBody").innerHTML = `
    <div class="modal-head">
      <h3>Process Payout</h3>
      <button class="modal-close" id="modalCloseBtn"><svg class="icon"><use href="#icon-x"/></svg></button>
    </div>
    <div class="modal-summary">
      <div class="row"><span>Employee</span><span>${emp.name}</span></div>
      <div class="row"><span>Department</span><span>${emp.department}</span></div>
      <div class="row"><span>Salary for ${monthLabel(monthKey)}</span><span>${formatCurrency(b.grossEarnings)}</span></div>
      <div class="row"><span>PF and professional tax</span><span>− ${formatCurrency(b.totalDeductions)}</span></div>
      <div class="row total"><span>Net salary</span><span>${formatCurrency(b.netPay)}</span></div>
    </div>
    <div class="pay-methods" id="payMethods">
      <button type="button" class="pay-method-tab active" data-method="bank"><svg class="icon"><use href="#icon-bank"/></svg> Bank Transfer</button>
      <button type="button" class="pay-method-tab" data-method="upi"><svg class="icon"><use href="#icon-cash"/></svg> UPI</button>
    </div>
    <div class="pay-panel active" data-panel="bank">
      <div class="payout-account-card">
        <div class="row"><span>Bank</span><span>${bank}</span></div>
        <div class="row"><span>Account</span><span>${acct}</span></div>
        <div class="row"><span>IFSC</span><span>${ifsc}</span></div>
        <div class="row"><span>Beneficiary</span><span>${emp.name}</span></div>
      </div>
    </div>
    <div class="pay-panel" data-panel="upi">
      <div class="payout-account-card">
        <div class="row"><span>UPI ID</span><span>${upi}</span></div>
        <div class="row"><span>Beneficiary</span><span>${emp.name}</span></div>
      </div>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline btn-block" id="payoutCancelBtn">Cancel</button>
      <button type="button" class="btn btn-primary btn-block pay-btn-pay" id="payoutBtn">
        <span class="pay-btn-label">Record ${formatCurrency(b.netPay)}</span>
        <span class="spinner"><span class="spinner-ring"></span></span>
      </button>
    </div>
    <div class="pay-trust"><svg class="icon"><use href="#icon-lock"/></svg> Demo: no money moves, and the bank details are made up</div>`;

  document.getElementById("modalCloseBtn").addEventListener("click", closePayrollModal);
  document.getElementById("payoutCancelBtn").addEventListener("click", closePayrollModal);

  let activeMethod = "bank";
  document.querySelectorAll(".pay-method-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      activeMethod = tab.dataset.method;
      document.querySelectorAll(".pay-method-tab").forEach((t) => t.classList.toggle("active", t === tab));
      document.querySelectorAll(".pay-panel").forEach((p) => p.classList.toggle("active", p.dataset.panel === activeMethod));
    });
  });

  document.getElementById("payoutBtn").addEventListener("click", () => {
    const btn = document.getElementById("payoutBtn");
    btn.classList.add("loading");
    btn.disabled = true;
    document.getElementById("payoutCancelBtn").disabled = true;
    const paymentDetail =
      activeMethod === "bank" ? { method: "Bank Transfer", display: `${bank} ${acct}` } : { method: "UPI", display: upi };
    setTimeout(() => completePayout(emp, paymentDetail, monthKey), 1500);
  });

  document.getElementById("modalOverlay").classList.add("open");
}

function completePayout(emp, paymentDetail, monthKey) {
  const payroll = loadPayroll();
  if (!payroll[monthKey]) payroll[monthKey] = {};
  if (payroll[monthKey][emp.id]) { renderPayroll(); return; }
  const breakdown = computeSalaryBreakdown(emp.salary);
  const utr = generateReference();
  payroll[monthKey][emp.id] = {
    paid: true,
    method: paymentDetail.method,
    display: paymentDetail.display,
    utr,
    amount: breakdown.netPay,
    paidAt: new Date().toISOString(),
    breakdown,
  };
  savePayroll(payroll);

  document.getElementById("modalBody").innerHTML = `
    <div class="confirm-view">
      <div class="confirm-icon"><svg class="icon"><use href="#icon-check"/></svg></div>
      <h3>Demo payout recorded</h3>
      <p>${formatCurrency(breakdown.netPay)} is marked as paid to ${emp.name}. No money was sent.</p>
      <div class="pay-receipt">
        <div class="row"><span>Reference</span><span>${utr}</span></div>
        <div class="row"><span>Paid to</span><span>${paymentDetail.display}</span></div>
        <div class="row"><span>Amount</span><span>${formatCurrency(breakdown.netPay)}</span></div>
        <div class="row muted"><span>Status</span><span style="color:var(--green); font-weight:700;">Paid</span></div>
      </div>
      <button class="btn btn-primary btn-block" id="modalDoneBtn">Done</button>
    </div>`;
  document.getElementById("modalDoneBtn").addEventListener("click", closePayrollModal);

  showToast(`Payout recorded for ${emp.name}`);
  renderPayroll();
}

function openBulkPayoutModal() {
  const monthKey = viewMonth || getCurrentMonthKey();
  const employees = payrollPeople(monthKey);
  const payroll = loadPayroll();
  const paidMap = payroll[monthKey] || {};
  const pending = employees.filter((e) => !paidMap[e.id]);
  if (!pending.length) {
    showToast(employees.length ? `Everyone has been paid for ${monthLabel(monthKey)}` : "Add an employee first");
    return;
  }
  const total = pending.reduce((s, e) => s + netSalary(e), 0);

  document.getElementById("modalBody").innerHTML = `
    <div class="modal-head">
      <h3>Batch Payout</h3>
      <button class="modal-close" id="modalCloseBtn"><svg class="icon"><use href="#icon-x"/></svg></button>
    </div>
    <div class="modal-summary">
      <div class="row"><span>Employees</span><span>${pending.length} pending</span></div>
      <div class="row total"><span>Total net pay for ${monthLabel(monthKey)}</span><span>${formatCurrency(total)}</span></div>
    </div>
    <p class="pay-hint">Marks each person as paid their net salary and creates their payslip.</p>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline btn-block" id="bulkCancelBtn">Cancel</button>
      <button type="button" class="btn btn-primary btn-block pay-btn-pay" id="bulkPayBtn">
        <span class="pay-btn-label">Record ${formatCurrency(total)}</span>
        <span class="spinner"><span class="spinner-ring"></span></span>
      </button>
    </div>
    <div class="pay-trust"><svg class="icon"><use href="#icon-lock"/></svg> Demo: no money moves, and the bank details are made up</div>`;

  document.getElementById("modalCloseBtn").addEventListener("click", closePayrollModal);
  document.getElementById("bulkCancelBtn").addEventListener("click", closePayrollModal);
  document.getElementById("bulkPayBtn").addEventListener("click", () => {
    const btn = document.getElementById("bulkPayBtn");
    btn.classList.add("loading");
    btn.disabled = true;
    document.getElementById("bulkCancelBtn").disabled = true;
    setTimeout(() => {
      const payroll2 = loadPayroll();
      if (!payroll2[monthKey]) payroll2[monthKey] = {};
      pending.forEach((emp) => {
        payroll2[monthKey][emp.id] = {
          paid: true,
          method: "Bank Transfer",
          display: `${bankNameForEmployee(emp)} ${maskedAccountForEmployee(emp)}`,
          utr: generateReference(),
          amount: netSalary(emp),
          paidAt: new Date().toISOString(),
          breakdown: computeSalaryBreakdown(emp.salary),
        };
      });
      savePayroll(payroll2);

      document.getElementById("modalBody").innerHTML = `
        <div class="confirm-view">
          <div class="confirm-icon"><svg class="icon"><use href="#icon-check"/></svg></div>
          <h3>Demo payroll recorded</h3>
          <p>${formatCurrency(total)} is marked as paid to ${pending.length} employee${pending.length > 1 ? "s" : ""}. No money was sent.</p>
          <button class="btn btn-primary btn-block" id="modalDoneBtn">Done</button>
        </div>`;
      document.getElementById("modalDoneBtn").addEventListener("click", closePayrollModal);
      showToast(`Payroll recorded for ${pending.length} employee(s)`);
      renderPayroll();
    }, 1800);
  });

  document.getElementById("modalOverlay").classList.add("open");
}

function openPayslipModal(empId, monthKey) {
  const emp = findPerson(empId);
  const payroll = loadPayroll();
  const rec = payroll[monthKey] && payroll[monthKey][empId];
  if (!emp || !rec) return;
  const b = recordBreakdown(rec);
  const paidOnLabel = new Date(rec.paidAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  document.getElementById("modalBody").innerHTML = `
    <div class="modal-head">
      <h3>Payslip</h3>
      <button class="modal-close" id="modalCloseBtn"><svg class="icon"><use href="#icon-x"/></svg></button>
    </div>
    <div class="payslip">
      <div class="payslip-head">
        <div><strong>${emp.name}</strong><br><span class="muted">${emp.role} · ${emp.department}</span></div>
        <div class="payslip-period">${monthLabel(monthKey)}</div>
      </div>
      <div class="payslip-cols">
        <div>
          <h4>Earnings</h4>
          <div class="payslip-row"><span>Basic</span><span>${formatCurrency(b.basic)}</span></div>
          <div class="payslip-row"><span>HRA</span><span>${formatCurrency(b.hra)}</span></div>
          <div class="payslip-row"><span>Special Allowance</span><span>${formatCurrency(b.special)}</span></div>
          <div class="payslip-row total"><span>Gross Earnings</span><span>${formatCurrency(b.grossEarnings)}</span></div>
        </div>
        <div>
          <h4>Deductions</h4>
          <div class="payslip-row"><span>Provident Fund</span><span>${formatCurrency(b.pf)}</span></div>
          <div class="payslip-row"><span>Professional Tax</span><span>${formatCurrency(b.professionalTax)}</span></div>
          <div class="payslip-row total"><span>Total Deductions</span><span>${formatCurrency(b.totalDeductions)}</span></div>
        </div>
      </div>
      <div class="payslip-netpay"><span>Net Pay</span><span>${formatCurrency(b.netPay)}</span></div>
      <div class="payslip-meta">
        <div class="payslip-row"><span>Paid via</span><span>${rec.method} (${rec.display})</span></div>
        <div class="payslip-row"><span>Reference</span><span>${rec.utr}</span></div>
        <div class="payslip-row"><span>Paid on</span><span>${paidOnLabel}</span></div>
      </div>
      <p class="pay-hint">Sample payslip from a demo. Income tax (TDS) is not worked out.</p>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline btn-block" id="payslipCloseBtn">Close</button>
      <button type="button" class="btn btn-primary btn-block" id="payslipPrintBtn">Print Payslip</button>
    </div>`;

  document.getElementById("modalCloseBtn").addEventListener("click", closePayrollModal);
  document.getElementById("payslipCloseBtn").addEventListener("click", closePayrollModal);
  document.getElementById("payslipPrintBtn").addEventListener("click", () => printPayslip(emp, rec, b, paidOnLabel, monthKey));

  document.getElementById("modalOverlay").classList.add("open");
}

function printPayslip(emp, rec, b, paidOnLabel, monthKey) {
  const w = window.open("", "_blank", "height=650,width=480");
  if (!w) {
    showToast("Print popup was blocked by the browser.");
    return;
  }
  const row = (label, val, cls) => `<div class="row${cls ? " " + cls : ""}"><span>${label}</span><span>${val}</span></div>`;
  w.document.write(`<html><head><title>Payslip - ${emp.name}</title><style>
    body{font-family:Arial,Helvetica,sans-serif;padding:30px;color:#1B2130;max-width:420px;margin:0 auto;}
    .top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;}
    h2{margin:0 0 2px;font-size:1.15rem;}
    .muted{color:#5A6274;font-size:.85rem;margin:0;}
    .period{font-weight:700;font-size:.9rem;}
    h4{font-size:.72rem;text-transform:uppercase;letter-spacing:.06em;color:#5A6274;margin:20px 0 8px;border-bottom:1px solid #E1E4EE;padding-bottom:6px;}
    .row{display:flex;justify-content:space-between;padding:4px 0;font-size:.92rem;}
    .row.total{font-weight:700;border-top:1px dashed #E1E4EE;margin-top:4px;padding-top:8px;}
    .netpay{display:flex;justify-content:space-between;background:#EEF0FA;border-radius:8px;padding:14px 16px;margin-top:20px;font-weight:800;font-size:1.05rem;}
    .meta{margin-top:20px;border-top:1px solid #E1E4EE;padding-top:12px;}
    .meta .row{font-size:.82rem;color:#5A6274;}
  </style></head><body>
    <div class="top">
      <div><h2>${emp.name}</h2><p class="muted">${emp.role} &middot; ${emp.department} &middot; ${emp.id}</p></div>
      <div class="period">${monthLabel(monthKey)}</div>
    </div>
    <h4>Earnings</h4>
    ${row("Basic", formatCurrency(b.basic))}
    ${row("HRA", formatCurrency(b.hra))}
    ${row("Special Allowance", formatCurrency(b.special))}
    ${row("Gross Earnings", formatCurrency(b.grossEarnings), "total")}
    <h4>Deductions</h4>
    ${row("Provident Fund", formatCurrency(b.pf))}
    ${row("Professional Tax", formatCurrency(b.professionalTax))}
    ${row("Total Deductions", formatCurrency(b.totalDeductions), "total")}
    <div class="netpay"><span>Net Pay</span><span>${formatCurrency(b.netPay)}</span></div>
    <div class="meta">
      ${row("Paid via", `${rec.method} (${rec.display})`)}
      ${row("Reference", rec.utr)}
      ${row("Paid on", paidOnLabel)}
    </div>
    <p style="text-align:center;color:#8A8F9C;font-size:.7rem;margin-top:24px;">Sample payslip from a demo. No money was paid, and income tax (TDS) is not worked out.</p>
  </body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => {
    w.print();
    w.close();
  }, 400);
}

// ---------- View switching ----------
// Typed text is shown as text, never as markup.
document.addEventListener("submit", (e) => {
  e.target.querySelectorAll("input[type=text], input[type=email], input:not([type]), textarea").forEach((el) => {
    if (/[<>]/.test(el.value)) el.value = el.value.replace(/</g, "‹").replace(/>/g, "›");
  });
}, true);
function switchView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + name));
  document.querySelectorAll(".app-tab").forEach((t) => { const on = t.dataset.view === name; t.classList.toggle("active", on); if (on) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current"); });
  if (name === "dashboard") renderDashboard();
  if (name === "directory") renderDirectory();
  if (name === "attendance") { viewWeek = null; renderAttendanceGrid(); }
  if (name === "leave") renderLeaveRequests();
  if (name === "payroll") { viewMonth = null; renderPayroll(); }
}

// ---------- Toast ----------
let toastTimer;
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  seedEmployeesIfEmpty();
  if (loadEmployees().length >= 9) seedLeaveRequestsIfEmpty(loadEmployees());
  seedSampleAttendance();
  repairSavedData();

  document.getElementById("appTabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".app-tab");
    if (btn) switchView(btn.dataset.view);
  });
  document.getElementById("toggleAddForm").addEventListener("click", () => {
    const panel = document.getElementById("addForm");
    panel.classList.contains("open") && !editingId ? closeAddForm() : openAddForm();
  });
  document.getElementById("cancelAddForm").addEventListener("click", closeAddForm);
  document.getElementById("employeeForm").addEventListener("submit", handleAddEmployeeSubmit);
  document.getElementById("leaveForm").addEventListener("submit", handleLeaveRequestSubmit);
  document.getElementById("bulkPayoutBtn").addEventListener("click", openBulkPayoutModal);
  document.getElementById("modalOverlay").addEventListener("click", (e) => {
    if (e.target.id === "modalOverlay") closePayrollModal();
  });

  const today = todayISO();
  document.getElementById("leaveStart").min = today;
  document.getElementById("leaveEnd").min = today;

  renderDirectory();
  populateLeaveEmployeeSelect();
  renderAttendanceGrid();
  renderLeaveRequests();
  renderDashboard();
  renderPayroll();
});
