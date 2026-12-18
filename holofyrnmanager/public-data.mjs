import {todayInBudapest} from '../public-matches.mjs';
import {defaultStaff, defaultTeams} from './manager-data.mjs?v=20261031-player-bios';
import {legacyPlayerBio} from './player-bios.mjs';

// Only these fields are copied into the Firestore document read by the website.
export function publicHoloFyrnData(data = {}) {
  const rows = value => Array.isArray(value) ? value : [];
  const str = value => typeof value === 'string' ? value.trim() : '';
  const publicImage = value => {
    const image = str(value);
    if (/^https:\/\/[^\s]+$/i.test(image)) return image.slice(0, 2048);
    return /^assets\/[A-Za-z0-9_./-]+$/i.test(image) && !image.includes('..') ? image.slice(0, 300) : '';
  };
  const socialUrl = (value, hosts) => {
    try {
      const url = new URL(str(value));
      return url.protocol === 'https:' && hosts.some(host => url.hostname === host || url.hostname.endsWith(`.${host}`)) ? url.href.slice(0, 2048) : '';
    } catch { return ''; }
  };
  const dateParts = row => {
    if (row?.startsAtUtc) {
      const date = new Date(row.startsAtUtc);
      if (!Number.isNaN(+date)) return {
        date: new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Budapest',year:'numeric',month:'2-digit',day:'2-digit'}).format(date),
        time: new Intl.DateTimeFormat('en-GB', {timeZone:'Europe/Budapest',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date),
      };
    }
    const [date, time] = str(row?.dateTime || row?.date).split('T');
    return {date, time:(time || row?.time || '').slice(0,5)};
  };
  const publicTeamName = value => str(value).replace(/Noctiq\s+eSports\s+Academy/gi, 'HoloFyrn Academy').replace(/Noctiq\s+Esports/gi, 'HoloFyrn Esports').replace(/Noctiq/gi, 'HoloFyrn');
  const configuredTeams = rows(data.managerV8?.teams);
  const teams = (configuredTeams.length ? configuredTeams : defaultTeams).map(team => ({...defaultTeams.find(item => item.id === team.id), ...team}));
  const publicTeams = teams.filter(team => /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(str(team.id)) && str(team.name)).slice(0,128).map(team => ({
    id:str(team.id).slice(0,100), name:publicTeamName(team.name).slice(0,100), level:str(team.level || team.code).slice(0,80),
    logoUrl:publicImage(team.logoUrl), backgroundUrl:publicImage(team.backgroundUrl),
    accent:/^#[0-9a-f]{6}$/i.test(str(team.accent))?str(team.accent):'#e91d39',
  }));
  const knownTeams = [
    {id:'main',name:'HoloFyrn Esports'},
    {id:'academy',name:'HoloFyrn Academy'},
    {id:'rls',name:'HoloFyrn Esports RLS'},
    {id:'rls-academy',name:'Rls HoloFyrn Academy'},
    {id:'rls-eldr',name:'Rls HoloFyrn Eldr'},
    {id:'shadows',name:'HoloFyrn Shadows'},
    {id:'vanguards',name:'Holofyrn Vanguards'},
    ...teams,
  ];
  const players = rows(data.players).filter(player => str(player.name || player.rlName)).map(player => {
    const name = str(player.name || player.rlName);
    const team = str(player.teamId || player.team || 'main');
    const legacyBio = legacyPlayerBio(name, team);
    const bioEn = str(player.publicBioEn || player.bioEn || legacyBio.en || player.publicBio || player.bio).slice(0,2000);
    const bioHu = str(player.publicBioHu || player.bioHu || legacyBio.hu).slice(0,2000);
    return {
    id: str(player.id).slice(0, 128),
    name: name.slice(0, 100),
    team: team.slice(0, 80),
    teamIds: [...new Set((rows(player.teamIds).length ? player.teamIds : [player.teamId || player.team || 'main']).map(id => str(id).slice(0, 80)).filter(Boolean))],
    rosterOrder: Object.fromEntries(Object.entries(player.rosterOrder || {}).filter(([team, position]) => team.length <= 80 && Number.isInteger(position) && position >= 0)),
    teamRoles: Object.fromEntries(Object.entries(player.teamRoles || {}).filter(([team, role]) => team.length <= 80 && typeof role === 'string').map(([team, role]) => [team, str(role).slice(0, 80)])),
    role: str(player.position || player.role).slice(0, 80),
    nationality: str(player.nationality).slice(0, 80),
    age: (typeof player.age === 'number' || /^\d{1,3}$/.test(str(player.age))) && Number.isInteger(Number(player.age)) && Number(player.age) >= 0 && Number(player.age) <= 120 ? Number(player.age) : null,
    socials: {
      discord: socialUrl(player.discordUrl, ['discord.com', 'discord.gg']),
      x: socialUrl(player.xUrl, ['x.com', 'twitter.com']),
      twitch: socialUrl(player.twitchUrl, ['twitch.tv']),
      youtube: socialUrl(player.youtubeUrl, ['youtube.com', 'youtu.be']),
    },
    career: rows(player.career).slice(0, 30).map(item => ({
      team: str(item.team).slice(0, 120),
      startDate: /^\d{4}-\d{2}-\d{2}$/.test(str(item.startDate)) ? str(item.startDate) : '',
      endDate: /^\d{4}-\d{2}-\d{2}$/.test(str(item.endDate)) ? str(item.endDate) : '',
      present: item.present === true,
    })).filter(item => item.team && item.startDate),
    peak1s: /^\d{1,5}$/.test(String(player.peak1s ?? '').trim()) ? String(player.peak1s).trim() : '',
    peak2s: /^\d{1,5}$/.test(String(player.peak2s ?? '').trim()) ? String(player.peak2s).trim() : '',
    peak3s: /^\d{1,5}$/.test(String(player.peak3s ?? '').trim()) ? String(player.peak3s).trim() : '',
    bio: bioEn.slice(0,1000), bioEn, bioHu,
    imageUrl:/^https:\/\//i.test(str(player.imageUrl))?str(player.imageUrl).slice(0,2048):'',
  };});
  const results = rows(data.results).filter(row => str(row.title || row.event)).map(row => ({
    team: str(row.teamId || row.team || 'main').slice(0, 80),
    type: row.managerType === 'league' || row.type === 'League match' ? 'league' : 'tournament',
    date: str(row.dateTime || row.date).slice(0, 10),
    event: str(row.title || row.event).slice(0, 150),
    stage: str(row.stage).slice(0, 80),
    placement: str(row.placement || row.score).slice(0, 80),
  }));
  for (const game of rows(data.managerV8?.leagueGames)) {
    if (!game.played || !str(game.home) || !str(game.away)) continue;
    const home = Number(game.homeSeries), away = Number(game.awaySeries);
    if (!Number.isFinite(home) || !Number.isFinite(away)) continue;
    for (const team of knownTeams.filter(item => item.name === game.home || item.name === game.away)) {
      const isHome = team.name === game.home;
      const teamScore = isHome ? home : away, opponentScore = isHome ? away : home;
      results.push({team:team.id,teamName:publicTeamName(team.name).slice(0,100),type:'league',date:str(game.date).slice(0,10),time:/^\d{2}:\d{2}$/.test(str(game.time))?str(game.time):'',event:(game.home+' vs '+game.away).slice(0,150),opponent:publicTeamName(isHome?game.away:game.home).slice(0,100),score:String(teamScore)+'\u2013'+String(opponentScore),outcome:teamScore>opponentScore?'win':teamScore<opponentScore?'loss':'draw',stage:'',placement:String(home)+'\u2013'+String(away)});
    }
  }
  const teamName = id => publicTeamName(knownTeams.find(team => team.id === id)?.name);
  const knownNames = new Set(knownTeams.map(team => publicTeamName(team.name)));
  const upcomingMatches = [];
  for (const item of rows(data.managerV8?.matches)) {
    const date=str(item.date).slice(0,10),home=teamName(str(item.teamId||'main')),away=str(item.opponent),title=publicTeamName(item.competition);
    if(!home||!away||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<todayInBudapest()||!['league','tournament'].includes(str(item.type).toLowerCase()))continue;
    const twitchUrl=/^https:\/\/(?:www\.|m\.)?twitch\.tv\/[A-Za-z0-9_/-]+(?:[?#][^\s<>"']*)?$/i.test(str(item.twitchUrl))?str(item.twitchUrl):'';
    upcomingMatches.push({date,time:/^\d{2}:\d{2}$/.test(str(item.time))?str(item.time):'',home:home.slice(0,100),away:away.slice(0,100),title:title.slice(0,100),type:str(item.type).toLowerCase()==='league'?'League':'Tournament',...(twitchUrl?{twitchUrl}: {})});
  }
  for (const game of rows(data.managerV8?.leagueGames)) {
    const home = publicTeamName(game.home), away = publicTeamName(game.away), date = str(game.date).slice(0, 10);
    if (game.played || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !home || !away || (!knownNames.has(home) && !knownNames.has(away))) continue;
    const league = rows(data.managerV8?.leagues).find(item=>str(item.id)===str(game.leagueId));
    upcomingMatches.push({date, time:/^\d{2}:\d{2}$/.test(str(game.time))?str(game.time):'', home:home.slice(0, 100), away:away.slice(0, 100), type:'League', title:publicTeamName(league?.name).slice(0,100)});
  }
  for (const scrim of rows(data.scrims)) {
    const home = teamName(str(scrim.teamId));
    const away = str(scrim.opponent);
    const dateTime = str(scrim.dateTime);
    const date = dateTime.slice(0, 10);
    if (!home || !away || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    upcomingMatches.push({date, time:/^\d{2}:\d{2}$/.test(dateTime.slice(11, 16)) ? dateTime.slice(11, 16) : '', home:home.slice(0, 100), away:away.slice(0, 100), type:'Scrim'});
  }
  for (const item of rows(data.tournaments)) {
    const parts=dateParts(item),date=parts.date,time=(str(item.dateTime).includes('T')||item.startsAtUtc||item.time)?parts.time:'',home=teamName(str(item.teamId)),title=publicTeamName(item.name||'Tournament');
    if(!home||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<todayInBudapest())continue;
    upcomingMatches.push({date,time:/^\d{2}:\d{2}$/.test(time)?time:'',home:home.slice(0,100),away:'',title:title.slice(0,100),type:'Tournament'});
  }
  for (const item of rows(data.events)) {
    const type=str(item.type),parts=dateParts(item),date=parts.date;
    if(!/^(league match|match|tournament)$/i.test(type)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<todayInBudapest())continue;
    const home=teamName(str(item.teamId||'main')),away=str(item.opponent||item.away||''),title=publicTeamName(item.title||type);
    upcomingMatches.push({date,time:/^\d{2}:\d{2}$/.test(parts.time)?parts.time:'',home:home.slice(0,100),away:away.slice(0,100),title:title.slice(0,100),type:/league/i.test(type)?'League':'Tournament'});
  }
  for (const item of rows(data.results)) {
    const date=dateParts(item).date, type=str(item.managerType||item.type), opponent=str(item.opponent), title=str(item.title||item.event);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<todayInBudapest()||!opponent||!(/league|match|tournament/i.test(type)))continue;
    const home=teamName(str(item.teamId||item.team||'main'));
    upcomingMatches.push({date,time:/^\d{2}:\d{2}$/.test(str(item.dateTime).slice(11,16))?str(item.dateTime).slice(11,16):'',home:home.slice(0,100),away:opponent.slice(0,100),title:title.slice(0,100),type:/league/i.test(type)?'League':'Tournament'});
  }
  const newsRows=rows(data.managerV8?.news).map((item,index)=>({item,index})),hasManualNewsOrder=newsRows.some(({item})=>item.order!==undefined&&item.order!==null&&Number.isFinite(Number(item.order)));
  const news = newsRows.filter(({item}) => item.status === 'published' && str(item.titleEn || item.title) && str(item.summaryEn || item.summary)).sort((a,b)=>hasManualNewsOrder?(Number.isFinite(Number(a.item.order))?Number(a.item.order):Number.MAX_SAFE_INTEGER)-(Number.isFinite(Number(b.item.order))?Number(b.item.order):Number.MAX_SAFE_INTEGER):a.index-b.index).map(({item}) => ({
    id:str(item.id).slice(0,100), titleEn:str(item.titleEn || item.title).slice(0,140), titleHu:str(item.titleHu || item.titleEn || item.title).slice(0,140), category:str(item.category || 'NEWS').slice(0,40),
    summaryEn:str(item.summaryEn || item.summary).slice(0,280), summaryHu:str(item.summaryHu || item.summaryEn || item.summary).slice(0,280), bodyEn:str(item.bodyEn || item.body).slice(0,8000), bodyHu:str(item.bodyHu || item.bodyEn || item.body).slice(0,8000), imageUrl:/^(https:\/\/|\/assets\/)/i.test(str(item.imageUrl)) ? str(item.imageUrl).slice(0,2048) : '', publishedAt:str(item.publishedAt).slice(0,32),
    ctaLabel:str(item.ctaLabel || (item.id === 'site-rocket-league-teams' ? 'Explore Teams' : '')).slice(0,60),
    ctaUrl:/^#\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/?$/.test(str(item.ctaUrl || (item.id === 'site-rocket-league-teams' ? '#/teams/' : ''))) || /^https:\/\/[^\s]+$/i.test(str(item.ctaUrl)) ? str(item.ctaUrl || '#/teams/').slice(0,2048) : '',
  }));
  const competitions = rows(data.managerV8?.competitions).filter(item => item.status === 'published' && str(item.titleEn) && str(item.titleHu) && /^\d{4}-\d{2}-\d{2}$/.test(str(item.date))).map(item => ({
    id:str(item.id).slice(0,100), tournamentType:item.tournamentType === 'single_elimination' ? 'single_elimination' : 'groups', titleEn:str(item.titleEn).slice(0,160), titleHu:str(item.titleHu).slice(0,160), date:str(item.date),
    prizePool:str(item.prizePool).slice(0,80), format:str(item.format).slice(0,120),
    registrationOpen:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(str(item.registrationOpen))?str(item.registrationOpen):'',
    registrationClose:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(str(item.registrationClose))?str(item.registrationClose):'',
    checkIn:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(str(item.checkIn))?str(item.checkIn):'',
    tournamentStart:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(str(item.tournamentStart))?str(item.tournamentStart):'',
    groupsText:str(item.groupsText).slice(0,5000), bracketText:str(item.bracketText).slice(0,8000),
    teams:rows(item.teams).filter(team=>str(team.id)&&str(team.name)).slice(0,128).map(team=>({id:str(team.id).slice(0,100),name:str(team.name).slice(0,100),group:str(team.group).slice(0,60),seed:str(team.seed).slice(0,20)})),
    bracketMatches:rows(item.bracketMatches).filter(match=>str(match.id)&&str(match.round)&&str(match.teamAId)&&str(match.teamBId)).slice(0,256).map(match=>({id:str(match.id).slice(0,100),round:str(match.round).slice(0,60),teamAId:str(match.teamAId).slice(0,100),teamBId:str(match.teamBId).slice(0,100),scoreA:/^\d{1,3}$/.test(str(match.scoreA))?str(match.scoreA):'',scoreB:/^\d{1,3}$/.test(str(match.scoreB))?str(match.scoreB):''})),
    locationEn:str(item.locationEn).slice(0,160), locationHu:str(item.locationHu).slice(0,160), descriptionEn:str(item.descriptionEn).slice(0,1200), descriptionHu:str(item.descriptionHu).slice(0,1200),
    url:/^https:\/\/[^\s]+$/i.test(str(item.url))?str(item.url).slice(0,2048):'',
    twitchUrl:/^https:\/\/(?:www\.)?twitch\.tv\/[A-Za-z0-9_/-]+(?:[?#].*)?$/i.test(str(item.twitchUrl))?str(item.twitchUrl).slice(0,500):'',
  }));
  const staffSource = Array.isArray(data.managerV8?.staff) ? data.managerV8.staff : defaultStaff;
  const staff = rows(staffSource).filter(item => str(item.name) && str(item.role)).map(item => ({
    id:str(item.id).slice(0,100), name:str(item.name).slice(0,80), role:str(item.roleEn || item.role).slice(0,120),
    roleEn:str(item.roleEn || item.role).slice(0,120), roleHu:str(item.roleHu).slice(0,120),
    imageUrl:/^(https:\/\/|assets\/)/i.test(str(item.imageUrl)) ? str(item.imageUrl).slice(0,500) : '',
    profileUrl:/^#\/staff\/(?:member\/)?[a-z0-9-]+\/$/i.test(str(item.profileUrl)) ? str(item.profileUrl).slice(0,160) : '',
    bio:str(item.bioEn || item.bio).slice(0,2000), bioEn:str(item.bioEn || item.bio).slice(0,2000), bioHu:str(item.bioHu).slice(0,2000),
  }));
  return {teams:publicTeams,players,results,upcomingMatches,news,competitions,staff};
}
