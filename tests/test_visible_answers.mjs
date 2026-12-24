#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const file=process.argv[2];
if(!file) { console.error('Usage: node test-visible-answers.mjs patched.user.js'); process.exit(1); }
const src=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
new vm.Script(src);
function extract(name,async=false) {
 const h=(async?'async function ':'function ')+name+'(';
 const i=src.indexOf(h); if(i<0) throw Error('Missing '+name);
 return src.slice(i,src.indexOf('\n}\n',i)+3);
}
const fixture={"q1": "what are the best airpods for iphone", "q2": "could you do fast scan on lower store price", "a1": "The **AirPods Pro 3** are the best AirPods for iPhone — they have Apple's strongest noise cancellation, heart-rate tracking, IP57 water resistance, and up to 8 hours of battery life per charge, all at **$249** (often discounted to ~$179–$200).\n\nHere are the top picks by use case:\n\n## Best Overall: AirPods Pro 3\n\nFlagship in-ear buds with class-leading ANC, improved fit, Live Translation, and health tracking. The clear winner for iPhone users who want the most complete package.", "a2": "Here's the current price landscape for **AirPods Pro 3** (as of today, Oct 18):\n\n| Store | Price | Notes |\n|---|---|---|\n| Amazon | **$199** | $50 off; best new-unit price right now |\n| Walmart | **$199** | Matches Amazon |\n| Target | $199.99 | Extra 5% off with Target Circle Card → ~$189.99 |\n| Costco | **$200** | + **2 years free AppleCare+** — valid **through today only** |\n| B&H | $229.99 | |\n| Best Buy / Apple | $249 | Full retail |\n\n**Key takeaway:** The **$179 Prime Day low** (Oct 4–8) has ended. Right now **$199 at Amazon or Walmart** is the best straightforward deal. If you're a Costco member, the **$200 + free AppleCare+** bundle is effectively the best value today — and it expires tonight.\n\n**All-time low** on Amazon: **$169** (June 2026), so if you can wait, Black Friday could get close again.", "b2": "Here's the freshest scan (as of **Oct 17–18, 2026**):\n\n| Store | Price | Notes |\n|---|---|---|\n| Amazon | **$199** | $50 off; confirmed by AppleInsider tracker (10/17) |\n| Walmart | **$199** | $50 off |\n| Best Buy | **$199** | $50 off (CNET, Oct 14) |\n| Target | **$199** | Extra 5% off with Target Circle Card → **~$189.99** |\n| Costco | **$200** | + 2 yrs free AppleCare+ — **expires today (Oct 18)** |\n| B&H | $229.99 | |\n| Apple | $249 | Full retail |\n\n**Bottom line:**\n\n- **Best flat price:** $199 at Amazon, Walmart, or Best Buy.\n- **Best value today:** **Costco at $200 + 2 years AppleCare+** — effectively ~$180/yr for the warranty. This deal **expires tonight**, so it's a buy-now situation if you're a member.\n- **Best with a card:** Target Circle Card gets you to **~$190**.\n- **All-time low:** $179 (Oct 4–8 Prime Day, now over). Next realistic dip is **Black Friday**."};
let questions=[],copied=[];
const context={console,Date,Map,Set,URLSearchParams, __ABX:{convs:{}},
 location:{search:'?conversation=active'},window:{},
 extractDomQuestions:()=>questions,
 abxWaitForShoppingRunTools:async()=>{},
 copyAIAnswers:async()=>{ const a=[...copied]; a.abxCopied=a.map(()=>true); return a; }};
vm.createContext(context);
for(const name of ['abxReadQuestionText','abxNormQuestion','abxAnswerKey','abxRelevantConversations','abxVisibleCandidates','abxMatchVisibleAnswer','abxShoppingCandidateSignature','abxMatchVisibleShopping','abxRawOffsetForKeyOffset','abxProjectShoppingBlocks','abxConv','abxTurn','abxLiveCtx','abxRefreshLiveCtx','attachApiSources'])
 vm.runInContext(extract(name),context);
vm.runInContext(extract('abxBuildVisibleConversation',true),context);
function makeQuestionBubble(value) {
 const makeText = () => ({nodeType:3,nodeValue:value,cloneNode(){return makeText();}});
 const makeBubble = () => ({nodeType:1,tagName:'DIV',childNodes:[makeText()],
  cloneNode(){return makeBubble();},querySelectorAll(){return [];},querySelector(){return null;}});
 return makeBubble();
}
context.document={querySelectorAll:()=>questions.map(makeQuestionBubble)};
const citations=n=>Object.fromEntries(Array.from({length:n},(_,i)=>['https://example.test/'+n+'/'+i,{url:'https://example.test/'+n+'/'+i}]));
const turn=(index,question,answerMd,n)=>({index,question,answerMd,citationsById:citations(n),ragUrls:[]});
const replay=()=>{ questions=[fixture.q1,fixture.q2]; context.location.search='?conversation=active'; context.__ABX.convs={active:{updatedAt:Date.now(),turns:[turn(0,fixture.q1,fixture.a1,3),turn(1,fixture.q2,fixture.a2,4),turn(2,fixture.q2,fixture.b2,0)]}}; };
let passes=0;
async function test(name,fn){await fn(); passes++; console.log('PASS '+name);}
const counts=r=>Array.from(r.conversation.sourcesByTurn||[],x=>[x.index,x.citations.length]);
await test('Replay: original selected, correct text and 3/4 citations',async()=>{replay();copied=[fixture.a1,fixture.a2];const r=await context.abxBuildVisibleConversation('auto');assert.equal(r.usedMode,'api');assert.deepEqual(counts(r),[[1,3],[2,4]]);assert.equal(r.conversation[3].content,fixture.a2);});
await test('Replay: regenerated selected, only Q1 citations',async()=>{replay();copied=[fixture.a1,fixture.b2];const r=await context.abxBuildVisibleConversation('auto');assert.equal(r.usedMode,'api');assert.deepEqual(counts(r),[[1,3]]);assert.equal(r.conversation[3].content,fixture.b2);});
await test('Switch back without reload',async()=>{copied=[fixture.a1,fixture.a2];assert.deepEqual(counts(await context.abxBuildVisibleConversation('auto')),[[1,3],[2,4]]);});
await test('Unmatched text retained, no borrowed citations',async()=>{replay();copied=[fixture.a1,'A different visible answer'];const r=await context.abxBuildVisibleConversation('auto');assert.equal(r.usedMode,'clipboard');assert.equal(r.conversation[3].content,copied[1]);assert.deepEqual(counts(r),[[1,3]]);});
await test('API-only rejects unmatched visible answer',async()=>{await assert.rejects(()=>context.abxBuildVisibleConversation('api'),/not every visible/);});
await test('Missing first answer does not shift second',async()=>{replay();copied=['',fixture.a2];const r=await context.abxBuildVisibleConversation('auto');assert.equal(r.conversation.length,3);assert.equal(r.conversation[2].index,2);assert.deepEqual(counts(r),[[2,4]]);});
await test('Same question, different answer: content verification wins',async()=>{replay();context.__ABX.convs.active.turns.push(turn(3,fixture.q2,'Unrelated answer',7));copied=[fixture.a1,fixture.a2];assert.deepEqual(counts(await context.abxBuildVisibleConversation('auto')),[[1,3],[2,4]]);});
await test('Identical text, conflicting source sets: omit ambiguous sources',async()=>{replay();context.__ABX.convs.active.turns.push(turn(3,fixture.q2,fixture.a2,5));copied=[fixture.a1,fixture.a2];assert.deepEqual(counts(await context.abxBuildVisibleConversation('auto')),[[1,3]]);});
await test('Changed id: old replay and live candidates both retained',async()=>{replay();context.location.search='?conversation=newid';context.__ABX.convs['live:'+fixture.q1]={updatedAt:Date.now(),turns:[turn(1,fixture.q2,fixture.b2,0)]};copied=[fixture.a1,fixture.b2];assert.equal((await context.abxBuildVisibleConversation('auto')).usedMode,'api');});
await test('Live overwrite archives old answer and citations',async()=>{replay();context.__ABX.convs['live:'+fixture.q1]={updatedAt:Date.now(),turns:[turn(1,fixture.q2,fixture.a2,4)]};let ctx=context.abxLiveCtx();context.abxRefreshLiveCtx(ctx);const t=context.__ABX.convs['live:'+fixture.q1].turns[0];assert.equal(t.abxVersions[0].answerMd,fixture.a2);assert.equal(Object.keys(t.abxVersions[0].citationsById).length,4);assert.equal(t.answerMd,'');});
await test('Question with no answer creates no foreign answer',async()=>{replay();questions=['Question which never received an answer'];copied=[''];const r=await context.abxBuildVisibleConversation('auto');assert.equal(r.conversation.length,1);assert.deepEqual(counts(r),[]);});
await test('Clipboard mode still attaches verified source sets',async()=>{replay();copied=[fixture.a1,fixture.a2];const r=await context.abxBuildVisibleConversation('clipboard');assert.equal(r.usedMode,'clipboard');assert.deepEqual(counts(r),[[1,3],[2,4]]);});
await test('Whitespace-only differences accepted',async()=>{replay();copied=[fixture.a1.replace(/\n/g,'  '),fixture.a2];assert.equal((await context.abxBuildVisibleConversation('auto')).usedMode,'api');});
await test('Unknown unkeyed bucket is never adopted',async()=>{replay();context.__ABX.convs={__unknown__:{updatedAt:Date.now(),turns:[turn(0,fixture.q1,fixture.a1,3)]}};copied=[fixture.a1,''];assert.deepEqual(counts(await context.abxBuildVisibleConversation('auto')),[]);});
await test('Multiline raw question keeps API answer/Sources matching',async()=>{
 const question='Explain this script:\n\n    npm update -g\n\nKeep the literal phrase Show less.';
 const answer='A verified multiline-prompt answer.';
 questions=[question];copied=[answer];context.location.search='?conversation=multiline';
 context.__ABX.convs={multiline:{updatedAt:Date.now(),turns:[turn(0,question.replace(/\s+/g,' '),answer,2)]}};
 const r=await context.abxBuildVisibleConversation('auto');
 assert.equal(r.usedMode,'api');assert.equal(r.conversation[0].content,question);
 assert.deepEqual(counts(r),[[1,2]]);
});
console.log(passes+' passed, 0 failed. Offline simulation only; browser clipboard/DOM integration not exercised.');
