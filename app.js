const KEY="select_record_shared_v5";
const LEGACY_KEYS=["select_record_shared_v4","select_record_shared_v3","select_record_web_v2","select_record_web_v1"];
let data={groups:[],choices:[],records:[]};

// Built-in artwork is hosted remotely and may be blocked by the browser/network.
// Replace failed image requests with a local, readable monogram badge instead
// of the browser's broken-image/question-mark glyph.
function makeLocalIconFallback(label){
  const clean=String(label||"アイコン").replace(/\s+/g,"").slice(0,2) || "◎";
  const safe=clean.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#3979ce"/><circle cx="60" cy="60" r="48" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="3"/><text x="60" y="69" text-anchor="middle" font-size="34" font-family="sans-serif" font-weight="700" fill="#ffffff">${safe}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
document.addEventListener("error",event=>{
  const img=event.target;
  if(!(img instanceof HTMLImageElement) || img.dataset.localFallback==="1")return;
  img.dataset.localFallback="1";
  const owner=img.closest(".groupCard,.historyGroup,.pickerItem,.cell,.modalChoice") || img.parentElement;
  const label=img.alt || owner?.querySelector("b,span")?.textContent || owner?.textContent || "アイコン";
  img.alt=String(label).trim().slice(0,24);
  img.src=makeLocalIconFallback(label);
},true);

const BUILTIN_ICONS=[
  ["amiibo","S3 Brand amiibo.png"],["アイロニック","S3 Brand Zink.png"],["アタリメイド","S3 Brand Cuttlegear.png"],
  ["アナアキ","S3 Brand Annaki.png"],["アロメ","S3 Brand Tentatek.png"],["エゾッコ","S3 Brand Zekko.png"],
  ["エゾッコリー","S3 Brand Z+F.png"],["エンペリー","S3 Brand Enperry.png"],["クマサン商会","S3 Brand Grizzco.png"],
  ["クラーゲス","S3 Brand Krak-On.png"],["シグレニ","S3 Brand Inkline.png"],["シチリン","S3 Brand Emberz.png"],
  ["ジモン","S3 Brand Splash Mob.png"],["タタキケンサキ","S3 Brand Toni Kensa.png"],["バトロイカ","S3 Brand SquidForce.png"],
  ["バラズシ","S3 Brand Barazushi.png"],["フォーリマ","S3 Brand Forge.png"],["ホタックス","S3 Brand Skalop.png"],
  ["ホッコリー","S3 Brand Firefin.png"],["ヤコ","S3 Brand Takoroka.png"],["ロッケンベルグ","S3 Brand Rockenberg.png"]
 ].map(([name,file])=>({id:"builtin_icon_"+name,name,image:makeLocalIconFallback(name)}));

const BUILTIN_CHOICES=[
  ["インク効率アップ(メイン)","S3 Ability Ink Saver (Main).png"],["インク効率アップ(サブ)","S3 Ability Ink Saver (Sub).png"],
  ["インク回復力アップ","S3 Ability Ink Recovery Up.png"],["ヒト移動速度アップ","S3 Ability Run Speed Up.png"],
  ["イカダッシュ速度アップ","S3 Ability Swim Speed Up.png"],["スペシャル増加量アップ","S3 Ability Special Charge Up.png"],
  ["スペシャル減少量ダウン","S3 Ability Special Saver.png"],["スペシャル性能アップ","S3 Ability Special Power Up.png"],
  ["復活時間短縮","S3 Ability Quick Respawn.png"],["スーパージャンプ時間短縮","S3 Ability Quick Super Jump.png"],
  ["サブ性能アップ","S3 Ability Sub Power Up.png"],["相手インク影響軽減","S3 Ability Ink Resistance Up.png"],
  ["サブ影響軽減","S3 Ability Sub Resistance Up.png"],["アクション強化","S3 Ability Intensify Action.png"],
  ["ラストスパート","S3 Ability Last-Ditch Effort.png"],["逆境強化","S3 Ability Tenacity.png"],
  ["カムバック","S3 Ability Comeback.png"],["イカニンジャ","S3 Ability Ninja Squid.png"],
  ["リベンジ","S3 Ability Haunt.png"],["サーマルインク","S3 Ability Thermal Ink.png"],
  ["復活ペナルティアップ","S3 Ability Respawn Punisher.png"],["追加ギアパワー倍化","S3 Ability Ability Doubler.png"],
  ["ステルスジャンプ","S3 Ability Stealth Jump.png"],["対物攻撃力アップ","S3 Ability Object Shredder.png"],
  ["スタートダッシュ","S3 Ability Opening Gambit.png"],["受け身術","S3 Ability Drop Roller.png"]
 ].map(([name,file])=>({id:"builtin_choice_"+name,name,image:makeLocalIconFallback(name)}));

function applyBuiltins(){
  const oldIcons=Array.isArray(data.icons)?data.icons:[];
  const oldChoiceByName=new Map((data.choices||[]).map(c=>[c.name,c]));

  // Keep the built-in icon IDs stable, and retain user-added icons.
  const builtins=BUILTIN_ICONS.map(i=>({...i}));
  const custom=oldIcons.filter(old=>!builtins.some(i=>String(i.id)===String(old.id)));
  data.icons=[...builtins,...custom];

  // Normalize old groups that stored an image URL instead of an icon ID.
  data.groups.forEach(g=>{
    const raw=g.icon||g.iconId||null;
    if(typeof g.iconImage==="string" && g.iconImage.startsWith("data:image/")){
      g.icon="custom_group_"+String(g.id);g.iconId=g.icon;return;
    }
    if(!raw){g.icon=null;g.iconId=null;return;}
    const byId=data.icons.find(i=>String(i.id)===String(raw));
    const byImage=data.icons.find(i=>i.image===raw);
    const hit=byId||byImage;
    if(hit){
      g.icon=String(hit.id);
      g.iconId=String(hit.id);
      g.iconImage=hit.image;
    }else{
      // Preserve an unknown/custom image as a private icon entry.
      const customIcon={id:"group_icon_"+String(g.id),name:(g.name||"")+" のアイコン",image:String(raw)};
      if(!data.icons.some(i=>i.id===customIcon.id))data.icons.push(customIcon);
      g.icon=customIcon.id;
      g.iconId=customIcon.id;
      g.iconImage=customIcon.image;
    }
  });

  data.choices=BUILTIN_CHOICES.map(c=>{
    const old=oldChoiceByName.get(c.name);
    return {...c,image:(old?.image && String(old.image).startsWith("data:image/") ? old.image : c.image)};
  });
  data.records.forEach(r=>{
    const c=oldChoiceByName.get(r.choiceName);
    if(c){
      const next=data.choices.find(x=>x.name===c.name);
      if(next){r.choiceId=next.id;r.choiceName=next.name;}
    }else if(r.choiceId&&!data.choices.some(x=>x.id===r.choiceId)){
      r.choiceId="";r.choiceName="";
    }
  });
  save();
}


function groupIconImage(g){
  const key=g?.icon||g?.iconId||null;
  const icon=(data.icons||[]).find(i=>String(i.id)===String(key)||i.image===key);
  return (typeof g?.iconImage==="string"&&g.iconImage.startsWith("data:image/")?g.iconImage:null) || icon?.image || g?.iconImage || (typeof key==="string"&&key.startsWith("data:")?key:"");
}

function uid(){return (crypto&&crypto.randomUUID)?crypto.randomUUID():"id_"+Date.now()+"_"+Math.random().toString(36).slice(2)}
function normalize(raw){
  if(!raw||typeof raw!=="object")return null;
  const out={groups:[],choices:[],records:[],icons:[]};
  if(Array.isArray(raw.groups)) raw.groups.forEach(g=>{
    if(!g)return;
    const group={id:String(g.id||uid()),name:String(g.name||"無題のグループ"),memo:g.memo||"",icon:g.icon||g.iconId||null,iconId:g.iconId||g.icon||null,iconImage:g.iconImage||"",createdAt:g.createdAt||g.created_at||0};
    if(!out.groups.some(x=>x.id===group.id))out.groups.push(group);
    if(Array.isArray(g.choices))g.choices.forEach(c=>{if(c)out.choices.push({id:String(c.id||uid()),name:String(c.name||""),image:c.image||null})});
  });
  if(Array.isArray(raw.choices))raw.choices.forEach(c=>{if(c)out.choices.push({id:String(c.id||uid()),name:String(c.name||""),image:c.image||null})});
  if(Array.isArray(raw.icons))raw.icons.forEach(i=>{if(i)out.icons.push({id:String(i.id||uid()),name:String(i.name||""),image:i.image||i.src||null})});
  out.groups.forEach(g=>{if(g.icon&&!out.icons.some(i=>i.image===g.icon))out.icons.push({id:uid(),name:g.name+" のアイコン",image:g.icon})});
  if(Array.isArray(raw.records))raw.records.forEach(r=>{
    if(!r)return;
    out.records.push({
      id:String(r.id||uid()),
      groupId:String(r.groupId||""),
      groupName:String(r.groupName||""),
      choiceId:String(r.choiceId||""),
      choiceName:String(r.choiceName||r.name||r.choice||""),
      memo:String(r.memo||""),
      date:r.date||r.createdAt||new Date().toISOString()
    });
  });
  out.groups=out.groups.filter((g,i,a)=>a.findIndex(x=>x.id===g.id||x.name===g.name)===i);
  out.choices=out.choices.filter(c=>c.name).filter((c,i,a)=>a.findIndex(x=>x.id===c.id||x.name===c.name)===i);
  return out;
}
function merge(base,add){
  if(!add)return;
  add.groups.forEach(g=>{if(!base.groups.some(x=>x.id===g.id||x.name===g.name))base.groups.push(g)});
  add.choices.forEach(c=>{const same=base.choices.find(x=>x.id===c.id||x.name===c.name);if(!same)base.choices.push(c);else if(!same.image&&c.image)same.image=c.image});
  add.records.forEach(r=>{if(!base.records.some(x=>x.id===r.id))base.records.push(r)});
  add.icons.forEach(i=>{if(!i||!i.image)return;const same=base.icons.find(x=>x.id===i.id||x.image===i.image);if(!same)base.icons.push(i);});
}
function migrate(){
  const merged={groups:[],choices:[],records:[],icons:[]}, candidates=[];
  try{const v=JSON.parse(localStorage.getItem(KEY)||"null");if(v)candidates.push(v)}catch(e){}
  LEGACY_KEYS.forEach(k=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");if(v)candidates.push(v)}catch(e){}});
  try{
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(!k||k===KEY||LEGACY_KEYS.includes(k))continue;
      try{const v=JSON.parse(localStorage.getItem(k));if(v&&(Array.isArray(v.groups)||Array.isArray(v.choices)||Array.isArray(v.records)||Array.isArray(v.icons)))candidates.push(v)}catch(e){}
    }
  }catch(e){}
  candidates.forEach(v=>merge(merged,normalize(v)));
  data=merged;
  localStorage.setItem(KEY,JSON.stringify(data));
}
migrate();
applyBuiltins();

let screen="home",currentGroupId=null,selectedId=null,recordGroupId=null,editingRecordId=null;
let homeFilterIcon=null,historyFilterIcon=null,homeSort="created",historySort="created";
let iconSettingsKind=null;
const main=document.getElementById("main"),title=document.getElementById("title"),back=document.getElementById("backBtn");
function save(){localStorage.setItem(KEY,JSON.stringify(data))}
function group(){return data.groups.find(g=>g.id===currentGroupId)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[c]))}
function fileToData(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)})}
function render(){
  main.style.paddingBottom="88px";
  title.textContent=screen==="home"?"ホーム":screen==="history"?"記録":screen==="createGroup"?"グループを作る":screen==="manage"?"選択肢を管理":screen==="icons"?"アイコンを管理":screen==="pickIcon"?"アイコンを選択":screen==="iconSettings"?"アイコン設定":screen==="editRecord"?"記録を編集":group()?.name||"選択";
  back.classList.toggle("hidden",["home","history"].includes(screen));
  if(screen==="home")renderHome();
  else if(screen==="history")renderHistory();
  else if(screen==="createGroup")renderCreateGroup();
  else if(screen==="manage")renderManage();
  else if(screen==="icons")renderIcons();
  else if(screen==="pickIcon")renderPickIcon();
  else if(screen==="iconSettings")renderIconSettings();
  else if(screen==="editRecord")renderEditRecord();
  else if(screen==="select")renderSelect();
}
function getGroupLastChoiceTime(groupId){
  return data.records.filter(r=>r.groupId===groupId).reduce((latest,r)=>{
    const t=Date.parse(r.date||"");
    return Number.isFinite(t)&&t>latest?t:latest;
  },0);
}
function sortGroups(list, mode){
  return list.slice().sort((a,b)=>{
    if(mode==="name") return a.name.localeCompare(b.name,"ja");
    if(mode==="icon"){
      const ai=data.icons.findIndex(i=>String(i.id)===String(a.icon||a.iconId));
      const bi=data.icons.findIndex(i=>String(i.id)===String(b.icon||b.iconId));
      return (ai<0?999999:ai)-(bi<0?999999:bi);
    }
    if(mode==="new"||mode==="old"){
      const at=getGroupLastChoiceTime(a.id), bt=getGroupLastChoiceTime(b.id);
      if(!at&&!bt) return 0;
      if(!at) return 1;
      if(!bt) return -1;
      return mode==="new" ? bt-at : at-bt;
    }
    const at=a.createdAt?new Date(a.createdAt).getTime():0, bt=b.createdAt?new Date(b.createdAt).getTime():0;
    return bt-at;
  });
}
function iconByImage(image){return data.icons.find(i=>i.image===image)||null}
function iconFilterLabel(image){return "アイコンで絞り込み中"}
function showIconFilter(kind){
  const icons=data.icons.filter(i=>i.image);
  if(!icons.length){alert("登録されたアイコンがありません。");return}
  const current=kind==="home"?homeFilterIcon:historyFilterIcon;
  openChoiceModal("絞り込み", icons.map(i=>({id:i.id,label:"",image:i.image,selected:String(i.id)===String(current)})), item=>{
    if(kind==="home") homeFilterIcon=String(item.id); else historyFilterIcon=String(item.id);
    render();
  }, {
    clearLabel:"",
    onClear:()=>{
      if(kind==="home") homeFilterIcon=null; else historyFilterIcon=null;
      render();
    }
  });
}
function showSort(kind){
  const current=kind==="home"?homeSort:historySort;
  openChoiceModal("並び替え", [
    {id:"name",label:"50音順",selected:current==="name"},
    {id:"created",label:"作成日順",selected:current==="created"},
    {id:"icon",label:"アイコン順",selected:current==="icon"},
    {id:"new",label:"新しい",selected:current==="new"},
    {id:"old",label:"古い",selected:current==="old"}
  ], item=>{
    if(kind==="home") homeSort=item.id; else historySort=item.id;
    render();
  });
}
function openChoiceModal(titleText,items,onPick,options={}){
  const wrap=document.createElement("div");
  wrap.className="choiceModal";
  wrap.innerHTML=`<div class="choiceModalBackdrop"></div><div class="choiceModalPanel"><div class="choiceModalTitle">${esc(titleText)}</div><div class="choiceModalList">${items.map(i=>`<button class="modalChoice ${i.selected?"selected":""}" data-modal-id="${esc(i.id)}">${i.image?`<img src="${esc(i.image)}" alt="">`:``}${i.label?`<span>${esc(i.label)}</span>`:""}</button>`).join("")}</div>${options.clearLabel?`<button class="filterClearBtn">${esc(options.clearLabel)}</button>`:""}<button class="modalCancel">キャンセル</button></div>`;
  document.body.appendChild(wrap);
  wrap.querySelector(".choiceModalBackdrop").onclick=()=>wrap.remove();
  wrap.querySelector(".modalCancel").onclick=()=>wrap.remove();
  const clearBtn=wrap.querySelector(".filterClearBtn");
  if(clearBtn) clearBtn.onclick=()=>{wrap.remove();if(options.onClear)options.onClear()};
  wrap.querySelectorAll("[data-modal-id]").forEach(b=>b.onclick=()=>{const item=items.find(i=>i.id===b.dataset.modalId);wrap.remove();if(item)onPick(item)});
}
function renderHome(){
  let groups=data.groups;
  if(homeFilterIcon) groups=groups.filter(g=>String(g.icon||g.iconId||"")===String(homeFilterIcon)||groupIconImage(g)===String(homeFilterIcon));
  groups=sortGroups(groups,homeSort);
  main.innerHTML=`<button class="primary" id="newGroup">＋ 新しいグループを作る</button>
  <button class="secondary iconSettingsEntry" id="openIconSettings">アイコン設定</button>
  <div class="homeControlRow"><button class="secondary controlBtn" id="homeFilter">絞り込み</button><button class="secondary controlBtn" id="homeSort">並び替え</button></div>
  ${homeFilterIcon?`<div class="activeFilter">アイコンで絞り込み中</div>`:""}
  <div class="sectionTitle">グループ一覧</div>
  ${groups.length?groups.map(g=>`<div class="groupItem">
    <button class="groupCard" data-g="${g.id}">${groupIconImage(g)?`<img class="groupIcon groupImage" src="${esc(groupIconImage(g))}" alt="">`:`<div class="groupIcon">📝</div>`}<div><b>${esc(g.name)}</b></div></button>
    <div class="groupActions"><button class="editGroupBtn" data-edit-group="${g.id}">編集</button><button class="deleteGroupBtn" data-delete-group="${g.id}">削除</button></div>
  </div>`).join(""):`<div class="empty">${homeFilterIcon?"このアイコンのグループはありません。":"まだグループがありません。<br>「新しいグループを作る」から始めてください。"}</div>`}`;
  document.getElementById("newGroup").onclick=()=>{screen="createGroup";render()};
  document.getElementById("openIconSettings").onclick=()=>{iconSettingsKind=null;screen="iconSettings";render()};
  document.getElementById("homeFilter").onclick=()=>{if(homeFilterIcon){homeFilterIcon=null;render()}else{showIconFilter("home")}};
  document.getElementById("homeSort").onclick=()=>showSort("home");
  main.querySelectorAll("[data-edit-group]").forEach(b=>b.onclick=()=>editGroupIcon(b.dataset.editGroup));
  main.querySelectorAll("[data-delete-group]").forEach(b=>b.onclick=()=>{
    const g=data.groups.find(x=>x.id===b.dataset.deleteGroup);if(!g)return;
    if(!confirm(`「${g.name}」を削除しますか？\nこのグループの記録も削除されます。`))return;
    data.groups=data.groups.filter(x=>x.id!==g.id);data.records=data.records.filter(r=>r.groupId!==g.id);if(currentGroupId===g.id)currentGroupId=null;save();render();
  });
  main.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{currentGroupId=b.dataset.g;selectedId=null;screen="select";render()});
}

let editingGroupIconId=null;
function editGroupIcon(groupId){
  if(!data.groups.some(x=>x.id===groupId))return;
  editingGroupIconId=groupId;
  screen="pickIcon";
  render();
}
function escapeHtml(v){
  return String(v ?? "").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
}
function renderCreateGroup(step=1){
  const icons=data.icons||[];
  const cur=window.__creatingGroup||{icon:null,name:""};
  window.__creatingGroup=cur;

  if(step===1){
    main.innerHTML=`<section class="panel"><h2>グループを作る</h2>
      <div class="stepTitle">① アイコンを選択</div>
      <div class="pickerGrid">${icons.map(ic=>`
        <button type="button" class="pickerItem ${cur.icon===ic.id?'selected':''}" data-group-icon="${esc(ic.id)}">
          ${ic.image?`<img src="${esc(ic.image)}" alt="${esc(ic.label||"アイコン")}">`:(ic.label||"＋")}
        </button>`).join("")}</div>
      <button class="primary" id="nextGroupStep">次へ</button></section>`;

    main.querySelectorAll("[data-group-icon]").forEach(b=>{
      b.addEventListener("click",()=>{
        cur.icon=b.dataset.groupIcon;
        main.querySelectorAll("[data-group-icon]").forEach(x=>x.classList.remove("selected"));
        b.classList.add("selected");
      });
    });

    main.querySelector("#nextGroupStep").onclick=()=>{
      if(!cur.icon){alert("アイコンを選択してください。");return}
      renderCreateGroup(2);
    };
  }else{
    main.innerHTML=`<section class="panel"><h2>グループを作る</h2>
      <div class="stepTitle">② 名前を入力</div>
      <input id="groupNameInput" class="input" type="text" placeholder="グループ名を入力" value="${esc(cur.name||"")}">
      <button class="primary" id="finishCreateGroup">完了</button>
      <button class="secondary" id="backGroupStep">戻る</button></section>`;

    const input=main.querySelector("#groupNameInput");
    input.oninput=e=>cur.name=e.target.value;
    input.focus();

    main.querySelector("#backGroupStep").onclick=()=>renderCreateGroup(1);
    main.querySelector("#finishCreateGroup").onclick=()=>{
      cur.name=(cur.name||"").trim();
      if(!cur.name){alert("グループ名を入力してください。");return}
      data.groups=data.groups||[];
      const selectedIcon=(data.icons||[]).find(i=>String(i.id)===String(cur.icon));
      data.groups.push({
        id:uid(),
        name:cur.name,
        icon:cur.icon,
        iconId:cur.icon,
        iconImage:selectedIcon?.image||"",
        choiceIds:[],
        createdAt:Date.now()
      });
      window.__creatingGroup=null;
      save();
      screen="home";
      render();
    };
  }
}

function renderIconSettings(){
  if(!iconSettingsKind){
    main.innerHTML=`<section class="panel"><div class="sectionTitle">どちらのアイコンを設定しますか？</div>
      <button class="primary" id="setGroupIcons">グループのアイコン</button>
      <button class="primary" id="setChoiceIcons">選択肢のアイコン</button>
      <div class="note">写真ライブラリから画像を選び、それぞれのアイコンに設定できます。</div></section>`;
    main.querySelector("#setGroupIcons").onclick=()=>{iconSettingsKind="group";render()};
    main.querySelector("#setChoiceIcons").onclick=()=>{iconSettingsKind="choice";render()};
    return;
  }
  const isGroup=iconSettingsKind==="group";
  const items=isGroup?data.groups:data.choices;
  const titleText=isGroup?"画像を設定するグループを選択":"画像を設定する選択肢を選択";
  main.innerHTML=`<section class="panel"><div class="sectionTitle">${titleText}</div>
    ${items.length?`<div class="iconSettingList">${items.map(item=>{
      const image=isGroup?groupIconImage(item):item.image;
      return `<div class="iconSettingRow">${image?`<img class="iconSettingPreview" src="${esc(image)}" alt="">`:`<div class="iconSettingPreview iconSettingEmpty">画像なし</div>`}<div class="iconSettingName">${esc(item.name)}</div><button class="smallBtn" data-set-photo="${esc(item.id)}">写真を選ぶ</button></div>`;
    }).join("")}</div>`:`<div class="empty">${isGroup?"グループ":"選択肢"}がありません。</div>`}
    <input id="iconPhotoInput" type="file" accept="image/*" hidden>
    <button class="secondary" id="backIconKind">戻る</button></section>`;
  let targetId=null;
  const input=main.querySelector("#iconPhotoInput");
  main.querySelectorAll("[data-set-photo]").forEach(button=>button.onclick=()=>{targetId=button.dataset.setPhoto;input.value="";input.click()});
  input.onchange=async()=>{
    const file=input.files?.[0];if(!file||!targetId)return;
    try{
      const image=await imageFileToCompactData(file);
      if(isGroup){
        const g=data.groups.find(x=>x.id===targetId);if(!g)return;
        g.icon="custom_group_"+g.id;g.iconId=g.icon;g.iconImage=image;
      }else{
        const c=data.choices.find(x=>x.id===targetId);if(!c)return;
        c.image=image;
      }
      save();render();
    }catch(e){alert("画像を読み込めませんでした。別の画像を選んでください。");}
  };
  main.querySelector("#backIconKind").onclick=()=>{iconSettingsKind=null;render()};
}
function imageFileToCompactData(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=reject;
    reader.onload=()=>{
      const img=new Image();img.onerror=reject;
      img.onload=()=>{
        const max=512,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
        canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
        const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL("image/jpeg",0.82));
      };
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderIcons(){
  main.innerHTML=`<div class="sectionTitle">初期アイコン（${data.icons.length}）</div>
  <div class="grid">${data.icons.map(i=>`<button class="cell" disabled><img src="${esc(i.image)}" alt=""></button>`).join("")}</div>`;
}
async function iconEditor(editId=null){
  const old=data.icons.find(i=>i.id===editId);
  const input=document.createElement("input");input.type="file";input.accept="image/*";
  input.onchange=async()=>{
    const file=input.files?.[0];if(!file)return;
    const image=await fileToData(file);
    const name=prompt("アイコン名",old?.name||"アイコン");if(name===null)return;
    if(old){const prev=old.image;old.name=name.trim()||"アイコン";old.image=image;data.groups.forEach(g=>{if(g.icon===prev)g.icon=image})}
    else data.icons.push({id:uid(),name:name.trim()||"アイコン",image});
    save();render();
  };
  input.click();
}
function renderPickIcon(){
  main.innerHTML=`${data.icons.length?`<div class="grid">${data.icons.map(i=>`<button class="cell" data-pick-icon="${i.id}"><img src="${esc(i.image)}" alt=""></button>`).join("")}</div>`:`<div class="empty">アイコンがありません。</div>`}`;
  main.querySelectorAll("[data-pick-icon]").forEach(b=>b.onclick=()=>{
    const i=data.icons.find(x=>x.id===b.dataset.pickIcon);
    if(!i)return;
    if(editingGroupIconId){
      const g=data.groups.find(x=>x.id===editingGroupIconId);
      if(g){
        g.icon=String(i.id);
        g.iconId=String(i.id);
        g.iconImage=i.image;
        save();
      }
      editingGroupIconId=null;
      screen="home";
      render();
      return;
    }
    screen="createGroup"; render();
    const preview=document.getElementById("groupIconPreview");
    preview.outerHTML=`<img id="groupIconPreview" class="groupIcon groupImage" src="${esc(i.image)}" alt="">`;
    document.getElementById("groupIconText").textContent="アイコンを変更";
    window.__selectedGroupIcon=i.image;
  });
}
function renderManage(){
  main.innerHTML=`<div class="sectionTitle">初期選択肢（${data.choices.length}）</div>
  <div class="grid">${data.choices.map(c=>`<button class="cell" disabled><img src="${esc(c.image)}" alt=""></button>`).join("")}</div>`;
}
function choiceEditor(){return;}
function renderSelect(){
  const g=group();if(!g){screen="home";return render()}
  const chosen=data.choices.find(c=>c.id===selectedId);
  main.innerHTML=`${data.choices.length?`<div class="grid">${data.choices.map(c=>`<button class="cell ${selectedId===c.id?"selected":""}" data-c="${c.id}"><img src="${esc(c.image)}" alt=""></button>`).join("")}</div>`:`<div class="empty">選択肢がありません。</div>`}
    <div class="memoArea"><label>📝 メモ</label><textarea id="recordMemo" placeholder="メモを入力してください"></textarea></div>
    <div class="confirm"><div class="note" style="text-align:center;margin-bottom:7px">${chosen?`選択中：<img src="${esc(chosen.image)}" class="recordIcon" alt="">`:"選択肢は未選択（メモだけでも保存できます）"}</div><button id="confirm">完了</button></div>`;
  main.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{selectedId=b.dataset.c;render()});
  document.getElementById("confirm").onclick=()=>{
    const memo=document.getElementById("recordMemo").value.trim(),c=data.choices.find(x=>x.id===selectedId);
    if(!c&&!memo){alert("選択肢を選ぶか、メモを入力してください。");return}
    data.records.unshift({id:uid(),groupId:g.id,groupName:g.name,choiceId:c?.id||"",choiceName:c?.name||"",memo,date:new Date().toISOString()});
    save();alert("記録しました");selectedId=null;render();
  }
}
function renderHistory(){
  if(!recordGroupId){
    let groupsWithRecords=data.groups.filter(g=>data.records.some(r=>r.groupId===g.id));
    if(historyFilterIcon) groupsWithRecords=groupsWithRecords.filter(g=>String(g.icon||g.iconId||"")===String(historyFilterIcon)||groupIconImage(g)===String(historyFilterIcon));
    groupsWithRecords=sortGroups(groupsWithRecords,historySort);
    main.innerHTML=`<div class="historyControlRow"><button class="secondary controlBtn" id="historyFilter">絞り込み</button><button class="secondary controlBtn" id="historySort">並び替え</button></div>${historyFilterIcon?`<div class="activeFilter">アイコンで絞り込み中</div>`:""}${groupsWithRecords.length?groupsWithRecords.map(g=>`<button class="historyGroup" data-record-group="${g.id}">${groupIconImage(g)?`<img class="groupIcon groupImage" src="${esc(groupIconImage(g))}" alt="">`:`<div class="groupIcon">📝</div>`}<div><b>${esc(g.name)}</b><div class="muted">${data.records.filter(r=>r.groupId===g.id).length}件</div></div></button>`).join(""):`<div class="empty">${historyFilterIcon?"このアイコンの記録はありません。":"まだ記録がありません。"}</div>`}`;
    document.getElementById("historyFilter").onclick=()=>{if(historyFilterIcon){historyFilterIcon=null;render()}else{showIconFilter("history")}};
    document.getElementById("historySort").onclick=()=>showSort("history");
    main.querySelectorAll("[data-record-group]").forEach(b=>b.onclick=()=>{recordGroupId=b.dataset.recordGroup;render()});
    return;
  }
  const g=data.groups.find(x=>x.id===recordGroupId);
  if(!g){recordGroupId=null;render();return}
  const records=data.records.filter(r=>r.groupId===g.id).slice().sort((a,b)=>new Date(a.date)-new Date(b.date));
  main.innerHTML=`<button class="backToGroups" id="backRecordGroups">‹ 記録グループ一覧</button><div class="recordGroupTitle">${esc(g.name)}</div>${records.length?`<div class="tableWrap"><table class="recordTable"><thead><tr><th>日付・時間</th><th>選択</th><th>メモ</th><th>編集</th></tr></thead><tbody>${records.map(r=>{const c=r.choiceId?data.choices.find(x=>x.id===r.choiceId):null;const choice=c?(c.image?`<img src="${c.image}" class="recordIcon" alt="${esc(c.name)}">`:`<span>${esc(c.name)}</span>`):"";return `<tr><td>${new Date(r.date).toLocaleString("ja-JP",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</td><td class="recordChoice">${choice}</td><td class="recordMemoCell">${esc(r.memo||"")}</td><td><button class="rowEdit" data-record-edit="${r.id}">編集</button></td></tr>`}).join("")}</tbody></table></div>`:`<div class="empty">このグループには記録がありません。</div>`}`;
  document.getElementById("backRecordGroups").onclick=()=>{recordGroupId=null;render()};
  main.querySelectorAll("[data-record-edit]").forEach(btn=>btn.onclick=()=>{
    const r=data.records.find(x=>String(x.id)===String(btn.dataset.recordEdit));if(!r)return;
    editingRecordId=r.id;
    renderEditRecord();
  });
}

function renderEditRecord(){
  const r=data.records.find(x=>String(x.id)===String(editingRecordId));
  if(!r){editingRecordId=null;recordGroupId=null;screen="history";return render()}
  const g=data.groups.find(x=>x.id===r.groupId);
  const selectedId=r.choiceId||"";
  main.innerHTML=`<button class="backToGroups" id="backEditRecord">‹ 記録</button>
    <div class="recordGroupTitle">${esc(g?.name||r.groupName||"記録")}</div>
    ${data.choices.length?`<div class="grid">${data.choices.map(c=>`<button class="cell ${selectedId===c.id?"selected":""}" data-edit-choice="${esc(c.id)}"><img src="${esc(c.image)}" alt="${esc(c.name)}"></button>`).join("")}</div>`:`<div class="empty">選択肢がありません。</div>`}
    <div class="memoArea"><label>📝 メモ</label><textarea id="editRecordMemo" placeholder="メモを入力してください">${esc(r.memo||"")}</textarea></div>
    <div class="confirm"><div class="note" style="text-align:center;margin-bottom:7px">${selectedId?"選択中の選択肢を変更できます":"選択肢は未選択（メモだけでも保存できます）"}</div><button id="saveEditedRecord">完了</button></div>`;
  let currentChoiceId=selectedId;
  main.querySelectorAll("[data-edit-choice]").forEach(b=>b.onclick=()=>{
    currentChoiceId=b.dataset.editChoice;
    main.querySelectorAll("[data-edit-choice]").forEach(x=>x.classList.toggle("selected",x===b));
  });
  document.getElementById("backEditRecord").onclick=()=>{
    editingRecordId=null;
    render();
  };
  document.getElementById("saveEditedRecord").onclick=()=>{
    const memo=document.getElementById("editRecordMemo").value.trim();
    if(!currentChoiceId&&!memo){alert("選択肢を選ぶか、メモを入力してください。");return}
    const c=data.choices.find(x=>x.id===currentChoiceId);
    r.choiceId=c?.id||"";
    r.choiceName=c?.name||"";
    r.memo=memo;
    save();
    editingRecordId=null;
    render();
  };
}

back.onclick=()=>{if(screen==="iconSettings"){iconSettingsKind=null;screen="home";render();return}if(screen==="pickIcon"){if(editingGroupIconId){editingGroupIconId=null;screen="home";render()}else{screen="home";render()}return}if(screen==="select"||screen==="manage"||screen==="createGroup"||screen==="icons"){screen="home";render()}};
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{screen=b.dataset.tab;if(screen==="history")recordGroupId=null;render();document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b))});
render();

// v14: filter button toggles between opening icon selection and clearing an active filter.
function toggleFilter(){
  if (typeof state !== "undefined" && state.filterIcon) {
    state.filterIcon = null;
    if (typeof save === "function") save();
    if (typeof render === "function") render();
    return;
  }
  if (typeof openFilterPicker === "function") {
    openFilterPicker();
  } else if (typeof showFilterPicker === "function") {
    showFilterPicker();
  }
}

function toggleFilterButton(){
  try {
    const active =
      (typeof state !== "undefined" && (state.filterIcon || state.filterByIcon)) ||
      (typeof appState !== "undefined" && (appState.filterIcon || appState.filterByIcon));
    if (active) {
      if (typeof state !== "undefined") {
        if ("filterIcon" in state) state.filterIcon = null;
        if ("filterByIcon" in state) state.filterByIcon = null;
      }
      if (typeof appState !== "undefined") {
        if ("filterIcon" in appState) appState.filterIcon = null;
        if ("filterByIcon" in appState) appState.filterByIcon = null;
      }
      if (typeof save === "function") save();
      if (typeof render === "function") render();
      return;
    }
  } catch(e) {}
  if (typeof openFilterPicker === "function") openFilterPicker();
  else if (typeof showFilterPicker === "function") showFilterPicker();
}
