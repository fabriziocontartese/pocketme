import { useEffect, useMemo, useState } from 'react'
import { interviewSteps, openingQuestion } from './interview.js'
import pocketMeLogo from './assets/pocketme-person-pocket.png'
import { useArchiveSync } from './lib/useArchiveSync.js'
import DataControls from './components/DataControls.jsx'

const storageKey = 'pocketme-pilot-v2'
const defaultState = { version: 5, profile: { name: '', email: '', audience: '', accessPath: '', interviewStyle: 'gentle', focus: '', focusDetails: '', birthplace: '', currentPlace: '', timezone: '', questionTime: '', topicsAvoid: '' }, currentStep: 1, activeView: 'welcome', threads: {}, chatMessages: [] }
const countryCodes = 'AF AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BV BR IO BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF TF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HM VA HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA GS SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UM UY UZ VU VE VN VG VI WF EH YE ZM ZW XK'.split(' ')
const countryFormatter = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null
const countries = countryCodes.map(code => countryFormatter?.of(code) || code).filter(Boolean).sort()
const timezones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['UTC']

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    return saved?.version >= 2 ? { ...defaultState, ...saved, version: 5, activeView: 'welcome', profile: { ...defaultState.profile, ...saved.profile } } : defaultState
  } catch { return defaultState }
}

function openingMessage(step) { return [{ id: `opening-${step.id}`, role: 'pocketme', text: step.prompt }] }
function firstName(name) { return name.trim().split(/\s+/)[0] || 'there' }

export default function App() {
  const [state, setState] = useState(loadState)
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const step = interviewSteps[state.currentStep - 1]
  const prompt = openingQuestion(step, state.profile)
  const messages = state.threads[step.id] || [{ id: `opening-${step.id}`, role: 'pocketme', text: prompt }]
  const completed = Object.values(state.threads).filter(thread => thread.some(message => message.kind === 'complete')).length
  const stories = useMemo(() => Object.entries(state.threads).filter(([, thread]) => thread.some(message => message.role === 'you')).map(([id, thread]) => ({ step: interviewSteps[Number(id) - 1], messages: thread.filter(message => message.role === 'you') })), [state.threads])

  useEffect(() => localStorage.setItem(storageKey, JSON.stringify(state)), [state])
  const sync = useArchiveSync(state, setState)
  const changeView = (activeView) => setState(current => ({ ...current, activeView }))
  const updateProfile = (profile) => setState(current => ({ ...current, profile: { ...current.profile, ...profile } }))

  function startJourney(accessPath) {
    setState(current => ({ ...current, profile: { ...current.profile, accessPath }, activeView: current.profile.email ? 'onboarding' : 'signup' }))
  }

  async function sendAnswer(event) {
    event.preventDefault()
    const answer = draft.trim()
    if (!answer || isSending) return
    const userMessage = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), role: 'you', text: answer }
    const followUps = messages.filter(message => message.kind === 'follow-up').length
    const updatedThread = [...messages, userMessage]
    setState(current => ({ ...current, threads: { ...current.threads, [step.id]: updatedThread } }))
    setDraft('')
    setIsSending(true)
    try {
      const response = await fetch('/api/interview/follow-up', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer, question: prompt, followUpNumber: followUps, followUpCue: step.followUpCues[followUps], profile: interviewContext(state.profile) }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'We could not continue just now.')
      setState(current => ({ ...current, threads: { ...current.threads, [step.id]: [...(current.threads[step.id] || updatedThread), { id: crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), role: 'pocketme', text: result.reply, kind: result.kind }] } }))
    } catch (error) {
      setState(current => ({ ...current, threads: { ...current.threads, [step.id]: [...(current.threads[step.id] || updatedThread), { id: crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), role: 'notice', text: error.message, kind: 'error' }] } }))
    } finally { setIsSending(false) }
  }

  function nextQuestion() { setState(current => ({ ...current, currentStep: Math.min(current.currentStep + 1, interviewSteps.length) })) }

  if (state.activeView === 'welcome') return <Welcome onChoose={startJourney} canContinue={Boolean(state.profile.email && state.profile.audience)} onContinue={() => changeView('home')} />
  if (state.activeView === 'signup') return <SignUp profile={state.profile} onBack={() => changeView('welcome')} onContinue={(profile) => { updateProfile(profile); changeView('onboarding') }} />
  if (state.activeView === 'onboarding') return <Onboarding profile={state.profile} onBack={() => changeView('signup')} onReturnToLanding={() => changeView('welcome')} onComplete={(profile) => { updateProfile(profile); changeView('home') }} />
  return <main className="app-shell">
    <Sidebar activeView={state.activeView} profile={state.profile} onView={changeView} onSignOut={() => changeView('welcome')} />
    <section className="content">
      {state.activeView === 'home' ? <Home profile={state.profile} step={step} messages={messages} draft={draft} setDraft={setDraft} isSending={isSending} onSend={sendAnswer} completed={completed} onNext={nextQuestion} /> : null}
      {state.activeView === 'archive' ? <Archive profile={state.profile} stories={stories} onOpen={(id) => setState(current => ({ ...current, currentStep: id, activeView: 'home' }))} /> : null}
      {state.activeView === 'chat' ? <Chat completed={completed} stories={stories} messages={state.chatMessages} onMessages={(chatMessages) => setState(current => ({ ...current, chatMessages }))} onContinue={() => changeView('home')} /> : null}
      {state.activeView === 'settings' ? <Settings profile={state.profile} onSave={updateProfile} sync={sync} /> : null}
    </section>
  </main>
}

function interviewContext(profile) {
  return {
    name: firstName(profile.name),
    audience: profile.audience,
    focus: profile.focus,
    birthplace: profile.birthplace,
    currentPlace: profile.currentPlace,
    interviewStyle: profile.interviewStyle,
    topicsAvoid: profile.topicsAvoid,
  }
}

function Welcome({ onChoose, canContinue, onContinue }) {
  return <main className="landing">
    <nav className="landing-nav"><Brand onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} /><div><a href="#how-it-works">How it works</a><a href="#questions">Questions</a>{canContinue ? <button onClick={onContinue}>Open my questions</button> : <button onClick={() => onChoose('self')}>Get started</button>}</div></nav>
    <section className="landing-hero"><div><h1>Keep the people<br />who matter<br />close.</h1><p>PocketMe captures a person’s advice, humour, rituals, and point of view in small conversations — so others can return to it whenever they need it.</p><div className="landing-actions"><button className="primary large" onClick={() => onChoose('self')}>Create my PocketMe</button><button className="text-link" onClick={() => onChoose('gift')}>Give a PocketMe</button></div></div><aside><p>“I want my children to be able to ask: what would Mum say?”</p><span>A few questions at a time. Entirely in your own words.</span></aside></section>
    <section className="expectation-section"><h2>What you can expect.</h2><p className="section-intro">PocketMe does not ask someone to write their life story. It makes room for their perspective to emerge, one real conversation at a time.</p><div className="expectation-grid"><article><strong>30 thoughtful starting points</strong><p>Questions move through family, everyday life, turning points, values, and the advice worth keeping.</p></article><article><strong>Two curious follow-ups</strong><p>Each answer is gently expanded to capture the people, feeling, context, and meaning—not just one detail.</p></article><article><strong>A private place to return to</strong><p>Every response forms an archive. After ten stories, PocketMe can help revisit what was actually shared.</p></article></div></section>
    <section className="how-section" id="how-it-works"><h2>A little time now. A familiar point of view later.</h2><div className="how-grid"><article><span>01</span><h3>Choose the direction</h3><p>Set up PocketMe for yourself or someone you love. The person answering always controls what they share.</p></article><article><span>02</span><h3>Answer in small moments</h3><p>Reply to one thoughtful question at a time. Write or speak when it suits you, with no pressure to finish in one sitting.</p></article><article><span>03</span><h3>Keep their perspective handy</h3><p>Build something loved ones can return to: the advice, stories, and way of seeing the world that only they can offer.</p></article></div></section>
    <section className="faq-section" id="questions"><h2>Good to know.</h2><details><summary>What happens after I start?</summary><p>You choose who PocketMe is for and how the questions should feel. Then you receive 30 guided starting points, each with two follow-ups that help fill out the picture.</p></details><details><summary>Is PocketMe only for later in life?</summary><p>No. It is for anyone who wants to make their perspective easier to pass on—whether that is for children, a partner, friends, or their future self.</p></details><details><summary>Does someone else own my PocketMe if they give it to me?</summary><p>No. A gift opens the door, but the interviewee owns the archive and decides who has access.</p></details><details><summary>Do I have to answer everything?</summary><p>No. Follow the questions that bring something to mind, skip the rest, and come back whenever you want.</p></details><details><summary>What can loved ones do with it?</summary><p>Once enough of your own words are saved, invited people can revisit what you have said and ask grounded questions. PocketMe will say when it does not have an answer.</p></details></section>
    <footer><Brand /><span>© PocketMe · Your voice, on your terms.</span></footer>
  </main>
}

function SignUp({ profile, onBack, onContinue }) {
  const [form, setForm] = useState({ name: profile.name, email: profile.email })
  return <main className="onboarding-shell"><nav className="welcome-nav"><Brand onClick={onBack} /><button className="back-button" type="button" onClick={onBack}>← Back</button></nav><form className="onboarding-card signup-card" onSubmit={(event) => { event.preventDefault(); if (form.name.trim() && form.email.trim()) onContinue({ ...form, name: form.name.trim(), email: form.email.trim() }) }}><h1>Let’s start with you.</h1><p className="intro">Your PocketMe belongs to you. We’ll use these details to set up your private space.</p><label>Your name<input autoFocus autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" /></label><label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label><p className="form-note">We’ll only use your email for your PocketMe account and invitations you choose to send.</p><button className="primary large" disabled={!form.name.trim() || !form.email.trim()}>Continue</button></form></main>
}

function Onboarding({ profile, onBack, onReturnToLanding, onComplete }) {
  const [form, setForm] = useState(profile)
  const [otherAudience, setOtherAudience] = useState('')
  const options = ['My children', 'My grandchildren', 'My partner', 'My family', 'Someone else']
  const chooseAudience = (option) => { setForm({ ...form, audience: option === 'Someone else' ? otherAudience : option }); if (option !== 'Someone else') setOtherAudience('') }
  const suggestedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return <main className="onboarding-shell"><nav className="welcome-nav"><Brand onClick={onReturnToLanding} /><button className="back-button" type="button" onClick={onBack}>← Back</button></nav><form className="onboarding-card" onSubmit={(event) => { event.preventDefault(); if (form.audience.trim()) onComplete({ ...form, name: form.name.trim(), audience: form.audience.trim(), timezone: form.timezone || suggestedTimezone }) }}><h1>Tell us what to lean into.</h1><p className="intro">These details help PocketMe choose better places to begin. Leave anything blank if you would rather let the conversation unfold.</p><fieldset><legend>Who do you hope will keep this close?</legend><div className="audience-options">{options.map(option => <button type="button" className={form.audience === option || (option === 'Someone else' && otherAudience) ? 'selected' : ''} key={option} onClick={() => chooseAudience(option)}>{option}</button>)}</div>{form.audience === '' || otherAudience ? <input className="other-audience" placeholder="For example, my niece and nephew" value={otherAudience} onChange={(event) => { setOtherAudience(event.target.value); setForm({ ...form, audience: event.target.value }) }} /> : null}</fieldset><div className="form-grid"><label>Where did you grow up? <span>(optional)</span><select value={form.birthplace} onChange={(event) => setForm({ ...form, birthplace: event.target.value })}><option value="">Select a country</option>{countries.map(country => <option key={country} value={country}>{country}</option>)}</select></label><label>Where do you live now? <span>(optional)</span><select value={form.currentPlace} onChange={(event) => setForm({ ...form, currentPlace: event.target.value })}><option value="">Select a country</option>{countries.map(country => <option key={country} value={country}>{country}</option>)}</select></label></div><fieldset><legend>What would you most like to share?</legend><div className="audience-options">{[['', 'A little bit of everything'], ['family', 'Family history and roots'], ['lessons', 'Advice and life lessons'], ['other', 'Other']].map(([value, label]) => <button type="button" className={form.focus === value ? 'selected' : ''} key={label} onClick={() => setForm({ ...form, focus: value })}>{label}</button>)}</div>{form.focus === 'other' ? <input className="other-audience" value={form.focusDetails} onChange={(event) => setForm({ ...form, focusDetails: event.target.value })} placeholder="What would you like to share?" /> : null}</fieldset><fieldset><legend>How should the conversation feel?</legend><div className="audience-options">{[['gentle', 'Warm and unhurried'], ['direct', 'Clear and simple'], ['reflective', 'Thoughtful']].map(([value, label]) => <button type="button" className={form.interviewStyle === value ? 'selected' : ''} key={value} onClick={() => setForm({ ...form, interviewStyle: value })}>{label}</button>)}</div></fieldset><label>Anything you would rather not be asked about? <span>(optional)</span><input value={form.topicsAvoid} onChange={(event) => setForm({ ...form, topicsAvoid: event.target.value })} placeholder="For example, illness or a particular relationship" /></label><div className="form-grid"><label>When would you like to get reminders? <span>(optional)</span><select value={form.questionTime} onChange={(event) => setForm({ ...form, questionTime: event.target.value })}><option value="">No reminders</option><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select></label><label>Time zone <span>(optional)</span><select value={form.timezone} onChange={(event) => setForm({ ...form, timezone: event.target.value })}><option value="">{suggestedTimezone}</option>{timezones.map(zone => <option key={zone} value={zone}>{zone}</option>)}</select></label></div><div className="consent-note"><span>✓</span><p>You can change these choices, skip a question, or decide who to invite at any point.</p></div><button className="primary large" disabled={!form.audience.trim()}>Start with the first question</button></form></main>
}

function Sidebar({ activeView, profile, onView, onSignOut }) { const name = firstName(profile.name); return <aside className="sidebar"><div className="sidebar-top"><Brand onClick={() => onView('home')} /><div className="avatar-label"><span className="avatar">{name.charAt(0).toUpperCase()}</span><span>{name}</span></div><nav><button className={activeView === 'home' ? 'nav-active' : ''} onClick={() => onView('home')}>Questions</button><button className={activeView === 'archive' ? 'nav-active' : ''} onClick={() => onView('archive')}>Memory archive</button><button className={activeView === 'chat' ? 'nav-active' : ''} onClick={() => onView('chat')}>Companion</button><button className={activeView === 'settings' ? 'nav-active' : ''} onClick={() => onView('settings')}>Settings</button></nav></div><div className="sidebar-bottom"><p className="sidebar-foot">Your PocketMe is yours. You decide what to keep and who to invite.</p><button className="sign-out" onClick={onSignOut}>Sign out</button></div></aside> }
function Brand({ onClick }) { const content = <><img className="brand-mark" src={pocketMeLogo} alt="" /><span>PocketMe</span></>; return onClick ? <button className="brand brand-button" type="button" onClick={onClick} aria-label="PocketMe home">{content}</button> : <div className="brand">{content}</div> }

function Home({ profile, step, messages, draft, setDraft, isSending, onSend, completed, onNext }) {
  const finished = messages.some(message => message.kind === 'complete')
  const name = firstName(profile.name); const progress = Math.round((completed / interviewSteps.length) * 100)
  return <><header className="page-header"><div><p className="eyebrow">YOUR QUESTIONS</p><h1>Welcome back, {name}.</h1><p className="subhead">Reply to the questions below to create your PocketMe.</p></div><div className="progress-card"><span>{completed} of 30 stories</span><strong>{progress}%</strong><div className="meter"><i style={{ width: `${Math.max(progress, 3)}%` }} /></div></div></header><section className="question-card"><div className="question-top"><div><p className="eyebrow">QUESTION {String(step.id).padStart(2, '0')} OF 30</p><h2>{step.title}</h2></div></div><div className="conversation-body">{messages.map(message => <div className={`message-row ${message.role === 'you' ? 'from-you' : message.role === 'notice' ? 'notice-row' : ''}`} key={message.id}><div className={`bubble ${message.role === 'you' ? 'you' : message.role === 'notice' ? 'notice' : 'pocketme'}`}>{message.text}</div></div>)}{isSending ? <div className="message-row"><div className="bubble pocketme">Thinking…</div></div> : null}</div>{finished ? <div className="continue-panel"><div><strong>You’ve saved this story.</strong><span>A new question is ready when you are.</span></div><button className="primary" onClick={onNext}>Next question →</button></div> : <form className="composer" onSubmit={onSend}><label className="sr-only" htmlFor="answer">Your answer</label><textarea id="answer" maxLength="1500" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit() } }} placeholder="Write what you remember…" rows="4" /><div><small>Only you can see your responses.</small><div className="composer-actions"><VoiceCapture onTranscript={(text) => setDraft(current => current ? `${current} ${text}` : text)} /><button className="primary" disabled={!draft.trim() || isSending}>Send</button></div></div></form>}</section></>
}

function VoiceCapture({ onTranscript }) {
  const [message, setMessage] = useState('')
  function start() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) return setMessage('Voice input is not supported in this browser. You can still type your answer.')
    const recognition = new Recognition()
    recognition.lang = navigator.language || 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onresult = (event) => { onTranscript(event.results[0][0].transcript); setMessage('Added to your answer.') }
    recognition.onerror = () => setMessage('Voice input could not start. Please check microphone access or type your answer.')
    recognition.start()
    setMessage('Listening…')
  }
  return <span className="voice-control"><button type="button" className="voice-button" onClick={start}>Respond by voice</button>{message ? <small>{message}</small> : null}</span>
}

function Archive({ profile, stories, onOpen }) { const name = firstName(profile.name); return <><header className="page-header compact"><div><p className="eyebrow">MEMORY ARCHIVE</p><h1>The stories you’ve shared.</h1><p className="subhead">These are yours to return to, add to, and share when you choose.</p></div></header>{stories.length ? <section className="archive-grid">{stories.map(({ step, messages }) => <button className="archive-card" key={step.id} onClick={() => onOpen(step.id)}><p>QUESTION {String(step.id).padStart(2, '0')}</p><h2>{step.title}</h2><span>{messages.length} part{messages.length === 1 ? '' : 's'} of your story</span><b>Read your answer →</b></button>)}</section> : <section className="empty-state"><span>✦</span><h2>Your first story will appear here.</h2><p>Start with one small memory. You can always add more later, {name}.</p><button className="primary" onClick={() => onOpen(1)}>Answer your first question</button></section>}</> }

function Chat({ completed, stories, messages, onMessages, onContinue }) {
  const [draft, setDraft] = useState(''); const [sending, setSending] = useState(false)
  const unlocked = completed >= 10
  async function submit(event) { event.preventDefault(); const question = draft.trim(); if (!question || sending) return; const next = [...messages, { id: crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), role: 'you', text: question }]; onMessages(next); setDraft(''); setSending(true); try { const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, completedSteps: completed, memories: stories.flatMap(story => story.messages.map(message => message.text)) }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Your companion could not answer just now.'); onMessages([...next, { id: crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), role: 'pocketme', text: result.reply }]) } catch (error) { onMessages([...next, { id: crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), role: 'notice', text: error.message }]) } finally { setSending(false) } }
  if (!unlocked) return <section className="chat-locked"><p className="eyebrow">YOUR COMPANION</p><span>✦</span><h1>Your companion is still getting to know your story.</h1><p>It will open after you’ve completed ten stories. That gives it enough of your own words to have a meaningful, grounded conversation with you.</p><div className="unlock-meter"><i style={{ width: `${Math.min(completed * 10, 100)}%` }} /></div><small>{completed} of 10 stories completed</small><button className="primary" onClick={onContinue}>Continue your stories</button></section>
  return <><header className="page-header compact"><div><p className="eyebrow">YOUR COMPANION</p><h1>Explore the stories you’ve shared.</h1><p className="subhead">Your companion only draws from your saved memories. If it doesn’t know something, it will say so.</p></div></header><section className="chat-card"><div className="chat-messages">{messages.length ? messages.map(message => <div className={`message-row ${message.role === 'you' ? 'from-you' : message.role === 'notice' ? 'notice-row' : ''}`} key={message.id}><div className={`bubble ${message.role === 'you' ? 'you' : message.role === 'notice' ? 'notice' : 'pocketme'}`}>{message.text}</div></div>) : <div className="chat-empty"><span>✦</span><h2>What would you like to revisit?</h2><p>Try asking about a lesson you learned, a person who shaped you, or a memory you’ve shared.</p></div>}</div><form className="composer" onSubmit={submit}><label className="sr-only" htmlFor="chat-question">Ask about your memories</label><textarea id="chat-question" maxLength="1500" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about your memories…" rows="3" /><div><small>Grounded in your saved stories.</small><button className="primary" disabled={!draft.trim() || sending}>{sending ? 'Thinking…' : 'Ask'}</button></div></form></section></>
}

function Settings({ profile, onSave, sync }) { const [form, setForm] = useState(profile); return <><header className="page-header compact"><div><p className="eyebrow">SETTINGS</p><h1>Your PocketMe.</h1><p className="subhead">Keep the details that shape your questions up to date.</p></div></header><form className="settings-card" onSubmit={(event) => { event.preventDefault(); onSave({ ...form, name: form.name.trim(), audience: form.audience.trim(), birthplace: form.birthplace.trim(), currentPlace: form.currentPlace.trim() }) }}><label>Your name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>Who do you hope will keep this close?<input value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })} placeholder="For example, my children" /></label><div className="settings-grid"><label>Where did you grow up?<input value={form.birthplace} onChange={(event) => setForm({ ...form, birthplace: event.target.value })} placeholder="Optional" /></label><label>Where do you live now?<input value={form.currentPlace} onChange={(event) => setForm({ ...form, currentPlace: event.target.value })} placeholder="Optional" /></label></div><label>Anything you would rather not be asked about?<input value={form.topicsAvoid} onChange={(event) => setForm({ ...form, topicsAvoid: event.target.value })} placeholder="Optional" /></label><div className="privacy-card"><strong>Your archive, your choice.</strong><p>Only people you invite should be able to see your PocketMe. You can change that at any time.</p></div><DataControls sync={sync} /><button className="primary">Save changes</button></form></> }
