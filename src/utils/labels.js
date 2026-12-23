// Подписи на экране прохождения теста (язык выбирается в настройках теста).
export const LABELS = {
  ru: { question: 'Вопрос', of: 'из', back: 'Назад', next: 'Дальше', finish: 'Завершить тест', type: 'Впиши ответ', choose: 'Выбери…', t: 'Верно', f: 'Неверно',
    confirmTitle: 'Завершить тест?', keep: 'Продолжить тест', submit: 'Завершить', confirmText: (a, n) => `Отвечено ${a} из ${n}.${a < n ? ' Вопросы без ответа считаются неверными.' : ''} После отправки изменить ответы нельзя.`,
    leaveTitle: 'Вы вышли из теста', leaveText: 'Выходить из теста нельзя. Это записано, и учитель увидит.', ok: 'Понятно', score: 'баллов', passed: 'Зачёт', failed: 'Не зачтено',
    pending: 'часть ответов проверит учитель', mistakes: 'Ошибки', yours: 'Твой ответ', correct: 'Правильно', hidden: 'Ответы отправлены. Результат покажет учитель.', done: 'Готово', left: 'Выходов из теста' },
  en: { question: 'Question', of: 'of', back: 'Back', next: 'Next', finish: 'Finish test', type: 'Type your answer', choose: 'Choose…', t: 'True', f: 'False',
    confirmTitle: 'Finish the test?', keep: 'Keep working', submit: 'Finish', confirmText: (a, n) => `${a} of ${n} answered.${a < n ? ' Unanswered questions count as wrong.' : ''} You cannot change answers after submitting.`,
    leaveTitle: 'You left the test', leaveText: 'Leaving the test is not allowed. This was recorded and your teacher will see it.', ok: 'OK', score: 'points', passed: 'Passed', failed: 'Not passed',
    pending: 'some answers await teacher review', mistakes: 'Mistakes', yours: 'Your answer', correct: 'Correct', hidden: 'Answers submitted. Your teacher will show the result.', done: 'Done', left: 'Times left the test' },
}
