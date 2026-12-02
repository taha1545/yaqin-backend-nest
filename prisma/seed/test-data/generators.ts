import { fakerAR as faker } from '@faker-js/faker';

export function generateUnit() {
    return {
        title: `وحدة ${faker.lorem.words(3)}`,
        description: faker.lorem.paragraph(),
    };
}

export function generateLesson() {
    const title = faker.lorem.words(4);

    return {
        title: title.charAt(0).toUpperCase() + title.slice(1),
        description: faker.lorem.sentence(),
        content: [
            `# ${title}`,
            '',
            '## مقدمة',
            faker.lorem.paragraph(),
            '',
            '## شرح الدرس',
            faker.lorem.paragraphs(3),
            '',
            '## أهداف التعلم',
            `- ${faker.lorem.sentence()}`,
            `- ${faker.lorem.sentence()}`,
            `- ${faker.lorem.sentence()}`,
            '',
            '## ملخص',
            faker.lorem.paragraph(),
        ].join('\n'),
        difficulty: faker.helpers.arrayElement([
            'EASY',
            'MEDIUM',
            'HARD',
        ] as const),
        xp: faker.number.int({ min: 80, max: 200 }),
        minPresent: faker.number.int({ min: 75, max: 90 }),
    };
}

export function generateQuestion(order: number) {
    const sentence = faker.lorem.sentence();

    const words = sentence
        .replace(/[.,!?؟،؛:]/g, '')
        .split(/\s+/)
        .filter(word => word.length > 2);

    const correctAnswer = faker.helpers.arrayElement(words);
    const options = new Set<string>([correctAnswer]);

    while (options.size < 4) {
        options.add(faker.lorem.word());
    }

    return {
        order,
        question: `أي كلمة وردت في الجملة التالية؟ "${sentence}"`,
        explanation: `الكلمة الصحيحة هي "${correctAnswer}" لأنها وردت في الجملة.`,
        correctAnswer,
        options: faker.helpers.shuffle(Array.from(options)),
    };
}

export function generateQuestions(count = 5) {
    return Array.from(
        { length: count },
        (_, index) => generateQuestion(index + 1),
    );
}