// Chemistry 3 questions for the defense demo, authored by demo.admin (or demo.tutor) so
// `pnpm seed:defense --remove` finds them by author, and approved for qualification so the demo
// tutor's quiz and certification flows work on a database whose real bank is unreviewed.

/** Prompt prefix used by the first version of this seed; still matched so --remove cleans those up. */
export const DEMO_QUESTION_TAG = "[Defense demo]";

export type DemoQuestion = { prompt: string; correct: string; wrong: [string, string, string] };

export const DEMO_BANK: Record<string, DemoQuestion[]> = {
  "Chemical Equilibrium": [
    {
      prompt: "For N2(g) + 3H2(g) ⇌ 2NH3(g), the forward reaction is exothermic. What happens when the volume is reduced at constant temperature?",
      correct: "The position shifts toward NH3, because the product side has fewer gas molecules.",
      wrong: ["The position shifts toward N2 and H2.", "Nothing changes, because pressure does not affect gas equilibria.", "The equilibrium constant K increases."],
    },
    {
      prompt: "What is the effect of adding a catalyst to a system at equilibrium?",
      correct: "It speeds up the forward and reverse reactions equally, so the equilibrium position is unchanged.",
      wrong: ["It increases the yield of the products.", "It shifts the equilibrium toward the reactants.", "It increases the value of K."],
    },
    {
      prompt: "Which expression is Kc for 2SO2(g) + O2(g) ⇌ 2SO3(g)?",
      correct: "[SO3]^2 / ([SO2]^2 [O2])",
      wrong: ["[SO2]^2 [O2] / [SO3]^2", "[SO3] / ([SO2] [O2])", "[SO3]^2 / ([SO2] [O2])"],
    },
    {
      prompt: "At constant temperature, more reactant is added to a system at equilibrium. What happens?",
      correct: "The system shifts toward the products, and K stays the same.",
      wrong: ["The system shifts toward the reactants, and K decreases.", "K increases and the reactants are used up.", "Nothing happens until a catalyst is added."],
    },
    {
      prompt: "For an exothermic reaction at equilibrium, what happens to K when the temperature is increased?",
      correct: "K decreases, because the equilibrium shifts toward the reactants.",
      wrong: ["K increases, because heat favors the products.", "K stays the same, because temperature does not affect K.", "K doubles for every 10 °C rise."],
    },
  ],
  "Acid-Base Titrations": [
    {
      prompt: "At 25 °C, what is the pH at the equivalence point of a strong acid–strong base titration?",
      correct: "7",
      wrong: ["Below 7", "Above 7", "It depends only on the indicator used."],
    },
    {
      prompt: "25.0 mL of 0.100 M HCl is titrated with 0.100 M NaOH. What volume of NaOH reaches the equivalence point?",
      correct: "25.0 mL",
      wrong: ["12.5 mL", "50.0 mL", "10.0 mL"],
    },
    {
      prompt: "Which indicator is best for titrating acetic acid (a weak acid) with NaOH (a strong base)?",
      correct: "Phenolphthalein, which changes color at about pH 8–10.",
      wrong: ["Methyl orange, which changes color at about pH 3.1–4.4.", "Methyl red, which changes color at about pH 4.4–6.2.", "Bromophenol blue, which changes color at about pH 3.0–4.6."],
    },
    {
      prompt: "A weak acid is titrated with a strong base. What is true at the half-equivalence point?",
      correct: "pH = pKa",
      wrong: ["pH = 7", "pH = 14 − pKa", "The concentration of H+ is zero."],
    },
    {
      prompt: "20.0 mL of NaOH exactly neutralizes 0.00200 mol of HCl. What is the concentration of the NaOH?",
      correct: "0.100 M",
      wrong: ["0.0100 M", "1.00 M", "0.0400 M"],
    },
  ],
  "Buffer Systems": [
    {
      prompt: "Which pair of substances forms a buffer solution?",
      correct: "CH3COOH and CH3COONa",
      wrong: ["HCl and NaCl", "NaOH and NaCl", "HNO3 and KNO3"],
    },
    {
      prompt: "Which is the Henderson–Hasselbalch equation?",
      correct: "pH = pKa + log([A−]/[HA])",
      wrong: ["pH = pKa − log([A−]/[HA])", "pH = pKa × [A−]/[HA]", "pH = log(Ka × [HA])"],
    },
    {
      prompt: "A buffer contains equal concentrations of a weak acid (pKa = 4.76) and its conjugate base. What is its pH?",
      correct: "4.76",
      wrong: ["7.00", "9.24", "2.38"],
    },
    {
      prompt: "A small amount of strong acid is added to an acetic acid/acetate buffer. What happens?",
      correct: "Acetate ions react with the added H+, so the pH falls only slightly.",
      wrong: ["The pH falls sharply, as it would in pure water.", "Acetic acid reacts with the added H+, so the pH rises.", "The buffer stops working and the pH rises."],
    },
    {
      prompt: "When is a buffer's capacity greatest?",
      correct: "When the weak acid and its conjugate base are both concentrated and about equal in amount.",
      wrong: ["When the buffer is diluted with water.", "When only the weak acid is present.", "When the ratio [A−]/[HA] is 10:1 or more."],
    },
  ],
  "Galvanic Cells": [
    {
      prompt: "In a galvanic cell, where does oxidation occur?",
      correct: "At the anode",
      wrong: ["At the cathode", "In the salt bridge", "Equally at both electrodes"],
    },
    {
      prompt: "What is the purpose of the salt bridge in a galvanic cell?",
      correct: "It keeps each half-cell electrically neutral by letting ions move between them.",
      wrong: ["It carries electrons between the electrodes.", "It supplies the reactants for the cell reaction.", "It raises the voltage of the cell."],
    },
    {
      prompt: "For Zn | Zn²⁺ || Cu²⁺ | Cu, E°(Cu²⁺/Cu) = +0.34 V and E°(Zn²⁺/Zn) = −0.76 V. What is E°cell?",
      correct: "+1.10 V",
      wrong: ["−1.10 V", "+0.42 V", "−0.42 V"],
    },
    {
      prompt: "In which direction do electrons flow in the external circuit of a galvanic cell?",
      correct: "From the anode to the cathode",
      wrong: ["From the cathode to the anode", "Through the salt bridge", "They do not flow while the cell is working."],
    },
    {
      prompt: "What does a positive E°cell tell you about the cell reaction?",
      correct: "It is spontaneous as written (ΔG° < 0).",
      wrong: ["It is nonspontaneous as written.", "It is at equilibrium.", "It needs an external power source to run."],
    },
  ],
};

/** Questions the demo tutor wrote for the draft session test (origin TUTOR). */
export const DEMO_TUTOR_QUESTIONS: { topic: string; question: DemoQuestion }[] = [
  {
    topic: "Acid-Base Titrations",
    question: {
      prompt: "Which piece of glassware delivers the titrant during a titration?",
      correct: "A burette",
      wrong: ["A beaker", "A volumetric flask", "A test tube"],
    },
  },
  {
    topic: "Acid-Base Titrations",
    question: {
      prompt: "Why is the burette rinsed with a little titrant before it is filled?",
      correct: "So that water left inside does not dilute the titrant.",
      wrong: ["To warm the burette to room temperature.", "To remove the indicator from the burette.", "To calibrate the burette's scale."],
    },
  },
];

/** Four options with the correct one rotated by index, as the bank import does. */
export function demoOptions(question: DemoQuestion, questionIndex: number) {
  const correctAt = questionIndex % 4;
  const wrong = [...question.wrong];
  return Array.from({ length: 4 }, (_, position) => ({
    text: position === correctAt ? question.correct : wrong.shift()!,
    isCorrect: position === correctAt,
    position: position + 1,
  }));
}
