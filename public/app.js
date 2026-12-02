let token=localStorage.getItem("hilal_token"),me=null,selected=null,socket=null,cached=[];
const el=id=>document.getElementById(id);
async function req(path,opts={}){opts.headers={...(opts.headers||{}),...(token?{Authorization:"Bearer "+token}:{})};return fetch(path,opts)}
function error(t){el("error").textContent=t}
async function register(){try{let r=await fetch("/api/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:el("username").value.trim(),password:el("password").value})}),d=await r.json();if(!r.ok)throw Error(d.error);accept(d)}catch(e){error(e.message)}}
async function login(){try{let r=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:el("username").value.trim(),password:el("password").value})}),d=await r.json();if(!r.ok)throw Error(d.error);accept(d)}catch(e){error(e.message)}}
function accept(d){token=d.token;me=d.user;localStorage.setItem("hilal_token",token);el("auth").hidden=true;el("main").hidden=false;el("me").textContent="حسابك: @"+me.username;connect();searchUsers()}
function logout(){if(socket)socket.close();localStorage.removeItem("hilal_token");token=null;me=null;selected=null;el("main").hidden=true;el("auth").hidden=false}
async function searchUsers(){if(!token)return;try{let r=await req("/api/users?q="+encodeURIComponent(el("search").value)),d=await r.json();cached=d.users;renderUsers()}catch{}}
function renderUsers(){el("users").innerHTML=cached.map(u=>`<div class="user ${selected&&selected.id===u.id?"active":""}" onclick="openUser('${u.id}','${escAttr(u.username)}')">${esc(u.username)}</div>`).join("")||'<p style="padding:10px">لا يوجد مستخدمون</p>'}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function escAttr(s){return String(s).replace(/\\/g,"\\\\").replace(/'/g,"\\'")}
async function openUser(id,name){selected={id,name};el("chathead").textContent="الدردشة مع "+name;el("message").disabled=false;el("send").disabled=false;el("messages").innerHTML="";renderUsers();try{let r=await req("/api/messages/"+encodeURIComponent(id)),d=await r.json();d.messages.forEach(showMessage);scroll()}catch{}}
function showMessage(m){let b=document.createElement("div");b.className="bubble "+(m.fromUser===me.id?"mine":"other");b.textContent=m.body;let t=document.createElement("small");t.textContent=new Date(m.createdAt).toLocaleTimeString("ar",{hour:"2-digit",minute:"2-digit"});b.appendChild(t);el("messages").appendChild(b)}
function scroll(){el("messages").scrollTop=el("messages").scrollHeight}
function send(){let body=el("message").value.trim();if(!body||!selected||!socket||socket.readyState!==1)return;socket.send(JSON.stringify({type:"message",to:selected.id,body}));el("message").value=""}
el("message").addEventListener("keydown",e=>{if(e.key==="Enter")send()});
function connect(){if(!token)return;let p=location.protocol==="https:"?"wss":"ws";socket=new WebSocket(p+"://"+location.host+"/ws?token="+encodeURIComponent(token));socket.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.type==="message"&&selected&&(m.fromUser===selected.id||m.toUser===selected.id)){showMessage(m);scroll()}};socket.onclose=()=>{if(token)setTimeout(connect,3000)}}
(async()=>{if(token){try{let r=await req("/api/me");if(!r.ok)throw 0;me=(await r.json()).user;el("auth").hidden=true;el("main").hidden=false;el("me").textContent="حسابك: @"+me.username;connect();searchUsers()}catch{token=null;localStorage.removeItem("hilal_token")}}})();