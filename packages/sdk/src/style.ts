import { motion } from './mascot'
export const styles =
  motion +
  `
:host{all:initial!important;position:fixed!important;inset:0!important;z-index:2147483646!important;pointer-events:none!important}
*{box-sizing:border-box}
.ui{font:14px/1.5 system-ui,sans-serif;color:var(--ink);--ink:#20294a;--sub:#63677e;--bg:white;--line:#e4e6f0;--soft:#f4f5fb;--main:var(--agentify-primary,#5146cf);--shadow:0 12px 50px #16193824,0 2px 6px #16193810}
.dark{--ink:#f4f2ff;--sub:#bfbed3;--bg:#202235;--soft:#2f3249;--line:#454964;--main:#7064e6}
button,a,input{font:inherit;color:inherit}
button,a{cursor:pointer;border:none;background:var(--soft);border-radius:11px;padding:7px 11px;font-weight:550;transition:filter .15s}
button:hover,a:hover{filter:brightness(.93)}
:focus-visible{outline:3px solid #9395fe;outline-offset:2px}
.primary,.user{background:var(--main);color:white}
button:disabled{background:var(--soft);color:var(--sub);cursor:not-allowed;outline:1px dashed var(--line)}
.launch,.card{position:fixed;pointer-events:auto}
.launch{z-index:1;padding:0;background:transparent;filter:drop-shadow(0 5px 7px #25296724);border-radius:50%}
.launch.primary{background:var(--main);font-size:22px}.launch svg{display:block;width:100%}
.card{background:var(--bg);border-radius:20px;box-shadow:var(--shadow);border:1px solid var(--line);overflow:auto;max-width:calc(100vw - 24px)}
.chat{width:356px;display:flex;flex-direction:column}
header,footer,.row{display:flex;gap:6px;align-items:center}
header,footer{padding:13px;border-bottom:1px solid var(--line)}
header strong{flex:1;font-size:16px}
header button{background:none;font-size:18px;padding:4px 8px}
small{display:block;font-weight:500;color:var(--sub);font-size:12px}
footer{border-top:1px solid var(--line);border-bottom:none}
input{flex:1;min-width:0;background:var(--soft);border:0;border-radius:12px;padding:10px;font-size:16px}
.log{padding:16px;min-height:90px;overflow:auto;overscroll-behavior:contain}
p{padding:11px 14px;background:var(--soft);border-radius:15px 15px 15px 4px;max-width:90%;width:fit-content;margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.user{margin-inline-start:auto;border-radius:15px 15px 4px 15px}
.chip{display:block;text-align:start;border:1px solid var(--line);background:var(--bg);margin-top:7px;font-size:13px}
.tip{padding:16px;width:306px;max-height:46vh}
.tip b{display:block;font-size:16px;margin:6px 0 14px;overflow-wrap:anywhere}
.row{flex-wrap:wrap;font-size:12px}
.ring{position:fixed;border-radius:10px;border:3px solid var(--agentify-highlight,#8274ff);outline:1px solid white;transition:width .18s,height .18s}
@media(forced-colors:active){.ring{border-color:Highlight}.card{border:2px solid CanvasText}}
`
