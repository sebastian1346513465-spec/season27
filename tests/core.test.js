import test from 'node:test'; import assert from 'node:assert/strict';
import * as c from '../app/js/core.js';
const p={wake:390,wakeFree:450,sleepHours:9,busyDays:[1,2,3,4,5],busyStart:480,busyEnd:900,workoutDays:[1,3,5]};
const settings={profile:p,schedule:c.makeSchedule(p)};
const at=(k,h,m=0)=>c.timeAt(k,h*60+m);
test('2am belongs to the day before',()=>{assert.equal(c.dayKey(new Date(2027,0,5,2).getTime()),'2027-01-04');assert.equal(c.minuteOf(new Date(2027,0,5,2)),26*60)});
test('season starts Jan 1',()=>{assert.equal(c.seasonDay('2027-01-01'),1);assert.equal(c.seasonDay('2027-12-31'),365);assert.equal(c.seasonDay('2026-12-31'),0)});
test('workout and walk never share a day, bedtime gives 9 hours',()=>{for(let i=0;i<7;i++){const k=c.addDays('2027-01-04',i),ids=c.tasksFor(settings,k).map(t=>t.id);assert.equal(ids.includes('workout'),!ids.includes('walk'))}
 assert.equal(settings.schedule.find(t=>t.id==='sleep').time,21*60+30)});
test('all sane wake times keep tasks inside one day and in order',()=>{for(let w=300;w<=660;w+=30)for(const end of [840,1020,1260]){for(const t of c.makeSchedule({...p,wake:w,wakeFree:w,busyEnd:end})){assert.ok(t.time>=240&&t.time<1680,`${t.id} ${t.time}`)}}});
test('sleep can not go under 8 hours',()=>{const s=c.makeSchedule({...p,sleepHours:5});assert.ok(1440+p.wake-s.find(t=>t.id==='sleep').time>=480)});
test('status windows',()=>{const t={at:600};const k='2027-01-04';assert.equal(c.statusOf(t,k,at(k,9)),'later');assert.equal(c.statusOf(t,k,at(k,11)),'now');assert.equal(c.statusOf(t,k,at(k,13)),'late');assert.equal(c.statusOf(t,k,at(k,18)),'missed');assert.equal(c.canStart(t,k,at(k,18)),false)});
test('merge is a union, rejects junk, and same task cannot pay twice',()=>{const e={id:'done-x',t:1,d:'2027-01-04',k:'done',xp:10,coins:10};assert.equal(c.merge([e],[{...e,coins:900}]).length,1);assert.equal(c.merge([],[{...e,coins:-5},{id:1},null,{...e,xp:'9'}]).length,0)});
test('streak forgives one miss a week, not two',()=>{const mk=(...n)=>new Set(n.map(i=>c.addDays('2027-01-04',i)));
 assert.equal(c.streaks(mk(0,1,3,4),c.addDays('2027-01-04',5)).current,4);
 assert.equal(c.streaks(mk(0,1,3,5),c.addDays('2027-01-04',5)).current,1);
 assert.equal(c.streaks(mk(0),c.addDays('2027-01-04',20)).current,0)});
test('undo removes money, spending never goes below zero',()=>{const d='2027-01-04';const ev=[{id:'a',t:1,d,k:'water',xp:5,coins:5},{id:'b',t:2,d,k:'undo',ref:'a'},{id:'s',t:3,d,k:'buy',item:'x',cost:50}];const s=c.summarize(ev,at(d,12));assert.equal(s.coins,0);assert.equal(s.xp,0)});
test('ghost only counts what the best day had by now',()=>{const d='2027-01-04';const ev=[{id:'a',t:at(d,8),d,k:'x',xp:10},{id:'b',t:at(d,20),d,k:'x',xp:30}];const now=at('2027-01-05',12);const s=c.summarize(ev,now);assert.equal(s.best.xp,40);assert.equal(c.ghostScore(s.ev,s.best,now),10)});
test('reminders group the morning, skip finished tasks',()=>{const k='2027-01-04';let r=c.reminders({settings,events:[]},k,at(k,5));assert.equal(r[0].title,'Get out of bed');assert.match(r[0].body,/make your bed/);const n=r.length;r=c.reminders({settings,events:[{id:'q',t:1,d:k,k:'done',task:'dinner'}]},k,at(k,5));assert.equal(r.length,n-1);assert.ok(n<16)});
test('body targets are sane for a light person',()=>{const t=c.targets({},115,true);assert.ok(t.cups>=8&&t.cups<=12);assert.ok(t.kcal>2400&&t.kcal<3000);assert.equal(t.protein,85)});
test('risk hour needs three',()=>{const d='2027-01-04';const e=[0,1,2].map(i=>({id:'u'+i,t:at(d,22,i),d,k:'urge'}));assert.equal(c.riskHour(e),22);assert.equal(c.riskHour(e.slice(1)),null)});
test('combo counts on-time tasks and breaks on late or missed',()=>{const k='2027-01-04',ts=c.tasksFor(settings,k),d=(t,late)=>({id:t,k:'done',d:k,task:t,...(late?{late:true}:{})});
 assert.equal(c.comboOf(ts,[d('up'),d('bed'),d('water')],k,at(k,6,45)),3);
 assert.equal(c.comboOf(ts,[d('up'),d('bed',true),d('water')],k,at(k,6,45)),1);
 assert.equal(c.comboOf(ts,[d('up'),d('bed')],k,at(k,20)),0)});
test('daily three: same for a date, one from each group, count real work only',()=>{const k='2027-01-04';const a=c.questsFor(k,[]),b=c.questsFor(k,[]);assert.deepEqual(a,b);assert.equal(a.length,3);assert.ok(a.every(q=>!q.done&&q.have===0));
 const seen=new Set();for(let i=0;i<9;i++)seen.add(c.questsFor(c.addDays(k,i),[]).map(q=>q.id).join());assert.equal(seen.size,9);
 const ev=[{k:'bonus',d:k,on:'move',mins:20},...Array.from({length:6},()=>({k:'water',d:k}))];for(let i=0;i<9;i++){const d=c.addDays(k,i);for(const q of c.questsFor(d,ev.map(e=>({...e,d})))){if(q.id==='move'||q.id==='water')assert.ok(q.done);if(q.id==='focus')assert.ok(!q.done)}}});
test('a shield saves a streak once, only if bought before the miss',()=>{const d=i=>c.addDays('2027-01-04',i),set=new Set([0,1,3,5].map(d));
 assert.deepEqual(c.streaks(set,d(5),[d(1)]),{current:4,longest:4,shields:0});assert.equal(c.streaks(set,d(5),[d(5)]).current,1);assert.equal(c.streaks(set,d(5),[d(5)]).shields,1)});
test('double hour doubles credits, never points, and runs out',()=>{assert.deepEqual(c.reward(20,{double:true}),{xp:20,coins:40});const k='2027-01-04',t=at(k,12),e=[{id:'z',t,d:k,k:'double',cost:75,until:t+3600e3}];assert.ok(c.summarize(e,t+1000).double);assert.equal(c.summarize(e,t+3601e3).double,0)});

test('stats start from the answers and only rise with real actions', () => {
  const low = c.baseStats({ lost: 9, back: ['phone', 'habit', 'routine', 'quit'], enough: 'never', goals: ['size'] }), high = c.baseStats({ lost: 1, enough: 'most' });
  assert.ok(low.all < high.all && low.focus >= 18 && high.body <= 70);
  assert.deepEqual(c.statsOf(low, c.statCounts([])), low);
  const after = c.statsOf(low, c.statCounts(Array.from({ length: 50 }, () => ({ k: 'done', on: 'move' }))));
  assert.ok(after.body > low.body && after.discipline > low.discipline && after.body <= 99);
});
test('trophies count real events and unlock at their goal', () => {
  const ev = n => Array.from({ length: n }, (_, i) => ({ id: 'u' + i, t: 1000 + i, d: '2027-01-01', k: 'urge', res: 'won' }));
  const at = n => c.trophiesOf(c.summarize(ev(n), Date.parse('2027-01-01T12:00'))).find(t => t.id === 'urge25');
  assert.equal(at(24).done, false); assert.equal(at(24).have, 24); assert.equal(at(25).done, true);
});
