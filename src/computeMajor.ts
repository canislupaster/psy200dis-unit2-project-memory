import { fill, majorChars } from "../shared/util";
import transitions from "./transitions.txt?raw";
import corpus from "./words.json";
const corpusTyped = corpus as [string, number][];

const probs = transitions.split("\n").map(v => v.split(";").map(u => u.split(",").map(Number)));
const totOccur = corpusTyped.map(v => v[1]).reduce((a, b) => a+b, 0);

const allChars = new Set([...majorChars.join("")]);

export function compute(number: bigint) {
	const digits = [...number.toString()].map(Number);
	type DPState = { word: string; prev: DPState | null; score: number };
	const badState: DPState = { word: "", prev: null, score: -Infinity };
	const startState: DPState = { word: "", prev: null, score: 0 };
	const restartCost = -5;
	const wordCost = -1;
	const dp = fill(digits.length+1, () => corpus.map(() => badState));

	for (let i = 0; i < digits.length; i++) {
		let best: DPState = i == 0 ? startState : badState;
		for (let j = 0; j < corpus.length; j++) {
			if (dp[i][j].score != -Infinity) {
				for (const [to, prob] of probs[j]) {
					let l = i, bad = false;
					for (const c of corpusTyped[to][0]) {
						if (l < digits.length && majorChars[digits[l]].includes(c)) l++;
						else if (allChars.has(c)) {
							bad = true;
							break;
						}
					}

					if (bad) continue;

					const nScore = 2*Math.log(prob)+dp[i][j].score+wordCost;
					if (nScore > dp[l][to].score) {
						dp[l][to] = { word: corpusTyped[to][0], prev: dp[i][j], score: nScore };
					}
				}

				if (dp[i][j].score > best.score) best = dp[i][j];
			}
		}

		if (best.score != -Infinity) {
			for (let j = 0; j < corpus.length; j++) {
				let l = i, bad = false;
				for (const c of corpusTyped[j][0]) {
					if (l < digits.length && majorChars[digits[l]].includes(c)) l++;
					else if (allChars.has(c)) {
						bad = true;
						break;
					}
				}
				if (!bad) {
					const nScore = 2*Math.log(corpusTyped[j][1]/totOccur)+restartCost+best.score+wordCost;
					if (nScore > dp[l][j].score) {
						dp[l][j] = { word: corpusTyped[j][0], prev: best, score: nScore };
					}
				}
			}
		}
	}

	let best: DPState = badState;
	for (let i = 0; i < corpus.length; i++) {
		if (dp[digits.length][i].score > best.score) best = dp[digits.length][i];
	}

	if (best.score == -Infinity) return null;

	const out: string[] = [];
	let it: DPState | null = best;
	while (it != null && it.word != "") {
		out.push(it.word);
		it = it.prev;
	}

	return out.reverse().join(" ");
}

onmessage = ev => {
	postMessage(compute(ev.data as bigint));
};
