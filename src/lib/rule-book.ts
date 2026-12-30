/** The 2026 rule book (public/Rules-Regulations.pdf), which the dashboard's link still names. The organisers do not want it opened for 2027. */
const LAST_YEAR = /\/Rules-Regulations\.pdf$/i;
/** Where "rule book" leads: the page that says it is coming, until the dashboard is given the link of the new one. */
export const ruleBook = (url: string) => (!url || LAST_YEAR.test(url) ? "/rule-book" : url);
