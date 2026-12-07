// All participant-facing text and the instructions for the AI condition live here.
// Edit this file to change wording; nothing else needs to change.

export const REST_SECONDS = 30;

// Ten canvas boxes. "Existing alternatives" is inserted after "Solution".
// q  = question shown in BOTH conditions ({project} is replaced by the participant's own project)
// ai = what the AI text should help with in the AI condition
export const BOXES = [
  { key: 'problem', desc: 'The top problems your customers face.', colour: '#F6B8AD',      title: 'Problem',            q: 'Think about the problem your customers face with {project}: who has it, why they struggle, and when.', ai: 'the problem customers face: who has it, why they struggle, and when' },
  { key: 'segments', desc: 'Who has the problem and would use it first.', colour: '#A9D8B8',     title: 'Customer segments',  q: 'Who would be the first customers of {project}?', ai: 'who the first customers could be and which group to focus on first' },
  { key: 'uvp', desc: 'One clear message: why you are different.', colour: '#F8DC82',          title: 'Unique value',       q: 'In one clear sentence, why is {project} different and worth attention?', ai: 'a single clear message about what makes the project different and worth attention' },
  { key: 'solution', desc: 'The key features or steps that solve the problem.', colour: '#A5CCF3',     title: 'Solution',           q: 'What are the top features or steps of your solution for {project}?', ai: 'the few most important features or steps of a first version' },
  { key: 'alternatives', desc: 'What customers do today instead.', colour: '#D9BEEA', title: 'Existing alternatives', q: 'What alternatives do your customers have today for solving this problem?', ai: 'what customers currently do instead (existing products, workarounds, doing nothing)' },
  { key: 'channels', desc: 'How you reach your first customers.', colour: '#F6B0C9',     title: 'Channels',           q: 'How would you reach your first customers?', ai: 'concrete ways to reach the first customers' },
  { key: 'revenue', desc: 'How the project earns money.', colour: '#A2DDD6',      title: 'Revenue streams',    q: 'How would {project} make money?', ai: 'possible ways the project could earn money and what customers would pay for' },
  { key: 'costs', desc: 'Your main costs at the start.', colour: '#F5CB92',        title: 'Cost structure',     q: 'What would be your main costs in the first months?', ai: 'the main costs of getting started' },
  { key: 'metrics', desc: 'Numbers that show whether it works.', colour: '#BFCBF3',      title: 'Key metrics',        q: 'Which numbers would tell you that {project} is working?', ai: 'a few numbers that show whether the project is working' },
  { key: 'advantage', desc: 'What others cannot easily copy or buy.', colour: '#CBE3A1',    title: 'Unfair advantage',   q: 'What do you have that others cannot easily copy or buy?', ai: 'what the founder could have that others cannot easily copy or buy' },
];

// Second half: four steps of a concrete plan (between-subject: the same condition for all four steps).
export const PLAN_STEPS = [
  { key: 'first_actions', desc: 'The first concrete actions in the next two weeks.', colour: '#A5CCF3', title: 'First actions',      q: 'What are the first concrete actions you would take in the next two weeks to move {project} forward?', ai: 'the first concrete actions that could be done within two weeks' },
  { key: 'resources', desc: 'People, resources and skills you need.', colour: '#A9D8B8',     title: 'Resources & people', q: 'Which people, resources or skills would you need for these first actions, and where could you get them?', ai: 'which people, resources and skills are needed and where to find them' },
  { key: 'obstacle', desc: 'The biggest obstacle and how to handle it.', colour: '#F5CB92',      title: 'Biggest obstacle',   q: 'What is the biggest obstacle you expect, and how would you deal with it?', ai: 'the most likely obstacle and practical ways to handle it' },
  { key: 'timeline', desc: 'A timeline with a first milestone.', colour: '#D9BEEA',      title: 'Timeline',           q: 'Which timeline would you set, and what is the first milestone you want to reach?', ai: 'a realistic timeline with a first milestone' },
];
export const ALL_STEPS = [...BOXES, ...PLAN_STEPS];

// Questionnaire after the task (engagement, 1-5). Items adapted from the Job Engagement Scale
// (Rich, LePine & Crawford, 2010): emotional and cognitive engagement, reworded for this task.
// CHECK the wording against the version you use in the online study before preregistering.
export const SURVEY_ITEMS = [
  { key: 'emo1', scale: 'emotional', text: 'I was enthusiastic about the task.' },
  { key: 'emo2', scale: 'emotional', text: 'I felt energetic during the task.' },
  { key: 'emo3', scale: 'emotional', text: 'I was interested in the task.' },
  { key: 'emo4', scale: 'emotional', text: 'I was proud of my work on the task.' },
  { key: 'emo5', scale: 'emotional', text: 'I felt positive about the task.' },
  { key: 'emo6', scale: 'emotional', text: 'I was excited about the task.' },
  { key: 'cog1', scale: 'cognitive', text: 'During the task, my mind was focused on the task.' },
  { key: 'cog2', scale: 'cognitive', text: 'I paid a lot of attention to the task.' },
  { key: 'cog3', scale: 'cognitive', text: 'I focused a great deal of attention on the task.' },
  { key: 'cog4', scale: 'cognitive', text: 'I was absorbed by the task.' },
  { key: 'cog5', scale: 'cognitive', text: 'I concentrated on the task.' },
  { key: 'cog6', scale: 'cognitive', text: 'I devoted a lot of attention to the task.' },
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
- Write in plain, neutral English. Do not introduce yourself, do not mention being an AI, a model or an assistant, and do not address the reader as "you" more than once or twice.
- Give concrete, specific content that fits the person's project and the topic they are working on now. Be useful, not generic.
- Do NOT invent statistics, percentages, studies, sources or named organisations. Only use widely known, general facts, and phrase them with care ("often", "many", "typically").
- Format: one short lead-in sentence ending with a colon, then 2 or 3 bullet points (each starting with "- "), then one final sentence starting with "So you should probably focus on" that names one clear direction.
- Maximum 110 words in total. No headings, no bold, no emojis, no questions.
- Do not repeat the participant's earlier answers back to them word for word.
- For planning topics, name concrete actions the person could take in the next two weeks. Keep it practical and specific to their project.`;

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

export const MOCK_TEXT = 'When looking at this part of the project, a few things usually matter:\n- people often start with a small, concrete case rather than the whole problem\n- the first users tend to be those who feel the problem most often\n- a simple first version is easier to test than a complete one\nSo you should probably focus on the smallest group that feels this most strongly.';
