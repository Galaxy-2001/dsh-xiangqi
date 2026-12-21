/**
 * dsh-xiangqi —— 中国象棋插件（Client 半）。
 *
 * 落点：
 * - 左侧栏面板列表（`sidebar.panellist`）里「插件 / 插件市场 / 自动化任务」
 *   下面多一个「中国象棋」入口；
 * - 点击后主区域（`main` keyed slot）切换到象棋页面，不影响聊天区的常驻布局。
 *
 * 棋盘数据来自 Host 半的 `/plugins/dsh-xiangqi/*` 同源 HTTP 接口；用户走棋
 * 后 Host 会把这一步作为用户消息送进当前对话，唤醒模型执黑应招。
 */

window.__ModuleLoader__.load({
  id: 'dsh-xiangqi',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const RPC = '/plugins/dsh-xiangqi'
    const PANEL_KEY = 'xiangqi'
    const TAB_KIND = 'xiangqi'
    const TAB_ID = 'dsh-xiangqi'
    const GLYPHS = {
      K: { red: '帅', black: '将' },
      A: { red: '仕', black: '士' },
      B: { red: '相', black: '象' },
      N: { red: '马', black: '马' },
      R: { red: '车', black: '车' },
      C: { red: '炮', black: '炮' },
      P: { red: '兵', black: '卒' },
    }

    let translate = function (key) { return key }
    // 由 apply 赋值的桥接函数：组件直接用模块级引用，不依赖 slot 注入时序。
    let openBoardFn = function () { return false }
    let backToChatFn = function () { return false }
    let debugStatus = ''

    /** 当前选中的对话 id（uiSession 的就绪状态由 apply 维护）。 */
    function sessionOf() {
      try {
        const current = uiSessionService && uiSessionService.adapter && uiSessionService.adapter.current
        if (current && typeof current.getSnapshot === 'function') {
          const snap = current.getSnapshot()
          return (snap && (snap.key || snap.sessionId)) || ''
        }
      } catch {}
      return ''
    }

    /** 把右侧栏打开流程的关键结果回传到 Host，便于定位问题。 */
    function postDiag(payload) {
      try {
        fetch(RPC + '/diag', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(Object.assign({ ua: typeof navigator !== 'undefined' ? navigator.userAgent : '' }, payload || {})),
        }).catch(function () {})
      } catch {}
    }

    function openBoardInSidebar() {
      backToChatFn()
      setTimeout(function () { openBoardFn() }, 300)
    }

    const ZH = {
      title: "中国象棋",
      subtitle: "与当前对话对弈",
      start: "开始对局",
      openBoard: "右侧栏常驻",
      backToChat: "返回对话",
      redirecting: "正在把棋盘放进右侧栏…",
      redirectFailed: "右侧栏没打开，可以先在这里下，或点「右侧栏常驻」重试",
      restart: "重开",
      resign: "认输",
      undo: "悔棋",
      nudge: "提醒对手",
      idle: "红先黑后",
      noSession: "先打开一个对话，再回来这里下棋",
      yourTurn: "轮到你走",
      thinking: "对手思考中",
      check: "将军",
      youWin: "你赢了",
      youLose: "你输了",
      opponentResigned: "对手认输",
      moveHint: "点选红棋，再点落点",
      youResigned: "你已认输",
      noAgent: "棋局已保存，但暂时无法唤醒对手",
      error: "操作失败",
      history: "棋谱",
      brand: "山河棋局",
      skin: "切换棋盘",
      jade: "青山",
      night: "月夜",
      wood: "檀木",
      soundOn: "开启落子音",
      soundOff: "静音",
      selectHint: "个可走位置",
      zero: "此子暂无合法走法",
      round: "第 {n} 回合",
      black: "黑方",
      red: "红方",
      waiting: "正在读取棋局…",
      offline: "棋局同步失败，正在重试…",
      confirmRestart: "结束本局，重新开局？",
      confirmResign: "确认认输？",
      cancel: "取消",
      ok: "确认",
      review: "回看",
      live: "回到实战",
      first: "返回初始局面",
      next: "下一手",
      prev: "上一手",
      last: "回到最新一步",
      copy: "复制棋谱",
      copied: "已复制",
      copyError: "复制失败，请检查剪贴板权限",
      soundError: "当前环境无法播放落子音",
      startHint: "你执红先行，对手执黑",
      pending: "正在提交…",
      noReview: "部分棋谱缺失，无法完整回看",
      reviewHint: "回看中，棋局仍在继续",
      initial: "初始局面",
      endHint: "本局已结束",
      checkmate: "将死",
      stalemate: "困毙",
      hintBlack: "等待黑方应招",
      take: "吃",
      logHint: "落子后可在这里回看",
      checkRed: "被将军",
      resume: "返回棋局",
      reviewNew: "对手已应招",
    }
    const EN = {
      title: "Chinese Chess",
      subtitle: "Play against this conversation",
      start: "Start game",
      openBoard: "Dock in sidebar",
      backToChat: "Back to chat",
      redirecting: "Moving the board to the right sidebar…",
      redirectFailed: "Right sidebar did not open; play here or try \"Dock in sidebar\"",
      restart: "Restart",
      resign: "Resign",
      undo: "Undo",
      nudge: "Nudge",
      idle: "Red opens",
      noSession: "Open a conversation first, then come back to play",
      yourTurn: "Your turn",
      thinking: "Black is thinking",
      check: "Check!",
      youWin: "You win",
      youLose: "You lose",
      opponentResigned: "Opponent resigned",
      moveHint: "Choose a red piece, then a target",
      youResigned: "You resigned",
      noAgent: "Game saved, but the opponent could not be reached",
      error: "Action failed",
      history: "Moves",
      brand: "Xiangqi",
      skin: "Board style",
      jade: "Jade",
      night: "Moon",
      wood: "Wood",
      soundOn: "Enable move sounds",
      soundOff: "Mute",
      selectHint: "legal moves",
      zero: "No legal moves for this piece",
      round: "Round {n}",
      black: "Black",
      red: "Red",
      waiting: "Loading game…",
      offline: "Sync failed. Retrying…",
      confirmRestart: "End this game and restart?",
      confirmResign: "Resign this game?",
      cancel: "Cancel",
      ok: "Confirm",
      review: "Replay",
      live: "Back to live",
      first: "Starting position",
      next: "Next move",
      prev: "Previous move",
      last: "Latest position",
      copy: "Copy moves",
      copied: "Copied",
      copyError: "Clipboard unavailable",
      soundError: "Move sounds unavailable",
      startHint: "You play Red and move first",
      pending: "Sending…",
      noReview: "Incomplete move record",
      reviewHint: "Replay · game still in progress",
      initial: "Starting position",
      endHint: "Game over",
      checkmate: "Checkmate",
      stalemate: "Stalemate",
      hintBlack: "Waiting for Black",
      take: "×",
      logHint: "Replay appears after the first move",
      checkRed: "In check",
      resume: "Return to game",
      reviewNew: "Black has moved",
    }

    const CSS = `
.xq-host{container-type:inline-size;box-sizing:border-box;width:100%;min-width:0;max-width:490px;margin:0 auto}
.xq-rail{width:100%;height:100%;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.xq-page{overflow:auto;height:100%;width:100%;padding:18px;box-sizing:border-box}
.xq-page .xq-host{max-width:570px}
.xq-shell{
  --paper:#f6f6ee;--ink:#193e36;--muted:#546f63;--rule:#ced9cb;--wash:#e4ede3;
  --accent:#1b6554;--on:#fffcf3;--red:#b33f31;--hill:#427666;--mist:#bcd4c7;
  --board:#ecf1dd;--corner:#f8f6e7;--line:#678675;--rim:#306153;--gold:#c3aa74;
  --black:#183c36;--white:#fffcf0;--edge:#b2b89c;--mark:#007060;--last:#aa5a1a;
  --disc:#fffdf2;--base:#e5e5d0;--lift:#989f83;--shade:rgba(15,45,32,.21);
  --brush:STXingkai,STKaiti,KaiTi,"Kaiti SC",serif;--kai:STKaiti,KaiTi,"Kaiti SC",SimSun,serif;
  color-scheme:light;position:relative;width:100%;min-width:0;padding:0 clamp(7px,3cqw,15px) 12px;
  background:var(--paper);color:var(--ink);border-radius:14px;isolation:isolate;overflow:hidden;
  font:13px/1.45 "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif;box-shadow:inset 0 0 0 1px var(--rule)
}
.xq-shell[data-skin="night"]{
  color-scheme:dark;--paper:#142337;--ink:#f3e7cd;--muted:#afc3d3;--rule:#33485f;--wash:#22364d;
  --accent:#f0ca84;--on:#202939;--red:#ff9985;--hill:#83aec8;--mist:#517492;
  --board:#253951;--corner:#314963;--line:#90a8bb;--rim:#141f2e;--gold:#bf9f68;
  --black:#172e49;--white:#faf3d9;--edge:#8595a5;--mark:#76f3cd;--last:#ffcb71;
  --disc:#fcf5df;--base:#d5d8cf;--lift:#929183;--shade:#0006
}
.xq-shell[data-skin="wood"]{
  --paper:#faf2e2;--ink:#4a2c21;--muted:#795a45;--rule:#ded0b6;--wash:#f1e5ce;
  --accent:#8d3d27;--hill:#986638;--mist:#e0ba84;--board:#ebc790;--corner:#fae6bc;
  --line:#89572e;--rim:#754126;--gold:#dcaf68;--black:#412c22;--edge:#c1995c;
  --mark:#006051;--last:#97360c;--disc:#fff4d4;--base:#f0cf93;--lift:#ad7744;--shade:#4b2c1644
}
.xq-shell *,.xq-shell *:before,.xq-shell *:after,.xq-shell{box-sizing:border-box}
.xq-shell button{appearance:none;min-width:0;margin:0;padding:0;display:inline-flex;align-items:center;justify-content:center;gap:5px;
  background:none;border:0;color:inherit;font:inherit;line-height:1.3;cursor:pointer;touch-action:manipulation;box-shadow:none}
.xq-shell button:disabled{cursor:default}
.xq-shell :is(.xq-btn,.xq-ply,.xq-arrow):disabled{opacity:.45}
.xq-shell button:focus-visible,.xq-shell [tabindex]:focus-visible{outline:2px solid var(--mark);outline-offset:1px;z-index:8}
.xq-shell svg{display:block;flex-shrink:0}
.xq-mast{position:relative;display:flex;align-items:center;justify-content:space-between;min-height:clamp(63px,19cqw,88px);padding:7px 2px;gap:4px;overflow:hidden}
.xq-scene{position:absolute;bottom:0;right:0;height:100%;width:73%;pointer-events:none;z-index:-1}
.xq-name{display:flex;align-items:center;gap:7px}
.xq-name strong{font:normal clamp(20px,7.4cqw,31px)/1 var(--brush);letter-spacing:.065em;white-space:nowrap;color:var(--ink)}
.xq-seal{display:grid;place-items:center;width:1.38em;height:1.45em;border-radius:4px 5px 3px 4px;background:#b84534;color:#fff2d9;transform:rotate(-5deg);font:700 clamp(16px,5cqw,21px)/1 var(--kai);box-shadow:inset 0 0 0 2px #b84534,inset 0 0 0 3px #fff2d9}
.xq-shell[data-skin=night] .xq-scene circle{fill:#ffdb9a;opacity:1}
.xq-tools{display:flex;gap:4px}
.xq-shell .xq-tool{border-radius:50%;width:30px;height:30px;background:var(--paper);box-shadow:0 0 0 1px var(--rule);color:var(--ink)}
.xq-shell .xq-tool[aria-expanded=true],.xq-shell .xq-tool:hover{background:var(--accent);color:var(--on)}
.xq-skins{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:0 0 10px}
.xq-shell .xq-skin{border-radius:7px;min-height:35px;font-size:12px;border:1px solid var(--rule);gap:5px}
.xq-shell .xq-skin[aria-pressed=true]{border-color:var(--accent);background:var(--wash);font-weight:600}
.xq-swatch{width:14px;height:14px;border-radius:50%;border:1px solid #0002}
.xq-state{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:32px;margin:0 2px 6px}
.xq-status{display:flex;align-items:center;gap:6px;font-size:clamp(12px,4cqw,15px);font-weight:600;min-width:0;overflow-wrap:anywhere}
.xq-indicator{display:block;width:9px;height:9px;border-radius:50%;background:var(--red);flex-shrink:0}
.xq-indicator.black{background:var(--ink);animation:xq-think 1.6s ease-in-out infinite}
.xq-indicator.neutral{background:var(--accent)}
.xq-round{color:var(--muted);font-size:12px;white-space:nowrap;font-variant-numeric:tabular-nums}
.xq-status.lose,.xq-alert{color:var(--red)}
.xq-status.win{color:var(--accent)}
.xq-boardwrap{container-type:inline-size;position:relative;width:100%;margin:0 auto 6px}
.xq-board{
  --xq-cell:calc(100cqw / 9.5);--xq-pad:calc(var(--xq-cell) * .75);--xq-duration:245ms;
  position:relative;isolation:isolate;aspect-ratio:9.5 / 10.5;width:100%;border-radius:3.2cqw;
  background:radial-gradient(ellipse at 24% 20%,var(--corner),transparent 85%),var(--board);
  box-shadow:inset 0 0 0 .96cqw var(--rim),inset 0 0 0 1.21cqw var(--gold),inset 0 0 0 1.53cqw var(--rim),inset 0 0 6cqw var(--shade),0 .6cqw 0 var(--rim),0 1.5cqw 3.3cqw var(--shade);
  user-select:none
}
.xq-shell[data-skin=wood] .xq-board:before{content:"";position:absolute;inset:1.6cqw;border-radius:1.7cqw;background:repeating-linear-gradient(2deg,transparent 0 3px,#7640100a 4px,transparent 6px 11px)}
.xq-lines,.xq-pieces{position:absolute;inset:0;pointer-events:none;width:100%;height:100%}
.xq-grid{position:absolute;z-index:1;left:calc(var(--xq-cell)*.25);top:calc(var(--xq-cell)*.25);display:grid;grid-template-columns:repeat(9,var(--xq-cell));grid-template-rows:repeat(10,var(--xq-cell))}
.xq-shell .xq-cell,.xq-shell .xq-piece-slot{width:var(--xq-cell);height:var(--xq-cell);border-radius:50%;opacity:1}
.xq-shell .xq-cell:not(.target){cursor:default}
.xq-cell{position:relative}
.xq-pieces{z-index:2}
.xq-piece-slot{position:absolute;left:calc(var(--xq-cell)*.25);top:calc(var(--xq-cell)*.25);transition:transform var(--xq-duration) cubic-bezier(.24,.8,.27,1);pointer-events:auto;z-index:1}
.xq-piece-slot.moving{z-index:3}
.xq-piece-slot.sel{z-index:4}
.xq-piece-slot.captured{z-index:0;pointer-events:none}
.xq-piece{position:relative;width:87%;height:87%;border-radius:50%;display:grid;place-items:center;
  font:700 5.76cqw/1 var(--kai);color:var(--black);background:radial-gradient(ellipse at 38% 23%,var(--disc) 17%,var(--base) 91%);
  box-shadow:0 .42cqw 0 var(--lift),0 .82cqw 1.18cqw var(--shade),inset 0 .34cqw .38cqw #ffffff94,inset 0 -.4cqw .52cqw #71452321;
  border:1px solid var(--edge);pointer-events:none;text-shadow:0 1px #fff6}
.xq-piece.red{color:#b02e25}
.xq-piece:before{content:"";position:absolute;inset:.55cqw;border:1px solid currentColor;opacity:.72;border-radius:50%}
.xq-piece-slot.sel .xq-piece,.xq-piece-slot:not(:disabled):hover .xq-piece{transform:translateY(-.55cqw);outline:.64cqw solid var(--mark);outline-offset:.23cqw}
.xq-cell.target .xq-dot{position:absolute;width:26%;height:26%;border-radius:50%;background:var(--mark);box-shadow:0 0 0 .68cqw var(--corner);pointer-events:none}
.xq-cell.target:hover .xq-dot{transform:scale(1.4)}
.xq-piece-slot.target .xq-piece:after{content:"";position:absolute;inset:-.92cqw;border:.6cqw dashed var(--mark);border-radius:50%}
.xq-piece-slot.danger .xq-piece{outline:.7cqw solid #e45332;outline-offset:.2cqw;box-shadow:0 0 2.4cqw #eb553b}
.xq-piece-slot.moving .xq-piece{animation:xq-lift var(--xq-duration) ease-out both}
.xq-piece-slot.captured .xq-piece{animation:xq-capture 180ms ease-in forwards}
@keyframes xq-lift{0%,100%{transform:none}40%{transform:translateY(-1cqw) scale(1.07)}80%{transform:translateY(.25cqw) scale(.98)}}
@keyframes xq-capture{to{opacity:0;transform:scale(.58)}}
@keyframes xq-think{50%{opacity:.35}}
.xq-under{min-height:36px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:12px;color:var(--muted);padding:6px 2px 4px}
.xq-alert{font-size:12px;line-height:1.55;padding:5px;overflow-wrap:anywhere}
.xq-actions{display:flex;flex-wrap:wrap;gap:6px}
.xq-shell .xq-btn{min-height:34px;border-radius:8px;flex:1 1 auto;font-size:12px;border:1px solid var(--rule);padding:4px 8px;white-space:nowrap}
.xq-shell .xq-btn:not(:disabled):hover,.xq-shell .xq-ply:not(:disabled):hover,.xq-shell .xq-arrow:not(:disabled):hover{background:var(--wash);border-color:var(--accent)}
.xq-shell .xq-btn.primary{background:var(--accent);color:var(--on);border-color:var(--accent);font-weight:600}
.xq-shell .xq-btn.primary:not(:disabled):hover{background:var(--accent);filter:brightness(1.1)}
.xq-shell .xq-btn.warn{color:var(--red)}
.xq-confirm{display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:12px}
.xq-confirm span{flex:1 1 120px}
.xq-confirm .xq-btn{flex:0 1 auto}
.xq-log{margin-top:13px;border-top:1px solid var(--rule)}
.xq-loghead{display:flex;align-items:center;gap:6px;padding:5px 1px}
.xq-loghead strong{font:700 16px/1.2 var(--kai);letter-spacing:.06em;white-space:nowrap}
.xq-count{font:12px/1.3 system-ui;font-variant-numeric:tabular-nums;color:var(--muted);margin-right:auto;white-space:nowrap}
.xq-shell .xq-arrow{width:27px;height:27px;border-radius:6px;color:var(--ink)}
.xq-rows{max-height:106px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--rule) transparent}
.xq-row{display:grid;grid-template-columns:24px 1fr 1fr;align-items:center;gap:3px;padding:1px 0}
.xq-row small{font:11px/1 system-ui;color:var(--muted);font-variant-numeric:tabular-nums;text-align:center}
.xq-shell .xq-ply{color:var(--ink);min-height:31px;font:600 clamp(13px,4.3cqw,16px)/1.2 var(--kai);border-radius:6px;gap:3px;border:1px solid transparent}
.xq-shell .xq-ply.red{color:var(--red)}
.xq-shell .xq-ply[aria-current=step]{background:var(--wash);border-color:var(--rule)}
.xq-ply small{font:11px/1 var(--kai);color:inherit}
.xq-empty{height:32px;text-align:center;color:var(--muted);font-size:12px}
.xq-icon{display:block}
@container (max-width:290px){
  .xq-loghead{gap:2px;flex-wrap:wrap}
  .xq-shell .xq-arrow{width:24px}
  .xq-count{font-size:11px}
  .xq-shell .xq-tool{width:26px;height:26px}
  .xq-shell .xq-btn{padding:4px 6px;gap:3px}
  .xq-shell .xq-btn svg{display:none}
  .xq-round{font-size:11px}
  .xq-name{gap:4px}
}
@media(prefers-reduced-motion:reduce){
  .xq-piece-slot{transition:none}
  .xq-piece-slot.moving .xq-piece,.xq-indicator.black{animation:none}
  .xq-piece-slot.captured .xq-piece{animation:none;opacity:0}
}
    `

    function samePoint(a, b) {
      return Boolean(a && b && a.col === b.col && a.row === b.row)
    }

    function glyphOf(piece) {
      return piece ? (GLYPHS[piece.t] && GLYPHS[piece.t][piece.s]) || piece.t : ''
    }

    function statusSummary(game, t, error) {
      if (error) return { text: error, tone: 'err' }
      if (!game) return { text: t('idle'), tone: '' }
      if (game.status === 'red-win') {
        return { text: t('youWin') + (game.reason === 'resign' ? ' · ' + t('opponentResigned') : ''), tone: 'win' }
      }
      if (game.status === 'black-win') {
        return { text: game.reason === 'resign' ? t('youResigned') : t('youLose'), tone: 'lose' }
      }
      if (game.turn === 'red') return { text: game.check ? t('yourTurn') + ' · ' + t('check') : t('yourTurn'), tone: '' }
      return { text: t('thinking'), tone: '' }
    }

    const PATHS = {
      paint: 'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 2-2c0-1.5-2.5-2-1.5-4S21 16 21 11a9 8 0 0 0-9-8ZM7 10h.1M10 7h.1M15 7h.1M17 10h.1',
      undo: 'M8 5 3 10l5 5M3 10h11a6 6 0 0 1 6 6v3',
      restart: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
      flag: 'M5 21V4q3-2 7 0t7 0v10q-3 2-7 0t-7 0',
      bell: 'M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 2 4 0',
      first: 'M6 5v14m12-14-8 7 8 7', prev: 'm15 5-7 7 7 7',
      next: 'm9 5 7 7-7 7', last: 'M18 5v14M6 5l8 7-8 7',
      play: 'm7 4 12 8-12 8Z', copy: 'M9 8h11v13H9zM5 16H4V3h11v1',
      on: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
      off: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
    }
    function icon(name, size = 16) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: PATHS[name] }))
    }

    // A landscape in three planes. The silhouette follows the same palette as the board.
    function Mountains() {
      return h('svg', { className: 'xq-scene', viewBox: '0 0 250 84', preserveAspectRatio: 'xMaxYMax meet', 'aria-hidden': true },
        h('circle', { cx: 140, cy: 27, r: 13, fill: 'var(--red)', opacity: .81 }),
        h('path', { fill: 'var(--mist)', opacity: .61, d: 'M0 68 24 59 38 47 45 50 62 36 69 37 82 23 89 29 94 27 108 40 119 35 130 43 162 25 173 29 186 17 206 37 219 34 250 45V80H0Z' }),
        h('path', { fill: 'var(--hill)', opacity: .41, d: 'M18 72 54 58 72 57 91 42 96 43 108 32 116 37 123 36 136 47 149 50 157 46 170 52 189 35 215 48 237 39 250 42V75Z' }),
        h('path', { fill: 'var(--paper)', opacity: .83, d: 'M0 62Q37 59 103 58L74 62 164 57 147 61 250 55V84H0Z' }),
        h('path', { fill: 'var(--hill)', opacity: .74, d: 'M28 76 66 70 86 62 102 64 117 61 139 69 153 70 130 72 90 71ZM156 76 178 69 191 66 212 54 227 57 250 44V78Z' }),
        h('path', { stroke: 'var(--ink)', opacity: .7, fill: 'none', strokeWidth: 1.3, strokeLinecap: 'round',
          d: 'M62 17q5-1 8 3 1-5 6-6M84 12q4 0 6 3 2-4 5-4M124 76h41m-62 3h32' }),
        h('path', { fill: 'var(--ink)', opacity: .85, d: 'M128 69l6 1h17l5-2-5 5h-17ZM141 68l1-15 7 14Z' }))
    }

    function BoardLines({ last }) {
      const parts = []
      const x = col => 30 + 40 * col
      const y = row => 30 + 40 * (9 - row)
      let grid = 'M30 30H350V390H30ZM150 30l80 80m0-80-80 80M150 310l80 80m0-80-80 80'
      for (let col = 1; col < 8; col++) grid += 'M' + x(col) + ' 30v160m0 40v160'
      for (let row = 1; row < 9; row++) grid += 'M30 ' + y(row) + 'h320'
      parts.push(h('path', { key: 'grid', d: grid, fill: 'none', stroke: 'var(--line)', strokeWidth: 1.15 }))
      let marks = ''
      for (const row of [2, 3, 6, 7]) {
        for (const col of row === 2 || row === 7 ? [1, 7] : [0, 2, 4, 6, 8]) {
          for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
            if (col + dx < 0 || col + dx > 8) continue
            marks += 'M' + (x(col) + dx * 9) + ' ' + (y(row) + dy * 3) + 'h' + (-dx * 6) + 'v' + (dy * 6)
          }
        }
      }
      parts.push(h('path', { key: 'marks', stroke: 'var(--line)', fill: 'none', strokeWidth: 1.45, d: marks }))
      parts.push(h('path', { key: 'bank', fill: 'var(--hill)', opacity: .24,
        d: 'M31 224l21-10 9 4 20-9 20 9 23-5 10 6 17-9 6 1 19-11 17 8 8-5 23 10 12-4 28 12 20-9 18 3 18-13 29 11v16H31Z' }))
      parts.push(h('path', { key: 'shoal', fill: 'var(--hill)', opacity: .35,
        d: 'M32 226l17-7 19 3 26 4Zm100 1 29-10 9 1 12-3 14 5 10-1 24 8ZM285 227l24-5 10-6 8 1 22-7v17Z' }))
      for (const [cx, label] of [[108,'楚 河'],[272,'汉 界']]) {
        parts.push(h('text', { key: label, x: cx, y: 218, textAnchor: 'middle', fontSize: 24,
          fontFamily: 'var(--brush)', fill: 'var(--ink)', letterSpacing: 3 }, label))
      }
      if (last && last.from && last.to) {
        const a = last.from, b = last.to
        const d = 'M' + x(a.col) + ' ' + y(a.row) + 'L' + x(b.col) + ' ' + y(b.row)
        parts.push(h('g', { key: 'trail', fill: 'none', stroke: 'var(--last)', strokeWidth: 2.3 },
          h('path', { d, strokeDasharray: '3 5', strokeLinecap: 'round' }),
          h('circle', { cx: x(a.col), cy: y(a.row), r: 6, fill: 'var(--board)' }),
          h('path', { transform: 'translate(' + x(b.col) + ' ' + y(b.row) + ')',
            d: 'M-19-10v-9h9m20 0h9v9m0 20v9h-9m-20 0h-9v-9', strokeLinejoin: 'round', strokeWidth: 3 })))
      }
      return h('svg', { className: 'xq-lines', viewBox: '0 0 380 420', 'aria-hidden': true }, parts)
    }

    // BEGIN XQ NOTATION
    function openingBoard() {
      const board = Array.from({ length: 10 }, () => Array(9).fill(null))
      for (const [side, backRow, cannonRow, pawnRow] of [
        ['red', 0, 2, 3],
        ['black', 9, 7, 6],
      ]) {
        for (const [col, type] of Array.from('RNBAKABNR').entries()) {
          board[backRow][col] = { t: type, s: side }
        }
        for (const col of [1, 7]) board[cannonRow][col] = { t: 'C', s: side }
        for (const col of [0, 2, 4, 6, 8]) board[pawnRow][col] = { t: 'P', s: side }
      }
      return board
    }

    function notationCoordinate(value) {
      const match = typeof value === 'string' && /^([a-i])([0-9])$/i.exec(value.trim())
      return match ? { col: match[1].toLowerCase().charCodeAt(0) - 97, row: Number(match[2]) } : null
    }

    function notationNumber(number, side) {
      return side === 'red' ? '零一二三四五六七八九'[number] : String(number)
    }

    function notationFile(col, side) {
      return side === 'red' ? 9 - col : col + 1
    }

    function notationLine(board, col, piece) {
      const rows = []
      for (let row = 0; row < 10; row += 1) {
        const candidate = board[row][col]
        if (candidate && candidate.t === piece.t && candidate.s === piece.s) rows.push(row)
      }
      return piece.s === 'red' ? rows.reverse() : rows
    }

    function moveNotation(board, piece, from, to) {
      const side = piece.s
      const glyph = glyphOf(piece)
      const number = (value) => notationNumber(value, side)
      const file = (col) => notationFile(col, side)
      const line = notationLine(board, from.col, piece)
      let name = glyph + number(file(from.col))
      if (line.length > 1) {
        const rank = line.indexOf(from.row)
        const crowded = []
        if (piece.t === 'P') {
          for (let fileNumber = 1; fileNumber <= 9; fileNumber += 1) {
            const col = side === 'red' ? 9 - fileNumber : fileNumber - 1
            const rows = notationLine(board, col, piece)
            if (rows.length > 1) {
              for (const row of rows) crowded.push({ row, col })
            }
          }
        }
        const prefix = crowded.length > line.length || line.length > 3
          ? number(crowded.findIndex(({ row, col }) => row === from.row && col === from.col) + 1)
          : line.length === 2 ? ['前', '后'][rank] : ['前', '中', '后'][rank]
        name = prefix + glyph
      }
      const distance = to.row - from.row
      const action = distance === 0 ? '平' : (side === 'red' ? distance > 0 : distance < 0) ? '进' : '退'
      return name + action + number(from.col === to.col ? Math.abs(distance) : file(to.col))
    }

    function readNotationHistory(game, limit, notation) {
      const board = openingBoard()
      const history = []
      let lastMove = null
      let turn = 'red'
      for (let index = 0; index < limit; index += 1) {
        const step = game.history[index]
        const from = notationCoordinate(step && step.from)
        const to = notationCoordinate(step && step.to)
        if (!from || !to || step.side !== turn) break
        const piece = board[from.row][from.col]
        const target = board[to.row][to.col]
        if (!piece || piece.s !== turn || (target && target.s === turn)) break
        if (step.capture !== undefined && step.capture !== (target ? target.t : null)) break
        if (notation) notation[index] = moveNotation(board, piece, from, to)
        board[from.row][from.col] = null
        board[to.row][to.col] = piece
        history.push({ ...step })
        lastMove = { from, to }
        turn = turn === 'red' ? 'black' : 'red'
      }
      return { board, history, lastMove, turn }
    }

    function buildNotation(game) {
      const length = game && Array.isArray(game.history) ? game.history.length : 0
      const notation = Array(length).fill('—')
      readNotationHistory(game, length, notation)
      return notation
    }

    function replayPosition(game, ply) {
      const length = game && Array.isArray(game.history) ? game.history.length : 0
      const limit = Number.isFinite(ply) ? Math.min(length, Math.max(0, Math.trunc(ply))) : 0
      const position = readNotationHistory(game, limit)
      const atEnd = limit === length && position.history.length === length
      return {
        ...game,
        ...position,
        ...(atEnd ? {} : { status: 'playing', reason: null, check: false, canUndo: false, moves: [] }),
      }
    }
    // END XQ NOTATION

    // Host pieces have no IDs. Reverse the history for surviving pieces to recover
    // their original squares, so identical pieces keep distinct DOM nodes across polls/undo.
    function boardPieces(game) {
      const pieces = []
      const origins = new Map()
      for (let row = 9; row >= 0; row -= 1) {
        for (let col = 0; col < 9; col += 1) {
          const piece = game && game.board && game.board[row] && game.board[row][col]
          if (!piece) continue
          const square = String.fromCharCode(97 + col) + row
          const item = { id: square, col: col, row: row, t: piece.t, s: piece.s }
          pieces.push(item)
          origins.set(square, item)
        }
      }
      const history = (game && game.history) || []
      for (let index = history.length - 1; index >= 0; index -= 1) {
        const step = history[index]
        const item = origins.get(step.to)
        if (!item || item.s !== step.side) continue
        origins.delete(step.to)
        origins.set(step.from, item)
        item.id = step.from
      }
      return pieces.map(function (piece) {
        return Object.assign({}, piece, { id: piece.s + '-' + piece.t + '-' + piece.id })
      })
    }

    function useBoardPieces(game) {
      const targets = React.useMemo(function () { return boardPieces(game) }, [game])
      const [pieces, setPieces] = React.useState(targets)

      React.useLayoutEffect(function () {
        setPieces(function (previous) {
          const oldById = new Map(previous.map(function (piece) { return [piece.id, piece] }))
          const next = targets.map(function (target) {
            const old = oldById.get(target.id)
            oldById.delete(target.id)
            if (old && !old.exiting && samePoint(old, target)) return old
            return Object.assign({}, target, {
              moving: Boolean(old && !old.exiting && !samePoint(old, target)),
              exiting: false,
            })
          })
          // These ghosts are visual only; rules and click targets use the latest game.
          oldById.forEach(function (old) {
            next.push(old.exiting ? old : Object.assign({}, old, { exiting: true, moving: false }))
          })
          return next.length === previous.length && next.every(function (piece, index) {
            return piece === previous[index]
          }) ? previous : next
        })
      }, [targets])

      React.useEffect(function () {
        if (!pieces.some(function (piece) { return piece.moving || piece.exiting })) return
        // Also cleans up if animationend is skipped (hidden tab or reduced motion).
        const timer = setTimeout(function () {
          setPieces(function (current) {
            if (current !== pieces) return current
            return current.filter(function (piece) { return !piece.exiting }).map(function (piece) {
              return piece.moving ? Object.assign({}, piece, { moving: false }) : piece
            })
          })
        }, 280)
        return function () { clearTimeout(timer) }
      }, [pieces])

      return pieces
    }

    function Board(props) {
      const game = props.game
      const moves = props.moves || []
      const selected = props.selected
      const pieces = useBoardPieces(game)
      const playing = Boolean(game && game.status === 'playing' && game.turn === 'red' && !props.busy)
      const targets = {}
      if (selected) {
        for (const move of moves) {
          if (move.fromRC[0] === selected.col && move.fromRC[1] === selected.row) {
            targets[move.toRC[0] + ',' + move.toRC[1]] = true
          }
        }
      }
      const cells = []
      for (let row = 9; row >= 0; row -= 1) {
        for (let col = 0; col < 9; col += 1) {
          const piece = game && game.board && game.board[row] ? game.board[row][col] : null
          const isTarget = Boolean(targets[col + ',' + row])
          cells.push(
            h('button', {
              key: col + ',' + row,
              type: 'button',
              className: 'xq-cell' + (isTarget ? ' target' : ''),
              onClick: function () { props.onCell(col, row) },
              disabled: !playing || !selected || Boolean(piece),
              tabIndex: isTarget ? 0 : -1,
              'aria-hidden': Boolean(piece),
              'aria-label': String.fromCharCode(97 + col) + row,
            },
              isTarget && !piece ? h('span', { key: 'dot', className: 'xq-dot' }) : null,
            ),
          )
        }
      }
      const sprites = pieces.map(function (piece) {
        const isSelected = !piece.exiting && samePoint(selected, piece)
        const isTarget = !piece.exiting && Boolean(targets[piece.col + ',' + piece.row])
        return h('button', {
          key: piece.id,
          type: 'button',
          className: 'xq-piece-slot' + (piece.moving ? ' moving' : '') + (piece.exiting ? ' captured' : '') + (game.check && game.turn === piece.s && piece.t === 'K' ? ' danger' : '') + (isSelected ? ' sel' : '') + (isTarget ? ' target' : ''),
          // Same cell-sized box and origin as the grid. Its hit area travels with
          // the piece; clicking mid-flight still addresses its authoritative square.
          style: { transform: 'translate(' + (piece.col * 100) + '%, ' + ((9 - piece.row) * 100) + '%)' },
          onClick: function () { if (!piece.exiting) props.onCell(piece.col, piece.row) },
          disabled: Boolean(piece.exiting || !playing || (!isTarget && piece.s !== 'red')),
          'aria-pressed': isSelected,
          'aria-hidden': Boolean(piece.exiting),
          'aria-label': glyphOf(piece) + ' ' + String.fromCharCode(97 + piece.col) + piece.row,
        },
          h('span', {
            // Restart only the face's lift on consecutive moves; the translating
            // outer node retains its key, so an interrupted transition stays smooth.
            key: piece.col + ',' + piece.row + (piece.exiting ? ':out' : ''),
            className: 'xq-piece ' + piece.s,
          }, glyphOf(piece)),
        )
      })
      return h('div', { className: 'xq-board' },
        h(BoardLines, { key: 'lines', last: game.lastMove }),
        h('div', { key: 'grid', className: 'xq-grid' }, cells),
        h('div', { key: 'pieces', className: 'xq-pieces' }, sprites),
      )
    }

    /** 共用状态：拉取局面、走棋、悔棋、开局、认输。 */
    function useGameState(sessionId, pollMs) {
      const [state, setState] = React.useState({ sessionId: sessionId, game: null, moves: [] })
      const [error, setError] = React.useState('')
      const [offline, setOffline] = React.useState(false)
      const [busy, setBusy] = React.useState(false)
      const [selected, setSelected] = React.useState(null)
      const lastJson = React.useRef(null)
      const mounted = React.useRef(true)
      // A new object also distinguishes A -> B -> A from the original A request.
      const scope = React.useMemo(function () {
        return { serial: 0, reading: false, mutating: false }
      }, [sessionId])
      const currentScope = React.useRef(scope)
      currentScope.current = scope

      function isCurrent() {
        return mounted.current && currentScope.current === scope
      }

      React.useEffect(function () {
        mounted.current = true
        return function () { mounted.current = false }
      }, [])

      const refresh = React.useCallback(async function () {
        if (!sessionId || !isCurrent() || scope.reading || scope.mutating) return
        scope.reading = true
        const serial = ++scope.serial
        try {
          const res = await fetch(RPC + '/state?sessionId=' + encodeURIComponent(sessionId), { cache: 'no-store' })
          const data = await res.json().catch(function () { return null })
          if (!isCurrent() || serial !== scope.serial) return
          if (!res.ok || !data || !data.ok) throw new Error('state')
          setOffline(false)
          const key = data.game ? JSON.stringify(data.game) : ''
          if (key === lastJson.current) return
          lastJson.current = key
          setError('')
          setSelected(null)
          setState({ sessionId: sessionId, game: data.game, moves: data.game ? data.game.moves : [] })
        } catch {
          if (isCurrent() && serial === scope.serial) setOffline(true)
        } finally {
          scope.reading = false
        }
      }, [sessionId, scope])

      React.useEffect(function () {
        setSelected(null)
        setError('')
        setBusy(false)
        setOffline(false)
        setState({ sessionId: sessionId, game: null, moves: [] })
        lastJson.current = null
      }, [sessionId])

      React.useEffect(function () {
        refresh()
        const timer = setInterval(function () {
          if (typeof document !== 'undefined' && document.hidden) return
          refresh()
        }, pollMs)
        return function () { clearInterval(timer) }
      }, [refresh, pollMs])

      async function rpc(path, body) {
        if (!sessionId || !isCurrent() || scope.mutating) return null
        scope.mutating = true
        // Poll responses started before a move must not replace its result.
        scope.serial += 1
        setBusy(true)
        setError('')
        try {
          const res = await fetch(RPC + path, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(Object.assign({ sessionId: sessionId }, body || {})),
          })
          const data = await res.json().catch(function () { return null })
          if (!isCurrent()) return null
          if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || ('HTTP ' + res.status))
          if (data.game) {
            lastJson.current = JSON.stringify(data.game)
            setState({ sessionId: sessionId, game: data.game, moves: data.game.moves || [] })
          } else {
            refresh()
          }
          if (data.woken === false && data.wakeError) setError(translate('noAgent'))
          return data
        } catch (err) {
          if (isCurrent()) setError(translate('error') + '：' + String((err && err.message) || err))
          return null
        } finally {
          scope.mutating = false
          if (isCurrent()) {
            setBusy(false)
            refresh()
          }
        }
      }

      const visibleState = state.sessionId === sessionId ? state : { game: null, moves: [] }
      return { state: visibleState, loaded: state.sessionId === sessionId && lastJson.current !== null, offline, error: error, busy: busy, selected: selected, setSelected: setSelected, refresh: refresh, rpc: rpc }
    }

    // 当前选中的对话（主面板不携带 session 绑定，从 uiSession 读）。
    let uiSessionService = null
    const LAST_SESSION_KEY = 'dsh-xiangqi:last-session'

    function readCurrentSessionId() {
      try {
        const current = uiSessionService && uiSessionService.adapter && uiSessionService.adapter.current
        if (current && typeof current.getSnapshot === 'function') {
          const snap = current.getSnapshot()
          const key = snap && (snap.key || snap.sessionId)
          if (typeof key === 'string' && key.length > 0) {
            try { localStorage.setItem(LAST_SESSION_KEY, key) } catch {}
            return key
          }
          return ''
        }
      } catch {}
      try {
        const saved = localStorage.getItem(LAST_SESSION_KEY)
        if (typeof saved === 'string' && saved.length > 0) return saved
      } catch {}
      return ''
    }

    function useCurrentSessionId() {
      const [sessionId, setSessionId] = React.useState(readCurrentSessionId)
      React.useEffect(function () {
        const sync = function () { setSessionId(readCurrentSessionId()) }
        sync()
        let unsubscribe = null
        try {
          const current = uiSessionService && uiSessionService.adapter && uiSessionService.adapter.current
          if (current && typeof current.subscribe === 'function') unsubscribe = current.subscribe(sync)
        } catch {}
        return function () {
          if (typeof unsubscribe === 'function') unsubscribe()
        }
      }, [])
      return sessionId
    }

    function makeOnCell(game, moves, selected, setSelected, busy, rpc) {
      return function (col, row) {
        if (busy || !game || game.status !== 'playing' || game.turn !== 'red') return
        if (selected) {
          const found = moves.find(function (move) {
            return move.fromRC[0] === selected.col && move.fromRC[1] === selected.row && move.toRC[0] === col && move.toRC[1] === row
          })
          if (found) {
            setSelected(null)
            rpc('/move', { from: found.from, to: found.to })
            return
          }
        }
        const piece = game.board[row] && game.board[row][col]
        if (piece && piece.s === 'red') setSelected(samePoint(selected, { col, row }) ? null : { col, row })
        else setSelected(null)
      }
    }

    const SKINS = { jade: ['#dce9d5','#25604f'], night: ['#f1cd90','#243750'], wood: ['#eed2a0','#8f482b'] }
    const SKIN_KEY = 'dsh-xiangqi:skin'
    const SOUND_KEY = 'dsh-xiangqi:sound'
    function preference(key, value) {
      try {
        if (value === undefined) return localStorage.getItem(key)
        localStorage.setItem(key, value)
      } catch {}
    }

    // Short, locally synthesized wood taps. Audio is only unlocked by a gesture.
    function useMoveSound(game, onError) {
      const [enabled, setEnabled] = React.useState(() => preference(SOUND_KEY) === 'on')
      const ctx = React.useRef(null)
      const prior = React.useRef(game)
      function tap(capture) {
        const audio = ctx.current
        if (!audio || audio.state !== 'running') return
        const now = audio.currentTime
        for (const [frequency, volume, decay] of [[480,.22,.074],[875,.09,.046],[1790,.055,.027]]) {
          const osc = audio.createOscillator(), gain = audio.createGain()
          osc.frequency.value = capture ? frequency * .76 : frequency
          gain.gain.setValueAtTime(volume, now)
          gain.gain.exponentialRampToValueAtTime(.0001, now + decay)
          osc.connect(gain).connect(audio.destination)
          osc.start(now)
          osc.stop(now + decay)
        }
      }
      function unlock() {
        try {
          const Audio = window.AudioContext || window.webkitAudioContext
          if (!ctx.current) ctx.current = new Audio()
          const audio = ctx.current
          if (audio.state !== 'running') audio.resume().catch(onError)
          return true
        } catch { onError(); return false }
      }
      React.useEffect(() => () => {
        if (ctx.current) ctx.current.close().catch(() => {})
        ctx.current = null
      }, [])
      React.useEffect(() => {
        const old = prior.current
        prior.current = game
        if (enabled && game && old && old.startedAt === game.startedAt && game.history.length > old.history.length) {
          tap(game.history[game.history.length - 1].capture)
        }
      }, [game, enabled])
      return {
        enabled,
        arm() { if (enabled && (!ctx.current || ctx.current.state !== 'running')) unlock() },
        toggle() {
          if (!enabled && !unlock()) return
          preference(SOUND_KEY, enabled ? 'off' : 'on')
          setEnabled(!enabled)
          if (!enabled) tap(false)
        },
      }
    }

    function MoveLog({ game, t, ply, seek, notation, notify, busy }) {
      const rows = React.useRef(null)
      const count = game.history.length
      React.useLayoutEffect(() => {
        const box = rows.current
        if (!box) return
        const active = box.querySelector('[aria-current=step]')
        if (!active) { box.scrollTop = 0; return }
        const rect = active.getBoundingClientRect(), bounds = box.getBoundingClientRect()
        if (rect.top < bounds.top) box.scrollTop += rect.top - bounds.top - 1
        if (rect.bottom > bounds.bottom) box.scrollTop += rect.bottom - bounds.bottom + 1
      }, [ply, count])
      function arrow(name, target) {
        return h('button', { type: 'button', className: 'xq-arrow', title: t(name), 'aria-label': t(name),
          disabled: busy || target === ply || target < 0 || target > count || notation[target - 1] === '—',
          onClick: () => seek(target) }, icon(name))
      }
      async function copy() {
        const lines = []
        for (let i = 0; i < count; i += 2) {
          lines.push((1 + i / 2) + '. ' + notation.slice(i, i + 2).join('  '))
        }
        try { await navigator.clipboard.writeText(lines.join('\n')); notify(t('copied')) }
        catch { notify(t('copyError')) }
      }
      function move(index) {
        const step = game.history[index]
        if (!step) return null
        const label = t(step.side) + ' ' + notation[index] + ' · ' + step.from + ' → ' + step.to
        return h('button', { type: 'button', className: 'xq-ply ' + step.side,
          title: label, 'aria-label': label, 'aria-current': ply === index + 1 ? 'step' : undefined,
          disabled: busy || notation[index] === '—', onClick: () => seek(index + 1) },
          notation[index], step.capture ? h('small', null, t('take') + glyphOf({ t: step.capture, s: step.side === 'red' ? 'black' : 'red' })) : null)
      }
      const entries = []
      for (let i = 0; i < count; i += 2) {
        entries.push(h('div', { key: i, className: 'xq-row' }, h('small', null, i / 2 + 1), move(i), move(i + 1)))
      }
      return h('section', { className: 'xq-log' },
        h('div', { className: 'xq-loghead' }, h('strong', null, t('history')),
          h('span', { className: 'xq-count' }, ply + ' / ' + count),
          arrow('first', 0), arrow('prev', ply - 1), arrow('next', ply + 1), arrow('last', count),
          h('button', { type: 'button', className: 'xq-arrow', title: t('copy'), 'aria-label': t('copy'),
            disabled: !count || notation.includes('—'), onClick: copy }, icon('copy', 14))),
        notation.includes('—') ? h('div', { className: 'xq-alert' }, t('noReview')) : null,
        count ? h('div', { className: 'xq-rows', ref: rows }, entries) : h('div', { className: 'xq-empty' }, t('logHint')))
    }

    function ChessTable({ t, sessionId, main, redirect }) {
      const state = useGameState(sessionId, 1200)
      const game = state.state.game
      const [skin, setSkin] = React.useState(() => {
        const saved = preference(SKIN_KEY)
        return Object.hasOwn(SKINS, saved) ? saved : 'jade'
      })
      const [picker, setPicker] = React.useState(false)
      const [confirm, setConfirm] = React.useState(null)
      const [review, setReview] = React.useState(null)
      const [notice, setNotice] = React.useState('')
      React.useEffect(() => {
        if (!notice) return
        const timer = setTimeout(() => setNotice(''), 2300)
        return () => clearTimeout(timer)
      }, [notice])
      const sound = useMoveSound(game, () => setNotice(t('soundError')))
      const count = game ? game.history.length : 0
      const playing = game && game.status === 'playing'
      const notation = React.useMemo(() => buildNotation(game), [game])
      const preview = React.useMemo(() => ({ board: openingBoard(), history: [], status: 'preview' }), [])
      const reviewing = Boolean(review && game && review.id === game.startedAt && review.ply < count &&
        review.prefix === JSON.stringify(game.history.slice(0, review.ply)))
      const ply = reviewing ? review.ply : count
      const shown = React.useMemo(() => reviewing ? replayPosition(game, ply) : game || preview, [game, reviewing, ply])
      const locked = state.busy || !state.loaded || state.offline || !sessionId
      const selected = playing && game.turn === 'red' && !reviewing && !confirm ? state.selected : null
      const moves = state.state.moves || []
      const choices = selected ? moves.filter(m => m.fromRC[0] === selected.col && m.fromRC[1] === selected.row).length : 0
      React.useEffect(() => {
        setConfirm(null)
        state.setSelected(null)
      }, [game])
      React.useEffect(() => { if (!reviewing) setReview(null) }, [reviewing])
      function seek(target) {
        state.setSelected(null)
        setConfirm(null)
        setReview(target < count ? { ply: target, id: game.startedAt, count,
          prefix: JSON.stringify(game.history.slice(0, target)) } : null)
      }
      function act(action) {
        state.setSelected(null)
        if ((action === 'resign' || action === 'restart') && !confirm) {
          setConfirm(action)
          return
        }
        setConfirm(null)
        if (action === 'restart' || action === 'start') state.rpc('/new', { announce: true })
        else state.rpc('/' + action, {})
      }
      function tool(name, label, click, extra) {
        return h('button', { type: 'button', title: t(label), 'aria-label': t(label), className: 'xq-tool',
          onClick: click, ...extra }, icon(name, 17))
      }
      function button(label, symbol, click, cls = '', disabled = locked) {
        return h('button', { type: 'button', className: 'xq-btn ' + cls, onClick: click, disabled },
          symbol && icon(symbol, 15), t(label))
      }
      const status = statusSummary(game, t, '')
      const statusText = !sessionId ? t('noSession') : !state.loaded ? t('waiting') :
        reviewing ? t('review') + ' · ' + (ply ? notation[ply - 1] : t('initial')) :
        playing && game.check ? (game.turn === 'red' ? t('checkRed') : t('check')) : status.text
      const hint = !sessionId || !state.loaded ? '' : state.busy ? t('pending') :
        reviewing ? (count > review.count ? t('reviewNew') : playing ? t('reviewHint') : t('endHint')) :
        !game ? t('startHint') : !playing ? (['checkmate','stalemate'].includes(game.reason) ? t(game.reason) : t('endHint')) :
        game.turn === 'black' ? t('hintBlack') : selected ? (choices ? glyphOf(game.board[selected.row][selected.col]) + ' · ' + choices + ' ' + t('selectHint') : t('zero')) : t('moveHint')
      const onCell = makeOnCell(game, moves, selected, state.setSelected, locked || reviewing || confirm, state.rpc)
      const turn = playing && !reviewing ? game.turn : 'neutral'
      const round = Math.max(1, Math.ceil((ply + (playing && !reviewing ? 1 : 0)) / 2))
      return h('div', { className: 'xq-host' },
        h('style', null, CSS),
        h('div', { className: 'xq-shell', 'data-skin': skin, onPointerDown: sound.arm,
          onKeyDown: e => {
            if (e.key === 'Escape') { state.setSelected(null); setConfirm(null); setPicker(false); setReview(null) }
          } },
          h('header', { className: 'xq-mast' }, h(Mountains),
            h('div', { className: 'xq-name' }, h('span', { className: 'xq-seal', 'aria-hidden': true }, '弈'),
              h('strong', { title: t('title') }, t('brand'))),
            h('div', { className: 'xq-tools' },
              tool(sound.enabled ? 'on' : 'off', sound.enabled ? 'soundOff' : 'soundOn', sound.toggle, { 'aria-pressed': sound.enabled }),
              tool('paint', 'skin', () => setPicker(!picker), { 'aria-expanded': picker }))),
          picker && h('div', { className: 'xq-skins' }, Object.entries(SKINS).map(([name, colors]) =>
            h('button', { type: 'button', key: name, className: 'xq-skin', 'aria-pressed': skin === name,
              onClick: () => { setSkin(name); preference(SKIN_KEY, name); setPicker(false) } },
              h('span', { className: 'xq-swatch', style: { background: 'linear-gradient(135deg,' + colors[0] + ' 50%,' + colors[1] + ' 50%)' } }), t(name)))),
          h('div', { className: 'xq-state' },
            h('span', { className: 'xq-status ' + (reviewing ? '' : status.tone), role: 'status' },
              h('i', { className: 'xq-indicator ' + turn }), statusText),
            game && h('span', { className: 'xq-round' }, t('round').replace('{n}', round))),
          h('div', { className: 'xq-boardwrap' }, h(Board, { key: game ? game.startedAt : 'preview', game: shown,
            moves: reviewing ? [] : moves, selected, onCell, busy: Boolean(locked || reviewing || confirm) })),
          h('div', { className: 'xq-under', role: 'status' }, notice || hint),
          (state.error || state.offline) && h('div', { className: 'xq-alert', role: 'alert' }, state.offline ? t('offline') : state.error),
          reviewing ? h('div', { className: 'xq-actions' }, button(playing ? 'live' : 'resume', 'last', () => seek(count), 'primary', false)) :
          confirm ? h('div', { className: 'xq-confirm' },
            h('span', null, t(confirm === 'restart' ? 'confirmRestart' : 'confirmResign')),
            button('cancel', null, () => setConfirm(null), '', false), button('ok', null, () => act(confirm), 'warn')) :
          h('div', { className: 'xq-actions' }, !playing && button('start', 'play', () => act('start'), 'primary'),
            playing && button('undo', 'undo', () => act('undo'), '', locked || !game.canUndo),
            playing && game.turn === 'black' && button('nudge', 'bell', () => act('nudge'), 'primary'),
            playing && button('restart', 'restart', () => act('restart')),
            playing && button('resign', 'flag', () => act('resign'), 'warn')),
          game && h(MoveLog, { game, t, ply, seek, notation, notify: setNotice, busy: state.busy }),
          main && h('div', null, h('div', { className: 'xq-under' }, redirect),
            h('div', { className: 'xq-actions' }, button('openBoard', null, openBoardInSidebar, '', false),
              button('backToChat', null, backToChatFn, '', false)))))
    }

    function MainBoard(props) {
      const t = props.t || translate
      const sessionId = useCurrentSessionId()
      const [redirect, setRedirect] = React.useState('')
      React.useEffect(() => {
        const first = setTimeout(() => {
          backToChatFn()
          setTimeout(() => setRedirect(openBoardFn() ? t('redirecting') : t('redirectFailed')), 320)
        }, 60)
        return () => clearTimeout(first)
      }, [])
      return h('div', { className: 'xq-page' }, h(ChessTable, { key: sessionId, sessionId, t, main: true, redirect }))
    }

    function RightbarBoard(props) {
      const sessionId = props.sessionId || ''
      return h('div', { className: 'xq-rail' },
        h(ChessTable, { key: sessionId, sessionId, t: props.t || translate }))
    }

    /** 左侧栏面板列表里的小图标。 */
    function PanIcon(props) {
      const size = (props && props.size) || 16
      const active = Boolean(props && props.active)
      const color = active ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-secondary)'
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        className: 'xq-icon',
        'aria-hidden': true,
        fill: 'none',
        stroke: color,
        strokeWidth: 1.6,
      },
        h('circle', { key: 'disc', cx: 12, cy: 12, r: 9 }),
        h('circle', { key: 'ring', cx: 12, cy: 12, r: 6.4, strokeWidth: 1.1 }),
        h('path', { key: 'cross', d: 'M12 8.2v7.6M8.2 12h7.6', strokeWidth: 1.2, opacity: 0.75 }),
      )
    }

    return {
      inject: ['slots', 'layout'],
      apply(ctx) {
        const locale = ctx.get('locale')
        if (locale && typeof locale.register === 'function') {
          try {
            locale.register('dsh-xiangqi', 'zh', ZH)
            locale.register('dsh-xiangqi', 'en', EN)
          } catch (error) {
            console.error('[dsh-xiangqi] locale registration failed:', error)
          }
        }
        let bound = null
        if (locale && typeof locale.bind === 'function') {
          try { bound = locale.bind('dsh-xiangqi') } catch {}
        }
        translate = bound || function (key) {
          const active = locale && typeof locale.getSnapshot === 'function' ? locale.getSnapshot().active : 'zh'
          const dict = active === 'en' ? EN : ZH
          return dict[key] || EN[key] || key
        }

        uiSessionService = ctx.get('uiSession') || null
        if (!uiSessionService) {
          ctx.inject(['uiSession'], function (sessionCtx) {
            uiSessionService = sessionCtx.get('uiSession')
          })
        }

        let sidebarRight = ctx.get('sidebarRight') || null
        const layout = ctx.get('layout') || null

        function registerTabType(registry) {
          if (!registry || typeof registry.register !== 'function') return
          try {
            ctx.effect(function () {
              return registry.register({
                id: TAB_ID,
                kind: TAB_KIND,
                priority: 'extension',
                title: function () { return translate('title') },
              })
            }, 'dsh-xiangqi: rightbar tab type')
          } catch (error) {
            console.error('[dsh-xiangqi] register rightbar tab type failed:', error)
          }
        }

        const initialRegistry = ctx.get('sidebarRightTabs') || null
        registerTabType(initialRegistry)
        if (!initialRegistry || !sidebarRight) {
          ctx.inject(['sidebarRightTabs', 'sidebarRight'], function (rightCtx) {
            const registry = rightCtx.get('sidebarRightTabs')
            sidebarRight = rightCtx.get('sidebarRight') || sidebarRight
            if (!initialRegistry) registerTabType(registry)
          })
        }

        /** 把棋盘放进右侧栏；返回是否成功发起。 */
        openBoardFn = function () {
          const info = { stage: 'openBoard' }
          try {
            info.expandedBefore = sidebarRight && typeof sidebarRight.isExpanded === 'function' ? sidebarRight.isExpanded() : null
          } catch {}
          try {
            if (layout && typeof layout.openRightbar === 'function') {
              layout.openRightbar(false, false)
              info.openRightbar = 'ok'
            } else {
              info.openRightbar = 'missing'
            }
          } catch (error) {
            info.openRightbar = 'throw:' + String((error && error.message) || error)
          }
          let opened = false
          const intendedSession = sessionOf()
          const attempt = function (delay) {
            if (opened || (intendedSession && sessionOf() !== intendedSession)) return
            try {
              if (sidebarRight && typeof sidebarRight.openTab === 'function') {
                sidebarRight.openTab(TAB_KIND)
                const id = sessionOf()
                opened = !id || typeof sidebarRight.tabsIn !== 'function' ||
                  sidebarRight.tabsIn(id).some(tab => tab.kind === TAB_KIND)
                info['openTab@' + delay] = 'ok'
              } else {
                info['openTab@' + delay] = sidebarRight ? 'no-openTab' : 'no-service'
              }
            } catch (error) {
              info['openTab@' + delay] = 'throw:' + String((error && error.message) || error)
            }
          }
          attempt(0)
          setTimeout(function () { attempt(150) }, 150)
          setTimeout(function () { attempt(500) }, 500)
          setTimeout(function () { attempt(1200) }, 1200)
          setTimeout(function () { attempt(2400) }, 2400)
          try {
            info.expandedAfter = sidebarRight && typeof sidebarRight.isExpanded === 'function' ? sidebarRight.isExpanded() : null
            info.tabsIn = sidebarRight && typeof sidebarRight.tabsIn === 'function' && sessionOf() ? sidebarRight.tabsIn(sessionOf()).length : null
          } catch (error) {
            info.tabsIn = 'throw:' + String((error && error.message) || error)
          }
          info.sessionId = sessionOf() || ''
          postDiag(info)
          return opened
        }

        /** 主面板切回对话。 */
        backToChatFn = function () {
          const info = { stage: 'back' }
          if (!layout || typeof layout.selectPanel !== 'function') {
            info.selectPanel = 'missing'
            postDiag(info)
            return false
          }
          try {
            layout.selectPanel(null)
            info.selectPanel = 'null-ok'
          } catch (error) {
            info.selectPanel = 'null-throw:' + String((error && error.message) || error)
          }
          postDiag(info)
          return true
        }

        debugStatus = '[layout=' + Boolean(layout) +
          ' selectPanel=' + Boolean(layout && typeof layout.selectPanel === 'function') +
          ' right=' + Boolean(sidebarRight) +
          ' openTab=' + Boolean(sidebarRight && typeof sidebarRight.openTab === 'function') + ']'

        postDiag({
          stage: 'apply',
          layout: Boolean(layout),
          selectPanel: Boolean(layout && typeof layout.selectPanel === 'function'),
          openRightbar: Boolean(layout && typeof layout.openRightbar === 'function'),
          right: Boolean(sidebarRight),
          openTab: Boolean(sidebarRight && typeof sidebarRight.openTab === 'function'),
          tabs: Boolean(initialRegistry),
        })

        const slots = ctx.get('slots')
        if (!slots) return

        // 主区域页面：点击左侧栏入口后显示，可把棋盘常驻到右侧栏。
        slots.inject('main', function () {
          return slots.register({
            name: 'main',
            key: PANEL_KEY,
            inject: function () { return { t: translate } },
          }, MainBoard)
        })

        // 右侧栏 tab 正文：保留常驻棋盘。
        slots.inject('sidebar.right.pane.tab', function () {
          return slots.register({
            name: 'sidebar.right.pane.tab',
            key: TAB_ID,
            inject: function (sessionId) {
              return typeof sessionId === 'string' && sessionId
                ? { t: translate, sessionId } : { t: translate }
            },
          }, RightbarBoard)
        })

        // 左侧栏「插件 / 插件市场 / 自动化任务」那一排的入口。
        slots.inject('sidebar.panellist', function () {
          return slots.register({
            name: 'sidebar.panellist',
            id: PANEL_KEY,
            order: 20,
            label: function () { return translate('title') },
          }, PanIcon)
        })
      },
    }
  },
})
