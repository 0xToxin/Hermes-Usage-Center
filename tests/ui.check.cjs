// Renders the built Desktop plugin and the phone view with invented data. Needs a Hermes checkout and Chrome.
//   UC_PYTHON=<Hermes venv python> node tests/ui.check.cjs [screenshot folder]
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),root=path.resolve(__dirname,'..');
const desktop=process.env.HERMES_DESKTOP||path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop'),req=require('module').createRequire(desktop+'/package.json');
const {chromium}=req('@playwright/test'),es=req('esbuild'),shots=process.argv[2];
const py=code=>cp.execFileSync(process.env.UC_PYTHON||'python3',['-B','-c','from tests import HOME,demo\nfrom usage_center import alerts,engine,paths,store\nfrom usage_center.phone import server\nimport json,time\n'+code],{cwd:root,maxBuffer:2e7}).toString();
const all=JSON.parse(py(`demo.build(HOME);engine.collect(paths.HOME,paths.STORE)
import sqlite3
now=int(time.time())
with sqlite3.connect(paths.STORE) as db:
    for p,w,m,left,resets in db.execute("select provider,window,minutes,remaining,resets from quotas").fetchall():
        for k in range(1,9):
            back=k*(420 if m==300 else 7200);db.execute('insert or ignore into quotas values(?,?,?,?,?,?,?)',(p,'account',w,now-back,m,min(100,left+k*{'openai-codex':8,'anthropic':4,'antigravity-oauth':.2}[p]),resets))
with sqlite3.connect(paths.STORE) as db:
    db.row_factory=sqlite3.Row;alerts.outlook(db,now)
print(json.dumps(dict(report=store.report(),phone=server.report(),settings=store.settings(),usage=json.loads(paths.CACHE.read_text()))))`));
const sdk=`import {DropdownMenu} from 'radix-ui';import {QueryClient} from '@tanstack/react-query';export {useQuery} from '@tanstack/react-query';export const queryClient=new QueryClient(),DropdownMenuItem=DropdownMenu.Item,STATUSBAR_AREAS={right:'right'},cn=(...x)=>x.join(' '),Codicon=()=>null,ROUTES_AREA='routes',SIDEBAR_NAV_AREA='nav',useValue=x=>x,host={state:{connectionId:'local',gatewayProfile:'default'},navigate:p=>window.route=p,openSession:async(s,o)=>window.opened=[s,o]},AgentOrb=({profile})=><i className="orb" style={{'--c':'#84ab9f'}} title={profile}/>;`;
const app=`import {createRoot} from 'react-dom/client';import {QueryClientProvider} from '@tanstack/react-query';import {DropdownMenu as D} from 'radix-ui';import {queryClient} from '@hermes/plugin-sdk';import plugin from './desktop/plugin.js';
const areas={},chips=[];plugin.register({onDispose(){},register:x=>x.area==='right'?chips.push(x):areas[x.area]=x,rest:async(p,o)=>{const r={'/settings':window.all.settings,'/sync':window.all.report,'/report':window.all.report,'/usage':window.all.usage,'/alert-health':{ready:true,paired:true,background:true},'/test-push':{status:'sent'}}[p];if(!r)throw Error('unknown route '+p);return r}});window.nav=areas.nav.data;const Page=areas.routes.render;
createRoot(document.querySelector('#root')).render(<QueryClientProvider client={queryClient}><div style={{height:'calc(100vh - 30px)'}}><Page/></div><footer>{chips.sort((a,b)=>a.order-b.order).map(({id,data:d})=><D.Root key={id}><D.Trigger data-chip={id}>{d.label}</D.Trigger><D.Portal><D.Content style={{background:'#1a1c20'}}>{d.menuContent}</D.Content></D.Portal></D.Root>)}</footer></QueryClientProvider>);`;
(async()=>{const built=await es.build({stdin:{contents:app,resolveDir:root,loader:'jsx'},nodePaths:[desktop+'/node_modules'],write:false,bundle:true,jsx:'automatic',plugins:[{name:'sdk',setup(b){b.onResolve({filter:/^@hermes\/plugin-sdk$/},()=>({path:'sdk',namespace:'local'}));b.onLoad({filter:/.*/,namespace:'local'},()=>({contents:sdk,loader:'jsx',resolveDir:desktop}))}}]});
const browser=await chromium.launch({channel:'chrome'});try{
 for(const zone of ['America/New_York','Asia/Tokyo']){const ctx=await browser.newContext({viewport:{width:1240,height:860},timezoneId:zone}),p=await ctx.newPage(),errors=[];p.setDefaultTimeout(3000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
 await p.setContent('<style>body{margin:0;background:#101113;color:#e5e6e8;font:13px sans-serif}footer{height:30px;display:flex;gap:8px}footer button{color:inherit;background:none;border:0}</style><div id="root"></div>');await p.evaluate(a=>window.all=a,all);await p.addScriptTag({content:built.outputFiles[0].text});
 const click=n=>p.getByRole('button',{name:n,exact:true}).first().click(),shot=async n=>{if(shots&&zone==='America/New_York')await p.screenshot({path:path.join(shots,n+'.png')})};
 await p.locator('.quota').first().waitFor();assert.equal(await p.locator('.quota').count(),3);assert.equal(await p.evaluate(()=>nav.path),'/usage-center');await p.getByText('Use next:',{exact:false}).waitFor();await p.getByText('runs out',{exact:false}).first().waitFor();await shot('overview');
 const today=await p.evaluate(()=>new Date().toLocaleString('en-GB',{day:'numeric',month:'short'}));assert.equal((await p.locator('.axis span').last().innerText()).trim(),today,'last day is today in '+zone);
 for(const d of ['24h','30d','90d','7d']){await click(d);assert.equal(await p.locator('.graph .bar').count(),parseInt(d))}for(const c of ['Area','Bars','Line'])await click(c);
 for(const name of ['Providers','Agents','Models','Activity','Settings','Overview']){await click(name);for(const w of [1240,420]){await p.setViewportSize({width:w,height:860});assert.ok(await p.locator('.content').evaluate(el=>el.scrollWidth-el.clientWidth)<3,name+' overflows at '+w)}await p.setViewportSize({width:1240,height:860});await shot(name.toLowerCase())}
 await click('Settings');await p.getByText('Local time').first().waitFor();await click('Send test notification');await p.getByText('Test sent via Hermes Mobile.').waitFor();
 assert.equal(await p.locator('[data-chip]').count(),3);await p.locator('[data-chip=claude]').click();const menu=await p.getByRole('menu').innerText();assert.match(menu,/64%[\s\S]*34%/);await p.getByText('Open Usage Center').click();assert.equal(await p.evaluate(()=>route),'/usage-center');
 assert.ok(!/Israel|Jerusalem/.test(menu+await p.locator('body').innerText()));assert.deepEqual(errors,[]);await ctx.close()}
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[],dir=root+'/usage_center/phone/';p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const u=new URL(r.request().url()).pathname;if(u==='/report'||u==='/settings')return r.fulfill({json:u==='/report'?all.phone:all.settings});const f=dir+(u==='/'?'index.html':u.slice(1));return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
 await p.goto('https://phone.invalid/');await p.locator('.quota').first().waitFor();if(shots)await p.screenshot({path:path.join(shots,'phone.png')});for(const n of ['Providers','Agents','Models','Activity','Settings']){await p.getByRole('button',{name:n,exact:true}).first().tap();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<2,n)}assert.ok(!/Israel|Jerusalem/.test(await p.locator('body').innerText()));assert.deepEqual(errors,[]);
 console.log('PASS: Desktop page and status bar in two time zones, phone view');
}finally{await browser.close()}})().catch(e=>{console.error(String(e.stack).slice(0,900));process.exitCode=1});
