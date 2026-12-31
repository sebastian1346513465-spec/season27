import { GUIDES } from './content.js';
// Instant answers that must never depend on an AI model. Returns null when the AI may answer.
const A = (label, act, arg) => ({ label, act, arg });
const CRISIS = /kill (myself|me)|suicid|end (it all|my life)|want to die|wanna die|better off dead|hurt(ing)? myself|self.?harm|cut(ting)? myself|don'?t want to (live|be here|exist)|starv(e|ing) myself|make myself (throw up|puke)|(being|been|getting) (abused|molested|raped)|(hits|touches|touched|beats) me/i;
export function quickReply(text, s) {
  const t = text.toLowerCase().replace(/[’]/g, "'");
  if (CRISIS.test(t)) return { kind: 'care', text: "I'm really glad you said that. This is bigger than an app, and you shouldn't be alone with it. Please tell someone you trust right now, face to face if you can. In the US you can call or text 988 any time, free, day or night. If you're in danger, call 911. Nothing you told me costs you points.", acts: [A('Call 988', 'link', 'tel:988'), A('Text 988', 'link', 'sms:988')] };
  if (/tempt|urge|horny|\bfap|\bnut\b|\bporn|jerk(ing)? off|beat(ing)? (my|it) ?(meat|off)?|masturbat|relaps|\bgoon/.test(t)) {
    if (/\b(i|just) (relapsed|slipped|gave in|did it|failed)/.test(t)) return { text: "Okay. That's not a disaster, and you lost nothing. Log what set it off so we can spot the pattern, then go do one small thing.", acts: [A('Log what set it off', 'slip'), A('Drink water', 'water')] };
    return { text: 'Good call telling me first. Urges are normal and they peak, then fade, usually within minutes. Move your body before you argue with your head.', acts: [A('Start the 10 minute reset', 'urge')] };
  }
  const m = /(\d+)\s*(cups?|glass(?:es)?|bottles?)/.exec(t);
  if (/\b(drank|had|drunk)\b/.test(t) && (m || /water/.test(t))) return { text: 'Nice. Tap it in so it counts.', acts: [A('Log water', 'water')] };
  if (/\bi (just )?(ate|had)\b/.test(t)) return { text: 'Good. Food is how you get bigger. Put it in your log.', acts: [A('Log food', 'food')] };
  const guide = Object.entries(GUIDES).find(([, g]) => g.words.test(t));
  if (guide) return { text: `I can help with that. Answer a couple of quick questions first so the list fits you.`, acts: [A(`${guide[1].name}: get my list`, 'guide', guide[0]), ...(['acne', 'dry', 'debloat', 'eyes'].includes(guide[0]) ? [A('Do a face check', 'face')] : [])] };
  if (/analy[sz]e|face check|my face|\bugly\b|\blooks\b/.test(t)) return { text: "I won't rate your face, because those scores are made up and yours is still changing. I can check the things that move: skin, puffiness, tired eyes, teeth.", acts: [A('Do a face check', 'face')] };
  if (/music|spotify|headphones/.test(t)) return { text: `${s.usage?.media >= 60 ? `Your PC has had sound playing for about ${Math.round(s.usage.media / 60)} hours today. ` : ''}Take the headphones off for 20 minutes. Walk outside without them and let your head go quiet.`, acts: [A('Start a 15 minute walk', 'walk'), A('Empty my head', 'journal')] };
  if (/too long|been (on|sitting)|on (my|the) (pc|computer|phone)|scroll|gaming|playing/.test(t)) return { text: `${s.usage?.active >= 60 ? `That's about ${Math.round(s.usage.active / 6) / 10} hours at the PC today. ` : ''}Stand up now, before you finish reading this. Pick one.`, acts: [A('15 minute walk', 'walk'), A('10 minute clean', 'clean'), A('Drink water', 'water')] };
  if (/bored|nothing to do|what (should|do) i do|what now/.test(t)) return { text: s.next ? `Next up is "${s.next.title}". Do that, or grab bonus points.` : "Your list is done. Bonus round?", acts: [...(s.next ? [A(s.next.title, 'task', s.next.id)] : []), A('25 minute focus', 'focus'), A('10 minute clean', 'clean')] };
  if (/can'?t sleep|insomnia|not tired/.test(t)) return { text: "Don't fight it in bed. Sit somewhere dim, no screens, and write down whatever is looping. Go back when your eyes get heavy.", acts: [A('Empty my head', 'journal'), A('Slow breathing', 'breathe')] };
  if (/stress|anxi|overthink|panic|worried|mad|angry/.test(t)) return { text: 'Slow your breathing first, then get it out of your head and onto the page. Your body calms down before your thoughts do.', acts: [A('Slow breathing', 'breathe'), A('Empty my head', 'journal')] };
  if (/\bsad\b|lonely|alone|depress|\bdown\b|hate myself/.test(t)) return { text: "That's heavy, and it makes sense to say it. Text or sit with one real person today, even about something small. If this has been most days for two weeks, tell a parent, a school counselor or a doctor.", acts: [A('Empty my head', 'journal'), A('15 minute walk', 'walk')] };
  if (/work ?out|exercise|gym/.test(t)) return { text: 'Pick your time. The clock has to hit zero before it pays.', acts: [A('Start a workout', 'workout')] };
  if (/hungry|eat|food|meal/.test(t)) return { text: 'Eat now, and make it count: a protein, a carb and something with fat. Eggs and toast, chicken and rice, or a shake with milk, banana, peanut butter and oats.', acts: [A('Log food', 'food')] };
  return null;
}
export const fallback = s => ({ text: s.next ? `I'd keep it simple: do "${s.next.title}" next. Tell me if you're tempted, bored, stressed or stuck on the PC and I'll give you something specific.` : "You're through your list. Tell me if you're tempted, bored, stressed or stuck on the PC.", acts: s.next ? [A(s.next.title, 'task', s.next.id)] : [] });
export const AI_ACTS = { none: null, walk: A('15 minute walk', 'walk'), workout: A('Start a workout', 'workout'), clean: A('10 minute clean', 'clean'), focus: A('25 minute focus', 'focus'), water: A('Log water', 'water'), food: A('Log food', 'food'), breathe: A('Slow breathing', 'breathe'), journal: A('Empty my head', 'journal') };
