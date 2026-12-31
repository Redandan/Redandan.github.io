import{LoadFailed as k,closedReason as P,copyText as N,draftOf as V,o as h,statusLabel as E,storefrontApi as T,t}from"./app-chunk-ZSTWWYLL.js";import"./app-chunk-HWX2OKHZ.js";import"./app-chunk-FLH3SJHA.js";import{Button as H,ConfirmDialog as L,PageFrame as F,mount as I,s as D,stylesheet as U,uiStyles as z}from"./app-chunk-JDKUUJYB.js";import"./app-chunk-UGOBLIWV.js";import{a as o}from"./app-chunk-YF7ASS32.js";import{$ as S}from"./app-chunk-PM37OBW2.js";import{escape as q}from"./ui.js";var G=[[/<\s*script\b/i,"storefrontHomeValidationNoScript"],[/<\s*iframe\b/i,"storefrontHomeValidationNoIframe"],[/<\s*form\b/i,"storefrontHomeValidationNoForm"],[/\bfetch\s*\(/i,"storefrontHomeValidationNoApiCall"],[/\bXMLHttpRequest\b/i,"storefrontHomeValidationNoApiCall"],[/\baddToCart\s*\(/i,"storefrontHomeValidationNoCustomAddToCart"],[/\bcheckout\s*\(/i,"storefrontHomeValidationNoCustomCheckout"],[/\bpayment\s*\(/i,"storefrontHomeValidationNoCustomPayment"],[/https?:\/\/[^"']*(paypal|stripe|binance|checkout|payment)/i,"storefrontHomeValidationNoExternalCheckout"]];function R(e){const c=e.trim(),l=[];c||l.push(t("storefrontHomeValidationEmptyHtml")),/<\s*agora-product-list\b/i.test(c)||l.push(t("storefrontHomeValidationRequiredProductList"));for(const[,r]of c.matchAll(/<\s*agora-action\b([^>]*)>/gi)){const n=/\btype\s*=\s*["']?([a-zA-Z-]+)/i.exec(r)?.[1]?.toLowerCase();n?n!=="open-product"&&n!=="add-to-cart"&&l.push(t("storefrontHomeValidationActionTypeUnsupported")):l.push(t("storefrontHomeValidationActionTypeRequired"))}for(const[r,n]of G)r.test(c)&&l.push(t(n));return l}var i=e=>q(t(e)),A=()=>`
  <agora-product-list source="latest" limit="8" layout="grid" card="platform" title="${i("storefrontHomeSampleProductListTitle")}" description="${i("storefrontHomeSampleProductListDescription")}" section-background="#ffffff" title-color="#17202a" max-width="920"></agora-product-list>
`,x=()=>`
  <agora-product-list source="latest" limit="8" layout="grid" card="custom" title="${i("storefrontHomeSampleFeaturedProductsTitle")}" description="${i("storefrontHomeSampleCustomCardDescription")}" section-background="#ffffff" title-color="#17202a" max-width="920">
      <template>
        <article class="custom-card">
          <img src="{{product.imageUrl}}" alt="{{product.title}}">
          <div class="custom-card-body">
            <p class="custom-card-kicker">Agora ${i("product")}</p>
            <h3>{{product.title}}</h3>
            <p class="custom-card-price">{{product.priceUsdt}} USDT</p>
            <p class="custom-card-meta">${i("storefrontHomeSampleViewsLabel")} {{product.viewCount}} · ${i("stock")} {{product.stock}}</p>
            <div class="custom-card-actions">
              <agora-action type="open-product">${i("viewProductAction")}</agora-action>
              <agora-action type="add-to-cart">${i("addToCart")}</agora-action>
            </div>
          </div>
        </article>
      </template>
    </agora-product-list>
`,W=()=>`<!doctype html>
<html lang="${i("storefrontHomeSampleHtmlLang")}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${i("storefrontHomeSamplePageTitle")}</title>
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; color: #17202a; }
    .hero { padding: 28px 24px 24px; background: #eef7f2; }
    .wrap { max-width: 920px; margin: 0 auto; }
    h1 { margin: 0 0 12px; font-size: 34px; }
    p { line-height: 1.7; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-top: 20px; }
    .item { padding: 16px; border: 1px solid #dce7df; border-radius: 8px; background: white; }
    @media (max-width: 640px) {
      .hero { padding: 24px 20px 20px; }
      h1 { font-size: 30px; }
      .grid { margin-top: 16px; }
    }
  </style>
</head>
<body>
  <section class="hero">
    <div class="wrap">
      <h1>${i("storefrontHomeSampleHeadline")}</h1>
      <p>${i("storefrontHomeSampleDescription")}</p>
      <div class="grid">
        <div class="item">${i("storefrontHomeSampleFeatureProducts")}</div>
        <div class="item">${i("storefrontHomeSampleNewArrivals")}</div>
        <div class="item">${i("storefrontHomeSampleAfterSales")}</div>
      </div>
      ${A().trim()}
    </div>
  </section>
</body>
</html>
`,O=()=>`${t("storefrontHomeAiPromptIntro")}

1. ${t("storefrontHomeAiPromptRuleCustomize")}
2. ${t("storefrontHomeAiPromptRuleProductList")}
3. ${t("storefrontHomeAiPromptRulePlatformFlow")}
4. ${t("storefrontHomeAiPromptRuleCustomCardActions")}
   - <agora-action type="open-product">${t("viewProductAction")}</agora-action>
   - <agora-action type="add-to-cart">${t("addToCart")}</agora-action>
5. ${t("storefrontHomeAiPromptRuleNoUnsafeTags")}
6. ${t("storefrontHomeAiPromptRuleNoApiCalls")}
7. ${t("storefrontHomeAiPromptRuleNoCustomPurchaseFunctions")}
8. ${t("storefrontHomeAiPromptRuleNoExternalCheckout")}
9. ${t("storefrontHomeAiPromptRuleFullHtmlOnly")}

${t("storefrontHomeAiPromptPlatformListExample")}
${A()}
${t("storefrontHomeAiPromptCustomCardExample")}
${x()}`;function B({get:e,set:c,saved:l,status:r}){const[,n]=D(0),a=e(),f=R(a);return o(S,{children:[o("p",{class:"seller-storefront-meta",children:[o("span",{"data-dirty":String(a!==l),children:a!==l?t("storefrontHomeUnsaved"):t("storefrontHomeSaved")}),o("span",{children:r}),o("span",{children:t("storefrontHomeLineCount",{count:a?a.split(`
`).length:1})}),o("span",{children:t("storefrontHomeCharCount",{count:[...a].length})})]}),f.length?o("div",{class:"panel","data-invalid":!0,children:[o("strong",{children:t("storefrontHomeReviewFixRequired")}),o("ul",{children:f.map(s=>o("li",{children:s},s))})]}):o("p",{class:"ui-muted","data-valid":!0,children:t("storefrontHomeValidationPassed")}),o("textarea",{class:"seller-storefront-code",name:"html","aria-label":t("storefrontHomeHtmlContentTitle"),spellcheck:!1,autocapitalize:"off",autocomplete:"off",maxLength:5e5,value:a,onInput:s=>{c(s.currentTarget.value),n(u=>u+1)}})]})}var j=async e=>{z(),U("seller-storefront-style.css");const c=T(e),l=I(e,"seller-storefront");let r=null,n=null,a="",f="",s=!1,u=!1,p="";const m=()=>l(o(F,{wide:!0,children:[p?o("div",{class:"panel",role:"alert","data-notice":!0,children:p}):null,r?o(S,{children:[P(r)?o("div",{class:"panel",role:"status","data-closed":!0,children:P(r)}):null,r.status==="REVIEWING"?o("div",{class:"panel",role:"status",children:h("reviewing")}):null,o("div",{class:"seller-storefront-buttons",children:[o(H,{kind:"secondary",action:"storefront-platform",disabled:s,children:t("storefrontHomePlatformProductCard")}),o(H,{kind:"secondary",action:"storefront-custom",disabled:s,children:t("storefrontHomeCustomProductCard")}),o(H,{kind:"secondary",action:"storefront-ai",children:t("storefrontHomeCopyAiRules")})]}),o("p",{class:"ui-muted",children:t("storefrontHomePlatformFlowRuleTooltip")}),o(B,{get:()=>a,set:d=>{a=d},saved:f,status:E(r.status)}),o("div",{class:"seller-storefront-buttons",children:[o(H,{kind:"secondary",action:"storefront-reload",disabled:s,children:h("loadLatest")}),o(H,{kind:"secondary",action:"storefront-save",disabled:s||!r.mutationAvailable||r.status==="REVIEWING",children:t("storefrontHomeSaveDraft")}),o(H,{action:"storefront-save-preview",disabled:s||!r.mutationAvailable||r.status==="REVIEWING",children:t("storefrontHomeSaveAndPreview")})]})]}):n?o(k,{error:n}):o("div",{class:"panel",role:"status",children:"…"}),u?o(L,{form:"storefront-discard",cancelAction:"close",title:h("discardTitle"),message:h("discard"),confirmLabel:h("discardAction")}):null]})),b=async()=>{try{await c.settle()&&(p=h("resolved"));const d=await c.home();r=d,n=null,a=f=V(d)||W()}catch(d){if(d.name==="AbortError")return;r?p=t("storefrontHomeLoadFailed"):n=d}},w=async d=>{if(s||!r?.mutationAvailable||r.status==="REVIEWING")return;const v=a.trim(),g=R(v);if(g.length)return e.toast(g.join(`
`));s=!0,p="",m();const y=await c.write("save",r.revision??0,v);if(y)p=y;else{if(e.toast(t("storefrontHomeDraftSaved")),d)return e.go("/seller/storefront-home/preview");await b()}s=!1,m()},C=d=>{const v=e.find("textarea[name=html]"),g=v?.selectionStart??a.length,y=v?.selectionEnd??g;a=a.slice(0,g)+d+a.slice(y),m()},$=async()=>{s=!0,p="",m(),await b(),s=!1,m()};e.header(t("storefrontHomeHtmlContentTitle"),!0,{shortcuts:!1}),e.action("storefront-platform",()=>C(A())),e.action("storefront-custom",()=>C(x())),e.action("storefront-ai",()=>N(e,O(),t("storefrontHomeAiRulesCopied"))),e.action("storefront-save",()=>w(!1)),e.action("storefront-save-preview",()=>w(!0)),e.action("storefront-reload",()=>{if(!r||a===f)return $();u=!0,m()}),e.action("close",()=>{u=!1,m()}),e.form("storefront-discard",()=>(u=!1,$())),m(),await b(),m()};export{j as edit};
