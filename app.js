const SUBJECTS = ["math", "physics", "chemistry", "biology", "computer", "astronomy", "english", "sport"];
const SUBJECT_LABELS = {
  math: "Math", physics: "Physics", chemistry: "Chemistry", biology: "Biology",
  computer: "Computer", astronomy: "Astronomy", english: "English", sport: "Sport"
};

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const DAILY_QUESTIONS = [
  { subject: "math", text: "จงหาค่าของ 17 × 14 - 38", answer: "200" },
  { subject: "physics", text: "วัตถุมวล 5 kg เคลื่อนที่ด้วยความเร่ง 4 m/s² ต้องใช้แรงลัพธ์กี่นิวตัน (ตอบเฉพาะตัวเลข)", answer: "20" },
  { subject: "chemistry", text: "เลขอะตอมของธาตุคาร์บอน (C) คือเท่าใด", answer: "6" },
  { subject: "computer", text: "เลขฐานสอง 1011 มีค่าเท่ากับเท่าใดในเลขฐานสิบ", answer: "11" },
  { subject: "astronomy", text: "ดาวเคราะห์ดวงใดอยู่ใกล้ดวงอาทิตย์เป็นลำดับที่ 3 (ตอบภาษาอังกฤษตัวพิมพ์เล็ก)", answer: "earth" },
  { subject: "biology", text: "ออร์แกเนลล์ใดทำหน้าที่สร้างพลังงาน ATP ให้กับเซลล์ (ตอบภาษาอังกฤษตัวพิมพ์เล็ก)", answer: "mitochondria" },
  { subject: "english", text: "Past participle (ช่อง 3) ของคำว่า 'write' คือคำว่าอะไร", answer: "written" }
];

let students = [];
let compRequests = [];

try {
  students = JSON.parse(localStorage.getItem("oaa_students_v6"));
  compRequests = JSON.parse(localStorage.getItem("oaa_requests_v6")) || [];
} catch (e) {
  students = null;
}

if (!Array.isArray(students) || students.length === 0) {
  students = initStudents();
}

let currentUser = null;
let viewedUser = null;
let currentFilter = "ovr";

function initStudents() {
  const list = [];
  for (let id = 790; id <= 861; id++) {
    const idStr = String(id);
    const ratings = {};
    SUBJECTS.forEach(sub => ratings[sub] = 1000);
    list.push({
      id: idStr,
      password: `S${idStr}`,
      name: `Student #${idStr}`,
      ratings: ratings,
      lastSolvedDate: "",
      lastNameChange: 0,
      lastPassChange: 0
    });
  }
  localStorage.setItem("oaa_students_v6", JSON.stringify(list));
  return list;
}

function saveData() {
  localStorage.setItem("oaa_students_v6", JSON.stringify(students));
  localStorage.setItem("oaa_requests_v6", JSON.stringify(compRequests));
}

function getOverall(student) {
  const sum = SUBJECTS.reduce((acc, sub) => acc + student.ratings[sub], 0);
  return Math.round(sum / SUBJECTS.length);
}

function getRankTier(elo) {
  if (elo >= 2500) return { label: "SSS", color: "#ff0055" };
  if (elo >= 2250) return { label: "SS",  color: "#ffbe0b" };
  if (elo >= 2000) return { label: "S",   color: "#fb5607" };
  if (elo >= 1750) return { label: "A",   color: "#ff7b00" };
  if (elo >= 1500) return { label: "B",   color: "#00d4ff" };
  if (elo >= 1250) return { label: "C",   color: "#38b000" };
  if (elo >= 1000) return { label: "D",   color: "#94a3b8" };
  if (elo >= 500)  return { label: "E",   color: "#64748b" };
  return { label: "F", color: "#ef4444" };
}

function login(event) {
  event.preventDefault();
  const idInput = document.getElementById("school-id").value.trim();
  const passInput = document.getElementById("password").value.trim();

  const found = students.find(s =>
    s.id === idInput &&
    (s.password === passInput || (!s.lastPassChange && s.password.toLowerCase() === passInput.toLowerCase()))
  );

  if (!found) {
    document.getElementById("error-msg").textContent = "รหัสนักเรียนหรือรหัสผ่านไม่ถูกต้อง (เริ่มต้น ID: 790 / Pass: S790)";
    return;
  }

  document.getElementById("error-msg").textContent = "";
  currentUser = found;
  viewedUser = found;

  document.getElementById("login-view").style.display = "none";
  document.getElementById("top-nav").style.display = "flex";
  document.getElementById("app-view").style.display = "block";
  document.getElementById("current-user-pill").textContent = `ID: ${currentUser.id} | ${currentUser.name}`;
  showPage("leaderboard");
}

function logout() {
  currentUser = null;
  viewedUser = null;
  document.getElementById("login-view").style.display = "flex";
  document.getElementById("top-nav").style.display = "none";
  document.getElementById("app-view").style.display = "none";
  document.getElementById("password").value = "";
}

function showPage(pageName) {
  const lbPage = document.getElementById("leaderboard-page");
  const profPage = document.getElementById("profile-page");
  const lbBtn = document.getElementById("nav-lb-btn");
  const profBtn = document.getElementById("nav-prof-btn");

  if (pageName === "leaderboard") {
    lbPage.style.display = "block";
    profPage.style.display = "none";
    lbBtn.classList.add("active-nav");
    profBtn.classList.remove("active-nav");
    renderLeaderboard();
  } else {
    lbPage.style.display = "none";
    profPage.style.display = "block";
    lbBtn.classList.remove("active-nav");
    profBtn.classList.toggle("active-nav", viewedUser.id === currentUser.id);
    renderProfile();
  }
}

function openMyProfile() {
  viewedUser = currentUser;
  showPage("profile");
}

function inspectStudent(id) {
  const target = students.find(s => s.id === id);
  if (target) {
    viewedUser = target;
    showPage("profile");
  }
}

function setFilter(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById("elo-col-title").textContent = filter === "ovr" ? "Overall Elo" : `${SUBJECT_LABELS[filter]} Elo`;
  renderLeaderboard();
}

function renderLeaderboard() {
  const sorted = [...students].sort((a, b) => {
    const scoreA = currentFilter === "ovr" ? getOverall(a) : a.ratings[currentFilter];
    const scoreB = currentFilter === "ovr" ? getOverall(b) : b.ratings[currentFilter];
    return scoreB - scoreA || Number(a.id) - Number(b.id);
  });

  document.getElementById("leaderboard-body").innerHTML = sorted.map((student, idx) => {
    const score = currentFilter === "ovr" ? getOverall(student) : student.ratings[currentFilter];
    const tier = getRankTier(score);
    const isMe = student.id === currentUser.id;
    return `
      <tr class="${isMe ? 'is-me' : ''}" onclick="inspectStudent('${student.id}')">
        <td><strong>#${idx + 1}</strong></td>
        <td>${student.id}</td>
        <td>${student.name} ${isMe ? '<span style="color:var(--accent-red); font-size:0.75rem;">(คุณ)</span>' : ''}</td>
        <td><span style="color:${tier.color}; font-weight:800;">${tier.label}</span></td>
        <td style="font-family:monospace; font-weight:700;">${score}</td>
      </tr>`;
  }).join("");
}

function renderProfile() {
  const isOwner = viewedUser.id === currentUser.id;
  const ovr = getOverall(viewedUser);
  const tier = getRankTier(ovr);

  document.getElementById("profile-layout").className = isOwner ? "profile-grid" : "profile-single";
  document.getElementById("profile-mode-title").textContent = isOwner ? "MY PROFILE" : "STUDENT PROFILE";
  document.getElementById("readonly-badge").style.display = isOwner ? "none" : "inline-block";
  document.getElementById("owner-settings-box").style.display = isOwner ? "block" : "none";
  document.getElementById("owner-actions-col").style.display = isOwner ? "flex" : "none";

  document.getElementById("prof-id").textContent = viewedUser.id;
  document.getElementById("prof-name").textContent = viewedUser.name;
  document.getElementById("prof-ovr").textContent = ovr;

  const tierEl = document.getElementById("prof-tier");
  tierEl.textContent = tier.label;
  tierEl.style.color = tier.color;

  document.getElementById("subject-bars").innerHTML = SUBJECTS.map(sub => {
    const elo = viewedUser.ratings[sub];
    const subTier = getRankTier(elo);
    const pct = Math.min(100, Math.max(2, (elo / 2600) * 100));
    return `
      <div class="stat-row">
        <div class="stat-head">
          <span>${SUBJECT_LABELS[sub]}</span>
          <span style="font-family:monospace; font-weight:700; color:${subTier.color}">[${subTier.label}] ${elo}</span>
        </div>
        <div class="bar-bg"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>`;
  }).join("");

  if (isOwner) {
    checkCooldowns();
    loadDailyChallenge();
    renderRequests();
  }
}

function checkCooldowns() {
  const now = Date.now();
  const nameInput = document.getElementById("new-name-input");
  const nameBtn = document.getElementById("save-name-btn");
  const nameMsg = document.getElementById("name-cooldown-msg");
  nameInput.value = currentUser.name;

  if (currentUser.lastNameChange && (now - currentUser.lastNameChange < SEVEN_DAYS_MS)) {
    const nextDate = new Date(currentUser.lastNameChange + SEVEN_DAYS_MS).toLocaleDateString("th-TH");
    nameInput.disabled = true;
    nameBtn.disabled = true;
    nameMsg.textContent = `เปลี่ยนชื่อไปแล้ว จะเปลี่ยนได้อีกครั้งในวันที่ ${nextDate}`;
  } else {
    nameInput.disabled = false;
    nameBtn.disabled = false;
    nameMsg.textContent = "";
  }

  const passInput = document.getElementById("new-pass-input");
  const passBtn = document.getElementById("save-pass-btn");
  const passMsg = document.getElementById("pass-cooldown-msg");
  passInput.value = "";

  if (currentUser.lastPassChange && (now - currentUser.lastPassChange < SEVEN_DAYS_MS)) {
    const nextDate = new Date(currentUser.lastPassChange + SEVEN_DAYS_MS).toLocaleDateString("th-TH");
    passInput.disabled = true;
    passBtn.disabled = true;
    passMsg.textContent = `เปลี่ยนรหัสผ่านไปแล้ว จะเปลี่ยนได้อีกครั้งในวันที่ ${nextDate}`;
  } else {
    passInput.disabled = false;
    passBtn.disabled = false;
    passMsg.textContent = "";
  }
}

function updatePlayerName() {
  const now = Date.now();
  if (currentUser.lastNameChange && (now - currentUser.lastNameChange < SEVEN_DAYS_MS)) return;
  const newName = document.getElementById("new-name-input").value.trim();
  if (!newName || newName === currentUser.name) return;

  currentUser.name = newName;
  currentUser.lastNameChange = now;
  saveData();
}