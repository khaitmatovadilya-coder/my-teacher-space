import memory from './memory.html?raw'
import scramble from './scramble.html?raw'
import quiz from './quiz.html?raw'

// Готовые игры, которые можно добавить в библиотеку одной кнопкой. Слова внутри игры можно править.
export const SAMPLE_GAMES = [
  { name: 'Memory Match: irregular verbs', category: 'Vocabulary', level: 'A2', ageRange: '8–12', textbook: '', topic: 'Irregular verbs (past simple)', duration: 10, description: 'Find pairs: verb and its past simple form.', instructions: 'Students take turns to open two cards. If they match, the pair stays open. Change the word pairs in the game code (the PAIRS list).', sourceType: 'html', html: memory },
  { name: 'Scrambled Words: travel', category: 'Warm-up', level: 'A2', ageRange: '8–14', textbook: '', topic: 'Travel vocabulary', duration: 8, description: 'Unscramble the letters using the hint.', instructions: 'Show the board. Students call out the word or type it. Change the words and hints in the WORDS list in the game code.', sourceType: 'html', html: scramble },
  { name: 'Quick Quiz: past simple', category: 'Grammar', level: 'A2', ageRange: '8–14', textbook: '', topic: 'Past simple', duration: 10, description: 'Multiple-choice questions with instant feedback.', instructions: 'Teams choose the answer. Green is correct. Change the questions in the Q list in the game code.', sourceType: 'html', html: quiz },
]
