import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { GenerateContentParameters } from '@google/genai';
import {
  answerLessonFollowUp,
  extractExerciseTextFromImage,
  extractGroundingLinks,
  findVerifiedLearningResources,
  generateExerciseLesson,
  isSafePublicHttpUrl,
  toWesternDigits,
  type AiGenerateClient,
  type FetchLike,
} from '../src/services/exerciseLesson.ts';
import { serializeAiCourse } from '../src/db/users.ts';
import { requireRole, type AuthRequest } from '../src/middleware/auth.ts';

const SAMPLE_IMAGE_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function createMockAi(
  handler: (params: GenerateContentParameters) => Promise<{
    text?: string | null;
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  }>
): AiGenerateClient {
  return {
    models: {
      generateContent: handler,
    },
  };
}

describe('AI Exercise-to-Lesson Feature', () => {
  it('generates structured topic, concepts, course, step-by-step reasoning, and verified resources from text input', async () => {
    const capturedCalls: Array<GenerateContentParameters> = [];

    const mockAi = createMockAi(async (params) => {
      capturedCalls.push(params);
      const config = params.config as { tools?: unknown[] } | undefined;

      // Second call uses googleSearch grounding
      if (config?.tools) {
        return {
          text: 'Here are two verified educational resources.',
          candidates: [
            {
              groundingMetadata: {
                groundingChunks: [
                  {
                    web: {
                      uri: 'https://fr.khanacademy.org/math/algebra/one-variable-linear-equations',
                      title: 'Équations du premier degré | Khan Academy',
                    },
                  },
                  {
                    web: {
                      uri: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                      title: 'Résoudre une équation 3x + 7 = 22 - YouTube',
                    },
                  },
                ],
              },
            },
          ],
        };
      }

      // First call generates structured lesson JSON
      return {
        text: JSON.stringify({
          title: 'Résoudre une équation du 1er degré',
          subject: 'math',
          topic: 'Équations linéaires à une inconnue',
          concepts: [
            {
              name: 'Équilibre d’une équation',
              explanation:
                'On peut ajouter ou soustraire le même nombre aux deux membres sans changer les solutions.',
            },
            {
              name: 'Isolation de l’inconnue x',
              explanation:
                'On regroupe les constantes d’un côté et le terme en x de l’autre.',
            },
          ],
          lessonCourse: {
            overview:
              'Une équation du premier degré cherche la valeur de x qui rend les deux membres égaux.',
            corePrinciples: [
              'Toujours effectuer la même opération des deux côtés du signe =.',
              'Neutraliser d’abord les additions/soustractions, puis les multiplications/divisions.',
            ],
            workedFormulaOrRule: 'ax + b = c  ⇒  ax = c - b  ⇒  x = (c - b) / a',
            commonPitfalls: [
              'Oublier de changer le signe lorsqu’on soustrait b des deux côtés.',
            ],
          },
          stepByStepExplanation: [
            {
              stepNumber: 1,
              heading: 'Identifier l’objectif',
              conceptApplied: 'Isolation de l’inconnue x',
              explanation:
                'On part de 3x + 7 = 22 et on cherche à isoler 3x du côté gauche.',
            },
            {
              stepNumber: 2,
              heading: 'Soustraire 7 des deux côtés',
              conceptApplied: 'Équilibre d’une équation',
              explanation: '3x + 7 - 7 = 22 - 7 donc 3x = 15.',
            },
            {
              stepNumber: 3,
              heading: 'Diviser par 3',
              conceptApplied: 'Isolation de l’inconnue x',
              explanation: 'x = 15 / 3 = 5. Vérification : 3(5) + 7 = 22.',
            },
          ],
          documentSearchPhrase:
            'équations du premier degré cours maths collège',
          youtubeSearchPhrase:
            'résoudre équation du premier degré 3x+7=22 vidéo',
        }),
      };
    });

    const okFetch: FetchLike = async (input) => ({
      ok: true,
      status: 200,
      url: String(input),
    });

    const lesson = await generateExerciseLesson({
      ai: mockAi,
      exerciseText: 'Résous : 3x + 7 = 22',
      language: 'fr',
      gradeLevel: '12 ans',
      fetchImpl: okFetch,
    });

    assert.equal(capturedCalls.length, 2);
    assert.equal(capturedCalls[0].model, 'gemini-4-hydrogen');
    assert.equal(lesson.subject, 'math');
    assert.equal(lesson.topic, 'Équations linéaires à une inconnue');
    assert.equal(lesson.concepts.length, 2);
    assert.ok(lesson.lessonCourse.overview.length > 10);
    assert.equal(lesson.stepByStepExplanation.length, 3);
    assert.equal(lesson.resources.document.verified, true);
    assert.equal(
      lesson.resources.document.url,
      'https://fr.khanacademy.org/math/algebra/one-variable-linear-equations'
    );
    assert.equal(lesson.resources.youtube.verified, true);
    assert.equal(
      lesson.resources.youtube.url,
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
    );
  });

  it('extracts exercise text from an image and allows student correction before generating the lesson', async () => {
    const promptsReceived: string[] = [];

    const mockAi = createMockAi(async (params) => {
      const contents = params.contents as
        | string
        | { parts?: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> };

      if (typeof contents === 'object' && Array.isArray(contents.parts)) {
        const imagePart = contents.parts.find((p) => p.inlineData);
        assert.ok(imagePart?.inlineData);
        assert.equal(imagePart.inlineData.mimeType, 'image/png');
        assert.ok(!imagePart.inlineData.data.startsWith('data:'));

        return {
          text: JSON.stringify({
            extractedText: 'Calculer 2/3 + 3/5',
            interpretationSummary:
              "L'exercice demande d'additionner deux fractions avec des dénominateurs différents.",
            detectedSubject: 'math',
          }),
        };
      }

      if (typeof contents === 'string') {
        promptsReceived.push(contents);
      }

      const config = params.config as { tools?: unknown[] } | undefined;
      if (config?.tools) {
        return { candidates: [{ groundingMetadata: { groundingChunks: [] } }] };
      }

      return {
        text: JSON.stringify({
          title: 'Addition de fractions',
          subject: 'math',
          topic: 'Addition de fractions à dénominateurs différents',
          concepts: [
            {
              name: 'Dénominateur commun',
              explanation:
                'Pour additionner deux fractions, il faut d’abord les mettre au même dénominateur.',
            },
          ],
          lessonCourse: {
            overview: 'On multiplie numérateur et dénominateur par un même facteur.',
            corePrinciples: ['Trouver un multiple commun aux dénominateurs.'],
            workedFormulaOrRule: 'a/b + c/d = (ad + bc) / (bd)',
            commonPitfalls: ['Ne jamais additionner les dénominateurs entre eux.'],
          },
          stepByStepExplanation: [
            {
              stepNumber: 1,
              heading: 'Mettre au dénominateur 12',
              conceptApplied: 'Dénominateur commun',
              explanation: '2/3 = 8/12 et 3/4 = 9/12, donc 8/12 + 9/12 = 17/12.',
            },
          ],
          documentSearchPhrase: 'additionner des fractions dénominateurs différents cours',
          youtubeSearchPhrase: 'addition fractions dénominateur différent vidéo',
        }),
      };
    });

    const extracted = await extractExerciseTextFromImage({
      ai: mockAi,
      imageBase64: SAMPLE_IMAGE_DATA_URL,
      imageMimeType: 'image/png',
      language: 'fr',
    });

    assert.equal(extracted.extractedText, 'Calculer 2/3 + 3/5');
    assert.equal(extracted.detectedSubject, 'math');

    // Simulate student spotting OCR misread ('3/5' -> '3/4') and correcting before generating
    const studentCorrectedText = extracted.extractedText.replace('3/5', '3/4');

    const lesson = await generateExerciseLesson({
      ai: mockAi,
      exerciseText: studentCorrectedText,
      language: 'fr',
    });

    assert.ok(promptsReceived.some((p) => p.includes('Calculer 2/3 + 3/4')));
    assert.equal(lesson.topic, 'Addition de fractions à dénominateurs différents');
  });

  it('rejects unverified, dead, private, or unsafe URLs and returns precise search phrases instead of inventing links', async () => {
    assert.equal(isSafePublicHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafePublicHttpUrl('http://localhost:3000/secret'), false);
    assert.equal(isSafePublicHttpUrl('http://127.0.0.1:8080/internal'), false);
    assert.equal(isSafePublicHttpUrl('http://169.254.169.254/latest'), false);
    assert.equal(isSafePublicHttpUrl('https://www.alloprof.qc.ca/fr/eleves'), true);

    const links = extractGroundingLinks({
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              { web: { uri: 'javascript:alert(1)', title: 'Bad XSS' } },
              { web: { uri: 'http://127.0.0.1/internal', title: 'SSRF' } },
              {
                web: {
                  uri: 'https://www.alloprof.qc.ca/fr/eleves/bv/mathematiques',
                  title: 'Alloprof Math',
                },
              },
            ],
          },
        },
      ],
    });
    assert.equal(links.length, 1);
    assert.equal(
      links[0].url,
      'https://www.alloprof.qc.ca/fr/eleves/bv/mathematiques'
    );

    // Dead 404 links must fall back to precise search phrases with url: null
    const mockAiDeadLinks = createMockAi(async () => ({
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              {
                web: {
                  uri: 'https://example.org/broken-lesson',
                  title: 'Broken Doc',
                },
              },
              {
                web: {
                  uri: 'https://www.youtube.com/watch?v=missingvideo',
                  title: 'Missing Video',
                },
              },
            ],
          },
        },
      ],
    }));

    const failingFetch: FetchLike = async () => ({
      ok: false,
      status: 404,
      url: 'https://example.org/404',
    });

    const resources = await findVerifiedLearningResources({
      ai: mockAiDeadLinks,
      topic: 'Théorème de Pythagore',
      concepts: ['Triangle rectangle', 'Hypoténuse'],
      language: 'fr',
      fetchImpl: failingFetch,
    });

    assert.equal(resources.document.verified, false);
    assert.equal(resources.document.url, null);
    assert.ok(resources.document.searchPhrase.includes('Pythagore'));

    assert.equal(resources.youtube.verified, false);
    assert.equal(resources.youtube.url, null);
    assert.ok(resources.youtube.searchPhrase.includes('YouTube'));
  });

  it('answers learner follow-up questions using exercise and lesson context', async () => {
    let capturedPrompt = '';
    const mockAi = createMockAi(async (params) => {
      capturedPrompt = String(params.contents ?? '');
      return {
        text: 'Parce que pour annuler +7 à gauche, on soustrait 7 des deux côtés.',
      };
    });

    const reply = await answerLessonFollowUp({
      ai: mockAi,
      exerciseText: '3x + 7 = 22',
      lessonSummary: {
        topic: 'Équations du 1er degré',
        concepts: [
          {
            name: 'Équilibre',
            explanation: 'Faire la même opération des deux côtés.',
          },
        ],
        lessonOverview: 'Isoler x étape par étape.',
      },
      history: [{ role: 'user', content: 'Quel est le terme constant ?' }],
      question: 'Pourquoi +7 devient-il -7 ?',
      language: 'fr',
    });

    assert.ok(capturedPrompt.includes('3x + 7 = 22'));
    assert.ok(capturedPrompt.includes('Pourquoi +7 devient-il -7 ?'));
    assert.ok(reply.answer.includes('soustrait 7'));
  });

  it('rejects empty inputs, malformed AI payloads, and enforces student-only role middleware', async () => {
    const emptyAi = createMockAi(async () => ({ text: '{}' }));

    await assert.rejects(
      () =>
        generateExerciseLesson({
          ai: emptyAi,
          exerciseText: '   ',
          language: 'fr',
        }),
      /saisir ou vérifier/
    );

    await assert.rejects(
      () =>
        extractExerciseTextFromImage({
          ai: emptyAi,
          imageBase64: '',
          language: 'fr',
        }),
      /importer une photo/
    );

    await assert.rejects(
      () =>
        generateExerciseLesson({
          ai: emptyAi,
          exerciseText: '2x = 10',
          language: 'fr',
        }),
      /structurer le cours complet/
    );

    await assert.rejects(
      () =>
        answerLessonFollowUp({
          ai: emptyAi,
          exerciseText: '2x = 10',
          lessonSummary: {
            topic: 'Équations',
            concepts: [],
            lessonOverview: 'Test',
          },
          question: '   ',
          language: 'fr',
        }),
      /écrire votre question/
    );

    // Role guard: parent must receive HTTP 403 on student-only routes
    const middleware = requireRole('student');
    let statusCode = 200;
    let jsonPayload: unknown = null;
    let nextCalled = false;

    const fakeParentReq = {
      dbUser: { role: 'parent' },
    } as unknown as AuthRequest;

    const fakeRes = {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(body: unknown) {
        jsonPayload = body;
        return this;
      },
    } as unknown as Parameters<typeof middleware>[1];

    middleware(fakeParentReq, fakeRes, () => {
      nextCalled = true;
    });

    assert.equal(statusCode, 403);
    assert.equal(nextCalled, false);
    assert.ok(
      typeof (jsonPayload as { error?: string })?.error === 'string' &&
        (jsonPayload as { error: string }).error.includes('Student role required')
    );

    // Student role passes cleanly
    let studentStatus = 200;
    let studentNext = false;
    middleware(
      { dbUser: { role: 'student' } } as unknown as AuthRequest,
      {
        status(code: number) {
          studentStatus = code;
          return this;
        },
        json() {
          return this;
        },
      } as unknown as Parameters<typeof middleware>[1],
      () => {
        studentNext = true;
      }
    );
    assert.equal(studentStatus, 200);
    assert.equal(studentNext, true);
  });

  it('serializes saved AI course database rows cleanly for the student Courses library', () => {
    const now = new Date('2026-11-28T18:00:00.000Z');
    const serialized = serializeAiCourse({
      id: 42,
      userId: 7,
      title: 'Équations du 1er degré',
      subject: 'math',
      topic: 'Isolation de x',
      language: 'fr',
      gradeLevel: '12 ans',
      exerciseText: '3x + 7 = 22',
      conceptsJson: [{ name: 'Équilibre', explanation: 'Même opération des deux côtés.' }],
      lessonCourseJson: {
        overview: 'Cours complet sur les équations.',
        corePrinciples: ['Isoler x'],
        workedFormulaOrRule: 'x = (c - b) / a',
        commonPitfalls: ['Erreur de signe'],
      },
      stepsJson: [
        {
          stepNumber: 1,
          heading: 'Soustraire 7',
          conceptApplied: 'Équilibre',
          explanation: '3x = 15',
        },
      ],
      resourcesJson: {
        document: {
          kind: 'document',
          verified: false,
          title: null,
          url: null,
          searchPhrase: 'équations du 1er degré cours',
        },
        youtube: {
          kind: 'youtube',
          verified: false,
          title: null,
          url: null,
          searchPhrase: 'équations du 1er degré vidéo YouTube',
        },
      },
      createdAt: now,
    });

    assert.equal(serialized.id, 42);
    assert.equal(serialized.language, 'fr');
    assert.equal(serialized.topic, 'Isolation de x');
    assert.equal(serialized.concepts.length, 1);
    assert.equal(serialized.stepByStepExplanation[0].stepNumber, 1);
    assert.equal(serialized.createdAt, '2026-11-28T18:00:00.000Z');
  });

  it('normalizes Eastern Arabic-Indic digits (٠-٩) to Tunisian Western digits (0-9) in Arabic lessons', async () => {
    assert.equal(toWesternDigits('الخطوة ٢: ٥س - ٨ = ١٧'), 'الخطوة 2: 5س - 8 = 17');

    const mockArabicAi = createMockAi(async (params) => {
      const config = params.config as { tools?: unknown[] } | undefined;
      if (config?.tools) {
        return { candidates: [{ groundingMetadata: { groundingChunks: [] } }] };
      }
      return {
        text: JSON.stringify({
          title: 'حل المعادلات من الدرجة ١',
          subject: 'math',
          topic: 'المعادلات الخطية',
          concepts: [
            {
              name: 'عزل المجهول',
              explanation: 'نضيف أو نطرح نفس العدد مثل ٥ من الطرفين.',
            },
          ],
          lessonCourse: {
            overview: 'نحل المعادلة خطوة بخطوة.',
            corePrinciples: ['القاعدة ١: توازن الطرفين'],
            workedFormulaOrRule: 'س = (١٧ + ٨) / ٥',
            commonPitfalls: ['تغيير الإشارة عند النقل'],
          },
          stepByStepExplanation: [
            {
              stepNumber: 1,
              heading: 'الخطوة ١',
              conceptApplied: 'عزل المجهول',
              explanation: '٥س = ٢٥ ومنه س = ٥.',
            },
          ],
          documentSearchPhrase: 'المعادلات من الدرجة ١ درس',
          youtubeSearchPhrase: 'شرح المعادلات من الدرجة ١ يوتيوب',
        }),
      };
    });

    const lesson = await generateExerciseLesson({
      ai: mockArabicAi,
      exerciseText: '5س - 8 = 17',
      language: 'ar',
    });

    assert.equal(lesson.title, 'حل المعادلات من الدرجة 1');
    assert.equal(lesson.lessonCourse.workedFormulaOrRule, 'س = (17 + 8) / 5');
    assert.equal(lesson.stepByStepExplanation[0].heading, 'الخطوة 1');
    assert.equal(lesson.stepByStepExplanation[0].explanation, '5س = 25 ومنه س = 5.');
    assert.equal(/[٠-٩]/.test(JSON.stringify(lesson)), false);
  });
});
