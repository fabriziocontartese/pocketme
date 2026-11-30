const questions = [
  ['Where your story begins', 'What do you know about the people and places your family came from? Start with the part of that story you heard most often.', ['a person, place, or story from earlier generations', 'what you think that history passed down to you']],
  ['The people at home', 'Think of the home you remember most clearly. Who was there, what was each person like, and what did being at home usually feel like for you?', ['the other people in the household and the part each played', 'the atmosphere at home and how it shaped you']],
  ['Family traditions', 'What did your family do again and again that made it feel like your family—at meals, celebrations, weekends, or ordinary days?', ['the people, sounds, or details that made the tradition feel real', 'what that ritual meant to you then or means to you now']],
  ['Your childhood home', 'Take us inside the home you remember best as a child. What would someone notice first, and where did you spend most of your time?', ['one room or corner that tells us something about daily life there', 'a feeling you associate with that home']],
  ['Your younger self', 'When you had an afternoon to yourself as a child, how did you like to spend it? What does that say about the young person you were?', ['who you did those things with, if anyone', 'what you were drawn to or dreaming about then']],
  ['A small childhood moment', 'Tell me about an ordinary childhood moment you can still picture clearly—from the beginning to the end.', ['a sensory detail that brings the moment back', 'why this small memory may have stayed with you']],
  ['School days', 'What is a school-day memory that captures what life was like for you at that age?', ['a teacher, friend, or place that belonged to that time', 'how you felt about yourself as a student']],
  ['Learning something new', 'Tell me about a person who taught you something you still carry with you. What did they do or say that made it stick?', ['the setting or moment when the lesson landed', 'how that lesson has shown up later in your life']],
  ['Early hopes', 'When you were younger, what future did you picture for yourself? What made that future appealing?', ['the people or experiences that fed those hopes', 'what changed, stayed, or surprised you about that picture']],
  ['Your first work', 'Do you remember the first time you earned your own money or took on real responsibility? Walk me through it.', ['the people and place around that job or responsibility', 'what it taught you about yourself']],
  ['A proud moment', 'What is something you worked toward that still gives you a quiet sense of pride? Tell the story of getting there.', ['a setback, helper, or turning point along the way', 'why this achievement mattered beyond the result']],
  ['People who mattered', 'Tell me about someone who became important in your life. How did they enter your world, and what made the connection last?', ['a scene that shows what your relationship was like', 'what you learned from being close to them']],
  ['Love and belonging', 'When have you felt a strong sense of belonging with another person or group? What made that feeling possible?', ['the people who helped create that sense of belonging', 'how that experience changed what you value in relationships']],
  ['Time together', 'Think of a day with people you love that you would happily step back into. What happened from the start of the day to the end?', ['a small exchange or detail that captures everyone together', 'why that day represents something important to you']],
  ['An adventure', 'Tell me about a time you went somewhere or tried something that made the world feel larger.', ['who was with you and what they added to the experience', 'what you brought home from that adventure besides photographs or souvenirs']],
  ['Feeling fully yourself', 'Can you remember a time when you felt especially like yourself? Where were you, and what were you doing?', ['the people or conditions that made that possible', 'what this moment reveals about what you need to feel at your best']],
  ['A brave choice', 'Tell me about a choice you made even though you felt unsure. What was at stake, and what helped you move forward?', ['someone or something that gave you courage', 'what that decision changed for you']],
  ['Getting through a hard time', 'Without going anywhere you would rather not go, is there a difficult season that taught you something about what helps you keep going?', ['the support, routine, or belief that steadied you', 'what you understand differently because of that time']],
  ['A turning point', 'What decision, meeting, or unexpected event sent your life in a new direction? Tell the story around it.', ['what your life looked like just before it happened', 'how you recognised later that it had been a turning point']],
  ['Learning the hard way', 'Tell me about a mistake or misstep that eventually taught you something useful. What did you take from it?', ['what you wish you had understood at the time', 'how the lesson affects the way you act now']],
  ['What guides you', 'When life asks something difficult of you, what belief, principle, or habit helps you decide how to respond?', ['where that way of thinking came from', 'a moment when it helped you make a choice']],
  ['A good life', 'What makes a day feel like a good day to you now? Describe the people, places, or rhythms in it.', ['a small detail that is easy to overlook but important to you', 'how your idea of a good life has changed over time']],
  ['Changing your mind', 'What is something you see differently now than you did when you were younger? What helped that change happen?', ['a person, experience, or conversation that shifted your view', 'how this changed the way you live or relate to others']],
  ['Words worth keeping', 'What piece of advice do you find yourself returning to? Who gave it to you, or how did you come to believe it?', ['a time when you put that advice into practice', 'what you would add in your own words']],
  ['What you know now', 'What would you want your younger self to know sooner—not as a warning, but as a kindness?', ['an experience that taught you this', 'what you hope someone you love might take from it']],
  ['Everyday joy', 'What are the small, ordinary things that reliably make your day better? Tell me what they look like in your real life.', ['the people or routines connected to those pleasures', 'why these small things matter more than they might seem']],
  ['A meaningful place', 'Take me to a place that feels woven into your story. What happens there, and who do you associate with it?', ['a vivid sensory detail that would help someone picture it', 'what this place represents in your life']],
  ['How you hope to be remembered', 'When the people close to you think of you, what do you hope they recognise about the way you moved through the world?', ['an everyday example of that quality in action', 'where you think that part of you came from']],
  ['Hopes for others', 'What do you hope for the people you love as they make their own way in the world?', ['a lesson from your own life that sits behind that hope', 'how you would want them to feel supported by you']],
  ['Words to keep close', 'Imagine someone you love is having an ordinary difficult day and wants your perspective. What would you want them to hear in your own words?', ['a story or moment that gives those words weight', 'the feeling you hope those words would leave with them']],
]

export const interviewSteps = questions.map(([title, prompt, followUpCues], index) => ({ id: index + 1, title, prompt, followUpCues }))

const toneOpeners = {
  gentle: ['', '', ''],
  direct: ['', '', ''],
  reflective: ['Looking back, ', 'When you think about it now, ', ''],
}

export function openingQuestion(step, profile = {}) {
  const style = toneOpeners[profile.interviewStyle] ? profile.interviewStyle : 'gentle'
  const opener = toneOpeners[style][(step.id - 1) % toneOpeners[style].length]
  const audience = profile.audience?.toLowerCase() || 'the people close to you'
  const place = profile.birthplace?.trim()
  const personalised = {
    1: place ? `When you were growing up in ${place}, what did your family say about where you came from?` : '',
    3: profile.focus === 'family' ? 'Was there a meal, saying, ritual, or story that your family would recognise immediately as its own?' : '',
    8: profile.focus === 'lessons' ? 'Who taught you a lesson you still use today, and how did they teach it?' : '',
    14: profile.focus === 'joy' ? 'Think of an ordinary day with people you love that still makes you smile. What happened?' : '',
    21: profile.focus === 'lessons' ? 'What belief has helped you make a good decision when the way forward was unclear?' : '',
    24: profile.focus === 'lessons' ? `What piece of advice would you want ${audience} to hear in your own words?` : '',
    26: profile.focus === 'joy' ? 'What everyday pleasure would you be delighted for someone you love to understand about you?' : '',
    29: profile.focus === 'lessons' ? `What do you hope ${audience} carry with them as they make their own choices?` : '',
    30: `If ${audience} could keep one message from you for an ordinary day, what would you want it to be?`,
  }
  return `${opener}${personalised[step.id] || step.prompt}`
}
