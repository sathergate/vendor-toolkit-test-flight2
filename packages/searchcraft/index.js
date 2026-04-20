function tokenize(text) {
  return String(text).toLowerCase().split(/\W+/).filter(Boolean);
}

export function createSifter({ schema, documents }) {
  return {
    search(query) {
      const terms = tokenize(query);
      return documents
        .map((doc) => {
          let score = 0;
          for (const [field, config] of Object.entries(schema)) {
            const weight = config === true ? 1 : config.weight ?? 1;
            const fieldTerms = tokenize(doc[field] ?? "");
            for (const term of terms) {
              const tf = fieldTerms.filter((t) => t === term).length;
              score += tf * weight;
            }
          }
          return { doc, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
    },
  };
}
