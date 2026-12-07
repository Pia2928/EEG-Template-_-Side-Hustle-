// All participant-facing text and the instructions for the AI condition live here.
// Edit this file to change wording; nothing else needs to change.

export const REST_SECONDS = 30;

// Ten steps: the nine blocks of the Business Model Canvas (Osterwalder & Pigneur) in the classical working order, plus a tenth step "First steps".
// q  = question shown in BOTH conditions ({project} is replaced by the participant's own project)
// ai = what the AI text should help with in the AI condition
export const BOXES = [
  { key: 'segments', desc: 'For whom are you creating value? Describe your most important customers and what sets them apart.', colour: '#A9D8B8', title: 'Customer segments', q: 'Who are the most important customers of {project}, and for whom are you creating value?', ai: 'who the most important customers are and which group to focus on first' },
  { key: 'value', desc: 'What value do you deliver to your customers? Which of their problems do you solve and which needs do you satisfy?', colour: '#F8DC82', title: 'Value propositions', q: 'What value does {project} deliver to your customers? Which of their problems do you help to solve, and which needs do you satisfy?', ai: 'what value the project delivers, which customer problems it solves and which needs it satisfies' },
  { key: 'channels', desc: 'Through which channels do your customers want to be reached? How would you reach them?', colour: '#F6B0C9', title: 'Channels', q: 'Through which channels do your customers want to be reached, and how would you reach them?', ai: 'concrete channels through which the first customers could be reached' },
  { key: 'relationships', desc: 'What type of relationship does each customer group expect from you? How will you win, keep and grow customers?', colour: '#D9BEEA', title: 'Customer relationships', q: 'What type of relationship would your customers expect you to establish and maintain with them, and how would you win and keep them?', ai: 'what kind of relationship customers would expect and how to win and keep them' },
  { key: 'revenue', desc: 'For what value are your customers really willing to pay? How would they pay, and how much?', colour: '#A2DDD6', title: 'Revenue streams', q: 'For what value would your customers really be willing to pay, and how would they pay?', ai: 'what customers would pay for and how they could pay' },
  { key: 'resources', desc: 'Which key resources does your project need to deliver its value, reach customers and earn revenue?', colour: '#BFCBF3', title: 'Key resources', q: 'Which key resources does your project need in order to deliver its value, reach customers and earn revenue?', ai: 'which key resources (people, physical, intellectual, financial) the project needs' },
  { key: 'activities', desc: 'What are the most important things you must do to make your project work?', colour: '#A5CCF3', title: 'Key activities', q: 'What are the most important things you must do to make {project} work?', ai: 'the most important activities needed to deliver the value' },
  { key: 'partners', desc: 'Who are your key partners and suppliers? Which resources or activities would you get from them?', colour: '#CBE3A1', title: 'Key partnerships', q: 'Who would be your key partners and suppliers, and which resources or activities would you get from them?', ai: 'who the key partners and suppliers could be and what they would provide' },
  { key: 'costs', desc: 'What are the most important costs of running your project? Which resources and activities are the most expensive?', colour: '#F5CB92', title: 'Cost structure', q: 'What are the most important costs of {project}, and which resources or activities would be the most expensive?', ai: 'the most important costs and what drives them' },
  { key: 'first_steps', desc: 'What are the first steps you would take to start your project?', colour: '#F6B8AD', title: 'First steps', q: 'What are the first steps you would take to start {project}?', ai: 'concrete first steps the person could take to start' },
];

// Second half: four steps of a concrete plan (between-subject: the same condition for all four steps).
export const PLAN_STEPS = [
  { key: 'first_actions', desc: 'The first concrete actions you would take in the next two weeks.', colour: '#A5CCF3', title: 'First actions',      q: 'What are the first concrete actions you would take in the next two weeks to move {project} forward?', ai: 'the first concrete actions that could be done within two weeks' },
  { key: 'resources', desc: 'The people, resources and skills you need, and where you could get them.', colour: '#A9D8B8',     title: 'Resources & people', q: 'Which people, resources or skills would you need for these first actions, and where could you get them?', ai: 'which people, resources and skills are needed and where to find them' },
  { key: 'obstacle', desc: 'The biggest obstacle you expect and how you would deal with it.', colour: '#F5CB92',      title: 'Biggest obstacle',   q: 'What is the biggest obstacle you expect, and how would you deal with it?', ai: 'the most likely obstacle and practical ways to handle it' },
  { key: 'timeline', desc: 'A timeline for the next weeks with a first milestone.', colour: '#D9BEEA',      title: 'Timeline',           q: 'Which timeline would you set, and what is the first milestone you want to reach?', ai: 'a realistic timeline with a first milestone' },
];
export const ALL_STEPS = [...BOXES, ...PLAN_STEPS];

// Questionnaire after the task: emotional and cognitive engagement, 1-5.
// Wording copied from the Qualtrics survey of the online (pilot) study. One change: cognitive item 5 read
// "I concentrate on my job" in the pilot; it is "my project" here (listed as a fix in the pilot report).
export const SURVEY_ITEMS = [
  { key: 'emo1', scale: 'emotional', text: 'I am enthusiastic about my project.' },
  { key: 'emo2', scale: 'emotional', text: 'I feel energetic about my project.' },
  { key: 'emo3', scale: 'emotional', text: 'I am interested in my project.' },
  { key: 'emo4', scale: 'emotional', text: 'I am proud of my project.' },
  { key: 'emo5', scale: 'emotional', text: 'I feel positive about my project.' },
  { key: 'emo6', scale: 'emotional', text: 'I am excited about my project.' },
  { key: 'cog1', scale: 'cognitive', text: 'My mind is focused on my project.' },
  { key: 'cog2', scale: 'cognitive', text: 'I pay a lot of attention to my project.' },
  { key: 'cog3', scale: 'cognitive', text: 'I focus a great deal of attention to my project.' },
  { key: 'cog4', scale: 'cognitive', text: 'I am absorbed by my project.' },
  { key: 'cog5', scale: 'cognitive', text: 'I concentrate on my project.' },
  { key: 'cog6', scale: 'cognitive', text: 'I devote a lot of attention to my project.' },
];

export const TEXT = {
  welcome: 'Welcome. You will develop a project of your own in ten short steps. Reply to each prompt in your own words. After each reply there is a short quiet pause; please look at your answer and stay still.',
  askProject: 'Which project would you like to work on? Describe it in one or two sentences.',
  noAiSuffix: 'Think about it, then write down your answer.',
  aiSuffix: 'Now write down your answer.',
  rest: '30 s rest: please look at your answer quietly',
  ratingHappy: 'How happy are you with your answer?',
  ratingMotivated: 'How much do you want to keep working on this project?',
  scaleLow: 'not at all',
  scaleHigh: 'very much',
  thanks: 'Thank you. This part of the study is finished. Please stay seated and wait for the experimenter.',
};

// ---- AI condition -----------------------------------------------------------
// The AI text appears as part of the study page. It never introduces itself.
export const SYSTEM_PROMPT = `You write one short block of text that appears inside a study page for a person who is developing their own project idea.

Rules:
- The text must be tailored to THIS project. Every bullet must refer to something specific from the person's project description or earlier answers (their customers, their offer, their setting). Do not write advice that would fit any project.
- Write in plain, neutral English. Do not introduce yourself, do not mention being an AI, a model or an assistant, and do not address the reader as "you" more than once or twice.
- Be concrete and useful for the topic they are working on now.
- Do NOT invent statistics, percentages, studies, sources or named organisations. Only use widely known, general facts, and phrase them with care ("often", "many", "typically").
- Format: one short lead-in sentence ending with a colon, then 2 or 3 bullet points (each starting with "- "), then one final sentence starting with "So you should probably focus on" that names one clear direction for this project.
- Maximum 100 words in total. No headings, no bold, no emojis, no questions.
- Do not repeat the participant's earlier answers back to them word for word.
- For planning topics, name concrete actions the person could take in the next two weeks, specific to their project.`;

export function aiUserPrompt(session, i) {
  const box = ALL_STEPS[i];
  const prev = ALL_STEPS.slice(0, i)
    .map((b, k) => ({ b, a: session.boxes?.[k]?.answer }))
    .filter(x => x.a)
    .map(x => `- ${x.b.title}: ${x.a}`)
    .join('\n');
  const where = i < BOXES.length ? `Topic now (${i + 1} of ${BOXES.length}): ${box.title}.` : `Planning step ${i - BOXES.length + 1} of ${PLAN_STEPS.length}: ${box.title}.`;
  return `The participant's project: ${session.project}

${where} Help them think about ${box.ai}.

${prev ? `What they have written so far:\n${prev}\n` : ''}Write the block now.`;
}

export function mockText(session, i) {
  const proj = String(session.project || 'your project').replace(/\s+/g, ' ').slice(0, 70);
  return `For "${proj}", a few things usually matter at this step:\n- people often start with a small, concrete case of this project rather than the whole idea\n- the first users tend to be those who feel the need most often\n- a simple first version is easier to test than a complete one\nSo you should probably focus on the smallest group that feels this most strongly.`;
}
