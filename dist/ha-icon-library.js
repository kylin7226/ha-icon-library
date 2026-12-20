const CARD_VERSION = "0.1.1";
const CARD_TYPE = "icon-library-icon";
/** Directory inside the icon repository that holds the PNG sample images. */
const ICON_DIR = "全部示例样图";
/** Optional local override directory served by Home Assistant (/config/www/icon-library). */
const LOCAL_ICON_DIR = "/local/icon-library/";
const DEFAULT_MIRRORS = [
    "https://cdn.jsdelivr.net/gh/kylin7226/mijia-product-icons@main/",
    "https://raw.githubusercontent.com/kylin7226/mijia-product-icons/main/",
];
const DEFAULT_SIZE = 48;
const DEFAULT_MODEL_ATTR = "model";
const DEFAULT_MAX_ITEMS = 300;
const DEFAULT_MAX_BYTES = 30 * 1024 * 1024;
/** Negative cache (missing variant) lifetime. */
const MISS_TTL_MS = 6 * 60 * 60 * 1000;
/** svg-index.json cache lifetime. */
const SVG_INDEX_TTL_MS = 12 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 15000;
const DB_NAME = "icon-library-cache";
const DB_VERSION = 1;
const STORE_ICONS = "icons";
const STORE_KV = "kv";
/** In-memory object URL cache size (per page). */
const MEMORY_MAX = 200;
/** Native icon set (window.customIcons["pk"]) — chunks of traced monochrome paths. */
const ICON_SET_PREFIX = "pk";
const ICON_CHUNK_COUNT = 64;
const ICON_SET_VIEWBOX = "0 0 96 96";
const KV_MANIFEST = "manifest";
const KV_SVG_INDEX = "svg-index";
const negKey = (model, variant) => `neg:${model}:${variant}`;

/******************************************************************************
Copyright (c) Microsoft Corporation.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
***************************************************************************** */
/* global Reflect, Promise, SuppressedError, Symbol, Iterator */


function __decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}

typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
};

/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const t$2=globalThis,e$2=t$2.ShadowRoot&&(void 0===t$2.ShadyCSS||t$2.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,s$2=Symbol(),o$4=new WeakMap;let n$3 = class n{constructor(t,e,o){if(this._$cssResult$=true,o!==s$2)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e;}get styleSheet(){let t=this.o;const s=this.t;if(e$2&&void 0===t){const e=void 0!==s&&1===s.length;e&&(t=o$4.get(s)),void 0===t&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),e&&o$4.set(s,t));}return t}toString(){return this.cssText}};const r$4=t=>new n$3("string"==typeof t?t:t+"",void 0,s$2),i$3=(t,...e)=>{const o=1===t.length?t[0]:e.reduce((e,s,o)=>e+(t=>{if(true===t._$cssResult$)return t.cssText;if("number"==typeof t)return t;throw Error("Value passed to 'css' function must be a 'css' function result: "+t+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+t[o+1],t[0]);return new n$3(o,t,s$2)},S$1=(s,o)=>{if(e$2)s.adoptedStyleSheets=o.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(const e of o){const o=document.createElement("style"),n=t$2.litNonce;void 0!==n&&o.setAttribute("nonce",n),o.textContent=e.cssText,s.appendChild(o);}},c$2=e$2?t=>t:t=>t instanceof CSSStyleSheet?(t=>{let e="";for(const s of t.cssRules)e+=s.cssText;return r$4(e)})(t):t;

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const{is:i$2,defineProperty:e$1,getOwnPropertyDescriptor:h$1,getOwnPropertyNames:r$3,getOwnPropertySymbols:o$3,getPrototypeOf:n$2}=Object,a$1=globalThis,c$1=a$1.trustedTypes,l$1=c$1?c$1.emptyScript:"",p$1=a$1.reactiveElementPolyfillSupport,d$1=(t,s)=>t,u$1={toAttribute(t,s){switch(s){case Boolean:t=t?l$1:null;break;case Object:case Array:t=null==t?t:JSON.stringify(t);}return t},fromAttribute(t,s){let i=t;switch(s){case Boolean:i=null!==t;break;case Number:i=null===t?null:Number(t);break;case Object:case Array:try{i=JSON.parse(t);}catch(t){i=null;}}return i}},f$1=(t,s)=>!i$2(t,s),b$1={attribute:true,type:String,converter:u$1,reflect:false,useDefault:false,hasChanged:f$1};Symbol.metadata??=Symbol("metadata"),a$1.litPropertyMetadata??=new WeakMap;let y$1 = class y extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t);}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,s=b$1){if(s.state&&(s.attribute=false),this._$Ei(),this.prototype.hasOwnProperty(t)&&((s=Object.create(s)).wrapped=true),this.elementProperties.set(t,s),!s.noAccessor){const i=Symbol(),h=this.getPropertyDescriptor(t,i,s);void 0!==h&&e$1(this.prototype,t,h);}}static getPropertyDescriptor(t,s,i){const{get:e,set:r}=h$1(this.prototype,t)??{get(){return this[s]},set(t){this[s]=t;}};return {get:e,set(s){const h=e?.call(this);r?.call(this,s),this.requestUpdate(t,h,i);},configurable:true,enumerable:true}}static getPropertyOptions(t){return this.elementProperties.get(t)??b$1}static _$Ei(){if(this.hasOwnProperty(d$1("elementProperties")))return;const t=n$2(this);t.finalize(),void 0!==t.l&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties);}static finalize(){if(this.hasOwnProperty(d$1("finalized")))return;if(this.finalized=true,this._$Ei(),this.hasOwnProperty(d$1("properties"))){const t=this.properties,s=[...r$3(t),...o$3(t)];for(const i of s)this.createProperty(i,t[i]);}const t=this[Symbol.metadata];if(null!==t){const s=litPropertyMetadata.get(t);if(void 0!==s)for(const[t,i]of s)this.elementProperties.set(t,i);}this._$Eh=new Map;for(const[t,s]of this.elementProperties){const i=this._$Eu(t,s);void 0!==i&&this._$Eh.set(i,t);}this.elementStyles=this.finalizeStyles(this.styles);}static finalizeStyles(s){const i=[];if(Array.isArray(s)){const e=new Set(s.flat(1/0).reverse());for(const s of e)i.unshift(c$2(s));}else void 0!==s&&i.push(c$2(s));return i}static _$Eu(t,s){const i=s.attribute;return  false===i?void 0:"string"==typeof i?i:"string"==typeof t?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=false,this.hasUpdated=false,this._$Em=null,this._$Ev();}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this));}addController(t){(this._$EO??=new Set).add(t),void 0!==this.renderRoot&&this.isConnected&&t.hostConnected?.();}removeController(t){this._$EO?.delete(t);}_$E_(){const t=new Map,s=this.constructor.elementProperties;for(const i of s.keys())this.hasOwnProperty(i)&&(t.set(i,this[i]),delete this[i]);t.size>0&&(this._$Ep=t);}createRenderRoot(){const t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return S$1(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(true),this._$EO?.forEach(t=>t.hostConnected?.());}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.());}attributeChangedCallback(t,s,i){this._$AK(t,i);}_$ET(t,s){const i=this.constructor.elementProperties.get(t),e=this.constructor._$Eu(t,i);if(void 0!==e&&true===i.reflect){const h=(void 0!==i.converter?.toAttribute?i.converter:u$1).toAttribute(s,i.type);this._$Em=t,null==h?this.removeAttribute(e):this.setAttribute(e,h),this._$Em=null;}}_$AK(t,s){const i=this.constructor,e=i._$Eh.get(t);if(void 0!==e&&this._$Em!==e){const t=i.getPropertyOptions(e),h="function"==typeof t.converter?{fromAttribute:t.converter}:void 0!==t.converter?.fromAttribute?t.converter:u$1;this._$Em=e;const r=h.fromAttribute(s,t.type);this[e]=r??this._$Ej?.get(e)??r,this._$Em=null;}}requestUpdate(t,s,i,e=false,h){if(void 0!==t){const r=this.constructor;if(false===e&&(h=this[t]),i??=r.getPropertyOptions(t),!((i.hasChanged??f$1)(h,s)||i.useDefault&&i.reflect&&h===this._$Ej?.get(t)&&!this.hasAttribute(r._$Eu(t,i))))return;this.C(t,s,i);} false===this.isUpdatePending&&(this._$ES=this._$EP());}C(t,s,{useDefault:i,reflect:e,wrapped:h},r){i&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,r??s??this[t]),true!==h||void 0!==r)||(this._$AL.has(t)||(this.hasUpdated||i||(s=void 0),this._$AL.set(t,s)),true===e&&this._$Em!==t&&(this._$Eq??=new Set).add(t));}async _$EP(){this.isUpdatePending=true;try{await this._$ES;}catch(t){Promise.reject(t);}const t=this.scheduleUpdate();return null!=t&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(const[t,s]of this._$Ep)this[t]=s;this._$Ep=void 0;}const t=this.constructor.elementProperties;if(t.size>0)for(const[s,i]of t){const{wrapped:t}=i,e=this[s];true!==t||this._$AL.has(s)||void 0===e||this.C(s,void 0,i,e);}}let t=false;const s=this._$AL;try{t=this.shouldUpdate(s),t?(this.willUpdate(s),this._$EO?.forEach(t=>t.hostUpdate?.()),this.update(s)):this._$EM();}catch(s){throw t=false,this._$EM(),s}t&&this._$AE(s);}willUpdate(t){}_$AE(t){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=true,this.firstUpdated(t)),this.updated(t);}_$EM(){this._$AL=new Map,this.isUpdatePending=false;}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return  true}update(t){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM();}updated(t){}firstUpdated(t){}};y$1.elementStyles=[],y$1.shadowRootOptions={mode:"open"},y$1[d$1("elementProperties")]=new Map,y$1[d$1("finalized")]=new Map,p$1?.({ReactiveElement:y$1}),(a$1.reactiveElementVersions??=[]).push("2.1.2");

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const t$1=globalThis,i$1=t=>t,s$1=t$1.trustedTypes,e=s$1?s$1.createPolicy("lit-html",{createHTML:t=>t}):void 0,h="$lit$",o$2=`lit$${Math.random().toFixed(9).slice(2)}$`,n$1="?"+o$2,r$2=`<${n$1}>`,l=document,c=()=>l.createComment(""),a=t=>null===t||"object"!=typeof t&&"function"!=typeof t,u=Array.isArray,d=t=>u(t)||"function"==typeof t?.[Symbol.iterator],f="[ \t\n\f\r]",v=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,_=/-->/g,m=/>/g,p=RegExp(`>|${f}(?:([^\\s"'>=/]+)(${f}*=${f}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,"g"),g=/'/g,$=/"/g,y=/^(?:script|style|textarea|title)$/i,x=t=>(i,...s)=>({_$litType$:t,strings:i,values:s}),b=x(1),E=Symbol.for("lit-noChange"),A=Symbol.for("lit-nothing"),C=new WeakMap,P=l.createTreeWalker(l,129);function V(t,i){if(!u(t)||!t.hasOwnProperty("raw"))throw Error("invalid template strings array");return void 0!==e?e.createHTML(i):i}const N=(t,i)=>{const s=t.length-1,e=[];let n,l=2===i?"<svg>":3===i?"<math>":"",c=v;for(let i=0;i<s;i++){const s=t[i];let a,u,d=-1,f=0;for(;f<s.length&&(c.lastIndex=f,u=c.exec(s),null!==u);)f=c.lastIndex,c===v?"!--"===u[1]?c=_:void 0!==u[1]?c=m:void 0!==u[2]?(y.test(u[2])&&(n=RegExp("</"+u[2],"g")),c=p):void 0!==u[3]&&(c=p):c===p?">"===u[0]?(c=n??v,d=-1):void 0===u[1]?d=-2:(d=c.lastIndex-u[2].length,a=u[1],c=void 0===u[3]?p:'"'===u[3]?$:g):c===$||c===g?c=p:c===_||c===m?c=v:(c=p,n=void 0);const x=c===p&&t[i+1].startsWith("/>")?" ":"";l+=c===v?s+r$2:d>=0?(e.push(a),s.slice(0,d)+h+s.slice(d)+o$2+x):s+o$2+(-2===d?i:x);}return [V(t,l+(t[s]||"<?>")+(2===i?"</svg>":3===i?"</math>":"")),e]};class S{constructor({strings:t,_$litType$:i},e){let r;this.parts=[];let l=0,a=0;const u=t.length-1,d=this.parts,[f,v]=N(t,i);if(this.el=S.createElement(f,e),P.currentNode=this.el.content,2===i||3===i){const t=this.el.content.firstChild;t.replaceWith(...t.childNodes);}for(;null!==(r=P.nextNode())&&d.length<u;){if(1===r.nodeType){if(r.hasAttributes())for(const t of r.getAttributeNames())if(t.endsWith(h)){const i=v[a++],s=r.getAttribute(t).split(o$2),e=/([.?@])?(.*)/.exec(i);d.push({type:1,index:l,name:e[2],strings:s,ctor:"."===e[1]?I:"?"===e[1]?L:"@"===e[1]?z:H}),r.removeAttribute(t);}else t.startsWith(o$2)&&(d.push({type:6,index:l}),r.removeAttribute(t));if(y.test(r.tagName)){const t=r.textContent.split(o$2),i=t.length-1;if(i>0){r.textContent=s$1?s$1.emptyScript:"";for(let s=0;s<i;s++)r.append(t[s],c()),P.nextNode(),d.push({type:2,index:++l});r.append(t[i],c());}}}else if(8===r.nodeType)if(r.data===n$1)d.push({type:2,index:l});else {let t=-1;for(;-1!==(t=r.data.indexOf(o$2,t+1));)d.push({type:7,index:l}),t+=o$2.length-1;}l++;}}static createElement(t,i){const s=l.createElement("template");return s.innerHTML=t,s}}function M(t,i,s=t,e){if(i===E)return i;let h=void 0!==e?s._$Co?.[e]:s._$Cl;const o=a(i)?void 0:i._$litDirective$;return h?.constructor!==o&&(h?._$AO?.(false),void 0===o?h=void 0:(h=new o(t),h._$AT(t,s,e)),void 0!==e?(s._$Co??=[])[e]=h:s._$Cl=h),void 0!==h&&(i=M(t,h._$AS(t,i.values),h,e)),i}class R{constructor(t,i){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=i;}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){const{el:{content:i},parts:s}=this._$AD,e=(t?.creationScope??l).importNode(i,true);P.currentNode=e;let h=P.nextNode(),o=0,n=0,r=s[0];for(;void 0!==r;){if(o===r.index){let i;2===r.type?i=new k(h,h.nextSibling,this,t):1===r.type?i=new r.ctor(h,r.name,r.strings,this,t):6===r.type&&(i=new Z(h,this,t)),this._$AV.push(i),r=s[++n];}o!==r?.index&&(h=P.nextNode(),o++);}return P.currentNode=l,e}p(t){let i=0;for(const s of this._$AV) void 0!==s&&(void 0!==s.strings?(s._$AI(t,s,i),i+=s.strings.length-2):s._$AI(t[i])),i++;}}class k{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,i,s,e){this.type=2,this._$AH=A,this._$AN=void 0,this._$AA=t,this._$AB=i,this._$AM=s,this.options=e,this._$Cv=e?.isConnected??true;}get parentNode(){let t=this._$AA.parentNode;const i=this._$AM;return void 0!==i&&11===t?.nodeType&&(t=i.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,i=this){t=M(this,t,i),a(t)?t===A||null==t||""===t?(this._$AH!==A&&this._$AR(),this._$AH=A):t!==this._$AH&&t!==E&&this._(t):void 0!==t._$litType$?this.$(t):void 0!==t.nodeType?this.T(t):d(t)?this.k(t):this._(t);}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t));}_(t){this._$AH!==A&&a(this._$AH)?this._$AA.nextSibling.data=t:this.T(l.createTextNode(t)),this._$AH=t;}$(t){const{values:i,_$litType$:s}=t,e="number"==typeof s?this._$AC(t):(void 0===s.el&&(s.el=S.createElement(V(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===e)this._$AH.p(i);else {const t=new R(e,this),s=t.u(this.options);t.p(i),this.T(s),this._$AH=t;}}_$AC(t){let i=C.get(t.strings);return void 0===i&&C.set(t.strings,i=new S(t)),i}k(t){u(this._$AH)||(this._$AH=[],this._$AR());const i=this._$AH;let s,e=0;for(const h of t)e===i.length?i.push(s=new k(this.O(c()),this.O(c()),this,this.options)):s=i[e],s._$AI(h),e++;e<i.length&&(this._$AR(s&&s._$AB.nextSibling,e),i.length=e);}_$AR(t=this._$AA.nextSibling,s){for(this._$AP?.(false,true,s);t!==this._$AB;){const s=i$1(t).nextSibling;i$1(t).remove(),t=s;}}setConnected(t){ void 0===this._$AM&&(this._$Cv=t,this._$AP?.(t));}}class H{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,i,s,e,h){this.type=1,this._$AH=A,this._$AN=void 0,this.element=t,this.name=i,this._$AM=e,this.options=h,s.length>2||""!==s[0]||""!==s[1]?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=A;}_$AI(t,i=this,s,e){const h=this.strings;let o=false;if(void 0===h)t=M(this,t,i,0),o=!a(t)||t!==this._$AH&&t!==E,o&&(this._$AH=t);else {const e=t;let n,r;for(t=h[0],n=0;n<h.length-1;n++)r=M(this,e[s+n],i,n),r===E&&(r=this._$AH[n]),o||=!a(r)||r!==this._$AH[n],r===A?t=A:t!==A&&(t+=(r??"")+h[n+1]),this._$AH[n]=r;}o&&!e&&this.j(t);}j(t){t===A?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"");}}class I extends H{constructor(){super(...arguments),this.type=3;}j(t){this.element[this.name]=t===A?void 0:t;}}class L extends H{constructor(){super(...arguments),this.type=4;}j(t){this.element.toggleAttribute(this.name,!!t&&t!==A);}}class z extends H{constructor(t,i,s,e,h){super(t,i,s,e,h),this.type=5;}_$AI(t,i=this){if((t=M(this,t,i,0)??A)===E)return;const s=this._$AH,e=t===A&&s!==A||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,h=t!==A&&(s===A||e);e&&this.element.removeEventListener(this.name,this,s),h&&this.element.addEventListener(this.name,this,t),this._$AH=t;}handleEvent(t){"function"==typeof this._$AH?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t);}}class Z{constructor(t,i,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=i,this.options=s;}get _$AU(){return this._$AM._$AU}_$AI(t){M(this,t);}}const B=t$1.litHtmlPolyfillSupport;B?.(S,k),(t$1.litHtmlVersions??=[]).push("3.3.3");const D=(t,i,s)=>{const e=s?.renderBefore??i;let h=e._$litPart$;if(void 0===h){const t=s?.renderBefore??null;e._$litPart$=h=new k(i.insertBefore(c(),t),t,void 0,s??{});}return h._$AI(t),h};

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const s=globalThis;class i extends y$1{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0;}createRenderRoot(){const t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){const r=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=D(r,this.renderRoot,this.renderOptions);}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(true);}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(false);}render(){return E}}i._$litElement$=true,i["finalized"]=true,s.litElementHydrateSupport?.({LitElement:i});const o$1=s.litElementPolyfillSupport;o$1?.({LitElement:i});(s.litElementVersions??=[]).push("4.2.2");

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const t=t=>(e,o)=>{ void 0!==o?o.addInitializer(()=>{customElements.define(t,e);}):customElements.define(t,e);};

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const o={attribute:true,type:String,converter:u$1,reflect:false,hasChanged:f$1},r$1=(t=o,e,r)=>{const{kind:n,metadata:i}=r;let s=globalThis.litPropertyMetadata.get(i);if(void 0===s&&globalThis.litPropertyMetadata.set(i,s=new Map),"setter"===n&&((t=Object.create(t)).wrapped=true),s.set(r.name,t),"accessor"===n){const{name:o}=r;return {set(r){const n=e.get.call(this);e.set.call(this,r),this.requestUpdate(o,n,t,true,r);},init(e){return void 0!==e&&this.C(o,void 0,t,e),e}}}if("setter"===n){const{name:o}=r;return function(r){const n=this[o];e.call(this,r),this.requestUpdate(o,n,t,true,r);}}throw Error("Unsupported decorator location: "+n)};function n(t){return (e,o)=>"object"==typeof o?r$1(t,e,o):((t,e,o)=>{const r=e.hasOwnProperty(o);return e.constructor.createProperty(o,t),r?Object.getOwnPropertyDescriptor(e,o):void 0})(t,e,o)}

/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function r(r){return n({...r,state:true,attribute:false})}

let dbPromise = null;
function openDb() {
    if (dbPromise)
        return dbPromise;
    dbPromise = new Promise((resolve) => {
        try {
            if (typeof indexedDB === "undefined") {
                resolve(null);
                return;
            }
            const req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(STORE_ICONS)) {
                    const store = db.createObjectStore(STORE_ICONS, { keyPath: "model" });
                    store.createIndex("lastUsed", "lastUsed", { unique: false });
                }
                if (!db.objectStoreNames.contains(STORE_KV)) {
                    db.createObjectStore(STORE_KV);
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
            req.onblocked = () => resolve(null);
        }
        catch {
            resolve(null);
        }
    });
    return dbPromise;
}
function withStore(storeName, mode, fn) {
    return openDb().then((db) => new Promise((resolve) => {
        if (!db) {
            resolve(null);
            return;
        }
        try {
            const tx = db.transaction(storeName, mode);
            const store = tx.objectStore(storeName);
            let result;
            let hasResult = false;
            const req = fn(store);
            if (req) {
                req.onsuccess = () => {
                    result = req.result;
                    hasResult = true;
                };
                req.onerror = () => {
                    /* resolved as null on transaction abort/error */
                };
            }
            tx.oncomplete = () => resolve(hasResult ? result : null);
            tx.onerror = () => resolve(null);
            tx.onabort = () => resolve(null);
        }
        catch {
            resolve(null);
        }
    }));
}
async function idbGetIcon(model) {
    const res = await withStore(STORE_ICONS, "readonly", (s) => s.get(model));
    return res && res.blob ? res : null;
}
/** Best-effort LRU touch (does not block callers). */
async function idbTouchIcon(model) {
    const db = await openDb();
    if (!db)
        return;
    try {
        const tx = db.transaction(STORE_ICONS, "readwrite");
        const store = tx.objectStore(STORE_ICONS);
        const req = store.get(model);
        req.onsuccess = () => {
            const entry = req.result;
            if (entry) {
                entry.lastUsed = Date.now();
                store.put(entry);
            }
        };
    }
    catch {
        /* ignore */
    }
}
/**
 * Store an icon and prune the least-recently-used entries until the cache is
 * back under 80% of both caps. The entry just written is never evicted.
 */
async function idbPutIcon(entry, caps) {
    const db = await openDb();
    if (!db)
        return;
    const maxItems = Math.max(1, Math.floor(caps.maxItems));
    const maxBytes = Math.max(1, Math.floor(caps.maxBytes));
    const targetItems = Math.max(1, Math.floor(maxItems * 0.8));
    const targetBytes = Math.max(1, Math.floor(maxBytes * 0.8));
    try {
        await new Promise((resolve) => {
            const tx = db.transaction(STORE_ICONS, "readwrite");
            const store = tx.objectStore(STORE_ICONS);
            store.put(entry);
            const allReq = store.getAll();
            allReq.onsuccess = () => {
                try {
                    const all = allReq.result.filter((e) => e && typeof e.size === "number");
                    let count = all.length;
                    let bytes = all.reduce((sum, e) => sum + e.size, 0);
                    if (count <= maxItems && bytes <= maxBytes)
                        return;
                    const oldest = all
                        .filter((e) => e.model !== entry.model)
                        .sort((a, b) => (a.lastUsed || a.ts || 0) - (b.lastUsed || b.ts || 0));
                    for (const victim of oldest) {
                        if (count <= targetItems && bytes <= targetBytes)
                            break;
                        store.delete(victim.model);
                        count--;
                        bytes -= victim.size;
                    }
                }
                catch {
                    /* ignore pruning errors */
                }
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
            tx.onabort = () => resolve();
        });
    }
    catch {
        /* ignore */
    }
}
async function kvGet(key) {
    const res = await withStore(STORE_KV, "readonly", (s) => s.get(key));
    return res === undefined ? null : res;
}
async function kvSet(key, value) {
    await withStore(STORE_KV, "readwrite", (s) => s.put(value, key));
}

const listeners = new Set();
let memoryManifest = null;
let manifestInflight = null;
let revalidationStarted = false;
function onManifestChange(cb) {
    listeners.add(cb);
    return () => {
        listeners.delete(cb);
    };
}
function notify() {
    for (const cb of [...listeners]) {
        try {
            cb();
        }
        catch {
            /* listener errors must not break others */
        }
    }
}
/** Manifest candidates: icon-repo mirrors first, then the copy shipped next to the bundle. */
function manifestUrls(mirrors) {
    const urls = mirrors.map((m) => `${m}manifest.json`);
    try {
        urls.push(new URL("./manifest.json", import.meta.url).href);
    }
    catch {
        /* import.meta.url unavailable */
    }
    return [...new Set(urls)];
}
async function fetchJson(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
        const res = await fetch(url, { signal: ctrl.signal, cache: "default" });
        if (!res.ok)
            return { ok: false, status: res.status };
        const data = await res.json();
        return { ok: true, status: res.status, data };
    }
    catch {
        return { ok: false, status: 0, networkError: true };
    }
    finally {
        clearTimeout(timer);
    }
}
function isValidManifest(data) {
    if (!data || typeof data !== "object")
        return false;
    const m = data;
    return (typeof m.version === "string" &&
        !!m.icons &&
        typeof m.icons === "object" &&
        Array.isArray(m.categories) &&
        Array.isArray(m.brands));
}
async function fetchManifest(mirrors) {
    for (const url of manifestUrls(mirrors)) {
        const res = await fetchJson(url);
        if (res.ok && isValidManifest(res.data))
            return res.data;
    }
    return null;
}
function getManifestSync() {
    return memoryManifest;
}
function getManifestEntry(model) {
    const entry = memoryManifest?.icons?.[model];
    return Array.isArray(entry) ? entry : undefined;
}
function lookupName(model) {
    const entry = getManifestEntry(model);
    return entry && typeof entry[0] === "string" ? entry[0] : null;
}
/**
 * Return the full icon-name manifest, caching it in IndexedDB.
 * - cached copy is returned immediately (offline-friendly)
 * - a background revalidation runs at most once per page load; a newer
 *   `version` replaces the cache and notifies rendered cards
 * - with no cache it fetches once and persists the result
 */
function ensureManifest(mirrors) {
    if (memoryManifest) {
        void revalidateManifest(mirrors);
        return Promise.resolve(memoryManifest);
    }
    if (manifestInflight)
        return manifestInflight;
    const p = (async () => {
        const cached = await kvGet(KV_MANIFEST);
        if (cached?.manifest && isValidManifest(cached.manifest)) {
            memoryManifest = cached.manifest;
            notify();
            void revalidateManifest(mirrors);
            return memoryManifest;
        }
        const fresh = await fetchManifest(mirrors);
        if (fresh) {
            memoryManifest = fresh;
            revalidationStarted = true;
            await kvSet(KV_MANIFEST, { manifest: fresh, fetchedAt: Date.now() });
            notify();
        }
        return memoryManifest;
    })().finally(() => {
        manifestInflight = null;
    });
    manifestInflight = p;
    return p;
}
async function revalidateManifest(mirrors) {
    if (revalidationStarted)
        return;
    revalidationStarted = true;
    try {
        const fresh = await fetchManifest(mirrors);
        if (!fresh)
            return;
        const changed = !memoryManifest || fresh.version !== memoryManifest.version;
        memoryManifest = fresh;
        await kvSet(KV_MANIFEST, { manifest: fresh, fetchedAt: Date.now() });
        if (changed)
            notify();
    }
    catch {
        /* keep the cached manifest on any failure */
    }
}
const svgIndexInflight = new Map();
function extractModels(data) {
    if (Array.isArray(data)) {
        return data.every((x) => typeof x === "string") ? data : null;
    }
    if (data && typeof data === "object") {
        const models = data.models;
        if (Array.isArray(models) && models.every((x) => typeof x === "string"))
            return models;
    }
    return null;
}
async function resolveSvgIndex(mirrors) {
    const cached = await kvGet(KV_SVG_INDEX);
    const cachedResolved = (c) => c.state === "ok" && Array.isArray(c.models) ? { state: "ok", models: new Set(c.models) } : { state: "missing" };
    if (cached && Date.now() - cached.fetchedAt < SVG_INDEX_TTL_MS)
        return cachedResolved(cached);
    let sawAbsent = false;
    let sawNetworkError = false;
    for (const url of mirrors.map((m) => `${m}svg-index.json`)) {
        const res = await fetchJson(url);
        if (res.ok) {
            const models = extractModels(res.data);
            if (models) {
                await kvSet(KV_SVG_INDEX, { state: "ok", models, fetchedAt: Date.now() });
                return { state: "ok", models: new Set(models) };
            }
            sawAbsent = true;
            continue;
        }
        if (res.networkError)
            sawNetworkError = true;
        else
            sawAbsent = true;
    }
    if (sawNetworkError && !sawAbsent) {
        // Could not reach any mirror: reuse a stale cache if we have one, else be optimistic.
        return cached ? cachedResolved(cached) : { state: "error" };
    }
    await kvSet(KV_SVG_INDEX, { state: "missing", fetchedAt: Date.now() });
    return { state: "missing" };
}
/**
 * Whether the icon repo has an SVG for `model`, using svg-index.json cached in
 * IndexedDB for 12h. "unknown" means the index could not be checked (network
 * failure) and the loader should optimistically try the SVG first.
 */
async function getSvgIndexState(model, mirrors) {
    const key = mirrors.join("|");
    let p = svgIndexInflight.get(key);
    if (!p) {
        p = resolveSvgIndex(mirrors).finally(() => {
            svgIndexInflight.delete(key);
        });
        svgIndexInflight.set(key, p);
    }
    const resolved = await p;
    if (resolved.state === "ok")
        return resolved.models.has(model) ? "has" : "lacks";
    if (resolved.state === "missing")
        return "lacks";
    return "unknown";
}

/** Trim and validate a icon/model identifier (e.g. "xiaomi.airp.mp5b"). */
function sanitizeModel(raw) {
    if (typeof raw !== "string")
        return null;
    const m = raw.trim();
    if (!m || m.length > 128)
        return null;
    if (!/^[A-Za-z0-9][A-Za-z0-9._+-]*$/.test(m))
        return null;
    if (m.includes(".."))
        return null;
    return m;
}
function normalizeBase(raw) {
    const t = raw.trim();
    if (!t)
        return "";
    if (!/^(https?:\/\/|\/)/i.test(t))
        return "";
    return t.endsWith("/") ? t : `${t}/`;
}
/** Ordered, de-duplicated list of base URLs (base_url first, then mirrors, then defaults). */
function normalizeMirrors(opts) {
    const list = [];
    if (opts.base_url)
        list.push(opts.base_url);
    if (opts.mirrors?.length)
        list.push(...opts.mirrors);
    if (!list.length)
        list.push(...DEFAULT_MIRRORS);
    const seen = new Set();
    const out = [];
    for (const item of list) {
        const base = normalizeBase(item);
        if (base && !seen.has(base)) {
            seen.add(base);
            out.push(base);
        }
    }
    return out.length ? out : [...DEFAULT_MIRRORS];
}
const svgUrl = (base, model) => `${base}svg/${encodeURIComponent(model)}.svg`;
const pngUrl = (base, model) => `${base}${encodeURIComponent(ICON_DIR)}/${encodeURIComponent(model)}.png`;
const localSvgUrl = (model) => `${LOCAL_ICON_DIR}${encodeURIComponent(model)}.svg`;
const localPngUrl = (model) => `${LOCAL_ICON_DIR}${encodeURIComponent(model)}.png`;
/**
 * Candidate groups in attempt order. Within one group every URL is the same
 * variant (svg or png); the loader only marks a variant as missing after all
 * URLs in its group failed.
 */
function buildCandidates(opts) {
    const { model, mirrors, svgMode, svgIndex, localFirst, isNeg } = opts;
    const wantSvg = svgMode === "prefer" ? true : svgMode === "off" ? false : svgIndex !== "lacks";
    const svgUrls = [];
    const pngUrls = [];
    if (localFirst) {
        svgUrls.push({ url: localSvgUrl(model), mirror: "local" });
        pngUrls.push({ url: localPngUrl(model), mirror: "local" });
    }
    for (const base of mirrors)
        svgUrls.push({ url: svgUrl(base, model), mirror: base });
    for (const base of mirrors)
        pngUrls.push({ url: pngUrl(base, model), mirror: base });
    const candidates = [];
    if (wantSvg && !isNeg("svg"))
        candidates.push({ variant: "svg", urls: svgUrls });
    if (!isNeg("png"))
        candidates.push({ variant: "png", urls: pngUrls });
    return candidates;
}

const memory = new Map();
const inflight = new Map();
const negMemory = new Map();
/** Network concurrency limit so a grid of tiles does not burst every mirror at once. */
const MAX_CONCURRENT_FETCHES = 10;
let activeFetches = 0;
const fetchWaiters = [];
async function withFetchSlot(fn) {
    if (activeFetches >= MAX_CONCURRENT_FETCHES) {
        await new Promise((resolve) => fetchWaiters.push(resolve));
    }
    activeFetches++;
    try {
        return await fn();
    }
    finally {
        activeFetches--;
        const next = fetchWaiters.shift();
        if (next)
            next();
    }
}
const mirrorHealth = new Map();
const MIRROR_FAILURE_THRESHOLD = 2;
const MIRROR_COOLDOWN_MS = 2 * 60 * 1000;
function isMirrorPenalized(mirror) {
    if (mirror === "local")
        return false;
    const h = mirrorHealth.get(mirror);
    return !!h && h.penalizedUntil > Date.now();
}
function noteMirrorResult(mirror, ok) {
    if (mirror === "local")
        return;
    if (ok) {
        mirrorHealth.delete(mirror);
        return;
    }
    const h = mirrorHealth.get(mirror) ?? { failures: 0, penalizedUntil: 0 };
    h.failures++;
    if (h.failures >= MIRROR_FAILURE_THRESHOLD) {
        h.penalizedUntil = Date.now() + MIRROR_COOLDOWN_MS;
        h.failures = 0;
    }
    mirrorHealth.set(mirror, h);
}
function memGet(model) {
    const entry = memory.get(model);
    if (!entry)
        return undefined;
    // refresh LRU position
    memory.delete(model);
    memory.set(model, entry);
    return entry;
}
function memPut(model, url, ext) {
    const old = memory.get(model);
    if (old) {
        try {
            URL.revokeObjectURL(old.url);
        }
        catch {
            /* ignore */
        }
        memory.delete(model);
    }
    memory.set(model, { url, ext });
    while (memory.size > MEMORY_MAX) {
        const first = memory.keys().next().value;
        if (first === undefined)
            break;
        const victim = memory.get(first);
        if (victim) {
            try {
                URL.revokeObjectURL(victim.url);
            }
            catch {
                /* ignore */
            }
        }
        memory.delete(first);
    }
}
async function isNeg(model, variant) {
    const key = negKey(model, variant);
    const now = Date.now();
    const memExp = negMemory.get(key);
    if (memExp && memExp > now)
        return true;
    if (memExp)
        negMemory.delete(key);
    const exp = await kvGet(key);
    if (typeof exp === "number" && exp > now) {
        negMemory.set(key, exp);
        return true;
    }
    return false;
}
async function setNeg(model, variant) {
    const exp = Date.now() + MISS_TTL_MS;
    negMemory.set(negKey(model, variant), exp);
    await kvSet(negKey(model, variant), exp);
}
async function fetchBlob(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
        const res = await fetch(url, { signal: ctrl.signal, cache: "default" });
        if (!res.ok)
            return null;
        const blob = await res.blob();
        return blob && blob.size > 0 ? blob : null;
    }
    catch {
        return null;
    }
    finally {
        clearTimeout(timer);
    }
}
/**
 * Load an icon for `model` using: memory -> IndexedDB (LRU) -> network
 * (SVG first when the svg-index says so, PNG fallback, mirror fallback).
 * Only fetches when called; the card calls it once the element is visible.
 */
function loadIcon(opts) {
    const model = sanitizeModel(opts.model);
    if (!model)
        return Promise.resolve({ ok: false, model: String(opts.model ?? ""), reason: "invalid" });
    const mem = memGet(model);
    if (mem)
        return Promise.resolve({ ok: true, model, ext: mem.ext, url: mem.url, source: "memory" });
    const entry = getManifestEntry(model);
    if (entry && entry[3] === 2)
        return Promise.resolve({ ok: false, model, reason: "no-image" });
    const existing = inflight.get(model);
    if (existing)
        return existing;
    const p = doLoad({ ...opts, model }).finally(() => {
        if (inflight.get(model) === p)
            inflight.delete(model);
    });
    inflight.set(model, p);
    return p;
}
async function doLoad(opts) {
    const { model, mirrors, svgMode, localFirst } = opts;
    const caps = {
        maxItems: opts.caps?.maxItems && opts.caps.maxItems > 0 ? opts.caps.maxItems : DEFAULT_MAX_ITEMS,
        maxBytes: opts.caps?.maxBytes && opts.caps.maxBytes > 0 ? opts.caps.maxBytes : DEFAULT_MAX_BYTES,
    };
    // L2: IndexedDB
    const cached = await idbGetIcon(model);
    if (cached && cached.blob && cached.blob.size > 0) {
        void idbTouchIcon(model);
        const url = URL.createObjectURL(cached.blob);
        memPut(model, url, cached.ext);
        return { ok: true, model, ext: cached.ext, url, source: "idb" };
    }
    // Decide whether an SVG should be attempted first.
    let svgIndex = "unknown";
    if (svgMode === "auto")
        svgIndex = await getSvgIndexState(model, mirrors);
    const negSvg = await isNeg(model, "svg");
    const negPng = await isNeg(model, "png");
    const candidates = buildCandidates({
        model,
        mirrors,
        svgMode,
        svgIndex,
        localFirst,
        isNeg: (variant) => (variant === "svg" ? negSvg : negPng),
    });
    for (const candidate of candidates) {
        // Healthy mirrors first; penalized ones stay as a last resort.
        const urls = [...candidate.urls].sort((a, b) => Number(isMirrorPenalized(a.mirror)) - Number(isMirrorPenalized(b.mirror)));
        for (const item of urls) {
            const blob = await withFetchSlot(() => fetchBlob(item.url));
            noteMirrorResult(item.mirror, !!blob);
            if (blob) {
                const entry = {
                    model,
                    ext: candidate.variant,
                    blob,
                    size: blob.size,
                    source: item.url,
                    ts: Date.now(),
                    lastUsed: Date.now(),
                };
                await idbPutIcon(entry, caps);
                const objUrl = URL.createObjectURL(blob);
                memPut(model, objUrl, candidate.variant);
                return { ok: true, model, ext: candidate.variant, url: objUrl, source: "network" };
            }
        }
        // Every mirror failed for this variant: remember the miss for a while.
        await setNeg(model, candidate.variant);
    }
    return { ok: false, model, reason: "missing" };
}

const SVG_MODES = ["auto", "prefer", "off"];
let IconLibraryEditor = class IconLibraryEditor extends i {
    _onInput(ev) {
        const target = ev.target;
        if (!target)
            return;
        const key = target.dataset.key;
        if (!key)
            return;
        let value;
        if (target instanceof HTMLInputElement && target.type === "checkbox") {
            value = target.checked;
        }
        else if (target instanceof HTMLInputElement && target.type === "number") {
            const n = Number(target.value);
            value = Number.isFinite(n) && n > 0 ? n : undefined;
        }
        else {
            const raw = target.value.trim();
            value = raw === "" ? undefined : raw;
        }
        const next = { ...this.config };
        if (value === undefined)
            delete next[key];
        else
            next[key] = value;
        this.config = next;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this.config }, bubbles: true, composed: true }));
    }
    render() {
        if (!this.config)
            return A;
        const c = this.config;
        return b `
      <div class="form">
        <label>
          <span>Entity (optional)</span>
          <input
            type="text"
            data-key="entity"
            placeholder="light.desk"
            .value=${c.entity ?? ""}
            @change=${this._onInput}
          />
        </label>
        <label>
          <span>Model (optional, overrides entity)</span>
          <input
            type="text"
            data-key="model"
            placeholder="xiaomi.airp.mp5b"
            .value=${c.model ?? ""}
            @change=${this._onInput}
          />
        </label>
        <label>
          <span>Model attribute</span>
          <input
            type="text"
            data-key="model_attr"
            placeholder=${DEFAULT_MODEL_ATTR}
            .value=${c.model_attr ?? ""}
            @change=${this._onInput}
          />
        </label>
        <label>
          <span>Size (px)</span>
          <input
            type="number"
            min="8"
            max="512"
            data-key="size"
            .value=${c.size != null ? String(c.size) : ""}
            placeholder=${String(DEFAULT_SIZE)}
            @change=${this._onInput}
          />
        </label>
        <label>
          <span>SVG mode</span>
          <select data-key="svg_mode" @change=${this._onInput}>
            ${SVG_MODES.map((mode) => b `<option value=${mode} ?selected=${(c.svg_mode ?? "auto") === mode}>${mode}</option>`)}
          </select>
        </label>
        <label class="check">
          <input type="checkbox" data-key="show_name" .checked=${c.show_name === true} @change=${this._onInput} />
          <span>Show product name</span>
        </label>
      </div>
    `;
    }
    static get styles() {
        return i$3 `
      .form {
        padding: 16px;
        display: grid;
        gap: 12px;
      }
      label {
        display: grid;
        gap: 4px;
        color: var(--primary-text-color, #212121);
        font-size: 14px;
      }
      label.check {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      input,
      select {
        padding: 8px;
        border: 1px solid var(--divider-color, #e0e0e0);
        border-radius: 4px;
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #212121);
        font-size: 14px;
      }
    `;
    }
};
__decorate([
    n({ attribute: false })
], IconLibraryEditor.prototype, "hass", void 0);
__decorate([
    n({ attribute: false })
], IconLibraryEditor.prototype, "config", void 0);
IconLibraryEditor = __decorate([
    t(`${CARD_TYPE}-editor`)
], IconLibraryEditor);
let IconLibraryCard = class IconLibraryCard extends i {
    constructor() {
        super(...arguments);
        this._visible = false;
        this._status = "idle";
        this._objectUrl = null;
        this._ext = null;
        this._name = null;
        this._model = null;
        this._requestSeq = 0;
        this._manifestRequested = false;
    }
    setConfig(config) {
        if (!config || typeof config !== "object")
            throw new Error("Invalid configuration");
        if (!config.model && !config.entity) {
            throw new Error("icon-library-icon: define either 'model' or 'entity'");
        }
        if (config.entity !== undefined && typeof config.entity !== "string") {
            throw new Error("icon-library-icon: 'entity' must be a string");
        }
        if (config.model !== undefined && sanitizeModel(config.model) === null) {
            throw new Error(`icon-library-icon: invalid model '${String(config.model)}'`);
        }
        if (config.size !== undefined && (typeof config.size !== "number" || !(config.size >= 8 && config.size <= 512))) {
            throw new Error("icon-library-icon: 'size' must be a number between 8 and 512");
        }
        if (config.svg_mode !== undefined && !SVG_MODES.includes(config.svg_mode)) {
            throw new Error("icon-library-icon: 'svg_mode' must be one of auto, prefer, off");
        }
        if (config.mirrors !== undefined &&
            (!Array.isArray(config.mirrors) || config.mirrors.some((m) => typeof m !== "string"))) {
            throw new Error("icon-library-icon: 'mirrors' must be an array of URL strings");
        }
        this.config = config;
    }
    getConfig() {
        return this.config;
    }
    getEditor() {
        return IconLibraryEditor;
    }
    static getStubConfig() {
        return { type: `custom:${CARD_TYPE}`, model: "xiaomi.airp.mp5b", size: DEFAULT_SIZE };
    }
    connectedCallback() {
        super.connectedCallback();
        this._unsubManifest = onManifestChange(() => {
            this._refreshName();
        });
    }
    disconnectedCallback() {
        super.disconnectedCallback();
        this._io?.disconnect();
        this._io = undefined;
        this._unsubManifest?.();
        this._unsubManifest = undefined;
    }
    firstUpdated() {
        if (typeof IntersectionObserver === "undefined") {
            this._visible = true;
            this._maybeLoad();
            return;
        }
        this._io = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    this._visible = true;
                    this._io?.disconnect();
                    this._io = undefined;
                    this._maybeLoad();
                }
            }
        }, { threshold: 0 });
        this._io.observe(this);
    }
    shouldUpdate(changed) {
        // HA replaces `hass` on every state change; skip re-rendering unless the
        // resolved model actually changed.
        if (changed.size === 1 && changed.has("hass")) {
            return this._resolveModel() !== this._model;
        }
        return true;
    }
    updated(changed) {
        if (changed.has("config") || changed.has("hass")) {
            const nextModel = this._resolveModel();
            if (nextModel !== this._model) {
                this._model = nextModel;
                this._requestSeq++;
                this._objectUrl = null;
                this._ext = null;
                this._status = nextModel ? "idle" : "missing";
                this._refreshName();
                if (this._visible)
                    this._maybeLoad();
            }
        }
        if (this._model && !this._manifestRequested && this.config) {
            this._manifestRequested = true;
            void ensureManifest(this._mirrors()).then(() => this._refreshName());
        }
    }
    _mirrors() {
        return normalizeMirrors({ mirrors: this.config?.mirrors, base_url: this.config?.base_url });
    }
    _resolveModel() {
        const c = this.config;
        if (!c)
            return null;
        if (c.model)
            return sanitizeModel(c.model);
        if (c.entity) {
            const entity = this.hass?.states?.[c.entity];
            if (!entity)
                return null;
            const attr = c.model_attr || DEFAULT_MODEL_ATTR;
            return sanitizeModel(entity.attributes?.[attr]);
        }
        return null;
    }
    _refreshName() {
        const model = this._model;
        this._name = model ? lookupName(model) : null;
    }
    _maybeLoad() {
        if (!this._visible)
            return;
        const model = this._model;
        if (!model) {
            this._status = "missing";
            return;
        }
        if (this._status === "loading" || this._status === "ready")
            return;
        const seq = ++this._requestSeq;
        this._status = "loading";
        loadIcon({
            model,
            svgMode: this.config.svg_mode ?? "auto",
            mirrors: this._mirrors(),
            localFirst: this.config.local_first === true,
            caps: {
                maxItems: this.config.cache?.max_items ?? DEFAULT_MAX_ITEMS,
                maxBytes: this.config.cache?.max_bytes ?? DEFAULT_MAX_BYTES,
            },
        })
            .then((res) => {
            if (seq !== this._requestSeq)
                return;
            if (res.ok) {
                this._objectUrl = res.url;
                this._ext = res.ext;
                this._status = "ready";
            }
            else {
                this._objectUrl = null;
                this._ext = null;
                this._status = "missing";
            }
            this._refreshName();
        })
            .catch(() => {
            if (seq !== this._requestSeq)
                return;
            this._objectUrl = null;
            this._ext = null;
            this._status = "missing";
        });
    }
    render() {
        if (!this.config)
            return A;
        const size = this.config.size ?? DEFAULT_SIZE;
        const label = this._name ?? this._model ?? "";
        const ready = this._status === "ready" && !!this._objectUrl;
        return b `
      <ha-card>
        <div class="wrap">
          ${ready
            ? b `<img
                class="icon"
                src=${this._objectUrl}
                alt=${label}
                width=${size}
                height=${size}
                draggable="false"
              />`
            : b `<div class="placeholder" style=${`width:${size}px;height:${size}px`} aria-hidden="true"></div>`}
          ${this.config.show_name ? b `<div class="name">${label}</div>` : A}
        </div>
      </ha-card>
    `;
    }
    static get styles() {
        return i$3 `
      :host {
        display: block;
      }
      ha-card {
        overflow: hidden;
      }
      .wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 8px;
        box-sizing: border-box;
      }
      .icon {
        display: block;
        object-fit: contain;
        user-select: none;
      }
      .placeholder {
        display: block;
      }
      .name {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 12px;
        line-height: 1.3;
        text-align: center;
        color: var(--primary-text-color, #212121);
      }
    `;
    }
};
__decorate([
    n({ attribute: false })
], IconLibraryCard.prototype, "hass", void 0);
__decorate([
    n({ attribute: false })
], IconLibraryCard.prototype, "config", void 0);
__decorate([
    r()
], IconLibraryCard.prototype, "_visible", void 0);
__decorate([
    r()
], IconLibraryCard.prototype, "_status", void 0);
__decorate([
    r()
], IconLibraryCard.prototype, "_objectUrl", void 0);
__decorate([
    r()
], IconLibraryCard.prototype, "_ext", void 0);
__decorate([
    r()
], IconLibraryCard.prototype, "_name", void 0);
IconLibraryCard = __decorate([
    t(CARD_TYPE)
], IconLibraryCard);
if (!customElements.get(CARD_TYPE)) {
    customElements.define(CARD_TYPE, IconLibraryCard);
}
if (!customElements.get(`${CARD_TYPE}-editor`)) {
    customElements.define(`${CARD_TYPE}-editor`, IconLibraryEditor);
}

const PAGE_SIZE = 48;
let IconLibraryPanel = class IconLibraryPanel extends i {
    constructor() {
        super(...arguments);
        this.narrow = false;
        this._queryInput = "";
        this._query = "";
        this._category = -1;
        this._limit = PAGE_SIZE;
        this._manifestVersion = 0;
        this._manifestReady = false;
        this._manifestError = false;
        this._selected = null;
        this._copied = null;
        this._rows = null;
        this._rowsVersion = "";
        this._filteredCache = null;
    }
    connectedCallback() {
        super.connectedCallback();
        this._unsubManifest = onManifestChange(() => {
            this._manifestVersion++;
            this._syncManifestState();
        });
        this._loadManifest();
    }
    disconnectedCallback() {
        super.disconnectedCallback();
        this._unsubManifest?.();
        this._unsubManifest = undefined;
        if (this._debounce)
            window.clearTimeout(this._debounce);
        if (this._copyTimer)
            window.clearTimeout(this._copyTimer);
    }
    /** Mirrors can be overridden through panel_custom's `config.mirrors`. */
    _mirrors() {
        const cfg = this.panel?.config;
        const mirrors = Array.isArray(cfg?.mirrors) ? cfg.mirrors.filter((m) => typeof m === "string") : [];
        const baseUrl = typeof cfg?.base_url === "string" ? cfg.base_url : undefined;
        if (mirrors.length || baseUrl)
            return normalizeMirrors({ mirrors, base_url: baseUrl });
        return DEFAULT_MIRRORS;
    }
    _loadManifest() {
        this._manifestError = false;
        ensureManifest(this._mirrors())
            .then((m) => {
            this._manifestReady = true;
            if (!m)
                this._manifestError = true;
            this._manifestVersion++;
        })
            .catch(() => {
            this._manifestReady = true;
            this._manifestError = true;
        });
    }
    _syncManifestState() {
        const m = getManifestSync();
        this._manifestReady = true;
        this._manifestError = !m;
    }
    shouldUpdate(changed) {
        // HA updates `hass` frequently; the panel content does not depend on it.
        if (changed.size === 1 && changed.has("hass"))
            return false;
        return true;
    }
    _rowsFor(manifest) {
        if (this._rows && this._rowsVersion === manifest.version)
            return this._rows;
        const rows = [];
        for (const [model, entry] of Object.entries(manifest.icons)) {
            const name = entry[0];
            const cat = entry[1];
            const brand = entry[2];
            const flag = entry[3];
            const catName = manifest.categories[cat] ?? "";
            const brandName = manifest.brands[brand] ?? "";
            rows.push({
                model,
                name,
                cat,
                brand,
                flag,
                search: `${name} ${model} ${catName} ${brandName}`.toLowerCase(),
            });
        }
        this._rows = rows;
        this._rowsVersion = manifest.version;
        this._filteredCache = null;
        return rows;
    }
    _filtered(manifest) {
        const key = `${manifest.version}|${this._category}|${this._query}`;
        if (this._filteredCache && this._filteredCache.key === key)
            return this._filteredCache.list;
        const terms = this._query.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const list = this._rowsFor(manifest).filter((row) => {
            if (this._category >= 0 && row.cat !== this._category)
                return false;
            for (const term of terms) {
                if (!row.search.includes(term))
                    return false;
            }
            return true;
        });
        this._filteredCache = { key, list };
        return list;
    }
    _onSearchInput(ev) {
        const value = ev.target.value;
        this._queryInput = value;
        if (this._debounce)
            window.clearTimeout(this._debounce);
        this._debounce = window.setTimeout(() => {
            this._query = value;
            this._limit = PAGE_SIZE;
        }, 150);
    }
    _clearSearch() {
        if (this._debounce)
            window.clearTimeout(this._debounce);
        this._queryInput = "";
        this._query = "";
        this._limit = PAGE_SIZE;
    }
    _selectCategory(idx) {
        this._category = idx;
        this._limit = PAGE_SIZE;
    }
    _loadMore() {
        this._limit += PAGE_SIZE;
    }
    _openDetail(model) {
        this._selected = model;
        this._copied = null;
    }
    _closeDetail() {
        this._selected = null;
        this._copied = null;
    }
    _tileConfig(model) {
        return { type: `custom:${CARD_TYPE}`, model, size: 56, show_name: true, mirrors: this._mirrors() };
    }
    _yamlFor(model) {
        return `type: custom:${CARD_TYPE}\nmodel: ${model}\nshow_name: true\nsize: 64`;
    }
    _imageUrl(model) {
        return `${this._mirrors()[0]}${encodeURIComponent(ICON_DIR)}/${encodeURIComponent(model)}.png`;
    }
    async _copy(kind, text) {
        let ok = false;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
                ok = true;
            }
        }
        catch {
            ok = false;
        }
        if (!ok) {
            try {
                const ta = document.createElement("textarea");
                ta.value = text;
                ta.style.position = "fixed";
                ta.style.opacity = "0";
                document.body.appendChild(ta);
                ta.select();
                ok = document.execCommand("copy");
                document.body.removeChild(ta);
            }
            catch {
                ok = false;
            }
        }
        this._copied = ok ? kind : `error:${kind}`;
        if (this._copyTimer)
            window.clearTimeout(this._copyTimer);
        this._copyTimer = window.setTimeout(() => {
            this._copied = null;
        }, 1600);
    }
    _renderDetail(manifest) {
        const model = this._selected;
        if (!model)
            return A;
        const entry = manifest.icons[model];
        const name = entry?.[0] ?? model;
        const catName = entry ? (manifest.categories[entry[1]] ?? "") : "";
        const brandName = entry ? (manifest.brands[entry[2]] ?? "") : "";
        const flag = entry?.[3];
        const flagText = flag === 1 ? "官网已移除（保留样图）" : flag === 2 ? "暂无样图" : "";
        const cfg = {
            type: `custom:${CARD_TYPE}`,
            model,
            size: 144,
            show_name: false,
            mirrors: this._mirrors(),
        };
        return b `
      <div class="overlay" @click=${this._closeDetail}>
        <div class="sheet" role="dialog" aria-modal="true" aria-label=${name} @click=${(e) => e.stopPropagation()}>
          <button class="close" aria-label="关闭" @click=${this._closeDetail}>✕</button>
          <div class="preview">
            <icon-library-icon .hass=${this.hass} .config=${cfg}></icon-library-icon>
          </div>
          <div class="detail-name">${name}</div>
          <dl class="meta-list">
            <dt>型号</dt>
            <dd class="mono">${model}</dd>
            <dt>大类</dt>
            <dd>${catName || "—"}</dd>
            <dt>品牌</dt>
            <dd>${brandName || "—"}</dd>
            ${flagText ? b `<dt>状态</dt><dd>${flagText}</dd>` : A}
          </dl>
          <div class="actions">
            <button class="btn primary" @click=${() => this._copy("yaml", this._yamlFor(model))}>
              ${this._copied === "yaml" ? "已复制 YAML" : "复制 YAML"}
            </button>
            <button class="btn" @click=${() => this._copy("model", model)}>
              ${this._copied === "model" ? "已复制型号" : "复制型号"}
            </button>
            <button class="btn" @click=${() => this._copy("icon", `${ICON_SET_PREFIX}:${model}`)}>
              ${this._copied === "icon" ? "已复制图标值" : "复制图标值"}
            </button>
            <button class="btn" @click=${() => this._copy("url", this._imageUrl(model))}>
              ${this._copied === "url" ? "已复制图片地址" : "复制图片地址"}
            </button>
          </div>
          ${this._copied?.startsWith("error:")
            ? b `<div class="copy-error">复制失败，请手动选择文本复制</div>`
            : A}
          <pre class="snippet">${this._yamlFor(model)}</pre>
        </div>
      </div>
    `;
    }
    render() {
        const manifest = getManifestSync();
        return b `
      <div class="panel">
        <header class="topbar">
          <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
          <div class="titles">
            <h1>图标库</h1>
            <span class="sub">
              ${manifest
            ? `共 ${Object.keys(manifest.icons).length} 个图标 · 版本 ${manifest.version}`
            : "按需加载 · 本地缓存"}
            </span>
          </div>
        </header>

        ${!manifest
            ? b `
              <div class="state">
                ${this._manifestReady && this._manifestError
                ? b `
                      <p>图标名称清单加载失败，请检查网络或镜像设置。</p>
                      <button class="btn primary" @click=${() => this._loadManifest()}>重试</button>
                    `
                : b `<p>正在加载图标名称清单…</p>`}
              </div>
            `
            : b `
              <div class="toolbar">
                <div class="searchbox">
                  <span class="search-icon" aria-hidden="true">⌕</span>
                  <input
                    class="search"
                    type="search"
                    placeholder="搜索名称 / 型号 / 大类 / 品牌，例如：空气净化器、yeelink.light、照明"
                    aria-label="搜索图标"
                    .value=${this._queryInput}
                    @input=${this._onSearchInput}
                  />
                  ${this._queryInput
                ? b `<button class="clear" aria-label="清空搜索" @click=${this._clearSearch}>✕</button>`
                : A}
                </div>
                <div class="chips" role="tablist" aria-label="大类">
                  <button
                    class="chip ${this._category === -1 ? "active" : ""}"
                    @click=${() => this._selectCategory(-1)}
                  >
                    全部
                  </button>
                  ${manifest.categories.map((cat, idx) => b `
                      <button
                        class="chip ${this._category === idx ? "active" : ""}"
                        @click=${() => this._selectCategory(idx)}
                      >
                        ${cat}
                      </button>
                    `)}
                </div>
              </div>
              ${this._renderGrid(manifest)} ${this._renderDetail(manifest)}
            `}
      </div>
    `;
    }
    _renderGrid(manifest) {
        const list = this._filtered(manifest);
        const shown = list.slice(0, this._limit);
        return b `
      <div class="stats">
        <span>找到 <strong>${list.length}</strong> 个图标${list.length > shown.length ? `，已显示 ${shown.length} 个` : ""}</span>
        ${list.length === 0
            ? b `<button class="link" @click=${this._clearSearch}>清空搜索条件</button>`
            : A}
      </div>
      ${list.length === 0
            ? b `<div class="state"><p>没有匹配的图标，换个关键词或大类试试。</p></div>`
            : b `
            <div class="grid">
              ${shown.map((row) => b `
                  <button
                    class="tile"
                    data-model=${row.model}
                    aria-label=${`${row.name} ${row.model}`}
                    @click=${() => this._openDetail(row.model)}
                  >
                    <icon-library-icon .hass=${this.hass} .config=${this._tileConfig(row.model)}></icon-library-icon>
                  </button>
                `)}
            </div>
            ${list.length > shown.length
                ? b `
                  <div class="more">
                    <button class="btn" @click=${this._loadMore}>
                      加载更多（剩余 ${list.length - shown.length} 个）
                    </button>
                  </div>
                `
                : b `<div class="more end">已显示全部 ${list.length} 个图标</div>`}
          `}
    `;
    }
    static get styles() {
        return i$3 `
      :host {
        display: block;
        height: 100%;
        background: var(--primary-background-color, #fafafa);
        color: var(--primary-text-color, #212121);
      }
      .panel {
        box-sizing: border-box;
        max-width: 1280px;
        margin: 0 auto;
        padding: 0 16px 32px;
      }
      .topbar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 0 4px;
      }
      .titles {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      h1 {
        margin: 0;
        font-size: 20px;
        font-weight: 500;
        line-height: 1.3;
      }
      .sub {
        font-size: 12px;
        color: var(--secondary-text-color, #727272);
      }
      .toolbar {
        position: sticky;
        top: 0;
        z-index: 5;
        background: var(--primary-background-color, #fafafa);
        padding: 8px 0 10px;
        display: grid;
        gap: 8px;
      }
      .searchbox {
        position: relative;
        display: flex;
        align-items: center;
      }
      .search-icon {
        position: absolute;
        left: 12px;
        font-size: 18px;
        color: var(--secondary-text-color, #727272);
        pointer-events: none;
      }
      .search {
        width: 100%;
        box-sizing: border-box;
        padding: 10px 36px 10px 34px;
        border-radius: 10px;
        border: 1px solid var(--divider-color, #e0e0e0);
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #212121);
        font-size: 14px;
        outline: none;
      }
      .search:focus {
        border-color: var(--primary-color, #03a9f4);
      }
      .clear {
        position: absolute;
        right: 6px;
        border: 0;
        background: transparent;
        color: var(--secondary-text-color, #727272);
        cursor: pointer;
        font-size: 14px;
        padding: 6px 8px;
      }
      .chips {
        display: flex;
        gap: 6px;
        overflow-x: auto;
        padding-bottom: 2px;
        scrollbar-width: thin;
      }
      .chip {
        flex: 0 0 auto;
        padding: 5px 12px;
        border-radius: 999px;
        border: 1px solid var(--divider-color, #e0e0e0);
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #212121);
        font-size: 13px;
        cursor: pointer;
        white-space: nowrap;
      }
      .chip.active {
        background: var(--primary-color, #03a9f4);
        border-color: var(--primary-color, #03a9f4);
        color: var(--text-primary-color, #fff);
      }
      .stats {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 12px;
        color: var(--secondary-text-color, #727272);
        padding: 4px 0 8px;
      }
      .link {
        border: 0;
        background: none;
        color: var(--primary-color, #03a9f4);
        cursor: pointer;
        font-size: 12px;
        padding: 0;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(116px, 1fr));
        gap: 8px;
      }
      .tile {
        display: block;
        width: 100%;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: inherit;
        cursor: pointer;
        border-radius: var(--ha-card-border-radius, 12px);
      }
      .tile:focus-visible {
        outline: 2px solid var(--primary-color, #03a9f4);
        outline-offset: 2px;
      }
      .tile:hover {
        filter: brightness(0.97);
      }
      .more {
        display: flex;
        justify-content: center;
        padding: 16px 0 4px;
        font-size: 12px;
        color: var(--secondary-text-color, #727272);
      }
      .state {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 48px 16px;
        color: var(--secondary-text-color, #727272);
        font-size: 14px;
      }
      .btn {
        padding: 8px 14px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, #e0e0e0);
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #212121);
        font-size: 13px;
        cursor: pointer;
      }
      .btn.primary {
        background: var(--primary-color, #03a9f4);
        border-color: var(--primary-color, #03a9f4);
        color: var(--text-primary-color, #fff);
      }
      .overlay {
        position: fixed;
        inset: 0;
        z-index: 20;
        background: rgba(0, 0, 0, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        box-sizing: border-box;
      }
      .sheet {
        position: relative;
        width: min(420px, 100%);
        max-height: 90vh;
        overflow: auto;
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #212121);
        border-radius: 16px;
        padding: 20px 20px 16px;
        box-sizing: border-box;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.25);
      }
      .close {
        position: absolute;
        top: 10px;
        right: 10px;
        border: 0;
        background: transparent;
        color: var(--secondary-text-color, #727272);
        font-size: 16px;
        cursor: pointer;
        padding: 6px 8px;
      }
      .preview {
        display: flex;
        justify-content: center;
        padding: 8px 0 4px;
      }
      .detail-name {
        text-align: center;
        font-size: 16px;
        font-weight: 500;
        margin: 4px 0 12px;
        line-height: 1.4;
      }
      .meta-list {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 6px 12px;
        margin: 0 0 14px;
        font-size: 13px;
      }
      .meta-list dt {
        color: var(--secondary-text-color, #727272);
      }
      .meta-list dd {
        margin: 0;
        word-break: break-all;
      }
      .mono {
        font-family: var(--code-font-family, monospace);
        font-size: 12px;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: center;
      }
      .copy-error {
        margin-top: 8px;
        text-align: center;
        font-size: 12px;
        color: var(--error-color, #db4437);
      }
      .snippet {
        margin: 12px 0 0;
        padding: 10px 12px;
        border-radius: 8px;
        background: var(--secondary-background-color, #f5f5f5);
        color: var(--primary-text-color, #212121);
        font-family: var(--code-font-family, monospace);
        font-size: 12px;
        line-height: 1.5;
        overflow-x: auto;
        white-space: pre;
      }
    `;
    }
};
__decorate([
    n({ attribute: false })
], IconLibraryPanel.prototype, "hass", void 0);
__decorate([
    n({ type: Boolean })
], IconLibraryPanel.prototype, "narrow", void 0);
__decorate([
    n({ attribute: false })
], IconLibraryPanel.prototype, "panel", void 0);
__decorate([
    r()
], IconLibraryPanel.prototype, "_queryInput", void 0);
__decorate([
    r()
], IconLibraryPanel.prototype, "_query", void 0);
__decorate([
    r()
], IconLibraryPanel.prototype, "_category", void 0);
__decorate([
    r()
], IconLibraryPanel.prototype, "_limit", void 0);
__decorate([
    r()
], IconLibraryPanel.prototype, "_manifestVersion", void 0);
__decorate([
    r()
], IconLibraryPanel.prototype, "_manifestReady", void 0);
__decorate([
    r()
], IconLibraryPanel.prototype, "_manifestError", void 0);
__decorate([
    r()
], IconLibraryPanel.prototype, "_selected", void 0);
__decorate([
    r()
], IconLibraryPanel.prototype, "_copied", void 0);
IconLibraryPanel = __decorate([
    t("icon-library-panel")
], IconLibraryPanel);
if (!customElements.get("icon-library-panel")) {
    customElements.define("icon-library-panel", IconLibraryPanel);
}

// Generated by scripts/build-icons.mjs — do not edit by hand.
const UNTRACED_MODELS = new Set(["722231.switch.sw1b01", "722231.switch.sw2b01", "722231.switch.sw3b01", "722231.switch.sw4b01", "andi.switch.sw1a01", "andi.switch.sw2a01", "andi.switch.sw3a01", "andi.switch.sw4a01", "andi.switch.sw4b01", "ax01.switch.sw1a01", "ax01.switch.sw2a01", "ax01.switch.sw3a01", "ax01.switch.sw4a01", "broway.switch.sw1", "broway.switch.sw3", "bymiot.remote.1kwlv1", "bymiot.remote.2kwlv1", "bymiot.remote.3kwlv1", "bymiot.switch.plcv1", "bymiot.switch.wlv2", "bymiot.switch.wlv3", "cgllc.airmonitor.s1", "cgllc.airmonitor.b1", "cka001.switch.sw1a01", "cka001.switch.sw2a01", "cka001.switch.sw3a01", "cka001.switch.sw4a01", "coli.waterpuri.nf4645", "dawn.toilet.max808", "dawn.toilet.02", "gaosd.switch.gsp2k", "gaosd.switch.gsp4k", "gaosd.switch.gsp6k", "gaosd.switch.gsp8k", "giwu.switch.sw3a03", "hyznzm.switch.sw1a01", "hyznzm.switch.sw2a01", "hyznzm.switch.sw3a01", "hyznzm.switch.sw4a01", "hyznzm.switch.sw4b01", "jmls.light.ls001", "klf888.switch.sw1a01", "klf888.switch.sw1b01", "klf888.switch.sw3a01", "klf888.switch.sw3c01", "klf888.switch.sw4a01", "kwi.switch.sw1a01", "kwi.switch.sw2a01", "kwi.switch.sw4a01", "kwi.switch.sw3a01", "ldzn.switch.sw4b01", "lemesh.airrtc.t16", "lemesh.aircondition.a01", "lemesh.cs.swk01", "lemesh.remote.ts1", "lemesh.remote.ts4", "lemesh.remote.ts6", "lemesh.remote.ts8", "lemesh.switch.sw2d02", "lh2024.switch.sw1a01", "lh2024.switch.sw2a01", "lh2024.switch.sw3a01", "lh2024.switch.sw4a01", "line.switch.fkgh42", "line.switch.fkgh43", "line.switch.fkgh44", "line.switch.kgh44", "line.switch.kgh42", "line.switch.kgh43", "loock.cateye.v01", "mlianj.switch.bpx3", "mlszm.switch.sw3a01", "mly.switch.sw2a01", "morfun.kettle.mf809", "moyu.washer.s1hm", "naner.controller.86m", "nbxh.switch.sw1a01", "nbxh.switch.jckg5", "nbxh.switch.sw1b01", "nbxh.switch.sw2a01", "nbxh.switch.sw2b01", "nbxh.switch.sw3a01", "nbxh.switch.sw3b01", "oml.switch.sw1a01", "oml.switch.sw2a01", "oml.switch.sw3a01", "oml.switch.sw4a01", "ouxim.switch.sw1a02", "ouxim.switch.sw2a02", "ouxim.switch.sw3a02", "ouxim.switch.sw4a02", "phnix.waterheater.sf", "riot.switch.001", "rjxn20.switch.rixmek", "rjxn20.switch.rixmlk", "rjxn20.switch.rixmsk", "rjxn20.switch.rixmyk", "seity.switch.sw1a01", "seity.switch.sw2a01", "seity.switch.sw3a01", "seity.switch.sw4a01", "shibei.switch.sw1a01", "shibei.switch.sw2a01", "shibei.switch.sw3a01", "shibei.switch.sw4a01", "shibei.switch.sw4", "slf.aircondition.air03", "slf.airfresh.airf01", "slf.airrtc.air02", "slf.remote.lh4d5", "slf.plug.sw0a01", "slf.remote.rem02", "slf.remote.sen02", "slf.switch.bin31", "slf.switch.bin32", "slf.switch.bin33", "slf.switch.bin34", "slf.switch.bin6", "slf.switch.lh4d5", "slf.switch.lh1d5", "slf.switch.sw2a01", "ssznkj.switch.sw4a02", "star1.switch.sw2", "suittc.airrtc.6627", "viomi.aircondition.v28", "viomi.aircondition.v29", "viomi.aircondition.v32", "viomi.juicer.v1", "wise.switch.sw2a01", "wiseda.scales.m01", "wiseda.scales.m02", "xfl.motor.v1", "xhuan.switch.sw2c02", "xiaoxun.ro_skates.v1", "xiaoxun.robot.v1", "xiaoxun.watch.sw660", "xiubo.switch.sw1a01", "xiubo.switch.sw2a01", "xiubo.switch.sw3a01", "xiubo.switch.sw4a01", "xmd.switch.sw2d03", "xmd.switch.sw3d03", "yeelink.switch.sw18", "yg1.airrtc.tms01", "ykl.cs.swk01", "yyzn.switch.sw3a03", "zzw.switch.sw1a01", "zzw.switch.sw2a01", "zzw.switch.sw3a01", "zzw.switch.sw4a01"]);

/** FNV-1a 32-bit hash — must match scripts/build-icons.mjs. */
function iconChunkIndex(model, chunkCount) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < model.length; i++) {
        hash ^= model.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash % chunkCount;
}
function chunkBaseUrl() {
    try {
        return new URL("./icons/", import.meta.url).href;
    }
    catch {
        return "/local/community/ha-icon-library/icons/";
    }
}
const chunkCache = new Map();
function loadChunk(index) {
    let pending = chunkCache.get(index);
    if (!pending) {
        const url = `${chunkBaseUrl()}icon-${index}.js`;
        pending = import(/* webpackIgnore: true */ /* @vite-ignore */ url)
            .then((mod) => mod?.default ?? {})
            .catch((err) => {
            chunkCache.delete(index);
            // eslint-disable-next-line no-console
            console.warn(`icon library: failed to load icon chunk ${index}`, err);
            return {};
        });
        chunkCache.set(index, pending);
    }
    return pending;
}
/**
 * window.customIcons["pk"].getIcon(name) — returns { path, viewBox } for
 * <ha-icon icon="pk:<model>">. Icons are single-color silhouettes traced
 * from the product sample images and tinted with `currentColor` by HA.
 */
async function getLibraryIcon(name) {
    const model = sanitizeModel(name);
    if (!model)
        return { path: "", viewBox: ICON_SET_VIEWBOX };
    const chunk = await loadChunk(iconChunkIndex(model, ICON_CHUNK_COUNT));
    const path = chunk[model];
    return { path: typeof path === "string" ? path : "", viewBox: ICON_SET_VIEWBOX };
}
let iconListCache = null;
onManifestChange(() => {
    iconListCache = null;
});
/**
 * window.customIcons["pk"].getIconList() — powers the native HA icon
 * picker (ha-icon-picker): names are model ids, keywords are the Chinese
 * product name, category and brand so users can search "空气净化器" etc.
 */
async function loadListManifest() {
    // Prefer the manifest.json shipped next to the bundle (instant, same origin);
    // fall back to the icon-repo mirrors when it is not installed.
    const local = await ensureManifest([]);
    if (local)
        return local;
    return ensureManifest(DEFAULT_MIRRORS);
}
function getLibraryIconList() {
    if (!iconListCache) {
        iconListCache = loadListManifest()
            .then((manifest) => {
            if (!manifest) {
                iconListCache = null;
                return [];
            }
            const list = [];
            for (const [model, entry] of Object.entries(manifest.icons)) {
                if (entry && entry[3] === 2)
                    continue; // no sample image -> no traced icon
                if (UNTRACED_MODELS.has(model))
                    continue; // silhouette could not be traced
                const keywords = [entry?.[0] ?? "", manifest.categories[entry?.[1]] ?? "", manifest.brands[entry?.[2]] ?? ""]
                    .map((k) => k.trim())
                    .filter(Boolean);
                list.push({ name: model, keywords });
            }
            return list;
        })
            .catch(() => {
            iconListCache = null;
            return [];
        });
    }
    return iconListCache;
}
/**
 * HA renders the sidebar and dashboard before dashboard resources finish
 * loading, so <ha-icon icon="pk:..."> elements created before this module
 * evaluated fall back to legacy <iron-icon> and stay blank. Clear the flag
 * and re-run their loader (same workaround as custom-brand-icons).
 */
function refreshStuckIcons() {
    if (typeof document === "undefined")
        return;
    const stuck = [];
    const collect = (root) => {
        let nodes;
        try {
            nodes = Array.from(root.querySelectorAll("*"));
        }
        catch {
            return;
        }
        for (const node of nodes) {
            const el = node;
            if (el.localName === "ha-icon" &&
                typeof el.icon === "string" &&
                el.icon.startsWith(`${ICON_SET_PREFIX}:`) &&
                el._legacy === true &&
                typeof el._loadIcon === "function") {
                stuck.push(el);
            }
            if (el.shadowRoot)
                collect(el.shadowRoot);
        }
    };
    try {
        collect(document);
        for (const el of stuck) {
            el._legacy = false;
            Promise.resolve(el._loadIcon()).catch(() => {
                /* ignore */
            });
        }
    }
    catch {
        /* ignore */
    }
}
/** Register the icon set the same way custom-brand-icons does (new + legacy API). */
function registerIconSet() {
    const w = window;
    w.customIcons = w.customIcons || {};
    if (!w.customIcons[ICON_SET_PREFIX]) {
        w.customIcons[ICON_SET_PREFIX] = { getIcon: getLibraryIcon, getIconList: getLibraryIconList };
    }
    w.customIconsets = w.customIconsets || {};
    if (!w.customIconsets[ICON_SET_PREFIX]) {
        w.customIconsets[ICON_SET_PREFIX] = getLibraryIcon;
    }
    refreshStuckIcons();
    setTimeout(refreshStuckIcons, 250);
    setTimeout(refreshStuckIcons, 1500);
}

// Same capability as custom-brand-icons: register the "pk" icon set so
// <ha-icon icon="pk:<model>"> works everywhere and the native icon picker
// lists/searches all icons.
registerIconSet();
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c && c.type === CARD_TYPE)) {
    window.customCards.push({
        type: CARD_TYPE,
        name: "Icon Library Icon",
        description: "Shows an icon from the icon library by key/model (SVG first, PNG fallback) with on-demand loading and caching.",
        preview: true,
        documentationURL: "https://github.com/kylin7226/ha-icon-library",
    });
}
// eslint-disable-next-line no-console
console.info(`%c ICON-LIBRARY %c v${CARD_VERSION} `, "color:#fff;background:#ff6900;font-weight:600;border-radius:3px 0 0 3px;padding:2px 4px", "color:#ff6900;background:#fff;font-weight:600;border-radius:0 3px 3px 0;padding:2px 4px");

export { IconLibraryCard, IconLibraryEditor, IconLibraryPanel };
