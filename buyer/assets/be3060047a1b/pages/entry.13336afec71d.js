globalThis.__AGORA_SPLIT_ENTRY__=JSON.parse(document.getElementById("agora-split-entry").textContent);
/* Public entry routing only. Presentation hints never select an account, grant
 * a role, copy credentials, or change the backend's original authorization. */
(function(root){
 'use strict';
 // Routes web/app batches have taken over; filled in by scripts/features.mjs.
 const claims=[{"pattern":"^\\/seller\\/orders\\/?$"},{"pattern":"^\\/seller\\/orders\\/[^\\/]+\\/?$"},{"pattern":"^\\/seller\\/orders\\/[^\\/]+\\/refund\\/review\\/?$"},{"pattern":"^\\/orders\\/[^\\/]+\\/refund\\/review\\/?$"},{"pattern":"^\\/seller\\/?$","query":{"tab":"orders"},"to":"/seller/orders"},{"pattern":"^\\/seller\\/guidelines\\/?$"},{"pattern":"^\\/seller\\/analytics\\/?$"},{"pattern":"^\\/seller\\/rating\\/?$"},{"pattern":"^\\/seller\\/creator-contents\\/?$"},{"pattern":"^\\/seller\\/demands\\/?$"},{"pattern":"^\\/seller\\/application\\/?$"},{"pattern":"^\\/seller\\/store-settings\\/?$"},{"pattern":"^\\/seller\\/storefront-home\\/?$"},{"pattern":"^\\/seller\\/storefront-home\\/edit\\/?$"},{"pattern":"^\\/seller\\/storefront-home\\/preview\\/?$"},{"pattern":"^\\/seller\\/products\\/?$"},{"pattern":"^\\/seller\\/product\\/?$"},{"pattern":"^\\/seller\\/?$","query":{"tab":"products"},"to":"/seller/products"},{"pattern":"^\\/seller\\/product\\/ai-import-setup\\/?$"},{"pattern":"^\\/seller\\/product\\/import\\/?$"},{"pattern":"^\\/seller\\/product\\/import-pc\\/?$"},{"pattern":"^\\/seller\\/?$"},{"pattern":"^\\/seller\\/profile\\/?$"},{"pattern":"^\\/seller\\/home\\/?$","to":"/seller"},{"pattern":"^\\/seller\\/wallet\\/?$","to":"/wallet"},{"pattern":"^\\/seller\\/messages\\/?$","to":"/notifications"},{"pattern":"^\\/tg\\/group\\/admin\\/?$"},{"pattern":"^\\/support\\/workbench\\/?$"},{"pattern":"^\\/delivery\\/?$"},{"pattern":"^\\/delivery\\/register\\/?$"},{"pattern":"^\\/delivery\\/orders\\/[^\\/]+\\/?$"},{"pattern":"^\\/delivery\\/history-orders\\/?$"},];
 const claimed=route=>claims.find(c=>new RegExp(c.pattern).test(route.pathname)&&Object.entries(c.query||{}).every(([k,v])=>route.searchParams.get(k)===v));
 const proofKeys=['tokenId'];
 function parts(raw,origin){
  if(typeof raw!=='string'||!raw.startsWith('/')||raw.startsWith('//')||raw.includes('\\')||/[\x00-\x1f\x7f]/.test(raw))return null;
  let segments;try{segments=raw.split('?')[0].split('/').map(decodeURIComponent);}catch{return null;}
  if(segments.some(p=>p==='.'||p==='..'||p.includes('/')||p.includes('\\')||/[\x00-\x1f\x7f]/.test(p)))return null;
  let route;try{route=new URL(raw,origin);}catch{return null;}
  if(route.origin!==origin||route.hash)return null;
  return route;
 }
 function classify(href){
  const url=new URL(href),fragment=url.hash.slice(1),split=fragment.indexOf('?'),hashQuery=new URLSearchParams(split<0?fragment:fragment.slice(split+1));
  const proof=proofKeys.some(k=>url.searchParams.has(k)||hashQuery.has(k));
  // Proof stays in this one canonical callback document until its original
  // inline parser takes it. It is never copied to a new URL or storage.
  if(url.pathname==='/oauth2-callback'||proof){return {kind:'callback',invalidPath:url.pathname!=='/oauth2-callback'||!!url.hash};}
  // A Mini App opened on the bare root address: Telegram puts its launch data in
  // the fragment. /tg/store/ verifies it and hands the sign-in to the HTML app,
  // which asks before it replaces another account. Only this same-origin host
  // receives the fragment, unchanged, so Telegram's own SDK can read it there.
  if((url.pathname==='/'||url.pathname==='/index.html')&&!fragment.startsWith('/')&&hashQuery.get('tgWebAppData'))return {kind:'telegram',route:'/tg/store/'+url.search+url.hash};
  const raw=fragment||url.pathname+url.search,route=parts(raw,url.origin);
  if(!route)return {kind:'buyer',route:'/'};
  const segments=route.pathname.split('/').filter(Boolean);
  // The administration console is its own document at /admin/.
  if(segments[0]==='admin')return {kind:'admin',route:route.pathname.replace(/\/index\.html$/,'')+route.search};
  // Claimed addresses keep their public query or are rewritten.
  const claim=claimed(route);
  if(claim)return {kind:'buyer',route:claim.to||route.pathname+route.search};
  // An address nothing claims gets the HTML app's not-found page. It reads no
  // account.
  return {kind:'buyer',route:normalizeBuyerRoute(route.pathname+route.search,url.origin)};
 }
 function normalizeBuyerRoute(raw,origin){
  const route=parts(raw,origin);if(!route)return '/';let path=route.pathname;
  // A path a web/app batch claims keeps its shape; the rewrites below are for the rest.
  if(claimed(route))return path+route.search;
  if(path==='/index.html'||path==='/flutter.html'||path==='/buyer'||path==='/buyer/'||path==='/buyer/index.html')path='/';
  path=path.replace(/^\/store\/(\d+)$/, '/stores/$1').replace(/^\/preview\/products\/(\d+)$/, '/products/$1').replace(/^\/preview\/store\/(\d+)$/, '/stores/$1').replace(/^\/storefront\/home\/(\d+)$/, '/stores/$1/home');
  // AddAddressRoute is now a dedicated editor, preserving its legacy URL.
  if(/^\/address\/add\/?$/.test(path)){path='/addresses';route.searchParams.set('new','1');}
  if(path==='/avatar-edit'){path='/profile/edit';route.searchParams.set('avatar','1');}
  const aliases={'/products':'/','/purchase-confirm':'/cart','/pickup-address-setting':'/addresses','/edit-profile':'/profile/edit','/avatar-edit':'/profile/edit','/address':'/addresses','/address/add':'/addresses','/account-bindings':'/bindings','/creator-subscriptions':'/subscriptions','/web-push-settings':'/settings/notifications','/wallet/stake-form':'/wallet/stake','/chats':'/chat','/help/chatgpt-mcp':'/help/mcp','/help/mcp-tools':'/help/mcp'};
  path=aliases[path]||path;
  path=path.replace(/^\/orders\/([^/]+)\/rating$/,'/orders/$1/review');
  const afterSales=path.match(/^\/orders\/([^/]+)\/(refund(?:\/(request|review|shipping))?|dispute\/request)$/);
  if(afterSales){path='/orders/'+afterSales[1]+(afterSales[3]==='review'?'':'/return');if(afterSales[3]!=='review')route.searchParams.set('kind',afterSales[2]==='dispute/request'?'OPEN_DISPUTE':afterSales[3]==='shipping'?'UPDATE_RETURN_SHIPPING':'REQUEST_RETURN');}
  return path+route.search;
 }
 function buyerLocation(href,source){
  return entryLocation(href,source,'buyer','/buyer/');
 }
 function adminLocation(href,source){
  return entryLocation(href,source,'admin','/admin/');
 }
 function entryLocation(href,source,kind,document){
  const input=new URL(href),decision=classify(href);
  if(decision.kind!==kind)throw Error('Only ordinary '+kind+' entries may navigate');
  const target=new URL(document,input.origin),language=input.searchParams.get('lang')?.trim();
  // Carry only the supported presentation parameter. Callback proofs and
  // arbitrary query data never travel through this ordinary navigation.
  if(/^(?:zh(?:[-_](?:TW|CN|Hant|Hans))?|en(?:[-_]US)?|th(?:[-_]TH)?)$/i.test(language||''))target.searchParams.set('lang',language);
  // A public build identity avoids a stale /buyer/ HTTP document on the
  // root-to-buyer handoff. It is never taken from arbitrary incoming data.
  if(typeof source==='string'&&/^[0-9a-f]{40}$/.test(source))target.searchParams.set('__agora_build',source.slice(0,12));
  target.hash=decision.route;
  return target.pathname+target.search+target.hash;
 }
 root.AgoraBuyerEntry=Object.freeze({classify,normalizeBuyerRoute,buyerLocation,adminLocation});
})(typeof globalThis!=='undefined'?globalThis:window);
/* Generated root/404 loader. Buyer entries navigate to /buyer/ and the console
 * to /admin/; an OAuth callback stays at its address and shows the buyer
 * document there. */
(async()=>{
 'use strict';
 const config=globalThis.__AGORA_SPLIT_ENTRY__,key='agora_entry_presentation';
 const decision=AgoraBuyerEntry.classify(location.href);
 async function showBuyerDocument(){
  const response=await fetch('/buyer/index.html',{cache:'no-store',credentials:'omit',referrerPolicy:'strict-origin'});
  if(!response.ok)throw Error('Entry document unavailable');
  if(new URL(response.url).origin!==location.origin)throw Error('Entry origin changed');
  const bytes=await response.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  if(!config||hash!==config.documents.buyer)throw Error('Entry version changed');
  const html=new TextDecoder().decode(bytes);
  if(!html.includes('data-agora-entry="buyer"'))throw Error('Entry document invalid');
  try{sessionStorage.setItem(key,'buyer');}catch{}
  // These bytes are the same-origin build artifact. No URL, proof or account
  // data is interpolated into HTML; its original inline callback parser runs.
  document.open();document.write(html);document.close();
 }
 try{
  if(decision.kind==='callback'){
   // Drop every supplied proof on a noncanonical path before presenting a
   // definite invalid entry. The sentinel carries no usable proof.
   if(decision.invalidPath)history.replaceState(null,'','/oauth2-callback?error=invalid_callback');
   await showBuyerDocument();return;
  }
  try{sessionStorage.removeItem('_404_redirect_path');}catch{}
  // Replaced, so Back never returns to an address that carries launch data.
  if(decision.kind==='telegram'){location.replace(decision.route);return;}
  if(decision.kind==='admin'){
   // This loader at /admin/ means the server has no directory index there;
   // navigating again would not leave it.
   if(/^\/admin\/(?:index\.html)?$/.test(location.pathname))throw Error('Console document unavailable');
   location.replace(AgoraBuyerEntry.adminLocation(location.href,config?.source_commit));return;
  }
  try{sessionStorage.setItem(key,'buyer');}catch{}
  location.replace(AgoraBuyerEntry.buyerLocation(location.href,config?.source_commit));
 }catch{
  const target=document.querySelector('#entry-status');if(target)target.textContent='入口暫時無法載入，請重新整理或開啟買家首頁。';
 }
})();
