function title(m, language) {
    if (m?.title?.[language]) return m.title[language];
    if (m?.series === "lighthouse" && m.sequence) {
        return language === "he" ? "מתוך הספר · " + m.sequence : "From the book · " + m.sequence;
    }
    return m?.reference || "";
}

function outer(m, language) {
    if (!m?.title?.[language]) return "";
    return [title(m, language), m?.year].filter(Boolean).join(", ");
}

function ownership(m, language) {
    return m?.sold ? (language === "he" ? "אוסף פרטי" : "Private collection") : "";
}

function details(m, language, includeOwnership = true) {
    if (!m) return "";
    const size = m.height && m.width ? m.height + " × " + m.width + (language === "he" ? " ס״מ" : " cm") : "";
    const technique = m.technique?.[language];
    return [technique, m.year, size, includeOwnership && ownership(m, language)].filter(Boolean).join(" · ");
}

export const formats = {
    outer, title, details, ownership,
    detailed: (m, language) => [title(m, language), details(m, language)].filter(Boolean).join(", ")
};
