function title(m, language) {
    if (m?.title?.[language]) return m.title[language];
    if (m?.series === "lighthouse" && m.sequence) {
        return language === "he" ? "מתוך הספר · " + m.sequence : "From the book · " + m.sequence;
    }
    return m?.reference || "";
}

const months = {
    he: ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'],
    en: ['January','February','March','April','May','June','July','August','September','October','November','December']
};

function date(m, language) {
    if (!m?.year) return "";
    const month = months[language]?.[Number(m.month) - 1];
    return month ? month + " " + m.year : m.year;
}

function outer(m, language) {
    return [m?.title?.[language], date(m, language)].filter(Boolean).join(", ");
}

function ownership(m, language) {
    return m?.sold ? (language === "he" ? "אוסף פרטי" : "Private collection") : "";
}

function details(m, language, includeOwnership = true) {
    if (!m) return "";
    const size = m.height && m.width ? m.height + " × " + m.width + (language === "he" ? " ס״מ" : " cm") : "";
    const technique = m.technique?.[language];
    return [technique, date(m, language), size, includeOwnership && ownership(m, language)].filter(Boolean).join(" · ");
}

export const formats = {
    outer, title, details, ownership, date,
    detailed: (m, language) => [title(m, language), details(m, language)].filter(Boolean).join(", ")
};
