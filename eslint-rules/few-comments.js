const DIRECTIVE = /^\s*(eslint|@ts-|\/\s*<reference|v8 |Stryker )/;

export default {
  meta: {
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: { max: { type: 'integer', minimum: 0 } },
        additionalProperties: false,
      },
    ],
    messages: {
      tooMany: 'This file has more than {{max}} comments. Prefer clear names and small functions.',
    },
  },
  create(context) {
    const { max = 0 } = context.options[0] ?? {};
    return {
      Program() {
        context.sourceCode
          .getAllComments()
          .filter(({ value }) => !DIRECTIVE.test(value))
          .slice(max)
          .forEach(({ loc }) => context.report({ loc, messageId: 'tooMany', data: { max } }));
      },
    };
  },
};
