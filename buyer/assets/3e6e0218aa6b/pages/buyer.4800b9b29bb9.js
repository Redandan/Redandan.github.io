(()=>{'use strict';
    let url=new URL(location.href),proof=null;
    if(url.pathname!=='/oauth2-callback'||(!url.searchParams.has('tokenId')&&!url.searchParams.has('error')))return;
    const params=url.searchParams,token=params.get('tokenId');
    proof={status:'invalid'};
    if(!url.hash&&!params.has('error')&&Array.from(params.keys()).every(k=>k==='tokenId')&&params.getAll('tokenId').length===1&&/^[A-Za-z0-9_-]{16,256}$/.test(token||''))proof={status:'ready',tokenId:token};
    try{history.replaceState(null,'','/oauth2-callback');}catch{proof={status:'invalid'};}
    url=null;
    Object.defineProperty(window,'__AGORA_BUYER_LEGACY_OAUTH_ENTRY__',{value:true});
    // The marker carries purpose only. Its original account is checked by the
    // SDK adapter before confirmation; a stale marker must never become login.
    try{if(sessionStorage.getItem('agora_buyer_legacy_google_binding_v1')!==null)Object.defineProperty(window,'__AGORA_BUYER_LEGACY_BINDING_ENTRY__',{value:true});}catch{Object.defineProperty(window,'__AGORA_BUYER_LEGACY_BINDING_ENTRY__',{value:true});}
    Object.defineProperty(window,'__AGORA_TAKE_BUYER_LEGACY_OAUTH__',{value:()=>{const value=proof;proof=null;return value===null?null:JSON.stringify(value);}});
    for(const event of['pagehide','popstate','hashchange'])addEventListener(event,()=>{proof=null;});
  })();
