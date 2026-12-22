// Builds desktop/plugin.js and the phone bundle from src/. Uses esbuild and React from a Hermes checkout.
const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..');
const desktop=process.env.HERMES_DESKTOP||path.join(process.env.HERMES_HOME||path.join(require('os').homedir(),'.hermes'),'hermes-agent/apps/desktop');
const es=require('module').createRequire(desktop+'/package.json')('esbuild');
es.buildSync({entryPoints:[root+'/src/index.jsx'],outfile:root+'/desktop/plugin.js',format:'esm',target:'es2022',jsx:'automatic',bundle:true,external:['react','react/jsx-runtime','@hermes/plugin-sdk'],legalComments:'none'});
// The phone view reuses the Desktop page without its Desktop-only actions.
let v=fs.readFileSync(root+'/src/view.jsx','utf8');
function cut(a,b,replace=''){let i=v.indexOf(a),j=v.indexOf(b,i+1);if(i<0||j<0)throw Error('Desktop view changed: '+a);v=v.slice(0,i)+replace+v.slice(j)}
cut('import {AgentOrb','const css=');cut('function Settings','const scale=');cut('async function open(intent)','return <div className="pop"');cut("<button onClick={()=>open('in-place')}",'<button onClick={()=>agent(r.profile)}');cut('<button onClick={async()=>{try{await navigator.clipboard','</div>:rs.length');
v=v.slice(0,v.indexOf('function Page(')).replaceAll('r.sid','r.session').replaceAll('onContextMenu={e=>{e.preventDefault();action(r,true)}}','').replaceAll('Right-click for actions.','Tap a row for details.').replace('Refresh failed. Showing the last saved import.','Showing the last saved import. Check Tailscale and the Mac if this persists.').replace('Hermes only · Limits','Read-only · Limits');
if(/clipboard|host.openSession|r\.sid|ctx\.rest/.test(v))throw Error('Unexpected Desktop action');
// The companion owns its document. Remove desktop CSS scoping for Safari 16.
const literal=v.split('const css=')[1].split(',marks=')[0];
const style=JSON.parse(literal).trimEnd();
if(!style.includes('@scope (.uc3){')||!style.endsWith('}'))throw Error('Review scoped CSS');
v=v.replace(literal,()=>JSON.stringify(style.replace('@scope (.uc3){','').slice(0,-1)));
const content=v+'\n'+fs.readFileSync(root+'/src/phone.jsx','utf8');
es.buildSync({stdin:{contents:content,resolveDir:root+'/src',loader:'jsx'},nodePaths:[desktop+'/node_modules'],outfile:root+'/usage_center/phone/mobile.js',bundle:true,minify:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},target:'safari16',legalComments:'inline'});
