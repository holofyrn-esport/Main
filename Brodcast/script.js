(() => {
  const $ = id => document.getElementById(id);
  const logo = (letters, color) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 3 92 22 83 70 50 97 17 70 8 22Z" fill="#090a0d" stroke="${color}" stroke-width="5"/><path d="M50 13 81 27 74 65 50 85 26 65 19 27Z" fill="#17191d" stroke="${color}" stroke-width="2"/><text x="50" y="61" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="34" fill="${color}">${letters}</text></svg>`)}`;
  const defaults = {homeName:'HOLOFYRN',homeTag:'ESPORTS',awayName:'KARMINE CORP',awayTag:'',homeLogo:logo('HF','#f31830'),awayLogo:logo('KC','#a71930'),homeColor:'#f31830',awayColor:'#a71930',bestOf:5,seriesWins:[0,0],lastSeriesResult:null,endedMatches:[],seriesPlayerStats:{},language:'hu'};
  let settings = {...defaults};
  try { settings={...settings,...JSON.parse(localStorage.getItem('holofyrnHubTeams')||'{}')}; } catch {}
  // Migrate the previous default cyan so existing users see the HoloFyrn palette too.
  if(settings.awayColor?.toLowerCase()==='#10b9e9')settings.awayColor=defaults.awayColor;
  if(settings.awayLogo?.includes(encodeURIComponent('#10b9e9')))settings.awayLogo=defaults.awayLogo;
  if(!['hu','en'].includes(settings.language))settings.language='hu';
  if(![3,5,7].includes(Number(settings.bestOf)))settings.bestOf=5;else settings.bestOf=Number(settings.bestOf);
  if(!Array.isArray(settings.seriesWins))settings.seriesWins=[0,0];
  settings.seriesWins=settings.seriesWins.slice(0,2).map(value=>Math.max(0,Number(value)||0));while(settings.seriesWins.length<2)settings.seriesWins.push(0);
  if(!Array.isArray(settings.endedMatches))settings.endedMatches=[];
  let socket, retryTimer, connected=false, hasGameData=false, goalTimer, lastGoalEvent=null, lastReplayEndedAt=0;
  const match = {homeScore:0,awayScore:0,clock:'--:--',overtime:false,players:[[],[]],watchedPlayer:null,lastScorer:'',winner:null,replaying:false,replayGoal:null};
  const boostDisplays=new Map();
  setInterval(()=>{
    for(const prefix of ['','out-'])for(let team=0;team<2;team++){
      const target=$(prefix+(team===0?'home':'away')+'-players');if(!target)continue;
      (match.players[team]||[]).forEach(player=>{
        const key=`${team}:${player.Name||''}`,state=boostDisplays.get(key),row=target.querySelector(`[data-boost-key="${CSS.escape(key)}"]`);
        if(!state||!row)return;
        if(Math.abs(state.value-state.target)<.01)return;
        state.value+=Math.sign(state.target-state.value)*Math.min(1,Math.abs(state.target-state.value));
        const value=Math.round(state.value),number=row.querySelector('small'),fill=row.querySelector('i'),track=row.querySelector('.player-boost-track');
        if(number)number.textContent=value;if(fill)fill.style.width=`${value}%`;if(track)track.setAttribute('aria-valuenow',String(value));
      });
    }
  },30);
  const safeImage=(img,src)=>{if(!img)return;img.src=src||'';img.style.visibility=src?'visible':'hidden'};
  function renderPlayerLists(){
    const safe=value=>escapeHtml(value??'');
    const demo=!hasGameData&&!new URLSearchParams(location.search).has('overlay');
    const previewPlayers=[[
      {Name:'ATOW',Boost:22},{Name:'JUICY',Boost:45},{Name:'VATIRA',Boost:6}
    ],[
      {Name:'APPARENTLYJACK',Boost:0},{Name:'JOYO',Boost:58},{Name:'SEIKOO',Boost:89}
    ]];
    for(const prefix of ['','out-']) for(let team=0;team<2;team++){
      const side=team===0?'home':'away',target=$(prefix+(team===0?'home':'away')+'-players'),card=target?.closest('.team-stats');
      const players=demo&&prefix===''?previewPlayers[team]:(match.players[team]||[]);
      if(card)card.classList.toggle('is-hidden',players.length===0);
      if(!target)continue;
      const rows=players.map(player=>{
        const targetBoost=Math.max(0,Math.min(100,Number(player.Boost)||0)),key=`${team}:${player.Name||''}`;
        let state=boostDisplays.get(key);if(!state)state={value:targetBoost,target:targetBoost};state.target=targetBoost;boostDisplays.set(key,state);
        const boost=Math.round(state.value);
        return `<div class="player-boost-row" data-boost-key="${safe(key)}"><b title="${safe(player.Name)}">${safe(player.Name||'PLAYER')}</b><span class="player-boost-track" role="meter" aria-label="${safe(player.Name)} boost" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${boost}"><i style="width:${boost}%"></i></span><small>${boost}</small></div>`;
      }).join('');
      if(target.innerHTML!==rows)target.innerHTML=rows;
      if(card)card.style.setProperty('--player-color',settings[side+'Color']||defaults[side+'Color']);
    }
  }
  function updateSettings({publishCloud=true}={}){
    document.documentElement.style.setProperty('--home-color',settings.homeColor);
    document.documentElement.style.setProperty('--away-color',settings.awayColor);
    for(const side of ['home','away']){
      const cap=side[0].toUpperCase()+side.slice(1), name=settings[side+'Name']||`${cap} team`, color=settings[side+'Color']||defaults[side+'Color'], src=settings[side+'Logo']||'';
      const nameInput=$(`${side}-name`), colorInput=$(`${side}-color`);
      if(nameInput)nameInput.value=settings[side+'Name']||'';
      const tagInput=$(`${side}-tag`);if(tagInput)tagInput.value=settings[side+'Tag']||'';
      if(colorInput){colorInput.value=color;$(`${side}-color-value`).textContent=color.toUpperCase()}
      const swatch=$(`${side}-swatch`);if(swatch)swatch.style.backgroundColor=color;
      safeImage($(`${side}-thumb`),src);
      document.querySelectorAll(`[data-team-name="${side}"]`).forEach(el=>el.textContent=name);
      document.querySelectorAll(`[data-team-logo="${side}"]`).forEach(el=>safeImage(el,src));
    }
    saveSettings();
    render();
    updateLanguageButtons();
    if(publishCloud)window.hubCloud?.publish({...settings});
  }
  function render(){
    const names={home:settings.homeName||'HOME',away:settings.awayName||'AWAY'};
    const ids={home:['hud-home-logo','out-home-logo'],away:['hud-away-logo','out-away-logo']};
    for(const side of ['home','away']){
      document.querySelectorAll(`[data-team-name="${side}"]`).forEach(el=>el.textContent=names[side]);
      ids[side].forEach(id=>safeImage($(id),settings[side+'Logo']));
    }
    ['hud-home-name','out-home-name'].forEach(id=>{if($(id))$(id).textContent=names.home});
    ['hud-away-name','out-away-name'].forEach(id=>{if($(id))$(id).textContent=names.away});
    for(const side of ['home','away']){for(const id of [`hud-${side}-tag`,`out-${side}-tag`]){const el=$(id);if(el){el.textContent=settings[side+'Tag']||'';el.classList.toggle('is-hidden',!settings[side+'Tag']?.trim())}}}
    const previewDemo=!hasGameData&&!new URLSearchParams(location.search).has('overlay');
    const vals={'hud-home-score':previewDemo?2:match.homeScore,'out-home-score':match.homeScore,'hud-away-score':previewDemo?1:match.awayScore,'out-away-score':match.awayScore,'hud-clock':previewDemo?'2:52':match.clock,'out-clock':match.clock};
    Object.entries(vals).forEach(([id,value])=>{const el=$(id);if(el)el.textContent=value});
    for(const id of ['hud-overtime','out-overtime'])$(id)?.classList.toggle('is-hidden',!match.overtime);
    renderPlayerLists();
    renderWatchedPlayer();
    const language=new URLSearchParams(location.search).get('lang')||settings.language;
    const targetWins=Math.ceil(Number(settings.bestOf)/2),gameNumber=settings.seriesWins[0]+settings.seriesWins[1]+1;
    const gameWord=language==='en'?'GAME':'MECCS';
    const seriesLabel=settings.seriesWins[0]>=targetWins?(language==='en'?`${names.home} WINS SERIES`:`${names.home} NYERI A SOROZATOT`):settings.seriesWins[1]>=targetWins?(language==='en'?`${names.away} WINS SERIES`:`${names.away} NYERI A SOROZATOT`):`${gameWord} ${gameNumber} · BO${settings.bestOf}`;
    for(const prefix of ['','out-']){
      const format=$(prefix+'hud-series-label');if(format)format.textContent=`${gameWord} ${gameNumber}`;
      const boLabel=$(prefix+'hud-bo-label');if(boLabel)boLabel.textContent=`BO${settings.bestOf}`;
      const gameLabel=$(prefix+'series-game');if(gameLabel){gameLabel.textContent=seriesLabel;gameLabel.style.color=settings.seriesWins[0]>=targetWins?settings.homeColor:settings.seriesWins[1]>=targetWins?settings.awayColor:''}
      const homeLabel=$(prefix+'series-home-name'),awayLabel=$(prefix+'series-away-name');if(homeLabel)homeLabel.textContent=names.home;if(awayLabel)awayLabel.textContent=names.away;
      drawSeriesDots($(prefix+'series-home-dots'),settings.seriesWins[0],targetWins,settings.homeColor);
      drawSeriesDots($(prefix+'series-away-dots'),settings.seriesWins[1],targetWins,settings.awayColor);
    }
    document.querySelectorAll('[data-bestof]').forEach(button=>{const selected=Number(button.dataset.bestof)===Number(settings.bestOf);button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected))});
    const stateLabel=$('preview-data-state');if(stateLabel){stateLabel.textContent=hasGameData?'LIVE':'VÁRAKOZÁS';stateLabel.classList.toggle('is-live',hasGameData)}
    renderScene();
  }
  // Stats API sends UpdateState continuously. Keep that hot path to text/style
  // updates; rebuilding the full HUD and scene on every packet causes layout churn.
  let lastSceneTick=0,livePlayerKey='';
  function setTextIfChanged(id,value){const el=$(id),text=String(value);if(el&&el.textContent!==text)el.textContent=text}
  function renderLiveHud(){
    for(const [id,value] of Object.entries({'hud-home-score':match.homeScore,'out-home-score':match.homeScore,'hud-away-score':match.awayScore,'out-away-score':match.awayScore,'hud-clock':match.clock,'out-clock':match.clock}))setTextIfChanged(id,value);
    for(const id of ['hud-overtime','out-overtime'])$(id)?.classList.toggle('is-hidden',!match.overtime);
    renderPlayerLists();
    renderWatchedPlayer();
    const state=$('preview-data-state');if(state){const label=hasGameData?'LIVE':'VÁRAKOZÁS';setTextIfChanged('preview-data-state',label);state.classList.toggle('is-live',hasGameData)}
    // Game HUD does not need scene rendering. Other scene layouts refresh at 4 Hz.
    // Non-game screens contain tables and artwork. Rebuilding their entire DOM
    // four times a second while the Stats API streams updates wastes CPU in OBS.
    if(screenMode!=='game'&&Date.now()-lastSceneTick>=1000){lastSceneTick=Date.now();renderScene()}
  }
  let screenMode=new URLSearchParams(location.search).get('screen')||'game';
  if(!Number(settings.startAt))settings.startAt=Date.now()+10*60*1000;
  const startControl=document.createElement('label');startControl.className='start-time-control';startControl.style.cssText='display:flex;align-items:center;gap:8px;margin-top:10px;color:#aeb2bb;font-size:9px';startControl.innerHTML='Adás kezdési ideje <input type="datetime-local" style="padding:6px;background:#17191f;border:1px solid #343740;border-radius:3px;color:#fff;font-size:10px">';
  const startInput=startControl.querySelector('input');startInput.value=new Date(Number(settings.startAt)-new Date(Number(settings.startAt)).getTimezoneOffset()*60000).toISOString().slice(0,16);
  startInput.addEventListener('change',()=>{settings.startAt=new Date(startInput.value).getTime();saveSettings();renderScene()});
  document.querySelector('.screen-picker')?.append(startControl);
  setInterval(()=>{if(screenMode==='intermission')renderScene()},1000);
  function renderWatchedPlayer(){
    const previewDemo=!hasGameData&&!new URLSearchParams(location.search).has('overlay');
    for(const prefix of ['hud-','out-']){
      const player=previewDemo&&prefix==='hud-'?{Name:'JUICY',TeamNum:0,Score:482,Goals:2,Assists:1,Saves:2,Shots:4,Boost:67}:match.watchedPlayer;
      const panel=$(prefix+'player-pov'),boost=$(prefix+'pov-boost');
      panel?.classList.toggle('is-hidden',!player);boost?.classList.toggle('is-hidden',!player);
      if(!player)continue;
      const color=Number(player.TeamNum)===1?settings.awayColor:settings.homeColor;
      panel.style.setProperty('--pov-color',color);boost.style.setProperty('--pov-color',color);
      const teamName=Number(player.TeamNum)===1?(settings.awayName||'AWAY'):(settings.homeName||'HOME');
      for(const [key,value] of Object.entries({name:player.Name||'PLAYER',score:player.Score,goals:player.Goals,assists:player.Assists,saves:player.Saves,shots:player.Shots,'boost-value':player.Boost}))setTextIfChanged(prefix+'pov-'+key,key==='name'?value:Math.round(Number(value)||0));
      setTextIfChanged(prefix+'pov-team',teamName);
      const teamLabel=$(prefix+'pov-team');if(teamLabel)teamLabel.style.color=color;
      boost.style.setProperty('--pov-boost',`${Math.max(0,Math.min(100,Number(player.Boost)||0))}%`);
    }
  }
  function renderScene(){
    const sceneTargets=[$('broadcast-scene'),$('preview-broadcast-scene')].filter(Boolean);if(!sceneTargets.length)return;
    const queryLanguage=new URLSearchParams(location.search).get('lang');
    const language=queryLanguage==='en'||queryLanguage==='hu'?queryLanguage:(settings.language==='en'?'en':'hu');
    const names=[settings.homeName||'HOME',settings.awayName||'AWAY'],colors=[settings.homeColor,settings.awayColor];
    const previewDemo=!hasGameData&&!new URLSearchParams(location.search).has('overlay');
    const demoPlayers=[
      {Name:'JUICY',Score:482,Goals:2,Assists:1,Saves:2,Shots:4,Demolitions:1,TeamNum:0},
      {Name:'ATOW',Score:365,Goals:1,Assists:1,Saves:1,Shots:3,Demolitions:0,TeamNum:0},
      {Name:'VATIRA',Score:297,Goals:0,Assists:0,Saves:3,Shots:2,Demolitions:1,TeamNum:0},
      {Name:'JOYO',Score:428,Goals:2,Assists:0,Saves:1,Shots:5,Demolitions:0,TeamNum:1},
      {Name:'SEIKOO',Score:344,Goals:1,Assists:1,Saves:2,Shots:3,Demolitions:1,TeamNum:1},
      {Name:'APPARENTLYJACK',Score:251,Goals:0,Assists:1,Saves:2,Shots:2,Demolitions:0,TeamNum:1}
    ];
    const displayPlayers=previewDemo?demoPlayers:match.players.flat(),displayClock=previewDemo?'2:52':match.clock;
    const displayScores=previewDemo?[2,1]:[match.homeScore,match.awayScore],displayWinner=previewDemo?0:match.winner;
    const safe=value=>escapeHtml(value??'');
    const all=displayPlayers,players=all.slice().sort((a,b)=>(Number(b.Score)||0)-(Number(a.Score)||0));
    const seriesPlayers=(previewDemo?demoPlayers:Object.values(settings.seriesPlayerStats||{})).slice().sort((a,b)=>(Number(b.Score)||0)-(Number(a.Score)||0));    const matchTeams=[0,1].map(team=>displayPlayers.filter(player=>Number(player.TeamNum)===team));
    const postgameTeam=i=>{const side=i?'away':'home',teamPlayers=matchTeams[i],tag=(settings[side+'Tag']||'').trim(),labels=language==='en'?['GOALS','ASSISTS','SAVES']:['GÓL','GÓLPASSZ','VÉDÉS'];return `<section class="postgame-side" style="--team:${colors[i]}"><header class="postgame-team-name"><img src="${safe(settings[side+'Logo'])}" alt=""><h2>${safe(names[i])}${tag?` <span>${safe(tag)}</span>`:''}</h2><strong>${displayScores[i]}</strong></header><div class="postgame-player-list" style="--player-count:${Math.max(1,teamPlayers.length)}">${teamPlayers.map(player=>`<article class="postgame-player"><h3>${safe(player.Name||'PLAYER')}</h3><div><span><b>${Number(player.Goals)||0}</b>${labels[0]}</span><span><b>${Number(player.Assists)||0}</b>${labels[1]}</span><span><b>${Number(player.Saves)||0}</b>${labels[2]}</span></div></article>`).join('')||`<p class="postgame-empty">${language==='en'?'Waiting for player stats from the Stats API.':'Játékosadatokra várunk a Stats API-ból.'}</p>`}</div></section>`};
    const seriesTable=seriesPlayers.map(p=>`<tr><td>${safe(p.Name)}</td><td>${p.Score||0}</td><td>${p.Goals||0}</td><td>${p.Assists||0}</td><td>${p.Saves||0}</td><td>${p.Shots||0}</td></tr>`).join('');
    const statsTable=players.map(p=>`<tr><td>${safe(p.Name)}</td><td>${Number(p.Score)||0}</td><td>${Number(p.Goals)||0}</td><td>${Number(p.Assists)||0}</td><td>${Number(p.Saves)||0}</td><td>${Number(p.Shots)||0}</td></tr>`).join('');
    const teamBlock=i=>`<article class="scene-team" style="--team:${colors[i]}"><img src="${safe(settings[i?'awayLogo':'homeLogo'])}" alt=""><h2>${safe(names[i])}</h2><strong>${displayScores[i]}</strong></article>`;
    const scenes={game:'',goal:`<div class="scene-card goal-card"><small>ROCKET LEAGUE · GOAL</small><h1>GÓL!</h1><p>${safe(previewDemo?'JUICY':match.lastScorer||'Várakozás a gólra')}</p><b>${safe(displayClock)}</b></div>`,win:`<div class="scene-card winner-card"><small>MECCS VÉGE</small><h1>GYŐZTES</h1>${displayWinner===null?'<p>A győztes a meccs végén jelenik meg.</p>':teamBlock(displayWinner)}<p>${safe(displayWinner===null?'':names[displayWinner])}</p></div>`,postgame:`<section class="postgame-card"><header class="postgame-title"><div><small>OFFICIAL BROADCAST Â· ${safe(displayClock)}</small><h1>MECCS STATISZTIKĂK</h1></div><b>ROCKET LEAGUE</b></header><div class="postgame-teams">${postgameTeam(0)}${postgameTeam(1)}</div></section>`,series:`<div class="scene-card"><small>POST SERIES · BO${settings.bestOf}</small><h1>SOROZAT STATISZTIKÁK</h1><div class="scene-teams">${teamBlock(0)}${teamBlock(1)}</div><div class="series-count">${previewDemo?'2':settings.seriesWins[0]} <i>—</i> ${previewDemo?'1':settings.seriesWins[1]}</div><table><thead><tr><th>JÁTÉKOS</th><th>PONT</th><th>GÓL</th><th>GÓLP.</th><th>VÉDÉS</th><th>LÖVÉS</th></tr></thead><tbody>${seriesTable||'<tr><td colspan="6">Az első meccs után jelennek meg.</td></tr>'}</tbody></table></div>`,mvp:`<div class="scene-card mvp-card"><small>SOROZAT MVP</small><h1>${safe(seriesPlayers[0]?.Name||players[0]?.Name||'MVP')}</h1><p>${seriesPlayers.length?'A sorozat összesített Stats API adatai alapján':'A játékosadatok a Stats API-ból érkeznek.'}</p><div class="mvp-stats">${['Score','Goals','Assists','Saves','Shots','Demolitions'].map((key,i)=>`<span><b>${Number((seriesPlayers[0]||players[0])?.[key])||0}</b>${['PONT','GÓL','GÓLP.','VÉDÉS','LÖVÉS','DEMÓ'][i]}</span>`).join('')}</div></div>`,caster:`<div class="scene-card caster-card"><small>HOLOFYRN BROADCAST</small><h1>CASTER KÉPERNYŐ</h1><div class="scene-teams">${teamBlock(0)}<b class="versus-mark">VS</b>${teamBlock(1)}</div><p>${safe(displayClock)} · GAME ${settings.seriesWins[0]+settings.seriesWins[1]+1} · BO${settings.bestOf}</p><footer>A játékállás és az óra a Rocket League Stats API-ból érkezik.</footer></div>`,intermission:`<div class="scene-card intermission-card"><small>HOLOFYRN ESPORTS</small><h1>SZÜNET</h1><div class="scene-teams">${teamBlock(0)}${teamBlock(1)}</div><p>FOLYTATÁS HAMAROSAN</p><footer>GAME ${settings.seriesWins[0]+settings.seriesWins[1]+1} · BO${settings.bestOf}</footer></div>`};
    let markup=scenes[screenMode]??scenes.game;
    if(screenMode==='mvp'){
      const mvpPlayer=seriesPlayers[0]||players[0],mvpTeam=Number(mvpPlayer?.TeamNum)===1?1:0,mvpSide=mvpTeam?'away':'home',mvpStats=mvpPlayer?[['GOALS','GÓL',mvpPlayer.Goals],['ASSISTS','GÓLPASSZ',mvpPlayer.Assists],['SAVES','VÉDÉS',mvpPlayer.Saves],['SHOTS','LÖVÉS',mvpPlayer.Shots]]:[];
      markup=`<section class="mvp-broadcast" style="--mvp-color:${colors[mvpTeam]}"><div class="mvp-watermark">HOLOFYRN</div><div class="mvp-copy"><header><span>HOLOFYRN ESPORTS</span><b>ROCKET LEAGUE</b></header><div class="mvp-kicker">${language==='en'?'MOST VALUABLE PLAYER':'A MECCS LEGJOBB JÁTÉKOSA'}</div><h1><span>${language==='en'?'MATCH':'MECCS'}</span><strong>MVP</strong></h1><div class="mvp-player-name">${safe(mvpPlayer?.Name||'MVP')}</div><div class="mvp-team-name"><i></i>${safe(names[mvpTeam])}${settings[mvpSide+'Tag']?` <span>${safe(settings[mvpSide+'Tag'])}</span>`:''}</div><div class="mvp-stat-grid">${mvpStats.map(([en,hu,value])=>`<div><b>${Number(value)||0}</b><span>${language==='en'?en:hu}</span></div>`).join('')||`<p>${language==='en'?'Player stats will appear when data arrives.':'A játékosstatisztikák adat érkezésekor jelennek meg.'}</p>`}</div><footer><span>${language==='en'?'OFFICIAL BROADCAST':'HIVATALOS KÖZVETÍTÉS'}</span><b>GAME ${settings.seriesWins[0]+settings.seriesWins[1]+1}</b></footer></div><div class="mvp-hero"><div class="mvp-orbit mvp-orbit-one"></div><div class="mvp-orbit mvp-orbit-two"></div><div class="mvp-ball"><i></i><b></b><em></em></div><div class="mvp-hero-label"><small>HOLOFYRN</small><strong>${safe(mvpPlayer?.Name||'MVP')}</strong><span>PLAYER OF THE MATCH</span></div></div></section>`;
    }
    if(screenMode==='postgame')markup=markup.replace(/<small>[^<]*<\/small><h1>[^<]*<\/h1>/,`<small>${language==='en'?'OFFICIAL BROADCAST':'HIVATALOS KÖZVETÍTÉS'} · ${safe(displayClock)}</small><h1>${language==='en'?'MATCH STATISTICS':'MECCS STATISZTIKÁK'}</h1>`);
    if(screenMode==='win'){
      const winnerIndex=displayWinner??0,winnerSide=winnerIndex?'away':'home',winnerColor=colors[winnerIndex];
      markup=`<section class="winner-victory-card" style="--winner-color:${winnerColor}"><div class="winner-watermark">HOLOFYRN</div><div class="winner-main"><small class="winner-overline">MATCH</small><h1>WINNER</h1><div class="winner-team-boxes"><div class="winner-logo-box"><img src="${safe(settings[winnerSide+'Logo'])}" alt="${safe(names[winnerIndex])} logó"></div><div class="winner-name-box"><span>${language==='en'?'WINNER':'GYŐZTES'}</span><strong>${safe(names[winnerIndex])}</strong><small>${safe(settings[winnerSide+'Tag'])}</small></div></div></div><i class="winner-corner winner-corner-top"></i><i class="winner-corner winner-corner-bottom"></i></section>`;
    }
    if(screenMode==='result'){
      const currentSeriesFinished=settings.seriesWins.some(wins=>wins>=Math.ceil(Number(settings.bestOf)/2));
      const finalWins=previewDemo?[3,2]:(currentSeriesFinished?settings.seriesWins:(settings.lastSeriesResult?.bestOf===settings.bestOf?settings.lastSeriesResult.wins:settings.seriesWins));
      const finalWinner=finalWins[0]===finalWins[1]?null:finalWins[0]>finalWins[1]?0:1;
      const resultTitle=finalWinner===null?(language==='en'?'SERIES COMPLETE':'SOROZAT VÉGE'):names[finalWinner];
      const resultTag=finalWinner===null?'':(settings[finalWinner?'awayTag':'homeTag']||'');
      const resultLabel=finalWinner===null?(language==='en'?'FINAL SERIES SCORE':'VÉGSŐ SOROZATÁLLÁS'):(language==='en'?'WINS THE SERIES':'MEGNYERTE A SOROZATOT');
      const resultTeam=i=>`<div class="final-result-team ${i?'final-result-away':'final-result-home'}" style="--result-team:${colors[i]}"><img src="${safe(settings[i?'awayLogo':'homeLogo'])}" alt=""><div><h2>${safe(names[i])}</h2><small>${safe(settings[i?'awayTag':'homeTag'])}</small></div><strong>${finalWins[i]}</strong></div>`;
      markup=`<section class="final-result-card" style="--winner:${finalWinner===null?'#f31830':colors[finalWinner]};--result-home:${colors[0]};--result-away:${colors[1]}"><div class="final-result-watermark">HOLOFYRN</div><header class="final-result-top"><div class="final-result-brand"><img src="assets/HolologoMAIN.png" alt=""><b>HOLOFYRN</b><small>ESPORTS</small></div><span>${language==='en'?'ROCKET LEAGUE · OFFICIAL':'ROCKET LEAGUE · HIVATALOS'}</span><b>BO${settings.bestOf}</b></header><div class="final-result-copy"><h1>${safe(resultTitle)}${resultTag?` <span>${safe(resultTag)}</span>`:''}</h1><p>${safe(resultLabel)}</p></div><div class="final-result-match">${resultTeam(0)}<div class="final-result-vs"><small>${language==='en'?'SERIES':'SOROZAT'}</small><b>—</b><span>${language==='en'?'FINAL':'VÉGEREDMÉNY'}</span></div>${resultTeam(1)}</div><footer><span>${language==='en'?'OFFICIAL BROADCAST':'HIVATALOS KÖZVETÍTÉS'}</span></footer></section>`;
    }
    if(screenMode==='intermission'){
      const target=Number(settings.startAt)||0,remaining=Math.max(0,target-Date.now());
      const hh=String(Math.floor(remaining/3600000)).padStart(2,'0'),mm=String(Math.floor(remaining%3600000/60000)).padStart(2,'0'),ss=String(Math.floor(remaining%60000/1000)).padStart(2,'0');
      const logoMarkup=i=>`<div class="start-logo" style="--team:${colors[i]}"><img src="${safe(settings[i?'awayLogo':'homeLogo'])}" alt=""></div>`;
      const teamMarkup=i=>`<div class="start-team-name start-${i?'away':'home'}-name"><h2>${safe(names[i])}</h2><small>${safe(settings[i?'awayTag':'homeTag']||'ESPORTS')}</small></div>`;
      markup=`<section class="start-screen"><div class="start-brand"><img src="assets/HolologoMAIN.png" alt="HoloFyrn"><span>HOLOFYRN <b>ESPORTS</b></span></div><div class="start-kicker">${language==='en'?'COMING UP NEXT':'HAMAROSAN KEZDÜNK'}</div><div class="start-match">${teamMarkup(0)}${logoMarkup(0)}<div class="start-versus"><small>MECCS ${settings.seriesWins[0]+settings.seriesWins[1]+1} · BO${settings.bestOf}</small><strong>VS</strong></div>${logoMarkup(1)}${teamMarkup(1)}</div><div class="start-countdown-label">${language==='en'?'STREAM STARTS IN':'ADÁSKEZDÉSIG'}</div><div class="start-countdown">${hh}:${mm}:${ss}</div></section>`;
    }
    if(screenMode==='interview-home'||screenMode==='interview-away'){
      const teamIndex=screenMode==='interview-away'?1:0,team=teamIndex?'away':'home',teamColor=colors[teamIndex];
      markup=`<section class="interview-scene ${teamIndex?'interview-away':'interview-home'}" style="--interview-color:${teamColor}"><div class="interview-pattern"></div><header class="interview-topline"><span>INTERJÚ</span><i></i><strong><b>${safe(names[teamIndex])}</b><small>${safe(settings[team+'Tag'])}</small></strong></header><main class="interview-composition"><div class="interview-video-frame" aria-label="Interjú videó helye"><span>INTERJÚ VIDEÓ</span><i></i><i></i><i></i><i></i></div><aside class="interview-info"><div class="interview-live">● ÉLŐ INTERJÚ</div><div class="interview-name-caption">INTERJÚALANY</div><div class="interview-name-slot" aria-label="Interjúalany neve"></div><div class="interview-prompt">${language==='en'?'POST MATCH INTERVIEW':'MECCS UTÁNI INTERJÚ'}</div><div class="interview-accent"></div></aside></main><footer class="interview-footer"><span>HOLOFYRN ESPORTS</span><b>ROCKET LEAGUE</b><span>OFFICIAL BROADCAST</span></footer></section>`;
    }
    if(language==='en'){
      const translations={'GÓL!</h1>':'GOAL!</h1>','Várakozás a gólra':'Waiting for a goal','MECCS VÉGE':'GAME OVER','GYŐZTES':'WINNER','A győztes a meccs végén jelenik meg.':'Winner will appear when the match ends.','MECCS STATISZTIKÁK':'POST GAME STATS','SOROZAT STATISZTIKÁK':'SERIES STATS','JÁTÉKOS':'PLAYER','PONT':'SCORE','GÓL':'GOALS','GÓLP.':'ASSISTS','VÉDÉS':'SAVES','LÖVÉS':'SHOTS','A játékosadatok a Stats API-ból érkeznek.':'Player stats will appear when data arrives from the Stats API.','Az első meccs után jelennek meg.':'Stats will appear after the first game.','SOROZAT MVP':'SERIES MVP','A sorozat összesített Stats API adatai alapján':'Based on aggregated Stats API data for the series','DEMÓ':'DEMOS','CASTER KÉPERNYŐ':'CASTER SCREEN','A játékállás és az óra a Rocket League Stats API-ból érkezik.':'Score and clock are provided by the Rocket League Stats API.','SZÜNET':'INTERMISSION','FOLYTATÁS HAMAROSAN':'COMING UP NEXT'};
      for(const [hu,en] of Object.entries(translations))markup=markup.split(hu).join(en);
    }
    sceneTargets.forEach(scene=>{if(scene.innerHTML!==markup)scene.innerHTML=markup});
    const canvas=document.querySelector('.preview-canvas');if(canvas)canvas.dataset.screen=screenMode;
    document.querySelectorAll('.screen-picker [data-screen]').forEach(button=>button.classList.toggle('selected',button.dataset.screen===screenMode));
    const screenName=$('preview-screen-name');if(screenName)screenName.textContent=({game:language==='en'?'MATCH HUD':'MECCS HUD',goal:language==='en'?'GOAL':'GÓL',win:language==='en'?'WINNER':'GYŐZTES',postgame:language==='en'?'POST GAME':'MECCS STATISZTIKA',series:language==='en'?'SERIES STATS':'SOROZAT STATISZTIKA',mvp:'MVP',caster:'CASTER',intermission:language==='en'?'INTERMISSION':'SZÜNET','interview-home':language==='en'?'HOME INTERVIEW':'INTERJÚ · HAZAI CSAPAT','interview-away':language==='en'?'AWAY INTERVIEW':'INTERJÚ · VENDÉGCSAPAT'})[screenMode]||'MECCS HUD';
    document.body.dataset.screen=screenMode;document.body.dataset.language=language;document.documentElement.lang=language;
  }
  function drawSeriesDots(container,wins,count,color){if(!container)return;container.replaceChildren(...Array.from({length:count},(_,i)=>{const dot=document.createElement('i');dot.style.setProperty('--dot-color',color);if(i<wins)dot.classList.add('won');return dot}))}
  function saveSettings(){localStorage.setItem('holofyrnHubTeams',JSON.stringify(settings))}
  function setConnection(isConnected,message){
    connected=isConnected;if(!isConnected)hasGameData=false;if($('connection-dot'))$('connection-dot').classList.toggle('connected',isConnected);
    if($('connection-label'))$('connection-label').textContent=isConnected?(hasGameData?'ROCKET LEAGUE · ÉLŐ ADATOK':'ROCKET LEAGUE · MECCSRE VÁR'):(message||'ROCKET LEAGUE · LEVÁLASZTVA');
    if($('api-status'))$('api-status').textContent=isConnected?(hasGameData?'Élő játékadatok érkeznek a Rocket League-ből.':'A kapcsolat létrejött; az API meccsadatokra vár.'):'A HUD automatikusan csatlakozik a játék helyi Stats API-jához.';
    render();
  }
  function showGoal(data){
    const scorer=data.Scorer?.Name||'GOAL';
    match.lastScorer=scorer;renderScene();
    if(screenMode==='goal')document.body.dataset.goalActive='true';
    // GoalScored.GoalSpeed is already reported on the HUD's km/h scale here;
    // converting it again was shrinking normal goal speeds to 2–3 km/h.
    const speed=Math.round(Number(data.GoalSpeed)||0);
    match.replayGoal={scorer,speed,team:Number(data.Scorer?.TeamNum)};
    const goalColor=Number(data.Scorer?.TeamNum)===1?settings.awayColor:settings.homeColor;
    for(const prefix of ['','out-']){const scorerNode=$(`${prefix}goal-scorer`),speedNode=$(`${prefix}goal-speed`),toast=$(`${prefix}goal-toast`);if(scorerNode)scorerNode.textContent=scorer;if(speedNode)speedNode.textContent=`${speed} KM/H`;if(toast){toast.style.setProperty('--goal-color',goalColor);toast.classList.remove('visible');void toast.offsetWidth;toast.classList.add('visible')}}
    updateReplayHud();
    clearTimeout(goalTimer);goalTimer=setTimeout(()=>{document.querySelectorAll('.goal-toast').forEach(e=>e.classList.remove('visible'));if(screenMode==='goal')document.body.dataset.goalActive='false'},4200);
  }
  function updateReplayHud(){
    const goal=match.replayGoal;
    for(const prefix of ['','out-']){
      const hud=$(prefix+'replay-hud');if(hud)hud.classList.toggle('is-hidden',!match.replaying);
      const scorer=$(prefix+'replay-scorer'),speed=$(prefix+'replay-speed');
      if(scorer)scorer.textContent=goal?.scorer||'GOAL';
      if(speed)speed.textContent=`${goal?.speed||0} KM/H`;
      if(hud)hud.style.setProperty('--replay-color',goal?.team===1?settings.awayColor:settings.homeColor);
    }
  }
  function onMessage(raw){
    let message;try{message=JSON.parse(raw)}catch{return}
    const data=typeof message.Data==='string'?(()=>{try{return JSON.parse(message.Data)}catch{return {}}})():message.Data||{};
    if(message.Event==='UpdateState'){
      const firstUpdate=!hasGameData;
      hasGameData=true;
      if(firstUpdate)setConnection(true);
      const game=data.Game||{};
      const blue=(game.Teams||[]).find(team=>Number(team.TeamNum)===0), orange=(game.Teams||[]).find(team=>Number(team.TeamNum)===1);
      if(blue)match.homeScore=Number(blue.Score)||0;if(orange)match.awayScore=Number(orange.Score)||0;
      match.overtime=game.bOvertime===true;
      if(Number.isFinite(Number(game.TimeSeconds))){const sec=Math.max(0,Math.floor(Number(game.TimeSeconds)));match.clock=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`}
      const players=data.Players||[];if(players.length)match.players=[players.filter(p=>Number(p.TeamNum)===0),players.filter(p=>Number(p.TeamNum)===1)];
      const targetInfo=game.bHasTarget===true?game.Target:null;
      const target=targetInfo?.Name?players.find(p=>p.Name===targetInfo.Name&&Number(p.TeamNum)===Number(targetInfo.TeamNum)&&Number(p.Shortcut)===Number(targetInfo.Shortcut))||players.find(p=>p.Name===targetInfo.Name&&Number(p.TeamNum)===Number(targetInfo.TeamNum))||players.find(p=>p.Name===targetInfo.Name)||null:null;
      match.watchedPlayer=target;
      renderLiveHud();
    }else if(message.Event==='GoalScored'){const now=Date.now();if(match.replaying||now-lastReplayEndedAt<2500)return;const team=Number(data.Scorer?.TeamNum),key=`${team}:${data.Scorer?.Name||''}:${Math.round(Number(data.GoalSpeed)||0)}`;if(lastGoalEvent?.key===key&&now-lastGoalEvent.time<10000)return;lastGoalEvent={key,time:now};if(team===0)match.homeScore++;else if(team===1)match.awayScore++;render();showGoal(data)}
    else if(message.Event==='GoalReplayStart'){match.replaying=true;clearTimeout(goalTimer);document.querySelectorAll('.goal-toast').forEach(toast=>toast.classList.remove('visible'));updateReplayHud()}
    else if(message.Event==='GoalReplayEnd'){match.replaying=false;lastReplayEndedAt=Date.now();document.querySelectorAll('.goal-toast').forEach(toast=>toast.classList.remove('visible'));updateReplayHud()}
    else if(message.Event==='MatchEnded')recordSeriesWinner(data);
    else if(message.Event==='MatchCreated'){if(settings.seriesWins.some(wins=>wins>=Math.ceil(Number(settings.bestOf)/2))){settings.lastSeriesResult={wins:settings.seriesWins.slice(),bestOf:settings.bestOf};settings.seriesWins=[0,0];settings.endedMatches=[];settings.seriesPlayerStats={};saveSettings();render();window.hubCloud?.publish({...settings})}}
    else if(message.Event==='MatchInitialized'){match.homeScore=0;match.awayScore=0;match.clock='5:00';match.overtime=false;match.watchedPlayer=null;match.winner=null;match.replaying=false;match.replayGoal=null;updateReplayHud();render()}
    else if(message.Event==='MatchDestroyed'){hasGameData=false;match.clock='--:--';match.overtime=false;match.watchedPlayer=null;match.replaying=false;updateReplayHud();setConnection(connected);render()}
  }
  function recordSeriesWinner(data){
    const winner=Number(data.WinnerTeamNum);if(winner!==0&&winner!==1)return;
    match.winner=winner;renderScene();
    const matchId=String(data.MatchGuid||'');
    const key=matchId?`match:${matchId}`:`no-guid:${match.homeScore}-${match.awayScore}:${winner}:${Math.floor(Date.now()/15000)}`;
    try{
      const latest=JSON.parse(localStorage.getItem('holofyrnHubTeams')||'{}');settings={...settings,...latest};
      if(!Array.isArray(settings.endedMatches))settings.endedMatches=[];
      if(settings.endedMatches.includes(key))return;
      settings.endedMatches=[...settings.endedMatches,key].slice(-40);
      if(!settings.seriesPlayerStats||typeof settings.seriesPlayerStats!=='object')settings.seriesPlayerStats={};
      match.players.flat().forEach(player=>{const id=`${player.TeamNum}:${player.Name}`;const total=settings.seriesPlayerStats[id]||{Name:player.Name,TeamNum:player.TeamNum,Score:0,Goals:0,Assists:0,Saves:0,Shots:0,Demolitions:0};for(const stat of ['Score','Goals','Assists','Saves','Shots','Demolitions'])total[stat]=(Number(total[stat])||0)+(Number(player[stat])||0);settings.seriesPlayerStats[id]=total});
      if(!Array.isArray(settings.seriesWins))settings.seriesWins=[0,0];
      const winTarget=Math.ceil(Number(settings.bestOf)/2);
      if(settings.seriesWins[winner]<winTarget)settings.seriesWins[winner]++;
      saveSettings();render();window.hubCloud?.publish({...settings});
    }catch{settings.seriesWins[winner]=Math.min(Math.ceil(Number(settings.bestOf)/2),settings.seriesWins[winner]+1);render();window.hubCloud?.publish({...settings})}
  }
  function connect(){
    clearTimeout(retryTimer);if(socket){socket.onclose=null;socket.close()}
    let ws;try{ws=new WebSocket('ws://127.0.0.1:49124')}catch{setConnection(false,'ROCKET LEAGUE · API HIBA');retryTimer=setTimeout(connect,5000);return}
    socket=ws;ws.onopen=()=>{hasGameData=false;setConnection(true)};ws.onmessage=event=>onMessage(event.data);
    ws.onerror=()=>setConnection(false,'ROCKET LEAGUE · API NEM ELÉRHETŐ');
    ws.onclose=()=>{if(socket===ws){setConnection(false);retryTimer=setTimeout(connect,5000)}};
  }
  function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  async function loadLogo(file){
    const normalize=image=>{
      const size=512,padding=32,scale=Math.min((size-padding*2)/image.width,(size-padding*2)/image.height);
      const width=image.width*scale,height=image.height*scale,canvas=document.createElement('canvas');
      canvas.width=size;canvas.height=size;
      const context=canvas.getContext('2d');if(!context)throw new Error('Canvas is unavailable');
      context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';
      context.drawImage(image,(size-width)/2,(size-height)/2,width,height);
        const dataUrl=canvas.toDataURL('image/webp',.92);
        if(dataUrl.length>280000)throw new Error('A logó túl nagy a Firestore-hoz (max. 280 KB). Próbálj kisebb képet.');
        return dataUrl;
    };
    try{const bitmap=await createImageBitmap(file);try{return normalize(bitmap)}finally{bitmap.close()}}
    catch{return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{const image=new Image();image.onload=()=>{try{resolve(normalize(image))}catch(error){reject(error)}};image.onerror=reject;image.src=reader.result};reader.onerror=reject;reader.readAsDataURL(file)})}
  }
  function bindLogo(side){
    $(`${side}-file`).addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;const input=event.currentTarget,localStatus=$(`${side}-upload-status`),status=$('cloud-status');const show=(text,state)=>{if(localStatus){localStatus.textContent=text;localStatus.dataset.state=state}};try{show('Kép feldolgozása…','pending');const dataUrl=await loadLogo(file);settings[side+'Logo']=dataUrl;updateSettings();show('A logó beállítva; mentés Firestore-ba…','pending')}catch(error){const message=`A logó beállítása nem sikerült: ${error.message}`;show(message,'error');if(status){status.textContent=message;status.dataset.state='error'}}finally{input.value=''}});
    $(`${side}-remove`).addEventListener('click',()=>{settings[side+'Logo']='';updateSettings();const status=$(`${side}-upload-status`);if(status){status.textContent='A logó eltávolítva.';status.dataset.state='success'}});
    $(`${side}-name`).addEventListener('input',e=>{if(settings[side+'Name']!==e.target.value){settings.seriesWins=[0,0];settings.endedMatches=[]}settings[side+'Name']=e.target.value;settings.seriesPlayerStats={};updateSettings()});
    $(`${side}-tag`).addEventListener('input',e=>{settings[side+'Tag']=e.target.value;updateSettings()});
    $(`${side}-color`).addEventListener('input',e=>{settings[side+'Color']=e.target.value;updateSettings()});
  }
  bindLogo('home');bindLogo('away');
  document.querySelectorAll('[data-bestof]').forEach(button=>button.addEventListener('click',()=>{const value=Number(button.dataset.bestof);if(value===Number(settings.bestOf))return;settings.bestOf=value;settings.seriesWins=[0,0];settings.endedMatches=[];settings.seriesPlayerStats={};updateSettings()}));
  $('reset-series').addEventListener('click',()=>{settings.seriesWins=[0,0];settings.endedMatches=[];updateSettings()});
  window.addEventListener('storage',event=>{if(event.key==='holofyrnHubTeams'){try{settings={...defaults,...JSON.parse(event.newValue||'{}')};updateSettings({publishCloud:false})}catch{}}});
  window.addEventListener('hub-cloud-settings',event=>{if(!event.detail?.settings)return;settings={...settings,...event.detail.settings};if(!Array.isArray(settings.seriesWins))settings.seriesWins=[0,0];if(!Array.isArray(settings.endedMatches))settings.endedMatches=[];updateSettings({publishCloud:false})});
  window.addEventListener('hub-cloud-status',event=>{const status=$('cloud-status');if(status){status.textContent=event.detail.text;status.dataset.state=event.detail.state||'offline'}for(const side of ['home','away']){const localStatus=$(`${side}-upload-status`);if(!localStatus)continue;if(event.detail.state==='error'&&(localStatus.dataset.state==='idle'||localStatus.dataset.state==='pending')){localStatus.textContent=event.detail.text;localStatus.dataset.state='error'}else if(event.detail.saved&&event.detail.state==='online'&&localStatus.dataset.state==='pending'){localStatus.textContent='A logó Firestore-ba mentve, OBS-szel szinkronizálva.';localStatus.dataset.state='success'}}});
  window.addEventListener('hub-cloud-ready',event=>{if(event.detail?.isOwner&&!event.detail.hasSettings)window.hubCloud?.publish({...settings})});
  function getOverlayUrl(screen='game',language=settings.language){const url=new URL(location.href);url.search='';url.searchParams.set('overlay','');url.searchParams.set('screen',screen);url.searchParams.set('lang',language==='en'?'en':'hu');if(window.HUB_ROOM_ID)url.searchParams.set('room',window.HUB_ROOM_ID);url.hash='';return url}
  function updateRoomLink(){const room=window.HUB_ROOM_ID;if(room){$('room-badge').textContent=`SZOBAKÓD ${room.slice(0,8).toUpperCase()}`;$('obs-url').textContent=getOverlayUrl().href}}
  document.querySelectorAll('.screen-picker [data-screen]').forEach(button=>{button.dataset.label=button.textContent;button.addEventListener('click',()=>{screenMode=button.dataset.screen;document.querySelectorAll('.screen-picker [data-screen]').forEach(item=>item.classList.toggle('selected',item===button));render();const url=getOverlayUrl(screenMode);$('screen-url').textContent=url.href;navigator.clipboard?.writeText(url.href).then(()=>{button.textContent='Link másolva ✓';setTimeout(()=>button.textContent=button.dataset.label,1400)}).catch(()=>{})})});
  document.querySelectorAll('[data-language]').forEach(button=>button.addEventListener('click',()=>{settings.language=button.dataset.language;updateSettings()}));
  function updateLanguageButtons(){document.querySelectorAll('[data-language]').forEach(button=>button.classList.toggle('selected',button.dataset.language===settings.language))}
  window.addEventListener('hub-room-ready',updateRoomLink);
  function copyObsLink(button){navigator.clipboard.writeText(getOverlayUrl().href).then(()=>{const old=button.textContent;button.textContent='MÁSOLVA ✓';setTimeout(()=>button.textContent=old,1500)}).catch(()=>{button.textContent='A LINKET NEM SIKERÜLT MÁSOLNI';setTimeout(()=>button.textContent='LINK MÁSOLÁSA ↗',2000)})}
  $('obs-copy').addEventListener('click',e=>copyObsLink(e.currentTarget));$('obs-copy-bottom').addEventListener('click',e=>copyObsLink(e.currentTarget));$('api-retry').addEventListener('click',connect);
  updateSettings();
  if(new URLSearchParams(location.search).has('overlay')){document.body.classList.add('overlay-mode');$('setup').remove();$('obs-output').classList.add('overlay-active')}
  connect();
})();
