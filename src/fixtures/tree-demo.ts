// A fictional scenario tree for building the canvas and the question panel before the interview
// endpoint lands. Everything here is invented: the laws (Loi n° 25-9001, Décret exécutif
// n° 25-9002), their articles, the passage IDs and the answers. Never ship it as legal content.
//
// The tree: 3 questions, a branch on the second one, 2 leaves.
//
//   root ─► q1 renewed? ─Yes─► q2 total length? ─More than 36 months─► leaf A
//                                                └Less than 36 months─► q3 permanent post? ─Yes─► leaf B

import type { InterviewQuestion, InterviewRequest, InterviewStep } from '../api/interview'
import type { Citation, TaskResult } from '../api/types'
import type { Tree, TreeNode } from '../lib/tree'

const DECREE_ART3: Citation = { text: 'Décret exécutif n° 25-9002', article: '3' }
const LAW_ART5: Citation = { text: 'Loi n° 25-9001', article: '5' }
const P_DECREE_ART3 = 'f2025090.dex-25-9002.art3.0'
const P_LAW_ART5 = 'f2025012.loi-25-9001.art5.0'

export const DEMO_ROOT_TEXT = 'Mon employeur peut-il renouveler mon CDD une troisième fois ?'

export const DEMO_QUESTIONS: Record<'q1' | 'q2' | 'q3', InterviewQuestion> = {
  q1: {
    id: 'q1',
    text: 'Votre CDD a-t-il déjà été renouvelé ?',
    choices: [
      { id: 'c1', label: 'Oui, deux fois' },
      { id: 'c2', label: 'Non, jamais' },
    ],
    free_text: true,
    why: 'Le nombre de renouvellements d’un CDD est limité (Décret exécutif n° 25-9002, art. 3).',
    citations: [DECREE_ART3],
    passages: [P_DECREE_ART3],
  },
  q2: {
    id: 'q2',
    text: 'Quelle est la durée totale de vos contrats successifs ?',
    choices: [
      { id: 'c1', label: 'Plus de 36 mois' },
      { id: 'c2', label: 'Moins de 36 mois' },
    ],
    free_text: true,
    why: 'La durée totale des contrats successifs est plafonnée (Décret exécutif n° 25-9002, art. 3).',
    citations: [DECREE_ART3],
    passages: [P_DECREE_ART3],
  },
  q3: {
    id: 'q3',
    text: 'Occupez-vous un poste permanent de l’entreprise ?',
    choices: [
      { id: 'c1', label: 'Oui' },
      { id: 'c2', label: 'Non, un remplacement' },
      { id: 'c3', label: 'Je ne sais pas' },
    ],
    free_text: true,
    why: 'Un poste permanent ne peut pas être pourvu par un CDD (Loi n° 25-9001, art. 5).',
    citations: [LAW_ART5],
    passages: [P_LAW_ART5],
  },
}

function demoResult(id: string, answer: string, citations: Citation[], passages: string[]): TaskResult {
  return {
    record: { id, answer, refused: false, citations, passages },
    trace: {
      task_id: id,
      task_kind: 'question',
      language: 'fr',
      model: 'demo',
      steps: [
        { index: 0, kind: 'read', title: 'Read pinned passages', detail: {}, passages, llm_calls: 0, duration_ms: 40 },
        { index: 1, kind: 'answer', title: 'Answer', detail: {}, passages, llm_calls: 1, duration_ms: 900 },
        { index: 2, kind: 'verify', title: 'Verify', detail: {}, passages, llm_calls: 1, duration_ms: 600 },
      ],
      outcome: 'answered',
      llm_calls: 2,
      prompt_tokens: 0,
      completion_tokens: 0,
      duration_ms: 1540,
    },
  }
}

export const DEMO_LEAF_A = demoResult(
  'demo-leaf-a',
  'Non. Après deux renouvellements et plus de 36 mois au total, un nouveau renouvellement n’est plus possible (Décret exécutif n° 25-9002, art. 3). La relation de travail est alors réputée à durée indéterminée.',
  [DECREE_ART3],
  [P_DECREE_ART3],
)

export const DEMO_LEAF_B = demoResult(
  'demo-leaf-b',
  'Non. Même sous 36 mois, un poste permanent ne peut pas être pourvu par un CDD (Loi n° 25-9001, art. 5). Le contrat peut être requalifié en CDI.',
  [LAW_ART5],
  [P_LAW_ART5],
)

const PASSAGES = [P_DECREE_ART3, P_LAW_ART5]

function node(n: TreeNode): [string, TreeNode] {
  return [n.id, n]
}

/** The whole tree, already explored: leaf B on the active path, leaf A on the other branch. */
export const DEMO_TREE: Tree = {
  id: 'demo-tree',
  rootId: 'root',
  activeId: 'leaf-b',
  passages: PASSAGES,
  nodes: Object.fromEntries([
    node({ id: 'root', parentId: null, kind: 'root', status: 'ready', data: { task: 'question', text: DEMO_ROOT_TEXT } }),
    node({ id: 'q1', parentId: 'root', kind: 'question', status: 'ready', data: DEMO_QUESTIONS.q1 }),
    node({ id: 'a1', parentId: 'q1', kind: 'answer', status: 'ready', data: { questionId: 'q1', answer: 'Oui, deux fois', choiceId: 'c1' } }),
    node({ id: 'q2', parentId: 'a1', kind: 'question', status: 'ready', data: DEMO_QUESTIONS.q2 }),
    node({ id: 'a2-long', parentId: 'q2', kind: 'answer', status: 'ready', data: { questionId: 'q2', answer: 'Plus de 36 mois', choiceId: 'c1' } }),
    node({
      id: 'leaf-a',
      parentId: 'a2-long',
      kind: 'leaf',
      status: 'ready',
      data: {
        task: 'question',
        facts: [
          { question: DEMO_QUESTIONS.q1.text, answer: 'Oui, deux fois' },
          { question: DEMO_QUESTIONS.q2.text, answer: 'Plus de 36 mois' },
        ],
        steps: DEMO_LEAF_A.trace.steps,
        result: DEMO_LEAF_A,
      },
    }),
    node({ id: 'a2-short', parentId: 'q2', kind: 'answer', status: 'ready', data: { questionId: 'q2', answer: 'Moins de 36 mois', choiceId: 'c2' } }),
    node({ id: 'q3', parentId: 'a2-short', kind: 'question', status: 'ready', data: DEMO_QUESTIONS.q3 }),
    node({ id: 'a3', parentId: 'q3', kind: 'answer', status: 'ready', data: { questionId: 'q3', answer: 'Oui', choiceId: 'c1' } }),
    node({
      id: 'leaf-b',
      parentId: 'a3',
      kind: 'leaf',
      status: 'ready',
      data: {
        task: 'question',
        facts: [
          { question: DEMO_QUESTIONS.q1.text, answer: 'Oui, deux fois' },
          { question: DEMO_QUESTIONS.q2.text, answer: 'Moins de 36 mois' },
          { question: DEMO_QUESTIONS.q3.text, answer: 'Oui' },
        ],
        steps: DEMO_LEAF_B.trace.steps,
        result: DEMO_LEAF_B,
      },
    }),
  ]),
}

/**
 * A local stand-in for POST /interview/next that follows the demo script: q1, then q2 after
 * "Oui", then q3 after "Moins de 36 mois"; any other answer (or a free-text one) ends in `ready`.
 */
export function demoInterviewNext(request: InterviewRequest): InterviewStep {
  const ready = (): InterviewStep => ({
    type: 'ready',
    facts: request.path.map((p) => ({ question: p.question, answer: p.answer })),
    passages: PASSAGES,
  })
  const ask = (q: InterviewQuestion): InterviewStep => ({ type: 'question', question: q, passages: PASSAGES })
  const last = request.path.at(-1)
  if (!last) return ask(DEMO_QUESTIONS.q1)
  if (last.question_id === 'q1' && last.choice_id === 'c1') return ask(DEMO_QUESTIONS.q2)
  if (last.question_id === 'q2' && last.choice_id === 'c2') return ask(DEMO_QUESTIONS.q3)
  return ready()
}
