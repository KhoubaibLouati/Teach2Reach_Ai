import type { AppLanguage, CourseModule, SubjectId } from '../types/app';

export const HERO_ILLUSTRATION_URL =
  '/src/assets/images/hero_guided_study_1795896829753.jpg';

export const GLOBAL_BG_PATTERN_URL =
  '/src/assets/images/bg_educational_pattern_1795900068974.jpg';

export interface BadgeDefinition {
  key: string;
  imageUrl?: string;
  title: Record<AppLanguage, string>;
  description: Record<AppLanguage, string>;
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    key: 'first_step',
    imageUrl: '/src/assets/images/badge_first_step_1795896829327.jpg',
    title: {
      fr: 'Premier Pas Guidé',
      ar: 'الخطوة الأولى',
    },
    description: {
      fr: 'Terminer votre premier exercice étape par étape.',
      ar: 'إكمال أول تمرين خطوة بخطوة.',
    },
  },
  {
    key: 'patient_thinker',
    imageUrl: '/src/assets/images/badge_patient_thinker_1795896829969.jpg',
    title: {
      fr: 'Esprit Patient',
      ar: 'المفكر الصبور',
    },
    description: {
      fr: 'Résoudre un devoir complet sans passer le minuteur.',
      ar: 'حل تمرين كامل دون تخطي المؤقت.',
    },
  },
  {
    key: 'stem_explorer',
    imageUrl: '/src/assets/images/badge_stem_explorer_1795896828737.jpg',
    title: {
      fr: 'Explorateur Sciences',
      ar: 'مستكشف العلوم',
    },
    description: {
      fr: 'Réussir un exercice de mathématiques ou de sciences.',
      ar: 'إتمام تمرين في الرياضيات أو العلوم.',
    },
  },
  {
    key: 'bilingual_scholar',
    title: {
      fr: 'Écolier Bilingue',
      ar: 'المتفوق ثنائي اللغة',
    },
    description: {
      fr: 'Compléter au moins un exercice en français et un en arabe.',
      ar: 'إكمال تمرين واحد على الأقل بالفرنسية وآخر بالعربية.',
    },
  },
  {
    key: 'five_mastered',
    title: {
      fr: 'Maître des 5 Défis',
      ar: 'بطل الخمسة تحديات',
    },
    description: {
      fr: 'Terminer 5 exercices guidés avec Teach2Reach AI.',
      ar: 'إتمام 5 تمارين موجهة مع Teach2Reach AI.',
    },
  },
];

export const COURSE_CATALOG: CourseModule[] = [
  {
    id: 'math-linear-equations',
    subject: 'math',
    ageRange: '11–14 ans',
    title: {
      fr: 'Équations du 1er degré',
      ar: 'المعادلات من الدرجة الأولى',
    },
    summary: {
      fr: 'Apprends à isoler l’inconnue x en gardant l’équilibre des deux côtés du signe égal.',
      ar: 'تعلّم كيف تعزل المجهول (س) مع الحفاظ على توازن طرفي المعادلة.',
    },
    keyFormula: {
      fr: 'ax + b = c  ⇒  x = (c - b) / a',
      ar: 'أ س + ب = ج  ⇐  س = (ج - ب) / أ',
    },
    starterPrompt: {
      fr: "Résous l'équation suivante étape par étape : 5x - 8 = 17",
      ar: 'حل المعادلة التالية خطوة بخطوة: 5س - 8 = 17',
    },
  },
  {
    id: 'math-fractions-ratios',
    subject: 'math',
    ageRange: '9–12 ans',
    title: {
      fr: 'Fractions & Proportions',
      ar: 'الكسور والتناسب',
    },
    summary: {
      fr: 'Additionner des fractions avec des dénominateurs différents en trouvant un multiple commun.',
      ar: 'جمع وطرح الكسور ذات المقامات المختلفة عبر توحيد المقامات.',
    },
    keyFormula: {
      fr: 'a/b + c/d = (ad + bc) / bd',
      ar: 'أ/ب + ج/د = (أ×د + ب×ج) / (ب×د)',
    },
    starterPrompt: {
      fr: 'Calcule et simplifie la fraction suivante : 2/3 + 3/4',
      ar: 'احسب وبسّط الكسر التالي: 2/3 + 3/4',
    },
  },
  {
    id: 'science-speed-motion',
    subject: 'science',
    ageRange: '12–15 ans',
    title: {
      fr: 'Vitesse, Distance & Temps',
      ar: 'السرعة والمسافة والزمن',
    },
    summary: {
      fr: 'Maîtrise le triangle vitesse-distance-temps et les conversions d’unités (m/s et km/h).',
      ar: 'أتقن العلاقة بين السرعة والمسافة والزمن وتحويل الوحدات.',
    },
    keyFormula: {
      fr: 'v = d / t   ·   d = v × t',
      ar: 'ع = ف / ن   ·   ف = ع × ن',
    },
    starterPrompt: {
      fr: 'Une voiture roule à 80 km/h pendant 1h30. Quelle distance parcourt-elle ?',
      ar: 'تسير سيارة بسرعة 80 كم/ساعة لمدة ساعة ونصف. ما المسافة التي تقطعها؟',
    },
  },
  {
    id: 'french-conjugation-past',
    subject: 'french',
    ageRange: '9–13 ans',
    title: {
      fr: 'Imparfait vs Passé Composé',
      ar: 'أزمنة الماضي في الفرنسية',
    },
    summary: {
      fr: 'Savoir choisir entre une action habituelle (imparfait) et une action ponctuelle achevée (passé composé).',
      ar: 'التمييز بين الفعل المستمر في الماضي والفعل المكتمل في اللغة الفرنسية.',
    },
    keyFormula: {
      fr: 'Auxiliaire (être/avoir) + Participe passé',
      ar: 'Auxiliaire + Participe passé',
    },
    starterPrompt: {
      fr: 'Complète au passé composé ou à l’imparfait : Hier, quand je (marcher) dans la rue, il (commencer) à pleuvoir.',
      ar: 'صرف الأفعال بين قوسين في الزمن المناسب: Hier, quand je (marcher) dans la rue, il (commencer) à pleuvoir.',
    },
  },
  {
    id: 'arabic-grammar-irab',
    subject: 'arabic',
    ageRange: '10–14 ans',
    title: {
      fr: 'Structure de la phrase verbale (الإعراب)',
      ar: 'الجملة الفعلية والإعراب الأساسي',
    },
    summary: {
      fr: 'Identifier le verbe, le sujet (فاعل) et le complément d’objet (مفعول به) dans une phrase arabe.',
      ar: 'تحديد الفعل والفاعل المرفوع والمفعول به المنصوب في الجملة الفعلية.',
    },
    keyFormula: {
      fr: 'فعل + فاعل (مرفوع) + مفعول به (منصوب)',
      ar: 'فعل + فاعل (مرفوع بالضمة) + مفعول به (منصوب بالفتحة)',
    },
    starterPrompt: {
      fr: 'أعرب الجملة التالية : قرأَ الطالبُ الكتابَ المفيدَ.',
      ar: 'أعرب الجملة التالية إعراباً كاملاً: قرأَ الطالبُ الكتابَ.',
    },
  },
  {
    id: 'math-geometry-triangles',
    subject: 'math',
    ageRange: '10–14 ans',
    title: {
      fr: 'Aires et Angles des Triangles',
      ar: 'مساحة وزوايا المثلث',
    },
    summary: {
      fr: 'Calculer l’aire d’un triangle et retrouver un angle manquant grâce à la somme de 180°.',
      ar: 'حساب مساحة المثلث وإيجاد الزاوية المجهولة باستخدام مجموع زوايا المثلث 180 درجة.',
    },
    keyFormula: {
      fr: 'Aire = (base × hauteur) / 2   ·   ∠A + ∠B + ∠C = 180°',
      ar: 'المساحة = (القاعدة × الارتفاع) / 2   ·   مجموع الزوايا = 180°',
    },
    starterPrompt: {
      fr: 'Un triangle possède deux angles de 48° et 67°. Quelle est la mesure du troisième angle ?',
      ar: 'مثلث قياس زاويتين فيه 48° و 67°. ما قياس الزاوية الثالثة؟',
    },
  },
];

export const SUBJECT_LABELS: Record<SubjectId, Record<AppLanguage, string>> = {
  math: { fr: 'Mathématiques', ar: 'الرياضيات' },
  science: { fr: 'Sciences', ar: 'العلوم' },
  french: { fr: 'Français', ar: 'اللغة الفرنسية' },
  arabic: { fr: 'Arabe', ar: 'اللغة العربية' },
  history: { fr: 'Histoire-Géo', ar: 'التاريخ والجغرافيا' },
  other: { fr: 'Autre matière', ar: 'مادة أخرى' },
};

export const STEP_NAMES: Record<AppLanguage, string[]> = {
  fr: [
    'Règle clé',
    'Indice 1',
    'Indice 2',
    'Question guide',
    'Solution partielle',
    'Solution finale',
  ],
  ar: [
    'القاعدة الأساسية',
    'تلميح 1',
    'تلميح 2',
    'سؤال توجيهي',
    'حل جزئي',
    'الحل النهائي',
  ],
};

export interface SampleExercise {
  subject: SubjectId;
  language: AppLanguage;
  gradeLevel: string;
  promptText: string;
}

export const SAMPLE_EXERCISES: Record<AppLanguage, SampleExercise[]> = {
  fr: [
    {
      subject: 'math',
      language: 'fr',
      gradeLevel: '12 ans',
      promptText:
        "Résoudre l'équation suivante et vérifier le résultat : 3x + 7 = 22",
    },
    {
      subject: 'science',
      language: 'fr',
      gradeLevel: '13 ans',
      promptText:
        'Un cycliste parcourt 18 km en 45 minutes. Quelle est sa vitesse moyenne en km/h ?',
    },
    {
      subject: 'french',
      language: 'fr',
      gradeLevel: '11 ans',
      promptText:
        "Conjugue le verbe « finir » à l'imparfait et au passé composé à la 1ère personne du pluriel (nous).",
    },
  ],
  ar: [
    {
      subject: 'math',
      language: 'ar',
      gradeLevel: '12 سنة',
      promptText: 'حل المعادلة التالية وتحقق من النتيجة: 4س - 5 = 19',
    },
    {
      subject: 'science',
      language: 'ar',
      gradeLevel: '13 سنة',
      promptText:
        'يقطع قطار مسافة 150 كيلومتراً في ساعتين ونصف. ما هي سرعته المتوسطة؟',
    },
    {
      subject: 'arabic',
      language: 'ar',
      gradeLevel: '11 سنة',
      promptText: 'أعرب الجملة التالية إعراباً كاملاً: كتبَ التلميذُ الدرسَ.',
    },
  ],
};

export const UI_COPY = {
  fr: {
    brand: 'Teach2Reach AI',
    parentBrand: 'Teach2Reach Family',
    navDashboard: 'Tableau de bord',
    navCourses: 'Cours',
    navLessonAI: 'Cours IA',
    navUpload: 'Nouvel exercice',
    navParent: 'Portail parent',
    parentNavOverview: 'Vue d’ensemble',
    parentNavChildren: 'Enfants liés',
    parentNavNotifications: 'Notifications',
    navSignOut: 'Déconnexion',
    signInCta: 'Espace Élève · Google',
    signInParentCta: 'Espace Parent · Google',
    studentRoleCardTitle: 'Je suis élève (9–15 ans)',
    studentRoleCardDesc:
      'Accéder aux cours, résoudre mes devoirs étape par étape, gagner des XP et débloquer des badges.',
    parentRoleCardTitle: 'Je suis parent',
    parentRoleCardDesc:
      'Suivre le niveau, les XP, les devoirs terminés, les séries et recevoir les notifications.',
    landingKicker: 'Plateforme bilingue 9–15 ans · Français & Arabe',
    landingTitle: 'Comprendre ses devoirs étape par étape, sans brûler les étapes.',
    landingSubtitle:
      'Teach2Reach AI sépare l’apprentissage actif des élèves et le suivi serein des parents : cours guidés, minuteur 30s, XP et portail parental dédié.',
    landingStepsPreviewTitle: 'Méthode en 6 étapes',
    landingFeature1Title: 'Zéro réponse immédiate',
    landingFeature1Body:
      "L'élève découvre d'abord la règle puis progresse grâce à deux indices et une question guide.",
    landingFeature2Title: 'Bilingue FR & AR',
    landingFeature2Body:
      'Interface et explications adaptées en français et en arabe (RTL).',
    landingFeature3Title: 'Portail parental séparé',
    landingFeature3Body:
      'Un espace parent dédié pour suivre les enfants liés, sans accès aux solutions d’exercices.',
    welcomeBack: 'Bonjour',
    levelLabel: 'Niveau',
    xpLabel: 'XP total',
    streakLabel: 'Série',
    daysUnit: 'jours',
    nextLevelXp: 'XP avant le niveau suivant',
    startExerciseBtn: 'Analyser un devoir',
    coursesTitle: 'Cours & Fiches Méthode',
    coursesSubtitle:
      'Révise la règle essentielle puis entraîne-toi sur un exercice guidé avec Teach2Reach AI.',
    practiceCourseBtn: 'Pratiquer ce cours',
    recentExercisesTitle: 'Mes exercices guidés',
    emptyExercisesTitle: 'Aucun exercice pour le moment',
    emptyExercisesBody:
      'Importez une photo de votre cahier ou collez un énoncé pour démarrer votre premier parcours guidé.',
    statusCompleted: 'Terminé',
    statusInProgress: 'En cours',
    continueBtn: 'Continuer',
    reviewBtn: 'Revoir',
    tryAgainBtn: 'Réessayer',
    tryingAgainBtn: 'Préparation...',
    practiceModeBadge: 'Mode entraînement',
    attemptLabel: 'Tentative',
    deleteBtn: 'Supprimer',
    badgesTitle: 'Badges de réussite',
    badgeUnlocked: 'Débloqué',
    badgeLocked: 'À débloquer',
    uploadPageTitle: 'Importer un exercice',
    uploadPageSubtitle:
      'Écrivez l’énoncé ou ajoutez une photo de votre devoir. Gemini prépare vos 6 étapes sans dévoiler la réponse tout de suite.',
    subjectLabel: 'Matière',
    languageLabel: 'Langue des explications',
    ageLevelLabel: 'Âge / Niveau scolaire',
    promptLabel: 'Énoncé du devoir',
    promptPlaceholder:
      'Ex : Calcule l’aire d’un triangle de base 8 cm et de hauteur 5 cm...',
    photoLabel: 'Photo du devoir (optionnel)',
    photoHelp: 'PNG, JPG ou WebP · max 4 Mo',
    photoRemove: 'Retirer la photo',
    samplesTitle: 'Exemples rapides pour tester',
    analyzeSubmitBtn: 'Générer le parcours guidé',
    analyzingBtn: 'Préparation des 6 étapes...',
    guidedTitle: 'Parcours guidé',
    stepProgressLabel: 'Étape',
    timerLabel: 'Chronomètre',
    recommendedWait: 'Temps de réflexion (30s)',
    timerBonusHint: 'Attendre 30s : +20 XP · Passer : +10 XP',
    practiceScoringHint: 'Mode entraînement : 2e essai +10 XP · 3e+ essai +5 XP',
    readyForNext: 'Minuteur terminé ! +20 XP bonus prêt',
    nextStepBtn: 'Étape suivante',
    skipTimerBtn: 'Passer le minuteur',
    completeBtn: 'Voir la solution finale',
    checkpointTitle: 'Question de réflexion',
    alreadyCompletedNotice:
      'Exercice terminé ! Tu peux revoir chaque étape ou t’entraîner encore.',
    backToDashboard: 'Retour au tableau de bord',
    xpEarnedToast: 'Bravo ! Exercice terminé',
    parentTitle: 'Portail de suivi parental',
    parentSubtitle:
      'Vue dédiée aux parents : suivez uniquement vos enfants liés (aucun accès aux exercices en cours de résolution).',
    parentChildrenTitle: 'Enfants liés à votre compte',
    parentNoChildrenTitle: 'Aucun enfant lié pour le moment',
    parentNoChildrenBody:
      'Entrez l’adresse e-mail Google du compte élève de votre enfant pour suivre son niveau, ses XP, ses devoirs terminés et sa série.',
    parentAddChildPlaceholder: "E-mail Google de l'enfant",
    parentAddChildBtn: 'Lier un enfant',
    parentChildProgressCard: 'Série & Progression',
    parentWeeklyTimeCard: 'Temps hebdomadaire',
    parentCompletedCount: 'Exercices terminés',
    parentLevelLabel: 'Niveau & XP',
    parentXpChartTitle: 'Progression XP (7 derniers jours)',
    parentWeeklyChartTitle: 'Progression hebdomadaire',
    parentRecentActivity: 'Activité récente',
    parentCompletedList: 'Exercices terminés',
    parentNoCompleted: 'Aucun exercice terminé pour le moment.',
    parentLinkTitle: 'Notifications Resend & paramètres',
    parentEmailLabel:
      'E-mail de notification parent (automatique après chaque devoir)',
    saveSettingsBtn: 'Enregistrer',
    sendEmailBtn: 'Envoyer un résumé maintenant',
    sendingEmailBtn: 'Envoi en cours...',
    emailSentSuccess: 'Rapport envoyé avec succès !',
    emailNotConfigured:
      'Clé RESEND_API_KEY non configurée : ajoutez-la dans Settings > Secrets pour activer l’envoi réel.',
    skippedCountLabel: 'minuteurs passés',
    noSkipsBadge: '100% patient',
    darkModeLabel: 'Thème sombre',
    lightModeLabel: 'Thème clair',
    lessonAITitle: 'Exercice → Cours complet IA',
    lessonAISubtitle:
      'Saisis ton exercice ou importe une photo : Teach2Reach AI identifie le thème, construit le cours, détaille chaque étape de raisonnement et vérifie des ressources utiles.',
    lessonAIModeText: 'Saisir un texte',
    lessonAIModeImage: 'Importer une photo',
    lessonAIExtracting: 'Lecture et extraction de l’exercice depuis l’image...',
    lessonAIReviewTitle: 'Vérifier ou corriger le texte extrait',
    lessonAIReviewHelp:
      'Relis attentivement le texte reconnu ci-dessous et corrige les chiffres ou symboles si besoin avant de générer le cours.',
    lessonAIReextractBtn: 'Réanalyser la photo',
    lessonAIGenerateBtn: 'Générer le cours & l’explication',
    lessonAIGenerating: 'Préparation du cours structuré et recherche des ressources...',
    lessonAITopicLabel: 'Thème identifié',
    lessonAIConceptsTitle: 'Notions & concepts clés',
    lessonAICourseTitle: 'Le cours pour comprendre',
    lessonAIPrinciplesLabel: 'Règles et principes essentiels',
    lessonAIFormulaLabel: 'Formule ou règle de référence',
    lessonAIPitfallsLabel: 'Pièges fréquents à éviter',
    lessonAIStepsTitle: 'Application étape par étape sur ton exercice',
    lessonAIConceptApplied: 'Concept appliqué',
    lessonAIResourcesTitle: 'Ressources vérifiées pour approfondir',
    lessonAIDocTitle: 'Document de cours',
    lessonAIYoutubeTitle: 'Vidéo YouTube',
    lessonAIOpenResource: 'Ouvrir la ressource',
    lessonAISearchPhraseLabel: 'Lien non vérifié · Expression de recherche recommandée :',
    lessonAICopyPhrase: 'Copier la phrase',
    lessonAICopiedPhrase: 'Copié !',
    lessonAIFollowUpTitle: 'Poser une question de suivi',
    lessonAIFollowUpPlaceholder:
      'Ex : Pourquoi passe-t-on le +7 de l’autre côté en -7 à l’étape 2 ?',
    lessonAIFollowUpSend: 'Demander',
    lessonAIFollowUpSending: 'Réponse...',
    lessonAIStudentLabel: 'Ta question',
    lessonAITutorLabel: 'Teach2Reach AI',
    lessonAICtaDashboard: 'Cours depuis un exercice',
    savedAiCoursesTitle: 'Mes Cours IA enregistrés',
    savedAiCoursesSubtitle:
      'Chaque cours généré depuis « Cours IA » est sauvegardé ici automatiquement pour le relire à tout moment.',
    savedAiCoursesEmpty:
      'Aucun cours IA enregistré pour cette matière. Génère ton premier cours depuis « Cours IA » !',
    openSavedCourseBtn: 'Ouvrir le cours',
    courseSavedNotice: 'Cours ajouté automatiquement à ta base « Cours » !',
    referenceCoursesTitle: 'Fiches méthode de référence',
    createAiCourseBtn: 'Créer un Cours IA',
    backToCoursesBtn: 'Tous mes cours',
  },
  ar: {
    brand: 'Teach2Reach AI',
    parentBrand: 'Teach2Reach Family',
    navDashboard: 'لوحة الطالب',
    navCourses: 'الدروس',
    navLessonAI: 'درس من تمرين',
    navUpload: 'تمرين جديد',
    navParent: 'بوابة الوالدين',
    parentNavOverview: 'نظرة عامة',
    parentNavChildren: 'الأبناء المرتبطون',
    parentNavNotifications: 'الإشعارات',
    navSignOut: 'تسجيل الخروج',
    signInCta: 'دخول الطالب · Google',
    signInParentCta: 'دخول ولي الأمر · Google',
    studentRoleCardTitle: 'أنا طالب (9–15 سنة)',
    studentRoleCardDesc:
      'الوصول إلى الدروس، حل الواجبات خطوة بخطوة، كسب نقاط XP وجمع شارات الإنجاز.',
    parentRoleCardTitle: 'أنا ولي أمر',
    parentRoleCardDesc:
      'متابعة مستوى الأبناء ونقاط XP والتمارين المكتملة وسلسلة التعلّم وتلقي الإشعارات.',
    landingKicker: 'منصة ثنائية اللغة للأعمار 9–15 سنة · العربية والفرنسية',
    landingTitle: 'افهم واجباتك خطوة بخطوة، دون الحصول على الحل الفوري.',
    landingSubtitle:
      'يفصل Teach2Reach AI بين تجربة التعلّم التفاعلية للطالب وبوابة المتابعة الهادئة لولي الأمر.',
    landingStepsPreviewTitle: 'منهجية من 6 خطوات',
    landingFeature1Title: 'دون إجابة مباشرة',
    landingFeature1Body:
      'يتعرّف الطالب أولاً على القاعدة ثم يتدرّج عبر تلميحين وسؤال توجيهي.',
    landingFeature2Title: 'ثنائي اللغة عربي وفرنسي',
    landingFeature2Body:
      'واجهة وشروحات واضحة بالعربية (من اليمين لليسار) وبالفرنسية.',
    landingFeature3Title: 'بوابة مستقلة للوالدين',
    landingFeature3Body:
      'مساحة خاصة بالأهل لمتابعة الأبناء المرتبطين فقط دون الوصول إلى حل التمارين.',
    welcomeBack: 'مرحباً',
    levelLabel: 'المستوى',
    xpLabel: 'مجموع النقاط',
    streakLabel: 'سلسلة التعلّم',
    daysUnit: 'أيام',
    nextLevelXp: 'نقطة للمستوى التالي',
    startExerciseBtn: 'إضافة تمرين جديد',
    coursesTitle: 'الدروس والملخصات الأساسية',
    coursesSubtitle:
      'راجع القاعدة الأساسية للدرس ثم تدرّب مباشرة مع المعلّم الذكي.',
    practiceCourseBtn: 'تدرّب على هذا الدرس',
    recentExercisesTitle: 'تماريني الموجّهة',
    emptyExercisesTitle: 'لا توجد تمارين بعد',
    emptyExercisesBody:
      'ارفع صورة من دفترك أو اكتب نص التمرين لتبدأ رحلة الحل الموجّهة.',
    statusCompleted: 'مكتمل',
    statusInProgress: 'قيد التقدم',
    continueBtn: 'متابعة',
    reviewBtn: 'مراجعة',
    tryAgainBtn: 'حاول مرة أخرى',
    tryingAgainBtn: 'جاري التحضير...',
    practiceModeBadge: 'وضع التدريب',
    attemptLabel: 'المحاولة',
    deleteBtn: 'حذف',
    badgesTitle: 'شارات الإنجاز',
    badgeUnlocked: 'تم الحصول عليها',
    badgeLocked: 'قيد الفتح',
    uploadPageTitle: 'رفع تمرين منزلي',
    uploadPageSubtitle:
      'اكتب نص السؤال أو أرفق صورة واضحة. سيُعدّ Gemini ست خطوات تدريجية دون كشف الإجابة فوراً.',
    subjectLabel: 'المادة الدراسية',
    languageLabel: 'لغة الشرح',
    ageLevelLabel: 'العمر / الصف الدراسي',
    promptLabel: 'نص التمرين',
    promptPlaceholder: 'مثال: احسب مساحة مثلث طول قاعدته 8 سم وارتفاعه 5 سم...',
    photoLabel: 'صورة التمرين (اختياري)',
    photoHelp: 'PNG أو JPG أو WebP · بحد أقصى 4 ميجابايت',
    photoRemove: 'إزالة الصورة',
    samplesTitle: 'أمثلة سريعة للتجربة',
    analyzeSubmitBtn: 'إنشاء المسار الموجّه',
    analyzingBtn: 'جاري إعداد الخطوات الست...',
    guidedTitle: 'المسار التعلّمي الموجّه',
    stepProgressLabel: 'الخطوة',
    timerLabel: 'المؤقّت',
    recommendedWait: 'مؤقّت التفكير (30 ثانية)',
    timerBonusHint: 'الانتظار 30 ثانية: +20 XP · التخطي: +10 XP',
    practiceScoringHint: 'وضع التدريب: المحاولة الثانية +10 XP · الثالثة+ +5 XP',
    readyForNext: 'انتهى المؤقت! مكافأة +20 XP جاهزة',
    nextStepBtn: 'الخطوة التالية',
    skipTimerBtn: 'تخطي المؤقت',
    completeBtn: 'عرض الحل النهائي',
    checkpointTitle: 'سؤال توجيهي للتفكير',
    alreadyCompletedNotice: 'أحسنت! التمرين مكتمل ويمكنك المراجعة أو إعادة التمرين.',
    backToDashboard: 'العودة إلى لوحة الطالب',
    xpEarnedToast: 'عمل رائع! تم إكمال التمرين',
    parentTitle: 'بوابة متابعة الوالدين',
    parentSubtitle:
      'مساحة مخصصة للأهل لمتابعة الأبناء المرتبطين فقط (دون الوصول إلى حل التمارين).',
    parentChildrenTitle: 'الأبناء المرتبطون بحسابك',
    parentNoChildrenTitle: 'لا يوجد أبناء مرتبطون بعد',
    parentNoChildrenBody:
      'أدخل البريد الإلكتروني لحساب الطالب الخاص بابنك لمتابعة مستواه ونقاط XP والتمارين المكتملة وسلسلة التعلّم.',
    parentAddChildPlaceholder: 'البريد الإلكتروني للطالب',
    parentAddChildBtn: 'ربط حساب طالب',
    parentChildProgressCard: 'السلسلة والتقدم',
    parentWeeklyTimeCard: 'وقت التعلّم الأسبوعي',
    parentCompletedCount: 'التمارين المكتملة',
    parentLevelLabel: 'المستوى والنقاط',
    parentXpChartTitle: 'تقدم نقاط XP (آخر 7 أيام)',
    parentWeeklyChartTitle: 'التقدم الأسبوعي',
    parentRecentActivity: 'النشاط الأخير',
    parentCompletedList: 'التمارين المكتملة',
    parentNoCompleted: 'لم يتم إكمال أي تمرين بعد.',
    parentLinkTitle: 'إشعارات Resend والإعدادات',
    parentEmailLabel: 'بريد ولي الأمر (يصل إشعار تلقائي عند إتمام التمرين)',
    saveSettingsBtn: 'حفظ الإعدادات',
    sendEmailBtn: 'إرسال ملخص الآن',
    sendingEmailBtn: 'جاري الإرسال...',
    emailSentSuccess: 'تم إرسال التقرير بنجاح!',
    emailNotConfigured:
      'مفتاح RESEND_API_KEY غير مضاف في الإعدادات: يمكنك إضافة المفتاح لتفعيل الإرسال الفعلي.',
    skippedCountLabel: 'مؤقتات متخطاة',
    noSkipsBadge: 'صبور 100%',
    darkModeLabel: 'الوضع الداكن',
    lightModeLabel: 'الوضع الفاتح',
    lessonAITitle: 'تحويل التمرين إلى درس متكامل بالذكاء الاصطناعي',
    lessonAISubtitle:
      'اكتب نص التمرين أو ارفع صورة له: يحدّد Teach2Reach AI الموضوع والمفاهيم، ويشرح الدرس كاملاً ثم يطبّقه خطوة بخطوة مع مصادر موثّقة.',
    lessonAIModeText: 'كتابة النص',
    lessonAIModeImage: 'رفع صورة',
    lessonAIExtracting: 'جاري قراءة واستخراج نص التمرين من الصورة...',
    lessonAIReviewTitle: 'مراجعة وتعديل النص المستخرج',
    lessonAIReviewHelp:
      'تأكّد من صحة الأرقام والرموز المستخرجة من الصورة وعدّلها إن لزم الأمر قبل إنشاء الدرس.',
    lessonAIReextractBtn: 'إعادة قراءة الصورة',
    lessonAIGenerateBtn: 'إنشاء الدرس والشرح الكامل',
    lessonAIGenerating: 'جاري إعداد الدرس المفصّل والتحقق من المصادر التعليمية...',
    lessonAITopicLabel: 'الموضوع الرئيسي',
    lessonAIConceptsTitle: 'المفاهيم والقواعد الأساسية',
    lessonAICourseTitle: 'الدرس التأسيسي لفهم التمرين',
    lessonAIPrinciplesLabel: 'المبادئ والقواعد الأساسية',
    lessonAIFormulaLabel: 'القاعدة أو القانون المرجعي',
    lessonAIPitfallsLabel: 'أخطاء شائعة يجب تجنّبها',
    lessonAIStepsTitle: 'تطبيق الدرس خطوة بخطوة على تمرينك',
    lessonAIConceptApplied: 'المفهوم المطبّق',
    lessonAIResourcesTitle: 'مصادر تعليمية موثّقة للمراجعة',
    lessonAIDocTitle: 'مرجع مكتوب / درس',
    lessonAIYoutubeTitle: 'فيديو تعليمي على يوتيوب',
    lessonAIOpenResource: 'فتح المصدر',
    lessonAISearchPhraseLabel: 'تعذّر التحقق من رابط مباشر · عبارة بحث دقيقة مقترحة:',
    lessonAICopyPhrase: 'نسخ العبارة',
    lessonAICopiedPhrase: 'تم النسخ!',
    lessonAIFollowUpTitle: 'اسأل سؤالاً إضافياً حول الدرس أو التمرين',
    lessonAIFollowUpPlaceholder:
      'مثال: لماذا تغيّرت إشارة +7 إلى -7 عند نقلها للطرف الآخر في الخطوة 2؟',
    lessonAIFollowUpSend: 'إرسال السؤال',
    lessonAIFollowUpSending: 'جاري الإجابة...',
    lessonAIStudentLabel: 'سؤالك',
    lessonAITutorLabel: 'Teach2Reach AI',
    lessonAICtaDashboard: 'درس من تمرين',
    savedAiCoursesTitle: 'دروسي المحفوظة بالذكاء الاصطناعي',
    savedAiCoursesSubtitle:
      'كل درس تنشئه من قسم «درس من تمرين» يُحفظ تلقائياً في قاعدة بيانات الدروس للرجوع إليه متى شئت.',
    savedAiCoursesEmpty:
      'لا توجد دروس محفوظة في هذه المادة بعد. أنشئ أول درس لك من «درس من تمرين»!',
    openSavedCourseBtn: 'فتح الدرس',
    courseSavedNotice: 'تم حفظ الدرس تلقائياً في قاعدة بيانات الدروس!',
    referenceCoursesTitle: 'الدروس والملخصات المرجعية',
    createAiCourseBtn: 'إنشاء درس بالذكاء الاصطناعي',
    backToCoursesBtn: 'جميع الدروس',
  },
} as const;
