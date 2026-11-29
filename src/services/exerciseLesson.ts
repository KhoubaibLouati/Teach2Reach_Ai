import { Type, type GenerateContentParameters } from '@google/genai';

export type LessonLanguage = 'fr' | 'ar';

export interface AiGenerateClient {
  models: {
    generateContent: (params: GenerateContentParameters) => Promise<{
      text?: string | null;
      candidates?: Array<{
        groundingMetadata?: {
          groundingChunks?: Array<{
            web?: {
              uri?: string;
              title?: string;
            };
          }>;
        };
      }>;
    }>;
  };
}

export interface ExtractedExerciseResult {
  extractedText: string;
  interpretationSummary: string;
  detectedSubject: string;
}

export interface LessonConcept {
  name: string;
  explanation: string;
}

export interface LessonStep {
  stepNumber: number;
  heading: string;
  conceptApplied: string;
  explanation: string;
}

export interface VerifiedResourceItem {
  kind: 'document' | 'youtube';
  verified: boolean;
  title: string | null;
  url: string | null;
  searchPhrase: string;
}

export interface ExerciseLessonPayload {
  title: string;
  subject: string;
  topic: string;
  concepts: LessonConcept[];
  lessonCourse: {
    overview: string;
    corePrinciples: string[];
    workedFormulaOrRule: string;
    commonPitfalls: string[];
  };
  stepByStepExplanation: LessonStep[];
  resources: {
    document: VerifiedResourceItem;
    youtube: VerifiedResourceItem;
  };
}

export interface LessonFollowUpTurn {
  role: 'user' | 'assistant';
  content: string;
}

const VALID_SUBJECTS = new Set([
  'math',
  'science',
  'french',
  'arabic',
  'history',
  'other',
]);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export function toWesternDigits(text: string): string {
  if (!text) return text;
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export type FetchLike = (
  input: string | URL,
  init?: RequestInit
) => Promise<{ ok: boolean; status: number; url?: string }>;

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  // IPv4 private / loopback / link-local ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (
      a === 127 ||
      a === 10 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }

  // IPv6 private / link-local
  if (host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) {
    return true;
  }

  return false;
}

export function isSafePublicHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return false;
    }
    if (isPrivateOrLoopbackHost(parsed.hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function isYouTubeUrl(rawUrl: string): boolean {
  if (!isSafePublicHttpUrl(rawUrl)) return false;
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtu.be'
    );
  } catch {
    return false;
  }
}

export interface RawGroundingLink {
  url: string;
  title: string;
}

export function extractGroundingLinks(response: {
  candidates?: Array<{
    groundingMetadata?: {
      groundingChunks?: Array<{
        web?: {
          uri?: string;
          title?: string;
        };
      }>;
    };
  }>;
}): RawGroundingLink[] {
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  const seen = new Set<string>();
  const results: RawGroundingLink[] = [];

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri?.trim();
    const title = (chunk?.web?.title ?? '').trim();
    if (!uri || !isSafePublicHttpUrl(uri) || seen.has(uri)) {
      continue;
    }
    seen.add(uri);
    results.push({ url: uri, title: title || uri });
  }

  return results;
}

async function resolveAndVerifyUrl(
  candidateUrl: string,
  fetchImpl?: FetchLike
): Promise<{ verified: boolean; finalUrl: string }> {
  if (!isSafePublicHttpUrl(candidateUrl)) {
    return { verified: false, finalUrl: candidateUrl };
  }

  if (!fetchImpl) {
    return { verified: true, finalUrl: candidateUrl };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const headers = {
      'User-Agent': 'Teach2ReachAI-LinkVerifier/1.0',
    };
    let response = await fetchImpl(candidateUrl, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers,
    });

    if (response.status === 405 || response.status === 403) {
      response = await fetchImpl(candidateUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers,
      });
    }

    const finalUrl = response.url || candidateUrl;
    if (!response.ok || !isSafePublicHttpUrl(finalUrl)) {
      return { verified: false, finalUrl };
    }
    return { verified: true, finalUrl };
  } catch {
    return { verified: false, finalUrl: candidateUrl };
  } finally {
    clearTimeout(timer);
  }
}

export function buildFallbackSearchPhrase(params: {
  kind: 'document' | 'youtube';
  topic: string;
  concepts: string[];
  language: LessonLanguage;
  suggestedPhrase?: string;
}): string {
  const cleanSuggested = (params.suggestedPhrase ?? '').trim();
  if (cleanSuggested.length >= 6) {
    return cleanSuggested.slice(0, 140);
  }
  const conceptPart = params.concepts.slice(0, 2).join(' ');
  if (params.language === 'ar') {
    return params.kind === 'youtube'
      ? `شرح درس ${params.topic} ${conceptPart} فيديو يوتيوب`.trim()
      : `ملخص وقواعد درس ${params.topic} ${conceptPart}`.trim();
  }
  return params.kind === 'youtube'
    ? `${params.topic} ${conceptPart} explication vidéo YouTube collège`.trim()
    : `${params.topic} ${conceptPart} cours fiche de révision`.trim();
}

export async function extractExerciseTextFromImage(params: {
  ai: AiGenerateClient;
  imageBase64: string;
  imageMimeType?: string;
  language: LessonLanguage;
}): Promise<ExtractedExerciseResult> {
  if (!params.imageBase64 || typeof params.imageBase64 !== 'string') {
    throw new Error(
      params.language === 'ar'
        ? 'يرجى رفع صورة واضحة للتمرين أولاً.'
        : 'Veuillez importer une photo de votre exercice.'
    );
  }

  const mimeType =
    params.imageMimeType && ALLOWED_IMAGE_MIME_TYPES.has(params.imageMimeType)
      ? params.imageMimeType
      : 'image/jpeg';

  const cleanBase64 = params.imageBase64.includes(',')
    ? params.imageBase64.split(',')[1]?.trim() ?? ''
    : params.imageBase64.trim();

  if (!cleanBase64 || cleanBase64.length < 32) {
    throw new Error(
      params.language === 'ar'
        ? 'بيانات الصورة غير صالحة أو فارغة.'
        : "Le fichier image fourni est invalide ou vide."
    );
  }

  if (cleanBase64.length > 6_000_000) {
    throw new Error(
      params.language === 'ar'
        ? 'حجم الصورة كبير جداً. يرجى اختيار صورة أصغر من 4 ميجابايت.'
        : "L'image est trop volumineuse (max 4 Mo)."
    );
  }

  const targetLanguageLabel =
    params.language === 'ar'
      ? 'Arabic (keep exact mathematical equations, symbols, and numbers using Western/Tunisian digits 0-9 only, NEVER Eastern Arabic-Indic digits ٠-٩; provide interpretationSummary in Modern Standard Arabic with digits 0-9)'
      : 'French (keep exact mathematical equations, symbols, and numbers accurately; provide interpretationSummary in clear French)';

  const response = await params.ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: cleanBase64,
          },
        },
        {
          text: `Read and transcribe the student's homework exercise from this image carefully.
Preserve every number, variable, fraction, exponent, and instruction faithfully using standard Western digits (0, 1, 2, 3, 4, 5, 6, 7, 8, 9) so the student can review and edit the extracted text if needed.
Also provide a brief 1-sentence interpretationSummary explaining what the exercise is asking, in ${targetLanguageLabel}.`,
        },
      ],
    },
    config: {
      systemInstruction:
        'You are an accurate OCR and homework exercise interpreter for students aged 9-15. Never invent questions that are not visible in the image. Always write numbers using Western digits (0-9), never Eastern Arabic-Indic digits (٠-٩).',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          extractedText: {
            type: Type.STRING,
            description:
              'Complete, faithfully transcribed text and equations of the exercise shown in the image.',
          },
          interpretationSummary: {
            type: Type.STRING,
            description:
              'One concise sentence summarizing what the student needs to do in this exercise.',
          },
          detectedSubject: {
            type: Type.STRING,
            description:
              'One of: math, science, french, arabic, history, other',
          },
        },
        required: ['extractedText', 'interpretationSummary', 'detectedSubject'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<ExtractedExerciseResult>;
  const extractedText = toWesternDigits((parsed.extractedText ?? '').trim());

  if (!extractedText) {
    throw new Error(
      params.language === 'ar'
        ? 'تعذّر قراءة نص التمرين من الصورة. يرجى تجربة صورة أوضح أو كتابة النص يدوياً.'
        : "Impossible d'extraire le texte de cette image. Essayez une photo plus nette ou saisissez l'énoncé."
    );
  }

  return {
    extractedText,
    interpretationSummary: toWesternDigits(
      (parsed.interpretationSummary ?? '').trim()
    ),
    detectedSubject: VALID_SUBJECTS.has(parsed.detectedSubject ?? '')
      ? (parsed.detectedSubject as string)
      : 'other',
  };
}

export async function findVerifiedLearningResources(params: {
  ai: AiGenerateClient;
  topic: string;
  concepts: string[];
  language: LessonLanguage;
  suggestedDocumentPhrase?: string;
  suggestedYoutubePhrase?: string;
  fetchImpl?: FetchLike;
}): Promise<{
  document: VerifiedResourceItem;
  youtube: VerifiedResourceItem;
}> {
  const docFallbackPhrase = buildFallbackSearchPhrase({
    kind: 'document',
    topic: params.topic,
    concepts: params.concepts,
    language: params.language,
    suggestedPhrase: params.suggestedDocumentPhrase,
  });
  const ytFallbackPhrase = buildFallbackSearchPhrase({
    kind: 'youtube',
    topic: params.topic,
    concepts: params.concepts,
    language: params.language,
    suggestedPhrase: params.suggestedYoutubePhrase,
  });

  let candidates: RawGroundingLink[] = [];
  try {
    const langInstruction =
      params.language === 'ar' ? 'Arabic or French' : 'French';
    const searchResponse = await params.ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Find two educational resources for a student aged 9-15 studying "${params.topic}" (concepts: ${params.concepts.join(', ')}) in ${langInstruction}:
1) One high-quality educational article or study guide page (e.g., Khan Academy, Alloprof, educational site).
2) One relevant YouTube explanation video on YouTube.
Provide brief descriptions of both resources based on web search results.`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    candidates = extractGroundingLinks(searchResponse);
  } catch {
    candidates = [];
  }

  let verifiedYoutube: VerifiedResourceItem | null = null;
  let verifiedDocument: VerifiedResourceItem | null = null;

  for (const candidate of candidates) {
    if (verifiedYoutube && verifiedDocument) break;

    const looksLikeYoutubeInTitle =
      candidate.title.toLowerCase().includes('youtube') ||
      isYouTubeUrl(candidate.url);

    const check = await resolveAndVerifyUrl(candidate.url, params.fetchImpl);
    if (!check.verified) {
      continue;
    }

    const finalIsYoutube = isYouTubeUrl(check.finalUrl) || looksLikeYoutubeInTitle;
    if (finalIsYoutube && !verifiedYoutube && isYouTubeUrl(check.finalUrl)) {
      verifiedYoutube = {
        kind: 'youtube',
        verified: true,
        title: candidate.title,
        url: check.finalUrl,
        searchPhrase: ytFallbackPhrase,
      };
    } else if (!finalIsYoutube && !verifiedDocument && !isYouTubeUrl(check.finalUrl)) {
      verifiedDocument = {
        kind: 'document',
        verified: true,
        title: candidate.title,
        url: check.finalUrl,
        searchPhrase: docFallbackPhrase,
      };
    }
  }

  return {
    document: verifiedDocument ?? {
      kind: 'document',
      verified: false,
      title: null,
      url: null,
      searchPhrase: docFallbackPhrase,
    },
    youtube: verifiedYoutube ?? {
      kind: 'youtube',
      verified: false,
      title: null,
      url: null,
      searchPhrase: ytFallbackPhrase,
    },
  };
}

export async function generateExerciseLesson(params: {
  ai: AiGenerateClient;
  exerciseText: string;
  language: LessonLanguage;
  gradeLevel?: string;
  fetchImpl?: FetchLike;
}): Promise<ExerciseLessonPayload> {
  const cleanExercise = (params.exerciseText ?? '').trim();
  if (!cleanExercise) {
    throw new Error(
      params.language === 'ar'
        ? 'يرجى إدخال نص التمرين أو مراجعة النص المستخرج قبل إنشاء الدرس.'
        : "Veuillez saisir ou vérifier l'énoncé de l'exercice avant de générer le cours."
    );
  }

  if (cleanExercise.length > 4000) {
    throw new Error(
      params.language === 'ar'
        ? 'نص التمرين طويل جداً (الحد الأقصى 4000 حرف).'
        : "L'énoncé dépasse la limite autorisée (4000 caractères)."
    );
  }

  const targetLang =
    params.language === 'ar'
      ? 'Modern Standard Arabic (clear, encouraging, pedagogical for students aged 9-15 in Tunisia — ALWAYS use standard Western digits 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 and NEVER Eastern Arabic-Indic digits ٠-٩)'
      : 'French (clear, encouraging, pedagogical for students aged 9-15)';

  const gradeContext = params.gradeLevel?.trim() || '9–15 ans';

  const systemInstruction = `You are Teach2Reach AI, an expert teacher for students aged 9 to 15.
Given a homework exercise, first identify its exact topic, subject, and underlying concepts.
Then create:
1. A clear, structured mini-course ("lessonCourse") teaching the concepts, rules, formulas, and common pitfalls needed to solve this type of exercise.
2. A complete, rigorous step-by-step application ("stepByStepExplanation") showing how those concepts apply to the submitted exercise WITHOUT skipping any reasoning or intermediate algebraic/grammatical step.
3. Also provide concise, accurate search phrases (NOT URLs) for finding a learning document and a YouTube video on this exact topic.
Write ALL pedagogical content strictly in ${targetLang}.
CRITICAL DIGIT RULE: For Arabic output, ALWAYS write all numbers, math equations, and step indices using Western/Tunisian digits (0, 1, 2, 3, 4, 5, 6, 7, 8, 9), NEVER Eastern Arabic-Indic numerals (٠-٩).`;

  const response = await params.ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Student level: ${gradeContext}\nExercise:\n${cleanExercise}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Clear lesson title (max 80 chars)',
          },
          subject: {
            type: Type.STRING,
            description: 'One of: math, science, french, arabic, history, other',
          },
          topic: {
            type: Type.STRING,
            description: 'Specific academic topic of the exercise',
          },
          concepts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['name', 'explanation'],
            },
          },
          lessonCourse: {
            type: Type.OBJECT,
            properties: {
              overview: { type: Type.STRING },
              corePrinciples: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              workedFormulaOrRule: { type: Type.STRING },
              commonPitfalls: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'overview',
              'corePrinciples',
              'workedFormulaOrRule',
              'commonPitfalls',
            ],
          },
          stepByStepExplanation: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stepNumber: { type: Type.INTEGER },
                heading: { type: Type.STRING },
                conceptApplied: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: [
                'stepNumber',
                'heading',
                'conceptApplied',
                'explanation',
              ],
            },
          },
          documentSearchPhrase: {
            type: Type.STRING,
            description:
              'Precise search query to find a study sheet or written lesson article.',
          },
          youtubeSearchPhrase: {
            type: Type.STRING,
            description:
              'Precise search query to find a clear YouTube tutorial video.',
          },
        },
        required: [
          'title',
          'subject',
          'topic',
          'concepts',
          'lessonCourse',
          'stepByStepExplanation',
          'documentSearchPhrase',
          'youtubeSearchPhrase',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    title?: string;
    subject?: string;
    topic?: string;
    concepts?: LessonConcept[];
    lessonCourse?: ExerciseLessonPayload['lessonCourse'];
    stepByStepExplanation?: LessonStep[];
    documentSearchPhrase?: string;
    youtubeSearchPhrase?: string;
  };

  if (
    !parsed.topic ||
    !Array.isArray(parsed.concepts) ||
    parsed.concepts.length === 0 ||
    !parsed.lessonCourse ||
    !Array.isArray(parsed.stepByStepExplanation) ||
    parsed.stepByStepExplanation.length === 0
  ) {
    throw new Error(
      params.language === 'ar'
        ? 'لم يتمكن الذكاء الاصطناعي من بناء الدرس الكامل لهذا التمرين.'
        : "L'assistant n'a pas pu structurer le cours complet pour cet exercice."
    );
  }

  const normalizedSubject = VALID_SUBJECTS.has(parsed.subject ?? '')
    ? (parsed.subject as string)
    : 'other';

  const conceptNames = parsed.concepts
    .map((c) => c.name?.trim())
    .filter((n): n is string => Boolean(n));

  const resources = await findVerifiedLearningResources({
    ai: params.ai,
    topic: toWesternDigits(parsed.topic),
    concepts: conceptNames.map(toWesternDigits),
    language: params.language,
    suggestedDocumentPhrase: parsed.documentSearchPhrase
      ? toWesternDigits(parsed.documentSearchPhrase)
      : undefined,
    suggestedYoutubePhrase: parsed.youtubeSearchPhrase
      ? toWesternDigits(parsed.youtubeSearchPhrase)
      : undefined,
    fetchImpl: params.fetchImpl,
  });

  return {
    title: toWesternDigits((parsed.title || parsed.topic).trim()),
    subject: normalizedSubject,
    topic: toWesternDigits(parsed.topic.trim()),
    concepts: parsed.concepts.map((c) => ({
      name: toWesternDigits((c.name ?? '').trim()),
      explanation: toWesternDigits((c.explanation ?? '').trim()),
    })),
    lessonCourse: {
      overview: toWesternDigits((parsed.lessonCourse.overview ?? '').trim()),
      corePrinciples: (parsed.lessonCourse.corePrinciples ?? []).map((p) =>
        toWesternDigits(p.trim())
      ),
      workedFormulaOrRule: toWesternDigits(
        (parsed.lessonCourse.workedFormulaOrRule ?? '').trim()
      ),
      commonPitfalls: (parsed.lessonCourse.commonPitfalls ?? []).map((p) =>
        toWesternDigits(p.trim())
      ),
    },
    stepByStepExplanation: parsed.stepByStepExplanation.map((s, idx) => ({
      stepNumber: Number.isInteger(s.stepNumber) ? s.stepNumber : idx + 1,
      heading: toWesternDigits((s.heading ?? '').trim()),
      conceptApplied: toWesternDigits((s.conceptApplied ?? '').trim()),
      explanation: toWesternDigits((s.explanation ?? '').trim()),
    })),
    resources,
  };
}

export async function answerLessonFollowUp(params: {
  ai: AiGenerateClient;
  exerciseText: string;
  lessonSummary: {
    topic: string;
    concepts: Array<{ name: string; explanation: string }>;
    lessonOverview: string;
  };
  history?: LessonFollowUpTurn[];
  question: string;
  language: LessonLanguage;
}): Promise<{ answer: string }> {
  const cleanQuestion = (params.question ?? '').trim();
  const cleanExercise = (params.exerciseText ?? '').trim();

  if (!cleanQuestion) {
    throw new Error(
      params.language === 'ar'
        ? 'يرجى كتابة سؤالك أولاً.'
        : 'Veuillez écrire votre question avant de l’envoyer.'
    );
  }
  if (!cleanExercise) {
    throw new Error(
      params.language === 'ar'
        ? 'نص التمرين مفقود.'
        : "Le contexte de l'exercice est manquant."
    );
  }
  if (cleanQuestion.length > 1000) {
    throw new Error(
      params.language === 'ar'
        ? 'السؤال طويل جداً (الحد الأقصى 1000 حرف).'
        : 'La question est trop longue (max 1000 caractères).'
    );
  }

  const targetLang =
    params.language === 'ar'
      ? 'Modern Standard Arabic using Western/Tunisian digits (0, 1, 2, 3, 4, 5, 6, 7, 8, 9) ONLY, never Eastern Arabic-Indic digits (٠-٩)'
      : 'French';

  const formattedHistory = (params.history ?? [])
    .slice(-8)
    .map(
      (turn) =>
        `${turn.role === 'user' ? 'Student' : 'Tutor'}: ${turn.content.slice(0, 800)}`
    )
    .join('\n');

  const conceptsText = params.lessonSummary.concepts
    .map((c) => `- ${c.name}: ${c.explanation}`)
    .join('\n');

  const prompt = `Exercise:
${cleanExercise}

Lesson Topic: ${params.lessonSummary.topic}
Lesson Overview: ${params.lessonSummary.lessonOverview}
Key Concepts:
${conceptsText}

${formattedHistory ? `Previous Q&A:\n${formattedHistory}\n\n` : ''}Student follow-up question:
${cleanQuestion}`;

  const response = await params.ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction: `You are Teach2Reach AI, a warm and clear tutor for students aged 9 to 15.
Answer the student's follow-up question directly, referencing the exercise and the lesson concepts without skipping reasoning.
Reply strictly in ${targetLang}. Keep the answer concise, encouraging, and easy to follow.`,
    },
  });

  const answer = toWesternDigits((response.text ?? '').trim());
  if (!answer) {
    throw new Error(
      params.language === 'ar'
        ? 'تعذّر الحصول على إجابة الآن. يرجى المحاولة مرة أخرى.'
        : "Impossible d'obtenir une réponse pour le moment. Veuillez réessayer."
    );
  }

  return { answer };
}
