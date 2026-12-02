//
export const TEST_ASSETS = {
    parentPfp: 'lessons/a0376042-f91f-48a9-90b3-dde11d1aae23.jpg',
    studentPfp: 'lessons/a0376042-f91f-48a9-90b3-dde11d1aae23.jpg',
    lessonResource: 'lessons/a08ff5df-36bd-4b04-ac9e-de561cb0b223.jpg',
} as const;

export const parentData = {
    name: 'Ahmed Mansouri',
    email: 'ahmed.mansouri@gmail.com',
    password: 'taha2005',
};

export const studentsData = [
    {
        code: 'STU-FATEH',
        name: 'فاتح منصوري',
        gradeCode: '4AP',
        wilaya: 'سيدي بلعباس',
        schoolName: 'مدرسة الأمير عبد القادر',
        dateOfBirth: new Date('2012-05-17'),
    },
    {
        code: 'STU-MOHAMED',
        name: 'محمد منصوري',
        gradeCode: '4AP',
        wilaya: 'وهران',
        schoolName: 'مدرسة ابن خلدون',
        dateOfBirth: new Date('2016-02-01'),
    },
] as const;

export const skillsData = [
    {
        name: 'الفهم القرائي',
        target: '4AP',
        description: 'القدرة على قراءة النصوص وفهم الأفكار الرئيسية والتفاصيل.',
    },
    {
        name: 'التفكير الرياضي',
        target: '4AP',
        description: 'تطوير مهارات الحساب وحل المسائل الرياضية.',
    },
    {
        name: 'الاستكشاف العلمي',
        target: '4AP',
        description: 'فهم الظواهر الطبيعية والمفاهيم العلمية الأساسية.',
    },
] as const;

export const badgesData = [
    {
        name: 'أول خطوة',
        description: 'إكمال أول درس بنجاح.',
        xpReward: 20,
        requiredCompleted: 1,
    },
    {
        name: 'قارئ متميز',
        description: 'إكمال درس اللغة العربية بنجاح.',
        xpReward: 50,
        requiredCompleted: 1,
        requiresArabic: true,
    },
    {
        name: 'عاشق المعرفة',
        description: 'إكمال درسين بنجاح.',
        xpReward: 75,
        requiredCompleted: 2,
    },
    {
        name: 'بطل التعلم',
        description: 'إكمال جميع الدروس بنجاح.',
        xpReward: 150,
        requiredCompleted: 3,
    },
] as const;

export const lessonDefinitions = [
    {
        moduleCode: 'arab',
        skillName: 'الفهم القرائي',
        topic: 'اللغة العربية',
        unitOrder: 1,
        lessonOrder: 1,
    },
    {
        moduleCode: 'math',
        skillName: 'التفكير الرياضي',
        topic: 'الرياضيات',
        unitOrder: 1,
        lessonOrder: 1,
    },
    {
        moduleCode: 'science',
        skillName: 'الاستكشاف العلمي',
        topic: 'علوم الطبيعة والحياة',
        unitOrder: 1,
        lessonOrder: 1,
    },
] as const;

export type LearningStatus = 'COMPLETED' | 'FAILED' | 'IN_PROGRESS' | 'NOT_STARTED';

export const learningScenarios: Record<string, readonly LearningStatus[]> = {
    'STU-FATEH': [
        'NOT_STARTED',
        'NOT_STARTED',
        'FAILED',
    ],
    'STU-MOHAMED': [
        'COMPLETED',
        'NOT_STARTED',
        'NOT_STARTED',
    ],
};