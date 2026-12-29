const PASS="1234567", $=id=>document.getElementById(id), E=escapeHtml;
const FIELDS=["Title","Type","Category","Location","Date","Contact","Status","Description"];
let editing;
const signedIn=()=>sessionStorage.getItem("admin")==="1";
const lock=()=>JSON.parse(localStorage.getItem("adminLock")||'{"fails":0,"until":0}');
function tick(){const left=Math.ceil((lock().until-Date.now())/1000);$("aBtn").disabled=$("aPass").disabled=left>0;
  if(left>0){$("aMsg").textContent=`Admin portal locked. Try again in ${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}.`;setTimeout(tick,500);}
  else if($("aMsg").textContent.includes("locked"))$("aMsg").textContent="";}
const btn=(a,label,cls="btn-outline")=>`<button class="btn btn-sm ${cls}" ${a}>${label}</button>`;
function renderAll(){const on=signedIn();$("login").classList.toggle("hidden",on);$("dash").classList.toggle("hidden",!on);$("btnOut").classList.toggle("hidden",!on);if(!on)return;
  const items=getItems(),claims=getClaims(),q=$("search").value.toLowerCase();
  $("stats").innerHTML=[["Reports",items.length],["Lost",items.filter(i=>i.type==="Lost").length],["Found",items.filter(i=>i.type==="Found").length],["Open claims",claims.filter(c=>["Pending","Under Verification"].includes(c.status)).length]].map(([a,b])=>`<div class="stat-card"><span class="stat-label">${a}</span><strong class="stat-value">${b}</strong></div>`).join("");
  $("claims").innerHTML=claims.map(c=>{const id=`data-claim-id="${E(c.id)}"`;return `<tr><td>${E(items.find(i=>i.id===c.itemId)?.title||c.itemId)}</td><td>${E(c.claimantName)}<br>${E(c.contact)}</td><td>${E(c.proof)}</td><td>${E(c.status)}</td><td><div class="action-group">${["Pending","Under Verification"].includes(c.status)?(c.status==="Pending"?btn(id+' data-claim-action="verify"',"Review","btn-amber"):"")+btn(id+' data-claim-action="approve"',"Approve","btn-primary")+btn(id+' data-claim-action="reject"',"Reject","btn-danger"):"Done"}</div></td></tr>`}).join("")||'<tr><td colspan="5">No claims yet.</td></tr>';
  $("items").innerHTML=items.filter(i=>`${i.id} ${i.title} ${i.location} ${i.reporterName}`.toLowerCase().includes(q)).map(i=>{const id=`data-item-id="${E(i.id)}"`;return `<tr><td>${i.image?`<img class="thumb" src="${E(i.image)}" alt="">`:"None"}</td><td><strong>${E(i.title)}</strong><br>${E(i.type)}, ${E(i.location)}, ${E(i.date)}</td><td>${E(i.reporterName)}<br>${E(i.contact)}</td><td><span class="badge ${statusBadgeClass(i.status)}">${E(i.status)}</span></td><td><div class="action-group">${btn(`data-edit="${E(i.id)}"`,"Edit","btn-primary")}${btn(id+' data-item-action="archive"',"Archive")}${btn(id+' data-item-action="delete"',"Delete","btn-danger")}</div></td></tr>`}).join("");}
initDB().then(()=>{renderAll();tick();
  $("login").onsubmit=e=>{e.preventDefault();const s=lock();if(Date.now()<s.until)return;
    if(!isAdminEmail($("aEmail").value.trim().toLowerCase())){$("aMsg").textContent="Use an admin email, like name@admin.edu.pk.";return;}
    if($("aPass").value===PASS){localStorage.removeItem("adminLock");sessionStorage.setItem("admin","1");$("aMsg").textContent="";e.target.reset();return renderAll();}
    s.fails++;if(s.fails>=3){s.fails=0;s.until=Date.now()+300000;}
    localStorage.setItem("adminLock",JSON.stringify(s));$("aPass").value="";
    $("aMsg").textContent=`Wrong password. Attempts left: ${3-s.fails}.`;tick();};
  $("btnOut").onclick=()=>{sessionStorage.removeItem("admin");renderAll();};
  $("search").oninput=renderAll;
  $("btnReset").onclick=()=>{if(confirm("Replace all data with the demo data?")){resetData();renderAll();}};
  $("btnExport").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([db.export()]));a.download="campusfind.sqlite";a.click();};
  $("btnCancel").onclick=()=>$("editModal").classList.add("hidden");
  document.body.addEventListener("click",e=>{if(!signedIn())return;const b=e.target.closest("button");if(!b)return;const d=b.dataset;
    if(d.claimAction)handleClaimAction(d.claimId,d.claimAction);
    if(d.itemAction&&(d.itemAction!=="delete"||confirm("Delete this report permanently?")))handleItemAction(d.itemId,d.itemAction);
    if(d.edit){editing=d.edit;const i=getItems().find(x=>x.id===editing);$("edit").reset();FIELDS.forEach(f=>$("e"+f).value=i[f.toLowerCase()]);$("editModal").classList.remove("hidden");}});
  $("edit").onsubmit=async e=>{e.preventDefault();const file=$("eImage").files[0],img=file&&await shrink(file);const items=getItems(),i=items.find(x=>x.id===editing);
    FIELDS.forEach(f=>i[f.toLowerCase()]=$("e"+f).value);if(img)i.image=img;i.history.push({at:nowStamp(),action:"Edited by Admin"});
    saveJSON(STORAGE_KEYS.ITEMS,items);$("editModal").classList.add("hidden");renderAll();showToast("Changes saved.");};
});
