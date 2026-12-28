import { describe, it, expect } from 'vitest'
import { splitQuestion } from './splitQuestion'

describe('splitQuestion', () => {
  it('splits a question from its follow-up instruction', () => {
    expect(splitQuestion('What is Hoisting in JavaScript? Explain how var behaves.')).toEqual({
      title: 'What is Hoisting in JavaScript?',
      sub: 'Explain how var behaves.',
    })
  })

  it('splits a leading statement from the questions after it', () => {
    expect(splitQuestion('Explain Closures in JavaScript. How do they work, and why?')).toEqual({
      title: 'Explain Closures in JavaScript.',
      sub: 'How do they work, and why?',
    })
  })

  it('keeps single-sentence questions whole', () => {
    const q = 'What is the difference between call(), apply(), and bind() in Node.js?'
    expect(splitQuestion(q)).toEqual({ title: q, sub: '' })
  })

  it('does not split on abbreviations or missing text', () => {
    expect(splitQuestion('Compare SQL vs. NoSQL databases.').sub).toBe('')
    expect(splitQuestion('Difference between “ == “ and “ === “ operators.').sub).toBe('')
    expect(splitQuestion()).toEqual({ title: '', sub: '' })
  })
})
