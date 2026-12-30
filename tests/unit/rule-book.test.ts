import { expect, it } from "vitest";
import { ruleBook } from "@/lib/rule-book";

it("leads to the page that says it is coming until the dashboard has the link of a new rule book", () => {
  expect(ruleBook("https://vitopia.vitap.ac.in/Rules-Regulations.pdf")).toBe("/rule-book"); expect(ruleBook("")).toBe("/rule-book");
  expect(ruleBook("https://vitopia.vitap.ac.in/Rule-Book-2027.pdf")).toBe("https://vitopia.vitap.ac.in/Rule-Book-2027.pdf");
});
