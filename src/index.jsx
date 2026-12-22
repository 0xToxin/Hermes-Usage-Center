import {registerPage} from './view.jsx'
import {registerStatusBar} from './statusbar.js'
export default {id:'usage-center',name:'Usage Center',register(ctx){registerStatusBar(ctx);registerPage(ctx)}}
