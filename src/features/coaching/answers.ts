/** 비어 있지 않은 답만 보낸다 (공백만 있는 답은 서버에서 400이므로 뺀다). */
export function toAnswers(questionIds: string[], values: Record<string, string>) {
  return questionIds
    .filter((id) => (values[id] ?? '').trim() !== '')
    .map((id) => ({ coachingQuestionId: id, answer: values[id] }))
}
