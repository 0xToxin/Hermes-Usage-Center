import {createRoot} from 'react-dom/client'
import {createContext,useContext} from 'react'
const AvatarContext=createContext([])
function AgentOrb({profile}){
 const url=useContext(AvatarContext).find(p=>p.name===profile)?.avatar
 const [failed,fail]=state(null)
 if(url&&url!==failed)return <img className="agent-photo" src={url} width="22" height="22" alt="" onError={()=>fail(url)}/>
 const tag=profile.split(/[-_ ]/).map(w=>w[0]).join('').slice(0,2).toUpperCase()
 const c=colors[Array.from(profile).reduce((a,b)=>a+b.charCodeAt(0),0)%colors.length]
 return <i aria-hidden="true" className="initial" style={{color:c,background:c+'1c'}}>{tag}</i>
}
function Settings({ctx:d}){
 const names=['All notifications',...providerNames,'Low quota','Critical quota','Exhausted','Quota restored','Reset opportunity','Predicted exhaustion','Abnormal consumption','Quiet hours']
 const detail=['','','','',d.warn+'%',d.crit+'%','0%','After dropping below '+d.warn+'%',d.minutes+' min · ≥ '+d.left+'%',['Low','Balanced','High'][d.pace],['Low','Balanced','High'][d.sensitivity],d.start+' – '+d.end]
 return <><p className="note">Read-only · Edit preferences in Hermes Desktop. Alerts arrive through Hermes Mobile. Unusual usage alerts need about a week of history per agent.</p>{[['Providers',[0,1,2,3]],['Limits',[4,5,6,7,8]],['Forecasts & schedule',[9,10,11]]].map(([title,idx])=><Panel key={title} title={title}>{idx.map(i=><div key={i} className="line split"><div><span>{names[i]}</span>{detail[i]&&<small>{detail[i]}</small>}</div><span style={{color:d.on[i]?'#94d0be':'#9aa1aa'}}>{d.on[i]?'On':'Off'}</span></div>)}</Panel>)}<Panel title="Connection">{line('Access','Private · Tailscale')}{line('Collection','Every 5 minutes')}{line('Times','Local to this phone')}</Panel></>
}
async function load(url){let r=await fetch(url,{cache:'no-store',credentials:'omit'});if(!r.ok)throw Error('Not connected');return r.json()}
function App(){
 const [data,setData]=state(null),[error,setError]=state(false),[busy,setBusy]=state(false),pending=useRef(false)
 async function refresh(){if(pending.current)return;pending.current=true;setBusy(true);try{const [report,prefs]=await Promise.all([load('/report'),load('/settings')]);setData({...report,prefs,cached:report.now-report.updated>660});setError(false)}catch{setError(true)}finally{setBusy(false);pending.current=false}}
 useEffect(()=>{const run=()=>{if(!document.hidden)refresh()};run();const id=setInterval(run,60000);document.addEventListener('visibilitychange',run);window.addEventListener('online',run);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',run);window.removeEventListener('online',run)}},[])
 return <div className="uc3"><style>{css}</style>{data?<AvatarContext.Provider value={data.profiles}><Center ctx={data.prefs} data={data} q={{isError:error,isFetching:busy,refetch:refresh}}/></AvatarContext.Provider>:<section className="content"><h1>Usage Center</h1>{error?<><p>Check that Tailscale is connected and your Mac is awake.</p><button className="pill" onClick={refresh}>Retry</button></>:<p>Reading usage from your Mac…</p>}</section>}</div>
}
createRoot(document.querySelector('#root')).render(<App/>)
