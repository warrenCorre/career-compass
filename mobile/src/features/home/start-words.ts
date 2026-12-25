/** What to say about an assessment that isn't started, isn't finished or isn't sent. */
export function startWords({ answered, total }: { answered: number; total?: number }, name?: string) {
  if (!answered) {
    return {
      before: name ? `Hi, ${name}` : 'Hi',
      // Kept together, so that "you?" is never alone on a line.
      big: 'Which course fits\u00a0you?',
      title: 'About 50 questions, 8 minutes',
      text: 'Stop any time. Your answers are kept.',
    };
  }
  if (answered === total) {
    return {
      before: name ? `${name}, you answered every question` : 'You answered every question',
      big: "Your answers aren't sent yet",
      title: 'They are safe on this phone',
      text: 'Send them to see the courses that fit you.',
      button: 'Send my answers',
    };
  }
  return {
    before: name ? `${name}, you answered` : 'You answered',
    // There are 44 to 52, and nobody knows how many until part one is done.
    big: total ? `${answered} of ${total}` : answered < 44 ? `${answered} of about 50` : `${answered} questions`,
    title: 'Your answers are kept',
    text: 'Go on from where you stopped.',
  };
}
