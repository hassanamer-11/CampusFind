/**
 * CampusFind — NUTECH Campus Lost & Found Portal
 * Client-side SPA with localStorage persistence.
 * Demonstrates full item lifecycle state machine:
 * Reported -> Active -> Claim Pending -> Under Verification -> Claimed -> Archived
 */

const STORAGE_KEYS = {
  USERS: "campusfind_users_v2",
  ITEMS: "campusfind_items_v2",
  CLAIMS: "campusfind_claims_v2",
  SESSION: "campusfind_session_v2"
};

const CATEGORY_ICONS = {
  "ID Card": "🪪",
  "Electronics": "💻",
  "Wallet / Cash": "👛",
  "Books / Notes": "📘",
  "Keys": "🔑",
  "Accessories": "🎧",
  "Other": "📦"
};

function defaultUsers() {
  return [
    {
      id: "U-101",
      name: "Javeria",
      roll: "CS25-A-001",
      email: "javeria@nutech.edu.pk",
      password: "password123",
      role: "student"
    },
    {
      id: "U-001",
      name: "Campus Security Admin",
      roll: "SEC-ADMIN-01",
      email: "security@admin.edu.pk",
      password: "admin123",
      role: "admin"
    }
  ];
}

function defaultItems() {
  return [
    {
      id: "LF-1001",
      title: "Black Lenovo 65W USB-C Charger",
      type: "Found",
      category: "Electronics",
      location: "CS Department",
      date: "2026-12-27",
      description: "Found plugged in near Room 204 after Software Engineering lecture. Small blue tape mark near the brick.",
      contact: "security@nutech.edu.pk",
      clue: "Describe the tape mark or plug adapter type.",
      status: "Active",
      reporterId: "U-001",
      reporterName: "Campus Security Admin",
      image: "",
      history: [
        { at: "2026-12-27 14:20", action: "Reported and published as Active" }
      ]
    },
    {
      id: "LF-1002",
      title: "NUTECH Student ID Card (CS25)",
      type: "Lost",
      category: "ID Card",
      location: "Library",
      date: "2026-12-28",
      description: "Lost navy-blue lanyard with student ID card near the quiet study area on the 2nd floor.",
      contact: "0300-5550192",
      clue: "Confirm the exact last 3 digits of roll number.",
      status: "Claim Pending",
      reporterId: "U-101",
      reporterName: "Javeria",
      image: "",
      history: [
        { at: "2026-12-28 11:05", action: "Reported and published as Active" },
        { at: "2026-12-28 16:40", action: "Claim submitted — status changed to Claim Pending" }
      ]
    },
    {
      id: "LF-1003",
      title: "Casio fx-991EX Scientific Calculator",
      type: "Found",
      category: "Electronics",
      location: "Academic Block",
      date: "2026-12-26",
      description: "Left on a desk in Lecture Hall 3 during Discrete Structures quiz.",
      contact: "frontdesk@nutech.edu.pk",
      clue: "Any initials written on the back cover?",
      status: "Active",
      reporterId: "U-001",
      reporterName: "Campus Security Admin",
      image: "",
      history: [
        { at: "2026-12-26 15:10", action: "Reported and published as Active" }
      ]
    },
    {
      id: "LF-1004",
      title: "Brown Leather Wallet",
      type: "Found",
      category: "Wallet / Cash",
      location: "Cafeteria",
      date: "2026-12-25",
      description: "Handed in to cafeteria manager near the coffee counter. Contains cards and receipts.",
      contact: "security@nutech.edu.pk",
      clue: "Name one card inside and approximate cash amount.",
      status: "Under Verification",
      reporterId: "U-001",
      reporterName: "Campus Security Admin",
      image: "",
      history: [
        { at: "2026-12-25 13:30", action: "Reported and published as Active" },
        { at: "2026-12-26 09:15", action: "Claim submitted — Claim Pending" },
        { at: "2026-12-27 10:00", action: "Admin moved status to Under Verification" }
      ]
    },
    {
      id: "LF-1005",
      title: "Data Structures & Algorithms Spiral Notebook",
      type: "Lost",
      category: "Books / Notes",
      location: "Lab",
      date: "2026-12-24",
      description: "Green cover spiral notebook containing tree traversal notes and PBL sketches. Left in Computer Lab 2.",
      contact: "javeria@nutech.edu.pk",
      clue: "Name of instructor written on page 1.",
      status: "Active",
      reporterId: "U-101",
      reporterName: "Javeria",
      image: "",
      history: [
        { at: "2026-12-24 16:00", action: "Reported and published as Active" }
      ]
    },
    {
      id: "LF-1006",
      title: "Honda Motorcycle Key with Metal Tag",
      type: "Found",
      category: "Keys",
      location: "Parking / Gate",
      date: "2026-12-22",
      description: "Found near the North Gate bike stand and deposited with security guard.",
      contact: "security@nutech.edu.pk",
      clue: "What is engraved on the metal keychain tag?",
      status: "Claimed",
      reporterId: "U-001",
      reporterName: "Campus Security Admin",
      image: "",
      history: [
        { at: "2026-12-22 08:45", action: "Reported and published as Active" },
        { at: "2026-12-22 14:15", action: "Claim submitted — Claim Pending" },
        { at: "2026-12-22 17:00", action: "Ownership verified and handed over — Claimed" }
      ]
    }
  ];
}

function defaultClaims() {
  return [
    {
      id: "CL-2001",
      itemId: "LF-1002",
      claimantId: "U-101",
      claimantName: "Javeria",
      proof: "I lost this lanyard near table 7 on the 2nd floor; last 3 digits are 001.",
      contact: "0300-5550192",
      status: "Pending",
      createdAt: "2026-12-28 16:40"
    },
    {
      id: "CL-2002",
      itemId: "LF-1004",
      claimantId: "U-101",
      claimantName: "Javeria",
      proof: "Contains a university library card and a Metro bus card inside.",
      contact: "javeria@nutech.edu.pk",
      status: "Under Verification",
      createdAt: "2026-12-26 09:15"
    }
  ];
}

const SCHEMA=`CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT NOT NULL,roll TEXT,email TEXT NOT NULL UNIQUE,password TEXT NOT NULL,role TEXT CHECK(role IN('student','admin')));
CREATE TABLE items(id TEXT PRIMARY KEY,title TEXT NOT NULL,type TEXT CHECK(type IN('Lost','Found')),category TEXT,location TEXT,date TEXT,description TEXT,contact TEXT,clue TEXT,status TEXT,reporterId TEXT REFERENCES users(id),reporterName TEXT,image TEXT);
CREATE TABLE claims(id TEXT PRIMARY KEY,itemId TEXT REFERENCES items(id),claimantId TEXT REFERENCES users(id),claimantName TEXT,proof TEXT,contact TEXT,status TEXT,createdAt TEXT);
CREATE TABLE history(id INTEGER PRIMARY KEY AUTOINCREMENT,itemId TEXT REFERENCES items(id),at TEXT,action TEXT);`;
const DB_KEY="campusfind_sqlite", CDN="https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";
let db,SQL;
const TABLES={[STORAGE_KEYS.USERS]:"users",[STORAGE_KEYS.ITEMS]:"items",[STORAGE_KEYS.CLAIMS]:"claims"};
function query(q,p=[]){const s=db.prepare(q);s.bind(p);const out=[];while(s.step())out.push(s.getAsObject());s.free();return out;}
function insert(t,o){const k=Object.keys(o);db.run(`INSERT INTO ${t}(${k}) VALUES(${k.map(()=>"?")})`,k.map(x=>o[x]??""));}
function loadJSON(key,fallback){const t=TABLES[key];
  if(!t){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
  const rows=query(`SELECT * FROM ${t}`);
  if(t==="items")rows.forEach(i=>i.history=query("SELECT at,action FROM history WHERE itemId=? ORDER BY id",[i.id]));
  return rows;}
function saveJSON(key,value){const t=TABLES[key];
  if(!t)return localStorage.setItem(key,JSON.stringify(value));
  db.run(`DELETE FROM ${t}`);if(t==="items")db.run("DELETE FROM history");
  value.forEach(({history,...row})=>{insert(t,row);(history||[]).forEach(x=>insert("history",{itemId:row.id,...x}));});
  persist();}
function persist(){const b=db.export();let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));
  try{localStorage.setItem(DB_KEY,btoa(s))}catch{alert("Storage is full. Use a smaller photo or delete old reports.")}}
function openSaved(){db=new SQL.Database(Uint8Array.from(atob(localStorage.getItem(DB_KEY)),c=>c.charCodeAt(0)));}
function resetData(){db=new SQL.Database();db.run(SCHEMA);saveJSON(STORAGE_KEYS.USERS,defaultUsers());saveJSON(STORAGE_KEYS.ITEMS,defaultItems());saveJSON(STORAGE_KEYS.CLAIMS,defaultClaims());}
async function initDB(){SQL=await initSqlJs({locateFile:f=>CDN+f});localStorage.getItem(DB_KEY)?openSaved():resetData();
  addEventListener("storage",e=>{if(e.key===DB_KEY){openSaved();renderAll();}});}
const isAdminEmail=e=>/^[a-z0-9._-]+@admin\.edu\.pk$/.test(e);
const isStudentEmail=e=>/^[a-z0-9._-]+@([a-z0-9-]+\.)?edu\.pk$/.test(e)&&!isAdminEmail(e);
function shrink(file){return new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,600/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=img.width*k;c.height=img.height*k;c.getContext("2d").drawImage(img,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",0.7));};img.onerror=no;img.src=URL.createObjectURL(file);});}
function setTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem("theme",t);}
setTheme(localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));
document.addEventListener("click",e=>{if(e.target.closest("#btnTheme"))setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");});
function nowStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getUsers() { return loadJSON(STORAGE_KEYS.USERS, []); }
function getItems() { return loadJSON(STORAGE_KEYS.ITEMS, []); }
function getClaims() { return loadJSON(STORAGE_KEYS.CLAIMS, []); }
function getSession() { return loadJSON(STORAGE_KEYS.SESSION, null); }

function setSession(user) {
  if (user) saveJSON(STORAGE_KEYS.SESSION, user);
  else localStorage.removeItem(STORAGE_KEYS.SESSION);
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 3000);
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function statusBadgeClass(status) {
  if (status === "Claim Pending" || status === "Under Verification") return "badge-pending";
  if (status === "Claimed") return "badge-claimed";
  if (status === "Archived") return "badge-archived";
  return "badge-status";
}

function handleClaimAction(claimId, action) {
  const claims = getClaims();
  const items = getItems();
  const claim = claims.find((c) => c.id === claimId);
  if (!claim) return;
  const item = items.find((i) => i.id === claim.itemId);

  if (action === "verify") {
    claim.status = "Under Verification";
    if (item) {
      item.status = "Under Verification";
      item.history.push({ at: nowStamp(), action: `Admin started reviewing claim ${claim.id}` });
    }
    showToast("Claim moved to Under Verification.");
  } else if (action === "approve") {
    claim.status = "Approved";
    if (item) {
      item.status = "Claimed";
      item.history.push({ at: nowStamp(), action: `Claim ${claim.id} approved — item marked Claimed / Returned` });
    }
    showToast("Claim approved and item marked Claimed.");
  } else if (action === "reject") {
    claim.status = "Rejected";
    if (item) {
      item.status = "Active";
      item.history.push({ at: nowStamp(), action: `Claim ${claim.id} rejected — item returned to Active` });
    }
    showToast("Claim rejected; item is Active again.");
  }

  saveJSON(STORAGE_KEYS.CLAIMS, claims);
  saveJSON(STORAGE_KEYS.ITEMS, items);
  renderAll();
}

function handleItemAction(itemId, action) {
  let items = getItems();
  const item = items.find((i) => i.id === itemId);
  if (!item) return;

  if (action === "archive") {
    item.status = "Archived";
    item.history.push({ at: nowStamp(), action: "Archived by Admin" });
    saveJSON(STORAGE_KEYS.ITEMS, items);
    showToast("Item archived.");
  } else if (action === "delete") {
    items = items.filter((i) => i.id !== itemId);
    saveJSON(STORAGE_KEYS.ITEMS, items);
    const claims = getClaims().filter((c) => c.itemId !== itemId);
    saveJSON(STORAGE_KEYS.CLAIMS, claims);
    showToast("Item deleted.");
  }
  renderAll();
}

