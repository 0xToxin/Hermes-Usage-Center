// src/view.jsx
import { useState as state, useEffect, useRef } from "react";
import { AgentOrb, host, useQuery, useValue, ROUTES_AREA, SIDEBAR_NAV_AREA } from "@hermes/plugin-sdk";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var css = ".uc3{height:100%;width:100%;container-type:inline-size;isolation:isolate;position:relative;overflow:hidden;display:flex;flex-direction:column;min-height:0;--line:var(--ui-stroke-secondary,#30343a);--dim:var(--ui-text-secondary,#a6acb5);--mint:#a7d5c8;--uc-panel:var(--card,#1a1c20);color:var(--foreground,#e5e6e8);background:var(--background,#101113);font:13px/1.45 -apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;color-scheme:dark} @scope (.uc3){*{box-sizing:border-box}button,input,select{font:inherit;color:inherit;border:0;background:transparent;border-radius:7px;padding:7px 10px;cursor:pointer}button:hover,button.active,select,input{background:#272a30;color:white}button:focus-visible{outline:2px solid var(--mint)}button{text-align:left}select,input{border:1px solid #383c43;max-width:100%}input[type=number]{width:63px}small,.muted,nav button,footer{color:var(--dim);font-size:12px}small{display:block}b,strong,h1,h2{font-weight:550}h1{letter-spacing:-.7px;font-size:25px;margin:0}h2{font-size:15px;margin:0;letter-spacing:-.2px}p{color:#c0c5cc}code,.num,.big,footer{font-family:'SF Mono',Menlo,monospace;font-variant-numeric:tabular-nums}code{font-size:12px}.big{font-size:22px;letter-spacing:-1px}.row,.split,header,footer,.tools,.seg,nav button,.chip{display:flex;align-items:center;gap:9px}.split,header,footer,.tools{justify-content:space-between}.wrap,.tools{flex-wrap:wrap}.tools{padding:8px 16px;font-size:12px;color:#adb3bc;border-bottom:1px solid var(--line)}.seg{gap:2px;background:#141619;padding:3px;border-radius:9px;border:1px solid #2c3036}.seg button{padding:5px 10px;text-align:center;font-size:12px}.active{box-shadow:inset 0 0 0 1px #ffffff09}.tag{font:10px Menlo,monospace;letter-spacing:1.1px;text-transform:uppercase;color:var(--mint)}#app{height:100dvh;display:flex;flex-direction:column}#shell{background:#101113;min-height:0;flex:1;display:flex;flex-direction:column;container-type:inline-size;position:relative;width:100%;margin:auto}#shell.phone{max-width:414px;border-inline:1px solid #35373e}header,footer{border-bottom:1px solid var(--line);padding:8px 16px;background:#15171a;font-size:12px}footer{border-top:1px solid var(--line);padding:3px 13px;font-size:11px}.layout{display:flex;flex:1;min-height:0}nav{background:#121416;width:202px;flex:none;border-right:1px solid #2c3036;padding:21px 12px;overflow:auto}nav button{width:100%;font-size:13px;min-height:37px;margin:2px 0;gap:12px}nav button.active{background:#20312f;color:#c1e6dc}nav .tag{color:#89929d;margin:22px 10px 9px;display:block}svg{flex:none;vertical-align:middle}main{min-width:0;overflow:auto;flex:1;scrollbar-width:thin}.content{max-width:1320px;margin:auto;padding:24px clamp(15px,3cqw,46px) 42px}.panel,.quota{background:var(--uc-panel);border:1px solid var(--line);border-radius:13px;padding:18px;min-width:0}.panel{margin-top:15px}.quota{display:block;width:100%}.quota:hover{background:#1e2126;border-color:var(--c)}.cards,.stats,.duo{display:grid;gap:13px;margin-top:18px;grid-template-columns:repeat(3,minmax(0,1fr))}.duo{grid-template-columns:1.4fr 1fr;margin-top:0}.stats{grid-template-columns:repeat(4,1fr);margin:19px 0;gap:16px}.stats>div{border-left:1px solid var(--line);padding-left:16px}.stats>div:first-child{padding:0;border:0}.track{height:5px;border-radius:3px;background:#32363d;overflow:hidden;margin:6px 0 0}.track i{display:block;height:100%;width:var(--w);background:var(--c);border-radius:3px}.quota .split+.split{margin-top:18px}.quota .track+.split{margin-top:13px}.hint{display:flex;gap:12px;align-items:center;margin-top:14px;border-radius:10px;background:#211f29;color:#d5cbe9;padding:12px 16px;width:100%;font-size:13px;border:1px solid #373340}.hint:hover{background:#2b2837}.line{width:100%;padding:13px 3px;border-top:1px solid #2a2e34;border-radius:0}.panel h2+.line,.space{margin-top:14px}.item{display:grid;align-items:center;grid-template-columns:minmax(120px,1.6fr) repeat(3,1fr) 30px;gap:9px}.item>:not(:first-child){text-align:right}.orb{display:inline-block;width:19px;height:19px;flex:none;border-radius:50%;background:radial-gradient(circle at 33% 25%,#f6f5ed,var(--c) 35%,#202429 80%);border:1px solid #ffffff20}.dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--c);margin-right:4px}.chip{padding:6px;color:var(--c);font-size:11px;gap:6px}.chip .track{width:39px;margin:0}.graph{height:178px;display:flex;align-items:stretch;gap:3px;position:relative;background:repeating-linear-gradient(0deg,#34373e 0 1px,transparent 1px 25%)}.bar{flex:1;display:flex;flex-direction:column-reverse;align-items:center;padding:0;min-width:0;border-radius:3px}.bar i{display:block;width:68%;max-width:47px;border-bottom:1px solid #181b1f;background:var(--c)}.bar i:last-child{border-radius:3px 3px 0 0}.bar:hover,.bar:focus{background:#ffffff12}.chartKey{padding:5px;font-size:12px}.chartKey.off{opacity:.42;text-decoration:line-through}.chartKey i{margin-right:6px}.axis{margin:6px 0 0;font:11px Menlo,monospace;color:#939ca9}.foot{font-size:11px;color:#999fa9;margin-top:20px}.switch{padding:0;width:35px;height:20px;border-radius:20px;background:#444951;flex:none}.switch:before{content:'';display:block;background:white;border-radius:50%;width:14px;height:14px;margin:3px}.switch[aria-checked=true]{background:#538c7f}.switch[aria-checked=true]:before{margin-left:18px}.switch:hover{outline:2px solid #889d98}.pop{position:absolute;inset:0;z-index:5;background:#03050888;display:flex;align-items:center;justify-content:center;padding:12px}.dialog{background:var(--uc-panel);border:1px solid #42464f;padding:18px;width:480px;max-width:100%;max-height:96%;overflow:auto;box-shadow:0 18px 52px #0008;border-radius:14px}.dialog button:not(.switch){background:#282c32}.dialog button:hover{background:#353b42}.quick{align-items:flex-end;justify-content:flex-end;padding-bottom:44px}.quick .dialog{width:390px}.menu{position:absolute;width:240px;padding:6px}.menu button{display:block;width:100%;padding:11px;background:transparent!important}.menu button:hover{background:#343940!important}.pill{background:#272a30;border-radius:9px;padding:7px 11px}.mobile{display:none}#tip{position:fixed;background:#101113;border:1px solid #474d55;border-radius:8px;box-shadow:0 6px 24px #0008;pointer-events:none;padding:10px;z-index:9;font-size:12px}#tip:empty{display:none}.smallOnly{display:none}#shell.fold nav{width:60px}#shell.fold nav span,#shell.fold nav .tag,#shell.fold nav .agents{display:none}\n@container(max-width:1000px){nav{width:58px;padding-inline:9px}nav span,nav .tag,nav .agents,.wide{display:none}.quota,.panel{padding:13px}.duo{grid-template-columns:1fr}.stats{gap:7px}.big{font-size:19px}.cards{gap:8px}.quota .split{gap:3px}.quota small{font-size:11px}}\n@container(max-width:780px){.layout{flex-direction:column}nav,#shell.fold nav{width:100%;display:flex;padding:4px 10px;border-bottom:1px solid var(--line);overflow:auto;flex:none}nav button{width:auto;justify-content:center;flex:1}nav span{display:none}nav .active span{display:block}.content{padding:14px}.cards{grid-template-columns:1fr}.quota{display:grid;grid-template-columns:1fr 1fr;gap:8px 16px}.quota>.split:first-child{grid-column:1/-1}.quota .split+.split,.quota .track+.split{margin-top:0}.quota>.track{grid-row:3;margin-top:0}.quota>.split:last-child{grid-column:1/-1}.stats{grid-template-columns:1fr 1fr;gap:12px}.stats>div:nth-child(3){border:none;padding:0}.desktop{display:none}.mobile{display:block}.item{grid-template-columns:1.5fr 1fr 30px}.item>:nth-child(3),.item>:nth-child(4){display:none}footer{justify-content:center}.graph{height:140px}h1{font-size:21px}.hint{font-size:12px}.line{min-height:45px}.switch{position:relative}.switch:after{content:'';position:absolute;inset:-12px -4px}.seg button{padding:7px 8px}nav button{min-height:44px;padding:7px}.chip{gap:3px;padding:3px}.num{font-size:12px}.row{gap:6px}.quota .row{font-size:14px}.panel .row.wrap{gap:5px}.chip .track{width:25px}.chip{font-size:10px}.dialog{padding:13px}.quota .split small{font-size:12px}}\n@media(max-width:620px){.tools{padding:5px 8px;gap:4px}.tools .tag,.tools .title{display:none}.tools .seg button{padding:7px}.tools{font-size:11px}}\n.axis.days{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;gap:3px}.compare{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px}.compare .chip{padding:3px}.compare .row{gap:4px}@container(max-width:460px){.days span{font-size:10px}.compare .chip{font-size:10px}.compare .chip .track{width:20px}.compare .row{gap:1px}.compare{padding-inline:4px}.dialog .stats{grid-template-columns:1fr 1fr}}@media(max-width:390px){.tools .seg button{padding:6px 5px}.tools .seg svg{display:none}.tools .row{gap:3px}.tools button{padding:4px}}\n.graph svg{position:absolute;inset:0;pointer-events:none;width:100%;height:100%}.graph .bar{z-index:1;position:relative}.plot path{vector-effect:non-scaling-stroke;stroke-width:2;stroke-linejoin:round}.plot .bar:hover,.plot .bar:focus-visible{background:#ffffff09;box-shadow:inset 1px 0 #ffffff30}.plot .bar{touch-action:pan-y}.heatrow{display:grid;grid-template-columns:154px 1fr 80px;align-items:center;gap:12px;padding:6px 0}.cells{display:flex;gap:4px;min-width:0}.cell{height:31px;flex:1;min-width:0;border-radius:4px;padding:0;background:var(--fill)}.cell:hover,.cell:focus-visible{background:var(--fill);outline:1px solid white}.heatrow>button{padding:4px}.heatrow .num{text-align:right}.wheel{display:grid;grid-template-columns:minmax(86px,136px) 1fr;gap:20px;align-items:center;margin:24px 0 10px}.donut{border-radius:50%;aspect-ratio:1;display:grid;place-items:center}.donut>div{width:74%;height:74%;background:var(--uc-panel);border-radius:50%;display:grid;place-content:center;text-align:center}.share{display:flex;gap:2px;border-radius:5px;overflow:hidden;height:10px;margin:16px 0}.share i{background:var(--c)}.duo.equal{grid-template-columns:1fr 1fr}.fine{font:11px Menlo,monospace;color:#a6acb5}.chip .rails{display:grid;gap:3px;width:48px}.rails .track{height:4px;width:100%;margin:0}.rails .track:last-child{height:2px;opacity:.8}.pair{display:grid;line-height:1.15;text-align:right;font-size:11px}.pair span{font-size:10px;color:#b9bfc7}.primary{background:#a7d5c8!important;color:#102c27!important}.primary:hover{background:#c5eadf!important}.profile h1{display:flex;gap:12px;align-items:center}.profile .orb{width:32px;height:32px}.dialog .line{padding:11px 1px}.wheel button{padding:10px 2px}.gridhead{padding:10px 0}.duo .panel{min-width:0}.chartKey{min-height:32px}.actionbar{margin-top:18px}.heatrow .row{font-size:13px}.foot{line-height:1.55}.bar{overflow:hidden}.line small{margin-top:3px}\n@container(max-width:1050px){.duo.equal{grid-template-columns:1fr}.wheel{grid-template-columns:minmax(80px,120px) 1fr}.heatrow{grid-template-columns:130px 1fr 64px;gap:6px}.cells{gap:2px}}\n@container(max-width:590px){.heatrow{grid-template-columns:94px 1fr 47px;gap:4px}.heatrow .row,.heatrow .num{font-size:11px}.heatrow .orb{width:13px;height:13px}.heatrow>.row{padding:0;gap:4px;overflow-wrap:anywhere}.cell{height:34px}.wheel{grid-template-columns:90px 1fr;gap:10px}.wheel button{font-size:12px}.wheel .big{font-size:14px}.chip .rails{width:31px}.pair{font-size:10px}.pair span{font-size:9px}.gridhead .seg button{font-size:11px}.gridhead{padding-bottom:0}.graph{height:151px}.heatrow .axis{font-size:10px}.donut small{font-size:10px}.dialog .line{font-size:12px}.profile h1{font-size:19px}.profile .orb{width:22px;height:22px}.dialog .item{grid-template-columns:1fr auto}.heatrow .row{min-height:36px}.pair span{display:block}footer .chip{gap:5px}}\n.pair{font:11px Menlo,monospace;color:#c9d0d7}.rails .track:last-child{opacity:.95}.scale i{border-radius:2px;display:inline-block;width:14px;height:10px;margin:0 1px}.trend{height:140px}.trend path{vector-effect:non-scaling-stroke}.trend .bar:hover,.trend .bar:focus{background:#ffffff0c}.trend .bar{position:relative}.pal{margin:15px 0}.pal button{min-height:32px}.pal .active{color:#bcdfd4}.heatrow .cell{border:1px solid #ffffff08}.heatrow .cells{gap:3px}@container(max-width:590px){.pal .seg{width:100%}.pal button{flex:1;min-height:39px}.heatrow .cells{gap:2px}.trend{height:118px}.pair{font-size:10px}}\n.uc-top{padding:12px 18px;border-bottom:1px solid var(--line)}.tabs{display:flex;gap:3px;padding:8px 12px;border-bottom:1px solid var(--line);overflow:auto;flex:none}.tabs button{flex:none}.tabs .active{background:#20312f;color:var(--mint)}.scroll{flex:1;overflow:auto;min-height:0}.content{overflow-wrap:anywhere}.panel,.duo>*{min-width:0}.stats{grid-template-columns:repeat(4,minmax(0,1fr))}.big{font-size:clamp(15px,2.1cqw,22px)}.quota>.meter{margin-top:15px}.quota{display:block}.quota .split{gap:4px}.quota .track{margin-top:7px}.track i{max-width:100%}.row,.split{min-width:0}.graph{gap:0}.graph .bar{z-index:1;background:transparent}.bar:hover,.bar:focus-visible{background:#ffffff0e}.bar i{border:0}.graph .tip{pointer-events:none;position:absolute;z-index:2;bottom:12px;background:#101113;border:1px solid var(--line);padding:10px 12px;border-radius:8px;color:#e5e6e8;max-width:78%}.axis{display:flex;justify-content:space-between}.heatrow{grid-template-columns:148px 1fr 72px}.heatrow .agent{text-align:left}.agent span{min-width:0}.cell{min-width:0}.flex1{flex:1;min-width:0}.listbox{max-height:330px;overflow:auto}.dialog{max-height:94%;overflow:auto}.pop{padding:14px}.dialog .line{min-width:0}.dialog button.line{background:transparent}.error{color:#edaa95}.warn{color:#e5bb82}.muted,small{font-size:12px}.event{padding:6px 0}.event button{overflow-wrap:anywhere}.palette{font-size:11px;letter-spacing:.05em}.scale i{margin:0 2px}.wheel .donut{min-width:0}.slice{height:10px;display:flex;border-radius:6px;overflow:hidden;margin:14px 0}.slice i{height:100%}.clip{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.uc-top .tag{color:var(--mint)}.profile-line{display:flex;align-items:center;gap:8px}.dialog{max-width:100%}button:disabled{opacity:.5;cursor:default} .segment-number{font-variant-numeric:tabular-nums}.wheel .line{gap:6px}.quota .fine{font-size:10px}.seg{flex-wrap:wrap}.quota small{font-size:12px}.track{min-width:0}.donut .big{font-size:15px} .tabs{scrollbar-width:thin}.agent{display:flex;align-items:center;gap:7px}.agent>span{overflow-wrap:anywhere}.profile-name{min-width:0}.hint{line-height:1.55} .uc-top>div{min-width:0}.mobile-period{display:flex}.wheel .line span{overflow-wrap:anywhere} .note{font-size:12px;color:var(--dim);margin:12px 0}.dot{flex:none}.uc-top button{flex:none}\n@container(max-width:780px){.stats{grid-template-columns:1fr 1fr}.quota{display:grid;grid-template-columns:1fr 1fr;gap:6px 16px}.quota>.split:first-child{grid-column:1/-1}.quota>.meter{margin-top:4px}.quota .meter small{font-size:11px}.heatrow{grid-template-columns:92px minmax(0,1fr) 49px;gap:5px}.heatrow .agent{font-size:11px}.uc-top{padding:9px 12px}.uc-top .tag{display:none}.tabs button{padding:7px;font-size:12px}.tabs{flex-wrap:wrap}.content{padding:12px}.wheel{grid-template-columns:90px minmax(0,1fr)}.duo.equal{grid-template-columns:1fr}.quota>.meter .split{flex-wrap:wrap}.seg button{padding:6px 7px}.graph .tip{font-size:11px}.dialog{padding:14px}.row.wrap{gap:5px}}\n}";
var marks = [["1.68 1.75 16.65 16.5", "M11.248 18.25q-.825 0-1.568-.314a4.3 4.3 0 0 1-1.32-.874 4 4 0 0 1-1.304.214 4 4 0 0 1-2.046-.544 4.27 4.27 0 0 1-1.518-1.485 4 4 0 0 1-.56-2.095q0-.48.131-1.04A4.4 4.4 0 0 1 2.04 10.71a4.07 4.07 0 0 1 .017-3.4 4.2 4.2 0 0 1 1.056-1.418 3.8 3.8 0 0 1 1.6-.842 3.9 3.9 0 0 1 .76-1.683q.593-.759 1.451-1.188a4.04 4.04 0 0 1 1.832-.429q.825 0 1.567.313.742.314 1.32.875a4 4 0 0 1 1.304-.215q1.106 0 2.046.545a4.14 4.14 0 0 1 1.501 1.485q.578.941.578 2.095 0 .48-.132 1.04.66.61 1.023 1.419.363.792.363 1.666 0 .892-.38 1.717a4.3 4.3 0 0 1-1.072 1.435 3.8 3.8 0 0 1-1.584.825 3.8 3.8 0 0 1-.775 1.683 4.06 4.06 0 0 1-1.436 1.188 4.04 4.04 0 0 1-1.832.429m-4.076-2.062q.825 0 1.435-.347l3.103-1.782a.36.36 0 0 0 .164-.313v-1.42L7.881 14.62a.67.67 0 0 1-.726 0l-3.118-1.798a.5.5 0 0 1-.017.115v.198q0 .841.396 1.551.413.693 1.139 1.089a3.2 3.2 0 0 0 1.617.412m.165-2.69a.4.4 0 0 0 .181.05q.083 0 .165-.05l1.238-.71-3.977-2.31a.7.7 0 0 1-.363-.643v-3.58q-.825.362-1.32 1.122a2.9 2.9 0 0 0-.495 1.65q0 .809.413 1.55.412.743 1.072 1.123zm3.91 3.663q.875 0 1.585-.396a2.96 2.96 0 0 0 1.534-2.64v-3.564a.32.32 0 0 0-.165-.297l-1.254-.726v4.604a.7.7 0 0 1-.363.643l-3.119 1.799a3 3 0 0 0 1.783.577m.627-6.039V8.878L10.01 7.822 8.129 8.878v2.244l1.881 1.056zM7.057 5.859a.7.7 0 0 1 .363-.644l3.119-1.798a3 3 0 0 0-1.782-.578q-.874 0-1.584.396A2.96 2.96 0 0 0 6.05 4.324a3.07 3.07 0 0 0-.396 1.551v3.547q0 .199.165.314l1.237.726zm8.383 7.887q.825-.364 1.303-1.123.495-.758.495-1.65a3.15 3.15 0 0 0-.412-1.55q-.413-.743-1.073-1.123l-3.086-1.782q-.099-.065-.181-.049a.3.3 0 0 0-.165.05l-1.238.692 3.993 2.327a.6.6 0 0 1 .264.264.64.64 0 0 1 .1.363zm-3.317-8.382a.63.63 0 0 1 .726 0l3.135 1.831v-.297q0-.792-.396-1.501a2.86 2.86 0 0 0-1.105-1.155q-.71-.43-1.65-.43-.825 0-1.436.347L8.294 5.941a.36.36 0 0 0-.165.314v1.418z"], ["0 0 24 24", "M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z"], ["0 0 24 24", "M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81"]];
var pid = ["openai-codex", "anthropic", "antigravity-oauth"];
var providerNames = ["OpenAI", "Anthropic", "Antigravity"];
var colors = ["#76ceaf", "#ed9977", "#96a7fa", "#c19ee9", "#dbbd83", "#80bcd0", "#a3abb6"];
var tabs = ["Overview", "Providers", "Agents", "Models", "Activity", "Settings"];
var periods = ["24h", "7d", "30d", "90d"];
var metrics = ["Tokens", "Est. cost", "Requests"];
var fmt = (x) => x == null ? "\u2014" : Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(x);
var money = (x) => x == null ? "Unpriced" : x > 0 && x < 0.01 ? "<$0.01" : "$" + x.toFixed(2);
var pct = (x) => x == null ? "\u2014" : +x.toFixed(1) + "%";
var show = (x, m) => m === 1 ? money(x) : fmt(x);
var who = (x) => (x || "Unknown").replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
var pn = (x) => providerNames[pid.indexOf(x)] || who(x);
var key = (r) => r.provider || "unknown";
var byModel = (r) => r.model || "Unknown";
var sum = (a, f) => a.reduce((s, r) => s + (f(r) || 0), 0);
var cost = (a) => a.some((r) => r.cost != null) ? sum(a, (r) => r.cost) : null;
var tokens = (a) => sum(a, (r) => r.tokens);
var measure = (a, m) => m === 0 ? tokens(a) : m === 1 ? cost(a) : sum(a, (r) => r.calls);
var portion = (x, t) => t ? 100 * x / t : 0;
function group(rows, f) {
  let g = /* @__PURE__ */ new Map();
  for (let r of rows) {
    let k = f(r);
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(r);
  }
  return [...g].sort((a, b) => tokens(b[1]) - tokens(a[1]));
}
var clock = (t, fields = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) => t ? new Date(t * 1e3).toLocaleString("en-GB", fields) : "\u2014";
var dayID = (t) => clock(t, { year: "numeric", month: "numeric", day: "numeric" });
var hourID = (t) => Math.floor(t / 3600);
function calendar(now, p) {
  let n = [24, 7, 30, 90][p], today = new Date(now * 1e3), times = Array.from({ length: n }, (_, k) => p ? new Date(today.getFullYear(), today.getMonth(), today.getDate() - (n - k - 1), 12) / 1e3 : now - (n - k - 1) * 3600), id = p ? dayID : hourID;
  let index = new Map(times.map((t, i) => [id(t), i])), cache = /* @__PURE__ */ new Map();
  return { n, label: (i) => clock(p ? times[i] : hourID(times[i]) * 3600, p ? { day: "numeric", month: "short" } : { hour: "2-digit", minute: "2-digit" }), bin: (t) => {
    if (!cache.has(t)) cache.set(t, index.get(id(t)));
    return cache.get(t);
  } };
}
function category(r) {
  return r.source === "subagent" ? "Delegated" : r.source === "cron" ? "Scheduled" : r.task ? "Auxiliary" : "Direct";
}
function Brand({ id }) {
  let i = pid.indexOf(id);
  return i < 0 ? /* @__PURE__ */ jsx("i", { className: "dot", style: { "--c": colors[5] } }) : /* @__PURE__ */ jsx("svg", { width: "18", height: "18", viewBox: marks[i][0], fill: colors[i], children: /* @__PURE__ */ jsx("path", { d: marks[i][1] }) });
}
var orb = (p) => /* @__PURE__ */ jsx(AgentOrb, { profile: p, size: 19, connectionId: "local" });
var dot = (c) => /* @__PURE__ */ jsx("i", { className: "dot", style: { "--c": c } });
var track = (x, c) => /* @__PURE__ */ jsx("div", { className: "track", style: { "--w": Math.max(0, x || 0) + "%", "--c": c }, children: /* @__PURE__ */ jsx("i", {}) });
var line = (a, b) => /* @__PURE__ */ jsxs("div", { className: "split line", children: [
  /* @__PURE__ */ jsx("span", { children: a }),
  /* @__PURE__ */ jsx("b", { children: b })
] });
var empty = /* @__PURE__ */ jsx("p", { className: "note", children: "No usage recorded in this period." });
function Seg({ list, value, set }) {
  return /* @__PURE__ */ jsx("div", { className: "seg", children: list.map((l, i) => /* @__PURE__ */ jsx("button", { "aria-pressed": value === i, className: value === i ? "active" : "", onClick: () => set(i), children: l }, l)) });
}
function Panel({ title, children }) {
  return /* @__PURE__ */ jsxs("section", { className: "panel", children: [
    /* @__PURE__ */ jsx("h2", { children: title }),
    children
  ] });
}
function Stats({ rows }) {
  const sessions = new Set(rows.map((r) => JSON.stringify([r.profile, r.sid]))).size;
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx("div", { className: "stats", children: [["Tokens", fmt(tokens(rows))], ["Est. cost", money(cost(rows))], ["Requests", fmt(measure(rows, 2))], ["Sessions", sessions]].map(([k, v]) => /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("small", { children: k }),
      /* @__PURE__ */ jsx("div", { className: "big", children: v })
    ] }, k)) }),
    rows.some((r) => r.cost == null) && /* @__PURE__ */ jsxs("small", { className: "warn", children: [
      "Partial pricing \xB7 ",
      fmt(tokens(rows.filter((r) => r.cost == null))),
      " tokens without a rate."
    ] })
  ] });
}
function Trend({ rows, cal, single = false }) {
  const [m, M] = state(0), [mode, V] = state(0), [hidden, H] = state([]), [hover, T] = state(null);
  let g = single ? [["All models", rows]] : group(rows, key);
  if (g.length > 6) g = [...g.slice(0, 5), ["Other", g.slice(5).flatMap((a) => a[1])]];
  let n = cal.n, all = g.map(([id, rs], i) => {
    let bins = Array.from({ length: n }, () => []);
    rs.forEach((r) => bins[cal.bin(r.ts)]?.push(r));
    return { id, c: single ? "#9cd7c2" : colors[pid.includes(id) ? pid.indexOf(id) : 3 + g.slice(0, i).filter(([k]) => !pid.includes(k)).length % 4], vals: bins.map((a) => a.length ? measure(a, m) : 0) };
  }), sets = all.filter((s) => !hidden.includes(s.id)), visible = sets.length ? sets : all, indices = Array.from({ length: n }, (_, k) => k), max = Math.max(0, ...indices.map((k) => mode ? sum(visible, (s) => s.vals[k]) : Math.max(0, ...visible.map((s) => s.vals[k] || 0)))), x = (k) => 1e3 * (k + 0.5) / n, y = (v) => 152 - 144 * Math.max(0, v) / (max || 1), base = indices.map(() => 0), ticks = n === 7 ? indices : [...new Set([0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(t * (n - 1))))];
  return /* @__PURE__ */ jsxs("section", { className: "panel", children: [
    /* @__PURE__ */ jsxs("div", { className: "split wrap", children: [
      /* @__PURE__ */ jsx("h2", { children: single ? "Consumption over time" : "Hermes consumption" }),
      /* @__PURE__ */ jsx(Seg, { list: metrics, value: m, set: M })
    ] }),
    !single && /* @__PURE__ */ jsx(Stats, { rows }),
    /* @__PURE__ */ jsxs("div", { className: "split wrap gridhead", children: [
      /* @__PURE__ */ jsx("div", { className: "row wrap", children: single ? /* @__PURE__ */ jsxs("small", { children: [
        "Peak ",
        show(max, m),
        " \xB7 ",
        cal.n === 24 ? "Hourly" : "Daily",
        " mean ",
        show(measure(rows, m) == null ? null : measure(rows, m) / n, m)
      ] }) : all.map((s) => /* @__PURE__ */ jsxs("button", { className: "chartKey " + (!visible.includes(s) ? "off" : ""), onClick: () => H(!sets.length ? [] : hidden.includes(s.id) ? hidden.filter((h) => h !== s.id) : sets.length > 1 ? [...hidden, s.id] : []), children: [
        dot(s.c),
        pn(s.id)
      ] }, s.id)) }),
      !single && /* @__PURE__ */ jsx(Seg, { list: ["Line", "Area", "Bars"], value: mode, set: V })
    ] }),
    !rows.length ? empty : m === 1 && cost(rows) == null ? /* @__PURE__ */ jsx("p", { children: "No matching prices." }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("div", { className: "graph space plot", onMouseLeave: () => T(null), children: [
        /* @__PURE__ */ jsx("svg", { viewBox: "0 0 1000 160", preserveAspectRatio: "none", children: visible.map((s) => {
          let high = s.vals.map((v, k) => Math.max(0, v || 0) + base[k]), pts = high.map((v, k) => x(k) + "," + y(v)), bottom = base.map((v, k) => x(k) + "," + y(v)).reverse();
          if (mode) base = high;
          if (mode === 2) return null;
          return /* @__PURE__ */ jsxs("g", { children: [
            mode === 1 && /* @__PURE__ */ jsx("polygon", { points: pts.concat(bottom).join(" "), fill: s.c, opacity: ".45" }),
            /* @__PURE__ */ jsx("path", { d: "M" + pts.join(" L"), stroke: s.c, fill: "none" }),
            n === 7 && high.map((v, k) => /* @__PURE__ */ jsx("circle", { cx: x(k), cy: y(v), r: "3.5", fill: s.c }, k))
          ] }, s.id);
        }) }),
        indices.map((k) => /* @__PURE__ */ jsx("button", { "aria-label": cal.label(k), className: "bar", onPointerEnter: () => T(k), onClick: () => T(k), onFocus: () => T(k), onBlur: () => T(null), children: mode === 2 && visible.map((s) => /* @__PURE__ */ jsx("i", { style: { "--c": s.c, height: Math.max(0, portion(s.vals[k], max)) + "%" } }, s.id)) }, k)),
        hover != null && hover < n && /* @__PURE__ */ jsxs("div", { className: "tip", style: hover < n / 2 ? { right: 0 } : { left: 0 }, children: [
          cal.label(hover),
          visible.map((s) => /* @__PURE__ */ jsxs("div", { children: [
            dot(s.c),
            single ? "Total" : pn(s.id),
            " \xB7 ",
            show(s.vals[hover], m)
          ] }, s.id))
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "axis", style: { position: "relative", height: 18 }, children: ticks.map((k) => /* @__PURE__ */ jsx("span", { style: { position: "absolute", left: 100 * (k + 0.5) / n + "%", whiteSpace: "nowrap", fontSize: n === 7 ? "clamp(9px,1.9cqw,11px)" : "11px", transform: `translateX(-${n > 7 && k === 0 ? 0 : n > 7 && k === n - 1 ? 100 : 50}%)` }, children: cal.label(k) }, k)) })
    ] }),
    /* @__PURE__ */ jsxs("small", { className: "space", children: [
      !single && "Peak " + show(max, m) + " \xB7 ",
      "Imported totals use first seen; new changes use sync time. Estimates exclude missing rates."
    ] })
  ] });
}
function Ring({ rows, title, by = byModel, open }) {
  let groups = group(rows, by);
  if (groups.length > 6) groups = [...groups.slice(0, 5), ["Other", groups.slice(5).flatMap((z) => z[1])]];
  let total = tokens(rows), stop = 0;
  const used = /* @__PURE__ */ new Set(), items = groups.map(([name, rs], i) => {
    let pct2 = portion(tokens(rs), total), start = stop;
    stop += pct2;
    let j = pid.indexOf(rs[0].provider), c = by === byModel && j >= 0 && !used.has(colors[j]) ? colors[j] : [...colors.slice(3), ...colors].find((c2) => !used.has(c2));
    used.add(c);
    return { name, pct: pct2, rs, c, start, stop };
  });
  return /* @__PURE__ */ jsx(Panel, { title, children: total > 0 ? /* @__PURE__ */ jsxs("div", { className: "wheel", children: [
    /* @__PURE__ */ jsx("div", { className: "donut", style: { background: "conic-gradient(" + items.map((o) => `${o.c} ${o.start}% ${o.stop}%`).join(",") + ")" }, children: /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("b", { className: "big", children: fmt(total) }),
      /* @__PURE__ */ jsx("small", { children: "tokens" })
    ] }) }),
    /* @__PURE__ */ jsx("div", { children: items.map((o) => /* @__PURE__ */ jsxs("button", { className: "line split", onClick: () => open(o.name, o.rs), children: [
      /* @__PURE__ */ jsxs("span", { children: [
        dot(o.c),
        o.name
      ] }),
      /* @__PURE__ */ jsx("code", { children: pct(o.pct) })
    ] }, o.name)) })
  ] }) : empty });
}
function Settings({ ctx }) {
  const [testMessage, display] = state(""), [testing, testingNow] = state(false), owner = [useValue(host.state.connectionId), useValue(host.state.gatewayProfile)];
  const health = useQuery({ queryKey: ["usage-center", "alert-health", ...owner], queryFn: () => ctx.rest("/alert-health"), retry: false, refetchInterval: 6e4 });
  async function testPush() {
    testingNow(true);
    display("Sending\u2026");
    try {
      let reply = await ctx.rest("/test-push", { method: "POST", body: { action: "test" }, timeoutMs: 35e3 });
      display({ sent: "Test sent via Hermes Mobile.", accepted: "Accepted by relay. Check your phone.", unpaired: "Pair Hermes Mobile first.", cooldown: "Wait one minute before another test.", muted: "Muted by Hermes Mobile.", filtered: "Filtered by Hermes Mobile.", skipped: "Skipped by Hermes Mobile." }[reply.status] || "Could not confirm delivery. Check Hermes Mobile.");
    } catch {
      display("Test unavailable. Check the local plugin connection.");
    } finally {
      testingNow(false);
    }
  }
  const [prefs, P] = state(null), [message, S] = state(""), [busy, B] = state(false), q = useQuery({ queryKey: ["usage-center", "settings", ...owner], queryFn: () => ctx.rest("/settings"), retry: false, staleTime: 6e4 });
  const d = prefs || q.data;
  if (!d) return /* @__PURE__ */ jsx("p", { children: q.isError ? "Could not load local preferences." : "Loading preferences\u2026" });
  const labels = ["All notifications", ...providerNames, "Low quota", "Critical quota", "Exhausted", "Quota restored", "Upcoming reset opportunity", "Predicted exhaustion", "Abnormal agent consumption", "Quiet hours"], update = (part) => {
    P({ ...d, ...part });
    S("Unsaved changes");
  }, number = (k) => /* @__PURE__ */ jsx("input", { type: "number", "aria-label": k, value: d[k], onChange: (e) => update({ [k]: Number(e.target.value) }) }), sense = (k) => /* @__PURE__ */ jsx("select", { "aria-label": k, value: d[k], onChange: (e) => update({ [k]: +e.target.value }), children: ["Low", "Balanced", "High"].map((v, i) => /* @__PURE__ */ jsx("option", { value: i, children: v }, v)) });
  function sw(i, more) {
    return /* @__PURE__ */ jsxs("div", { className: "split line", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        labels[i],
        more && /* @__PURE__ */ jsx("div", { className: "row wrap space muted", children: more })
      ] }),
      /* @__PURE__ */ jsx("button", { role: "switch", "aria-label": labels[i], "aria-checked": d.on[i], className: "switch", onClick: () => update({ on: d.on.map((v, j) => i === j ? !v : v) }) })
    ] }, i);
  }
  async function save() {
    B(true);
    try {
      let saved = await ctx.rest("/settings", { method: "POST", body: d });
      let result = await q.refetch();
      if (result.isError || JSON.stringify(result.data) !== JSON.stringify(saved)) throw Error();
      P(null);
      S("Saved locally");
    } catch {
      S("Not saved. Check times and thresholds: critical must be below warning.");
    } finally {
      B(false);
    }
  }
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs(Panel, { title: "Hermes Mobile", children: [
      /* @__PURE__ */ jsxs("div", { className: "split wrap", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          !q.data?.on[0] ? "Automatic alerts off" : health.data?.ready ? "Quota monitor active" : health.isFetching && !health.data ? "Checking monitor\u2026" : health.data?.background === false ? "Alerts are off. Run: hermes usage-center background on" : health.data?.paired === false ? "Pair Hermes Mobile to get alerts on your phone" : "Monitor status unavailable",
          /* @__PURE__ */ jsx("small", { children: "Checks every 5 minutes \xB7 Test ignores quiet hours and switches" })
        ] }),
        /* @__PURE__ */ jsx("button", { disabled: testing || !health.data, className: "pill", onClick: testPush, children: "Send test notification" })
      ] }),
      /* @__PURE__ */ jsx("span", { role: "status", children: testMessage })
    ] }),
    /* @__PURE__ */ jsxs(Panel, { title: "Notifications", children: [
      sw(0),
      sw(11, /* @__PURE__ */ jsxs(Fragment, { children: [
        ["start", "end"].map((k) => /* @__PURE__ */ jsx("input", { type: "time", "aria-label": k, value: d[k], onChange: (e) => update({ [k]: e.target.value }) }, k)),
        "Local time"
      ] }))
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "duo equal", children: [
      /* @__PURE__ */ jsxs(Panel, { title: "Limits", children: [
        sw(4, /* @__PURE__ */ jsxs(Fragment, { children: [
          number("warn"),
          "% remaining"
        ] })),
        sw(5, /* @__PURE__ */ jsxs(Fragment, { children: [
          number("crit"),
          "% remaining"
        ] })),
        sw(6, "0% remaining"),
        sw(7, "Only after dropping below " + d.warn + "%"),
        sw(8, /* @__PURE__ */ jsxs(Fragment, { children: [
          number("minutes"),
          " min before reset \xB7 at least ",
          number("left"),
          "% left"
        ] }))
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx(Panel, { title: "Providers", children: [1, 2, 3].map((i) => sw(i)) }),
        /* @__PURE__ */ jsxs(Panel, { title: "Forecasts", children: [
          /* @__PURE__ */ jsx("small", { children: "High alerts earlier, Low only for clear cases. Unusual usage stays quiet for each agent until it has about a week of its own history." }),
          sw(9, sense("pace")),
          sw(10, sense("sensitivity"))
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "row wrap space", children: [
      /* @__PURE__ */ jsx("button", { className: "primary", disabled: busy || !prefs, onClick: save, children: "Save preferences" }),
      /* @__PURE__ */ jsx("button", { className: "pill", onClick: () => update({ on: labels.map(() => true), warn: 25, crit: 10, start: "23:00", end: "07:00", minutes: 60, left: 50, pace: 1, sensitivity: 1 }), children: "Restore defaults" }),
      /* @__PURE__ */ jsx("span", { role: "status", children: message })
    ] }),
    /* @__PURE__ */ jsxs(Panel, { title: "Local storage", children: [
      /* @__PURE__ */ jsx("code", { children: "~/.hermes/usage-center/" }),
      /* @__PURE__ */ jsx("p", { children: "data/usage.sqlite3 \xB7 config/settings.json" }),
      /* @__PURE__ */ jsx("small", { children: "No prompts or conversation text. History is retained until removed." })
    ] })
  ] });
}
var scale = ["#283038", "#30484e", "#356462", "#44867b", "#62ab94", "#91d1ac", "#d7f4c1"];
function Heat({ profiles, rows, cal, agent, inspect }) {
  let bins = { 24: 6, 7: 7, 30: 10, 90: 10 }[cal.n], stride = cal.n / bins, arr = profiles.map((p) => {
    let cells = Array.from({ length: bins }, () => []), rs = rows.filter((r) => r.profile === p.name);
    rs.forEach((r) => cells[Math.floor(cal.bin(r.ts) / stride)].push(r));
    return { ...p, cells, t: tokens(rs) };
  }).sort((a, b) => b.t - a.t), peak = Math.max(1, ...arr.flatMap((g) => g.cells.map(tokens)));
  return /* @__PURE__ */ jsxs(Panel, { title: "Token heatmap", children: [
    /* @__PURE__ */ jsxs("div", { className: "split wrap space", children: [
      /* @__PURE__ */ jsxs("small", { children: [
        "Most tokens first \xB7 ",
        stride === 1 ? "Daily" : stride + (cal.n === 24 ? " hours" : " days") + " per cell"
      ] }),
      /* @__PURE__ */ jsxs("small", { className: "scale", children: [
        "Less ",
        scale.map((c) => /* @__PURE__ */ jsx("i", { className: "dot", style: { "--c": c } }, c)),
        " More"
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "heatrow", children: [
      /* @__PURE__ */ jsx("small", { children: "Agent" }),
      /* @__PURE__ */ jsxs("div", { className: "axis", children: [
        /* @__PURE__ */ jsx("span", { children: cal.label(0) }),
        /* @__PURE__ */ jsx("span", { children: cal.label(cal.n - 1) })
      ] }),
      /* @__PURE__ */ jsx("small", { children: "Tokens" })
    ] }),
    arr.map((p) => /* @__PURE__ */ jsxs("div", { className: "heatrow", children: [
      /* @__PURE__ */ jsxs("button", { className: "agent", onClick: () => agent(p.name), children: [
        orb(p.name),
        /* @__PURE__ */ jsxs("span", { children: [
          who(p.name),
          !p.active && /* @__PURE__ */ jsx("small", { children: "Archived" })
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "cells", children: p.cells.map((rs, k) => {
        let t = tokens(rs), name = who(p.name) + " \xB7 " + cal.label(k * stride) + (stride === 1 ? "" : " \u2013 " + cal.label((k + 1) * stride - 1));
        return /* @__PURE__ */ jsx("button", { className: "cell", title: name + " \xB7 " + fmt(t), "aria-label": name + " \xB7 " + fmt(t), style: { "--fill": t > 0 ? scale[Math.min(6, Math.floor(Math.sqrt(t / peak) * 7))] : "#22262a" }, onClick: () => inspect(name, rs) }, k);
      }) }),
      /* @__PURE__ */ jsx("button", { className: "num", onClick: () => agent(p.name), children: fmt(p.t) })
    ] }, p.name)),
    /* @__PURE__ */ jsx("small", { className: "space", children: "Choose a name for the profile or a cell for the time range. Backfilled totals use first seen." })
  ] });
}
function Efficiency({ rows }) {
  let u = (f) => sum(rows, (r) => r[f]), input = u("fresh") + u("reads") + u("writes"), out = u("output"), n = new Set(rows.map((r) => r.sid)).size;
  return /* @__PURE__ */ jsx(Panel, { title: "Efficiency", children: !rows.length ? empty : /* @__PURE__ */ jsxs(Fragment, { children: [
    line("Cache hit rate", input ? pct(portion(u("reads"), input)) : "\u2014"),
    track(portion(u("reads"), input), colors[0]),
    line("Tokens per session", fmt(tokens(rows) / n)),
    line("Est. per session", rows.some((r) => r.cost == null) ? "Partial pricing" : money(cost(rows) / n)),
    line("Input : output", out ? (input / out).toFixed(1) + " : 1" : "\u2014"),
    line("Tokens per call", u("calls") ? fmt(tokens(rows) / u("calls")) : "\u2014"),
    /* @__PURE__ */ jsx("small", { children: "Sessions, not completed tasks. Input includes cache reads and writes." })
  ] }) });
}
function Center({ ctx, data, q }) {
  const [page, G] = state(0), [period, P] = state(1), [agentName, A] = state(""), [provider, V] = state(pid[0]), [modal, M] = state(null), [filter, F] = state(""), [kind, K] = state(""), [count, N] = state(30), [note, Z] = state(""), [archived, AR] = state(false), scroll = useRef(null);
  const cal = calendar(data.now, period), rows = data.rows.filter((r) => cal.bin(r.ts) != null), providers = [.../* @__PURE__ */ new Set([...pid, ...data.rows.map(key)])], sub = rows.filter((r) => key(r) === provider), ar = rows.filter((r) => r.profile === agentName), profiles = data.profiles.filter((p) => archived || p.active), focus = page === 2 && agentName;
  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
  }, [page, agentName, provider]);
  useEffect(() => {
    let f = (e) => {
      if (e.key === "Escape") M(null);
    };
    document.addEventListener("keydown", f);
    return () => document.removeEventListener("keydown", f);
  }, []);
  const go = (j, a = "") => {
    A(a);
    F("");
    K("");
    G(j);
    M(null);
    Z("");
    N(30);
  }, agent = (a) => go(2, a), prov = (p) => {
    V(p);
    go(1);
  }, inspect = (name, rs) => M({ name, rs }), action = (r, menu = false) => M({ name: who(r.profile) + " \xB7 " + category(r), rs: [r], r, menu });
  function rank(rs, title, max = Infinity) {
    let total = tokens(rs);
    return /* @__PURE__ */ jsxs(Panel, { title, children: [
      !rs.length ? empty : group(rs, (r) => r.profile).slice(0, max).map(([a, items]) => /* @__PURE__ */ jsxs("button", { className: "line", onClick: () => agent(a), children: [
        /* @__PURE__ */ jsxs("div", { className: "split", children: [
          /* @__PURE__ */ jsxs("span", { className: "agent", children: [
            orb(a),
            who(a)
          ] }),
          /* @__PURE__ */ jsxs("code", { children: [
            fmt(tokens(items)),
            " \xB7 ",
            pct(portion(tokens(items), total)),
            " \u203A"
          ] })
        ] }),
        track(portion(tokens(items), total), colors[pid.indexOf(provider)] || colors[0])
      ] }, a)),
      max < Infinity && /* @__PURE__ */ jsx("button", { className: "pill space", onClick: () => go(2), children: "All agents \u2192" })
    ] });
  }
  const ahead = (w) => !fresh2(w) || !w.forecast ? null : w.forecast === "reached" ? ["Limit reached", "warn"] : w.forecast === "runs_out" && w.exhausts > data.now ? ["At this pace: runs out " + clock(w.exhausts, w.minutes === 300 ? { hour: "2-digit", minute: "2-digit" } : { weekday: "short", hour: "2-digit", minute: "2-digit" }), "warn"] : w.forecast === "lasts" ? ["At this pace: lasts until reset", "muted"] : w.forecast === "learning" ? ["Forecast needs more readings", "muted"] : null;
  const outlook = (s, w) => {
    let a = ahead(s), b = ahead(w);
    if (!a && !b) return null;
    let hot = [[a, "Session"], [b, "Weekly"]].filter(([x]) => x?.[1] === "warn");
    return hot.length ? /* @__PURE__ */ jsx("small", { className: "warn", children: hot.map(([x, n]) => n + ": " + x[0].replace("At this pace: ", "")).join(" \xB7 ") }) : /* @__PURE__ */ jsx("small", { className: "muted", children: [a, b].some((x) => x?.[0].startsWith("Forecast")) ? "Forecast needs more readings" : "Lasts until reset at this pace" });
  };
  const windows = (p) => data.quota.filter((w) => w.provider === p && w.bucket === "account"), fresh2 = (w) => w && !w.stale && (!w.resets || w.resets > data.now), remaining = (w) => fresh2(w) ? pct(w.remaining) : "\u2014";
  function card(p, i) {
    let [s, w] = [300, 10080].map((m) => windows(p).find((x) => x.minutes === m)), time = fresh2(s) && s.resets ? Math.ceil((s.resets - data.now) / 60) : null;
    return /* @__PURE__ */ jsxs("button", { className: "quota", style: { "--c": colors[i] }, onClick: () => prov(p), children: [
      /* @__PURE__ */ jsxs("div", { className: "split", children: [
        /* @__PURE__ */ jsxs("b", { className: "row", children: [
          /* @__PURE__ */ jsx(Brand, { id: p }),
          pn(p)
        ] }),
        /* @__PURE__ */ jsx("small", { className: fresh2(s) && s.remaining <= 25 ? "warn" : "", children: time ? "\u21BB " + Math.floor(time / 60) + "h " + time % 60 + "m" : s ? "Check freshness" : "Unavailable" })
      ] }),
      [s, w].map((r, j) => /* @__PURE__ */ jsxs("div", { className: "meter", title: r ? "Observed " + clock(r.observed) + " \xB7 Reset " + clock(r.resets) : "Unavailable", children: [
        /* @__PURE__ */ jsxs("div", { className: "split", children: [
          /* @__PURE__ */ jsxs("small", { children: [
            j ? "Weekly" : "Session",
            " remaining"
          ] }),
          /* @__PURE__ */ jsx("code", { style: { color: colors[i] }, children: remaining(r) })
        ] }),
        track(fresh2(r) ? r.remaining : 0, colors[i])
      ] }, j)),
      /* @__PURE__ */ jsx("div", { className: "outlook", style: { gridColumn: "1/-1", marginTop: 8 }, children: outlook(s, w) })
    ] }, p);
  }
  function limits() {
    let ws = data.quota.filter((w) => w.provider === provider);
    return /* @__PURE__ */ jsxs(Panel, { title: pn(provider) + " \xB7 Account limits", children: [
      !ws.length ? /* @__PURE__ */ jsx("small", { children: "No quota reading available." }) : ws.map((w) => {
        let history = data.history.filter((h) => h.provider === provider && h.window === w.window && h.bucket === w.bucket);
        return /* @__PURE__ */ jsxs("div", { className: "line", children: [
          /* @__PURE__ */ jsxs("div", { className: "split wrap", children: [
            /* @__PURE__ */ jsxs("b", { children: [
              w.bucket !== "account" ? w.bucket + " \xB7 " : "",
              w.minutes === 300 ? "Session" : w.minutes === 10080 ? "Weekly" : w.window,
              " remaining \xB7 ",
              remaining(w)
            ] }),
            /* @__PURE__ */ jsxs("small", { children: [
              "Reset ",
              clock(w.resets)
            ] })
          ] }),
          track(fresh2(w) ? w.remaining : 0, colors[pid.indexOf(provider)]),
          w.bucket === "account" && ahead(w) && /* @__PURE__ */ jsx("div", { className: "outlook", style: { marginTop: 8 }, children: /* @__PURE__ */ jsx("small", { className: ahead(w)[1], children: ahead(w)[0] }) }),
          /* @__PURE__ */ jsxs("small", { style: { marginTop: 8 }, children: [
            fresh2(w) ? "Observed" : "Stale \xB7 last read",
            " ",
            clock(w.observed),
            " \xB7 ",
            history.length,
            " readings in 7 days"
          ] })
        ] }, w.bucket + w.window);
      }),
      /* @__PURE__ */ jsx("small", { children: "Account-wide. Stale readings are not treated as zero." })
    ] });
  }
  function activity(list, limit) {
    return /* @__PURE__ */ jsxs(Panel, { title: limit ? "Recent activity" : "Usage records", children: [
      !list.length ? empty : list.slice(0, limit || count).map((r, i) => /* @__PURE__ */ jsxs("div", { className: "row line event", onContextMenu: (e) => {
        e.preventDefault();
        action(r, true);
      }, children: [
        /* @__PURE__ */ jsxs("button", { className: "split flex1", onClick: () => action(r), children: [
          /* @__PURE__ */ jsxs("span", { className: "row", children: [
            /* @__PURE__ */ jsx(Brand, { id: key(r) }),
            /* @__PURE__ */ jsxs("span", { children: [
              who(r.profile),
              " \xB7 ",
              r.task || category(r),
              /* @__PURE__ */ jsxs("small", { children: [
                clock(r.ts),
                " \xB7 ",
                byModel(r),
                " \xB7 ",
                r.kind === "baseline" ? "Imported" : "Change"
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsx("code", { children: fmt(r.tokens) })
        ] }),
        /* @__PURE__ */ jsx("button", { "aria-label": "Activity actions", onClick: () => action(r, true), children: "\u2022\u2022\u2022" })
      ] }, i)),
      limit ? /* @__PURE__ */ jsx("button", { className: "pill space", onClick: () => {
        go(4);
        F(agentName);
      }, children: "View activity \u2192" }) : list.length > count ? /* @__PURE__ */ jsx("button", { className: "pill", onClick: () => N(count + 30), children: "Show more" }) : null
    ] });
  }
  function overlay() {
    let { name, rs, r, menu } = modal;
    async function open(intent) {
      try {
        await host.openSession(r.sid, { profile: r.profile, intent });
        M(null);
      } catch {
        Z("Conversation unavailable. It may be archived or deleted.");
      }
    }
    return /* @__PURE__ */ jsx("div", { className: "pop", onClick: (e) => {
      if (e.target === e.currentTarget) M(null);
    }, children: /* @__PURE__ */ jsxs("section", { className: "dialog", role: "dialog", "aria-label": name, children: [
      /* @__PURE__ */ jsxs("div", { className: "split", children: [
        /* @__PURE__ */ jsx("h2", { children: name }),
        /* @__PURE__ */ jsx("button", { "aria-label": "Close", onClick: () => M(null), children: "\xD7" })
      ] }),
      !menu && /* @__PURE__ */ jsxs(Fragment, { children: [
        r && /* @__PURE__ */ jsxs("p", { children: [
          clock(r.ts),
          " \xB7 ",
          pn(key(r)),
          " \xB7 ",
          byModel(r),
          /* @__PURE__ */ jsxs("small", { children: [
            r.task || r.source,
            " \xB7 ",
            r.kind === "baseline" ? "Aggregate at first observation" : "Change since preceding sync",
            " \xB7 ",
            r.basis
          ] })
        ] }),
        /* @__PURE__ */ jsx(Stats, { rows: rs }),
        [["Fresh input", "fresh"], ["Cache read", "reads"], ["Cache written", "writes"], ["Output", "output"], ["Reasoning \xB7 included in output", "reasoning"]].map(([k, f]) => /* @__PURE__ */ jsx("div", { children: line(k, fmt(sum(rs, (v) => v[f]))) }, f))
      ] }),
      r ? /* @__PURE__ */ jsxs("div", { className: "row wrap space", children: [
        /* @__PURE__ */ jsx("button", { onClick: () => open("in-place"), children: "Go to conversation" }),
        /* @__PURE__ */ jsx("button", { onClick: () => open("tab"), children: "Open in new tab" }),
        /* @__PURE__ */ jsx("button", { onClick: () => agent(r.profile), children: "Agent profile" }),
        /* @__PURE__ */ jsx("button", { onClick: () => inspect(byModel(r), rows.filter((x) => byModel(x) === byModel(r))), children: "Model analytics" }),
        menu && /* @__PURE__ */ jsx("button", { onClick: () => action(r), children: "Consumption details" }),
        /* @__PURE__ */ jsx("button", { onClick: async () => {
          try {
            await navigator.clipboard.writeText(r.sid);
            Z("Session ID copied");
          } catch {
            Z("Session ID: " + r.sid);
          }
        }, children: "Copy session ID" })
      ] }) : rs.length > 0 && /* @__PURE__ */ jsx("button", { onClick: () => {
        go(4);
        F(rs[0].profile === rs.at(-1).profile && rs.every((v) => v.profile === rs[0].profile) ? rs[0].profile : "");
      }, children: "View activity" }),
      note && /* @__PURE__ */ jsx("p", { role: "status", children: note })
    ] }) });
  }
  const modelGroups = group(rows, byModel), rec = pid.map((p) => [p, windows(p).find((w) => w.minutes === 300), windows(p).find((w) => w.minutes === 10080)]).find(([p, s, w]) => fresh2(s) && fresh2(w) && w.pick);
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs("div", { className: "uc-top split wrap", children: [
      /* @__PURE__ */ jsx("b", { children: "Usage Center" }),
      /* @__PURE__ */ jsxs("div", { className: "row", children: [
        /* @__PURE__ */ jsxs("small", { children: [
          data.cached ? "Saved data \xB7 " : "",
          clock(data.updated)
        ] }),
        /* @__PURE__ */ jsx("button", { className: "pill", disabled: q.isFetching, onClick: () => q.refetch(), children: q.isFetching ? "Syncing\u2026" : "Refresh" })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "tabs", children: tabs.map((t, i) => /* @__PURE__ */ jsx("button", { className: page === i ? "active" : "", onClick: () => go(i), children: t }, t)) }),
    /* @__PURE__ */ jsx("div", { className: "scroll", ref: scroll, children: /* @__PURE__ */ jsxs("div", { className: "content", children: [
      (data.cached || q.isError) && /* @__PURE__ */ jsx("p", { className: "warn", children: "Refresh failed. Showing the last saved import." }),
      focus && /* @__PURE__ */ jsx("button", { onClick: () => go(2), children: "\u2039 All agents" }),
      /* @__PURE__ */ jsxs("div", { className: "split wrap", children: [
        /* @__PURE__ */ jsx("h1", { className: "profile-line", children: focus ? /* @__PURE__ */ jsxs(Fragment, { children: [
          orb(agentName),
          who(agentName)
        ] }) : tabs[page] }),
        page !== 5 && /* @__PURE__ */ jsx(Seg, { list: periods, value: period, set: P })
      ] }),
      page === 0 && /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "cards", children: pid.map(card) }),
        rec && /* @__PURE__ */ jsx("button", { className: "hint", onClick: () => prov(rec[0]), children: /* @__PURE__ */ jsxs("span", { children: [
          /* @__PURE__ */ jsxs("b", { children: [
            "Use next: ",
            pn(rec[0])
          ] }),
          " \xB7 ",
          remaining(rec[1]),
          " session and ",
          remaining(rec[2]),
          " weekly left, weekly resets ",
          clock(rec[2].resets, { weekday: "short", hour: "2-digit", minute: "2-digit" }),
          ". Most quota to spare for the time left."
        ] }) }),
        /* @__PURE__ */ jsx(Trend, { rows, cal }),
        /* @__PURE__ */ jsxs("div", { className: "duo", children: [
          rank(rows, "Top agents", 4),
          activity(rows, 4)
        ] })
      ] }),
      page === 1 && /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "row wrap space", children: providers.map((p) => /* @__PURE__ */ jsxs("button", { className: "row " + (provider === p ? "active" : ""), onClick: () => V(p), children: [
          /* @__PURE__ */ jsx(Brand, { id: p }),
          pn(p)
        ] }, p)) }),
        limits(),
        rank(sub, "Agents using " + pn(provider)),
        /* @__PURE__ */ jsx(Trend, { rows: sub, cal }, provider)
      ] }),
      page === 2 && (!focus ? /* @__PURE__ */ jsxs(Fragment, { children: [
        data.profiles.some((p) => !p.active) && /* @__PURE__ */ jsx("button", { className: "pill space", onClick: () => AR(!archived), children: archived ? "Hide archived" : "Include archived" }),
        /* @__PURE__ */ jsx(Heat, { profiles, rows, agent, inspect, cal })
      ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Stats, { rows: ar }),
        /* @__PURE__ */ jsx(Trend, { rows: ar, single: true, cal }),
        /* @__PURE__ */ jsxs("div", { className: "duo equal", children: [
          /* @__PURE__ */ jsx(Ring, { rows: ar, title: "Models used", open: inspect }),
          /* @__PURE__ */ jsx(Ring, { rows: ar, by: category, title: "Where tokens went", open: inspect }),
          /* @__PURE__ */ jsx(Efficiency, { rows: ar }),
          activity(ar, 4)
        ] })
      ] })),
      page === 3 && /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("div", { className: "duo equal", children: [
          /* @__PURE__ */ jsx(Ring, { rows, title: "Model mix", open: inspect }),
          /* @__PURE__ */ jsx(Panel, { title: "Estimated cost by model", children: /* @__PURE__ */ jsx("div", { className: "listbox", children: modelGroups.length === 0 ? empty : modelGroups.map(([name, rs]) => /* @__PURE__ */ jsxs("button", { className: "line", onClick: () => inspect(name, rs), children: [
            /* @__PURE__ */ jsxs("div", { className: "split", children: [
              /* @__PURE__ */ jsx("span", { children: name }),
              /* @__PURE__ */ jsx("code", { children: money(cost(rs)) })
            ] }),
            track(portion(cost(rs), cost(rows)), colors[pid.indexOf(key(rs[0]))] || colors[4]),
            /* @__PURE__ */ jsxs("small", { children: [
              fmt(tokens(rs)),
              " tokens \xB7 ",
              fmt(measure(rs, 2)),
              " requests"
            ] })
          ] }, name)) }) })
        ] }),
        /* @__PURE__ */ jsx(Trend, { rows, cal })
      ] }),
      page === 4 && /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("div", { className: "row wrap space", children: [
          /* @__PURE__ */ jsxs("select", { "aria-label": "Agent", value: filter, onChange: (e) => F(e.target.value), children: [
            /* @__PURE__ */ jsx("option", { value: "", children: "All agents" }),
            data.profiles.map((p) => /* @__PURE__ */ jsx("option", { value: p.name, children: who(p.name) }, p.name))
          ] }),
          /* @__PURE__ */ jsxs("select", { "aria-label": "Activity type", value: kind, onChange: (e) => K(e.target.value), children: [
            /* @__PURE__ */ jsx("option", { value: "", children: "All activity" }),
            ["Direct", "Delegated", "Scheduled", "Auxiliary"].map((k) => /* @__PURE__ */ jsx("option", { children: k }, k))
          ] })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "note", children: "Imported totals are grouped by session, model and task, not individual requests. Right-click for actions." }),
        activity(rows.filter((r) => (!filter || r.profile === filter) && (!kind || category(r) === kind)))
      ] }),
      page === 5 && /* @__PURE__ */ jsx(Settings, { ctx }),
      /* @__PURE__ */ jsx("div", { className: "foot", children: "Hermes only \xB7 Limits cover the whole account \xB7 Local time \xB7 Estimates are not charges" })
    ] }) }),
    modal && overlay()
  ] });
}
function Page({ ctx }) {
  const connection = useValue(host.state.connectionId), profile = useValue(host.state.gatewayProfile), local = connection === "local";
  const q = useQuery({ queryKey: ["usage-center", "v3", connection, profile], enabled: local, queryFn: async () => {
    try {
      return await ctx.rest("/sync", { method: "POST", timeoutMs: 2e4 });
    } catch {
      return { ...await ctx.rest("/report"), cached: true };
    }
  }, retry: false, refetchInterval: 6e4, refetchIntervalInBackground: false, refetchOnWindowFocus: true, staleTime: 15e3 });
  return /* @__PURE__ */ jsxs("div", { className: "uc3", children: [
    /* @__PURE__ */ jsx("style", { children: css }),
    !local ? /* @__PURE__ */ jsx("p", { className: "content", children: "Select your local Hermes connection to open Usage Center." }) : q.data?.rows ? /* @__PURE__ */ jsx(Center, { ctx, data: q.data, q }) : /* @__PURE__ */ jsxs("div", { className: "content", children: [
      /* @__PURE__ */ jsx("h1", { children: "Usage Center" }),
      q.isError ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("p", { children: "Local API unavailable. Select the default local profile. If the plugin was just installed, reopen Hermes Desktop." }),
        /* @__PURE__ */ jsx("button", { className: "pill", onClick: () => q.refetch(), children: "Retry" })
      ] }) : /* @__PURE__ */ jsx("p", { children: "Reading local usage\u2026" })
    ] })
  ] });
}
function registerPage(ctx) {
  const path = "/usage-center";
  ctx.register({ id: "page", area: ROUTES_AREA, data: { path }, render: () => /* @__PURE__ */ jsx(Page, { ctx }) });
  ctx.register({ id: "nav", area: SIDEBAR_NAV_AREA, data: { path, label: "Usage Center", codicon: "graph" } });
}

// src/statusbar.js
import {
  cn,
  host as host2,
  Codicon,
  DropdownMenuItem,
  queryClient,
  STATUSBAR_AREAS,
  useQuery as useQuery2
} from "@hermes/plugin-sdk";
import { useState } from "react";
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var DATA_CONTRACT_VERSION = 5;
var QUERY_KEY = ["usage-center-quota", DATA_CONTRACT_VERSION];
var rest = null;
var PROVIDER_NAMES = { claude: "Anthropic", codex: "OpenAI", antigravity: "Antigravity" };
function providerName(providerId) {
  return PROVIDER_NAMES[providerId] || providerId;
}
var BRANDS = {
  claude: {
    viewBox: "0 0 24 24",
    d: "M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z"
  },
  codex: {
    viewBox: "1.68 1.75 16.65 16.5",
    d: "M11.248 18.25q-.825 0-1.568-.314a4.3 4.3 0 0 1-1.32-.874 4 4 0 0 1-1.304.214 4 4 0 0 1-2.046-.544 4.27 4.27 0 0 1-1.518-1.485 4 4 0 0 1-.56-2.095q0-.48.131-1.04A4.4 4.4 0 0 1 2.04 10.71a4.07 4.07 0 0 1 .017-3.4 4.2 4.2 0 0 1 1.056-1.418 3.8 3.8 0 0 1 1.6-.842 3.9 3.9 0 0 1 .76-1.683q.593-.759 1.451-1.188a4.04 4.04 0 0 1 1.832-.429q.825 0 1.567.313.742.314 1.32.875a4 4 0 0 1 1.304-.215q1.106 0 2.046.545a4.14 4.14 0 0 1 1.501 1.485q.578.941.578 2.095 0 .48-.132 1.04.66.61 1.023 1.419.363.792.363 1.666 0 .892-.38 1.717a4.3 4.3 0 0 1-1.072 1.435 3.8 3.8 0 0 1-1.584.825 3.8 3.8 0 0 1-.775 1.683 4.06 4.06 0 0 1-1.436 1.188 4.04 4.04 0 0 1-1.832.429m-4.076-2.062q.825 0 1.435-.347l3.103-1.782a.36.36 0 0 0 .164-.313v-1.42L7.881 14.62a.67.67 0 0 1-.726 0l-3.118-1.798a.5.5 0 0 1-.017.115v.198q0 .841.396 1.551.413.693 1.139 1.089a3.2 3.2 0 0 0 1.617.412m.165-2.69a.4.4 0 0 0 .181.05q.083 0 .165-.05l1.238-.71-3.977-2.31a.7.7 0 0 1-.363-.643v-3.58q-.825.362-1.32 1.122a2.9 2.9 0 0 0-.495 1.65q0 .809.413 1.55.412.743 1.072 1.123zm3.91 3.663q.875 0 1.585-.396a2.96 2.96 0 0 0 1.534-2.64v-3.564a.32.32 0 0 0-.165-.297l-1.254-.726v4.604a.7.7 0 0 1-.363.643l-3.119 1.799a3 3 0 0 0 1.783.577m.627-6.039V8.878L10.01 7.822 8.129 8.878v2.244l1.881 1.056zM7.057 5.859a.7.7 0 0 1 .363-.644l3.119-1.798a3 3 0 0 0-1.782-.578q-.874 0-1.584.396A2.96 2.96 0 0 0 6.05 4.324a3.07 3.07 0 0 0-.396 1.551v3.547q0 .199.165.314l1.237.726zm8.383 7.887q.825-.364 1.303-1.123.495-.758.495-1.65a3.15 3.15 0 0 0-.412-1.55q-.413-.743-1.073-1.123l-3.086-1.782q-.099-.065-.181-.049a.3.3 0 0 0-.165.05l-1.238.692 3.993 2.327a.6.6 0 0 1 .264.264.64.64 0 0 1 .1.363zm-3.317-8.382a.63.63 0 0 1 .726 0l3.135 1.831v-.297q0-.792-.396-1.501a2.86 2.86 0 0 0-1.105-1.155q-.71-.43-1.65-.43-.825 0-1.436.347L8.294 5.941a.36.36 0 0 0-.165.314v1.418z"
  },
  antigravity: {
    viewBox: "0 0 24 24",
    d: "M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81"
  }
};
function BrandIcon({ providerId }) {
  const brand = BRANDS[providerId];
  return brand ? jsx2("svg", {
    viewBox: brand.viewBox,
    fill: "currentColor",
    "aria-hidden": "true",
    className: "shrink-0",
    style: { width: "13px", height: "13px" },
    children: jsx2("path", { d: brand.d })
  }) : null;
}
var TONES = { good: "#7fba87", warn: "#d3a24d", bad: "#ce6a5c", idle: "#8b9197" };
function toneColor(value) {
  if (!Number.isFinite(value)) return TONES.idle;
  if (value >= 50) return TONES.good;
  if (value >= 20) return TONES.warn;
  return TONES.bad;
}
function bindRest(value) {
  rest = value;
  return () => {
    rest = null;
  };
}
function call(path, options) {
  return rest ? rest(path, options) : Promise.reject(new Error("model usage API unavailable"));
}
function useUsage() {
  return useQuery2({
    queryFn: () => call("/usage"),
    queryKey: QUERY_KEY,
    refetchInterval: 6e4,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    staleTime: 45e3
  });
}
function percent(value) {
  return Number.isFinite(value) ? `${value}%` : "\u2014";
}
var ACCENTS = { codex: "#76ceaf", claude: "#ed9977", antigravity: "#96a7fa" };
var PERIODS = [300, 10080];
var exact = (n) => Number.isFinite(n) ? `${n}%` : "\u2014";
var valid = (w) => Number.isFinite(w?.remaining_percent) && w.remaining_percent >= 0 && w.remaining_percent <= 100 && !(w.resets_at > 0 && w.resets_at <= Date.now() / 1e3);
var fresh = (p) => ["current", "stale"].includes(p?.status) && Number.isFinite(p.observed_at) && Date.now() / 1e3 - p.observed_at <= 900;
function limitNote(p) {
  const hit = fresh(p) ? (p.windows || []).filter((w2) => valid(w2) && w2.remaining_percent === 0 && w2.resets_at > 0) : [];
  if (!hit.length) return null;
  const w = hit.reduce((a, b) => a.resets_at > b.resets_at ? a : b);
  const options = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  if (w.duration_minutes > 1440) options.weekday = "short";
  return `Limit reached \xB7 resets ${new Date(w.resets_at * 1e3).toLocaleString("en-GB", options)}`;
}
function quota(p, minutes) {
  const w = p?.windows?.find((x) => x.duration_minutes === minutes);
  return fresh(p) && valid(w) ? w.remaining_percent : null;
}
function compactLabel(providerId, provider) {
  const name = providerName(providerId), color = ACCENTS[providerId];
  const values = PERIODS.map((m) => quota(provider, m));
  const label = `${name} \xB7 Session ${exact(values[0])} \xB7 Weekly ${exact(values[1])} remaining` + (!fresh(provider) ? " \xB7 Check freshness" : "");
  return jsxs2("span", {
    title: name,
    "aria-label": label,
    "data-uc-dim": provider?.status !== "current",
    style: { opacity: provider?.status === "current" ? 1 : 0.65, display: "inline-flex", alignItems: "center", gap: 6, height: 16, transform: "translateY(2px)", color, whiteSpace: "nowrap" },
    children: [
      jsx2(BrandIcon, { providerId }),
      jsx2("span", { style: { display: "grid", gap: 3, width: 46 }, children: values.map((v, i) => jsx2("span", {
        "data-uc-rail": PERIODS[i],
        "data-pct": v,
        "aria-hidden": true,
        style: {
          display: "block",
          borderRadius: 4,
          width: "100%",
          height: i ? 2 : 4,
          overflow: "hidden",
          background: v == null ? "repeating-linear-gradient(90deg,#616871 0 3px,transparent 3px 6px)" : "var(--ui-stroke-secondary,#363b42)"
        },
        children: jsx2("span", { style: { display: "block", width: `${v ?? 0}%`, height: "100%", background: color, opacity: i ? 0.83 : 1, borderRadius: 4 } })
      }, PERIODS[i])) }),
      jsx2("span", { style: { font: "11px Menlo, monospace", fontVariantNumeric: "tabular-nums", color: "var(--ui-text-secondary,#c9d0d7)" }, children: percent(values[0]) })
    ]
  });
}
function QuickMenu({ providerId }) {
  return jsxs2("div", {
    style: { width: "min(340px, calc(100vw - 28px))", maxHeight: "min(580px, calc(100vh - 60px))", overflowY: "auto", fontSize: 12 },
    children: [
      jsx2(ProviderMenu, { providerId }),
      jsx2(DropdownMenuItem, {
        style: { display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", padding: "10px 13px", borderTop: "1px solid var(--ui-stroke-secondary,#30343a)", color: "var(--ui-text-primary,#e5e6e8)" },
        onSelect: () => host2.navigate("/usage-center"),
        children: jsx2("span", { children: "Open Usage Center" })
      })
    ]
  });
}
function dateTime(epoch) {
  if (!Number.isFinite(epoch) || epoch <= 0) {
    return "Reset unavailable";
  }
  return new Date(epoch * 1e3).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}
function countdown(epoch) {
  if (!Number.isFinite(epoch) || epoch <= 0) return "reset unavailable";
  const seconds = Math.max(0, Math.floor(epoch - Date.now() / 1e3));
  if (!seconds) return "reset now";
  if (seconds < 60) return "<1m";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds % 86400 / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
function age(epoch) {
  if (!Number.isFinite(epoch) || epoch <= 0) {
    return "Never observed";
  }
  const seconds = Math.max(0, Math.floor(Date.now() / 1e3 - epoch));
  if (seconds < 60) return "Observed just now";
  if (seconds < 3600) return `Observed ${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `Observed ${Math.floor(seconds / 3600)}h ago`;
  return `Observed ${Math.floor(seconds / 86400)}d ago`;
}
function errorText(providerId, provider) {
  if (provider?.status === "current") return null;
  const messages = {
    authentication_required: "Claude rejected the saved authentication. Sign in again to refresh usage.",
    observation_stale: "Claude has not supplied a newer structured observation yet.",
    observation_unavailable: "Use Claude Code normally once to populate its provider-native meters.",
    provider_unavailable: "The provider usage surface could not be refreshed.",
    refresh_unavailable: "A refresh is already unavailable.",
    expired: "The previous observation passed its reset time and was discarded.",
    antigravity_sign_in_required: "agy is signed out. Run: hermes auth add antigravity-oauth",
    antigravity_not_installed: "The agy CLI is not installed. Install it from antigravity.google/cli.",
    antigravity_usage_unavailable: "agy could not report usage. Try Refresh."
  };
  return messages[provider?.error_code] || provider?.status || "unavailable";
}
function WindowRow({ window, providerId }) {
  const title = window.duration_minutes === 300 ? "Session remaining" : window.duration_minutes === 10080 ? "Weekly remaining" : window.label;
  if (!valid(window)) window = { ...window, remaining_percent: null };
  const color = ACCENTS[providerId] || toneColor(window.remaining_percent);
  const width = Number.isFinite(window.remaining_percent) ? Math.max(0, Math.min(100, window.remaining_percent)) : 0;
  return jsxs2("div", {
    className: "py-1",
    children: [
      jsxs2("div", {
        className: "flex items-start justify-between gap-4",
        style: { display: "flex", justifyContent: "space-between", gap: 12 },
        children: [
          jsx2("div", { className: "font-medium text-foreground", children: title }),
          jsx2("div", {
            className: "shrink-0 tabular-nums",
            style: { color },
            children: exact(window.remaining_percent)
          })
        ]
      }),
      jsx2("div", {
        className: "text-[0.6875rem] text-(--ui-text-tertiary)",
        children: `${dateTime(window.resets_at)} \xB7 ${countdown(window.resets_at)}`
      }),
      jsx2("div", {
        className: "mt-1.5 h-[3px] w-full overflow-hidden rounded-sm bg-(--ui-stroke-secondary)",
        children: jsx2("div", {
          className: "h-full rounded-sm",
          style: { width: `${width}%`, backgroundColor: color, opacity: 0.75 }
        })
      })
    ]
  });
}
function ProviderDetails({
  providerId,
  provider,
  generatedAt,
  onReauthenticate,
  onRefresh,
  reauthenticating,
  reauthenticationMessage,
  refreshError,
  refreshing
}) {
  const name = providerName(providerId);
  const windows = Array.isArray(provider?.windows) ? provider.windows : [];
  const modelLimits = Array.isArray(provider?.model_limits) ? provider.model_limits : [];
  const issue = limitNote(provider) || (fresh(provider) && provider.error_code === "provider_unavailable" ? "Latest refresh failed \xB7 Showing the last reading" : errorText(providerId, provider)) || (!fresh(provider) ? "Stale \xB7 Last known readings only" : null);
  return jsxs2("div", {
    style: { padding: 13, display: "grid", gap: 10, fontSize: 12 },
    children: [
      jsxs2("div", {
        className: "flex items-center justify-between gap-3",
        style: { display: "flex", alignItems: "center", justifyContent: "space-between" },
        children: [
          jsxs2("div", {
            children: [
              jsxs2("div", {
                className: "font-medium text-foreground inline-flex items-center gap-1.5",
                style: { display: "inline-flex", alignItems: "center", gap: 6 },
                children: [jsx2(BrandIcon, { providerId }), `${name} usage`]
              }),
              jsx2("div", {
                className: "text-[0.6875rem] text-(--ui-text-tertiary)",
                children: `${age(provider?.observed_at || generatedAt)}`
              })
            ]
          }),
          jsxs2(DropdownMenuItem, {
            "aria-label": `Refresh ${name} usage`,
            className: cn(
              "inline-flex items-center gap-1 rounded px-2 py-1 transition-colors",
              "text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground",
              "disabled:cursor-wait disabled:opacity-60"
            ),
            disabled: refreshing,
            onSelect: (event) => {
              event.preventDefault();
              void onRefresh();
            },
            children: [
              jsx2(Codicon, { name: refreshing ? "loading" : "refresh", size: "0.75rem" }),
              refreshing ? "Refreshing" : "Refresh"
            ]
          })
        ]
      }),
      issue ? jsx2("div", {
        className: "rounded border border-(--ui-stroke-secondary) p-2 text-(--ui-text-secondary)",
        children: issue
      }) : null,
      refreshError ? jsx2("div", {
        className: "rounded border border-(--ui-stroke-secondary) p-2 text-(--ui-text-secondary)",
        children: refreshError
      }) : null,
      provider?.authentication?.state === "required" ? jsxs2("div", {
        className: "space-y-2 rounded border border-(--ui-stroke-secondary) p-2",
        children: [
          jsx2("div", {
            className: "text-(--ui-text-secondary)",
            children: `${name} authentication is required.`
          }),
          jsxs2(DropdownMenuItem, {
            "aria-label": `Reauthenticate ${name}`,
            className: cn(
              "inline-flex items-center gap-1 rounded border border-(--ui-stroke-secondary) px-2 py-1",
              "text-foreground hover:bg-(--chrome-action-hover)",
              "disabled:cursor-wait disabled:opacity-60"
            ),
            disabled: reauthenticating,
            onSelect: (event) => {
              event.preventDefault();
              void onReauthenticate();
            },
            children: reauthenticating ? "Opening Terminal\u2026" : `Reauthenticate ${name}`
          }),
          reauthenticationMessage ? jsx2("div", {
            className: "text-[0.6875rem] text-(--ui-text-tertiary)",
            children: reauthenticationMessage
          }) : null
        ]
      }) : null,
      windows.length ? jsx2("div", {
        className: "divide-y divide-(--ui-stroke-secondary)",
        children: [...windows].sort((a, b) => a.duration_minutes - b.duration_minutes).map((window) => jsx2(WindowRow, { window, providerId }, window.id))
      }) : jsx2("div", {
        className: "py-2 text-(--ui-text-tertiary)",
        children: `${name} usage is unavailable.`
      }),
      modelLimits.map(
        (model) => jsxs2("div", {
          className: "border-t border-(--ui-stroke-secondary) pt-2",
          children: [
            jsx2("div", {
              className: "pb-1 font-medium text-(--ui-text-secondary)",
              children: model.label
            }),
            jsx2("div", {
              className: "divide-y divide-(--ui-stroke-secondary)",
              children: model.windows.map((window) => jsx2(WindowRow, { window, providerId }, window.id))
            })
          ]
        }, model.id)
      ),
      provider?.source ? jsx2("div", {
        className: "border-t border-(--ui-stroke-secondary) pt-2 text-[0.625rem] text-(--ui-text-quaternary)",
        children: provider.source
      }) : null
    ]
  });
}
function ProviderLabel({ providerId }) {
  const { data, isLoading, isError } = useUsage();
  const provider = data?.providers?.[providerId];
  return isLoading ? jsxs2("span", { className: "inline-flex items-center gap-1.5", children: [jsx2(BrandIcon, { providerId }), "\u2026"] }) : compactLabel(providerId, isError && provider ? { ...provider, status: "stale" } : provider);
}
function ProviderMenu({ providerId }) {
  const { data, isLoading, isError } = useUsage();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(null);
  const [reauthenticating, setReauthenticating] = useState(false);
  const [reauthenticationMessage, setReauthenticationMessage] = useState(null);
  const provider = data?.providers?.[providerId];
  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshError(null);
    try {
      const next = await call("/refresh", { method: "POST" });
      queryClient.setQueryData(QUERY_KEY, next);
    } catch (error) {
      const msg = String(error?.message || error || "");
      if (msg.includes("404") || msg.includes("Plugin not found")) {
        setRefreshError("Plugin is not enabled in the focused bot profile. Switch to default or enable usage-center for this profile.");
      } else {
        setRefreshError("Refresh failed. Try again.");
      }
    } finally {
      setRefreshing(false);
    }
  };
  const reauthenticate = async () => {
    if (reauthenticating) return;
    setReauthenticating(true);
    setReauthenticationMessage(null);
    try {
      await call(`/authentication/${providerId}`, { method: "POST" });
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      setReauthenticationMessage("Continue in Terminal, then select Refresh.");
    } catch (_error) {
      setReauthenticationMessage("Could not open the provider login. Try again or use the provider CLI.");
    } finally {
      setReauthenticating(false);
    }
  };
  return jsx2(ProviderDetails, {
    generatedAt: data?.generated_at,
    onReauthenticate: reauthenticate,
    onRefresh: refresh,
    provider: isLoading ? null : isError ? { ...provider, status: "stale" } : provider,
    providerId,
    reauthenticating,
    reauthenticationMessage,
    refreshError,
    refreshing
  });
}
function statusItem({ id, providerId, toggleLabel }) {
  return {
    id,
    label: jsx2(ProviderLabel, { providerId }),
    menuAlign: "end",
    menuClassName: "w-auto p-0",
    menuContent: jsx2(QuickMenu, { providerId }),
    title: providerName(providerId),
    toggleLabel,
    variant: "menu"
  };
}
function registerStatusBar(ctx) {
  ctx.onDispose(bindRest(ctx.rest));
  ctx.register({
    id: "claude",
    area: STATUSBAR_AREAS.right,
    order: 129,
    data: statusItem({
      id: "usage-center:claude",
      providerId: "claude",
      toggleLabel: "Claude model usage"
    })
  });
  ctx.register({
    id: "codex",
    area: STATUSBAR_AREAS.right,
    order: 128,
    data: statusItem({
      id: "usage-center:codex",
      providerId: "codex",
      toggleLabel: "Codex model usage"
    })
  });
  ctx.register({
    id: "antigravity",
    area: STATUSBAR_AREAS.right,
    order: 130,
    data: statusItem({
      id: "usage-center:antigravity",
      providerId: "antigravity",
      toggleLabel: "Antigravity (agy) model usage"
    })
  });
}

// src/index.jsx
var index_default = { id: "usage-center", name: "Usage Center", register(ctx) {
  registerStatusBar(ctx);
  registerPage(ctx);
} };
export {
  index_default as default
};
