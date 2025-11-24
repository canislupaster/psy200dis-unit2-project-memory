import { readFile, writeFile } from "node:fs/promises";
import Papa from "papaparse";

console.log("reading data");
const data = Papa.parse(await readFile("./data.csv", "utf-8"), { header: true }).data as {
	text: string | undefined;
}[];

const validWordFilter = /^[a-z]+$/;
const wordSeparator = /\s+/g;

console.log("accumulating");
const weights = new Map<string, Map<string, number>>();
const occur = new Map<string, number>();
let i = 0;
for (const { text } of data) {
	if ((i++)%1e4 == 0) console.log(`${i}/${data.length}`);
	if (text == undefined) continue;

	const words = text.split(wordSeparator).map(v => v.toLowerCase());
	for (const w of words) {
		if (validWordFilter.test(w)) {
			occur.set(w, (occur.get(w) ?? 0)+1);
		}
	}
	for (let i = 0; i < words.length-1; i++) {
		const w1 = words[i], w2 = words[i+1];
		if (validWordFilter.test(w1) && validWordFilter.test(w2)) {
			let w1Map = weights.get(w1);
			if (w1Map == null) {
				w1Map = new Map<string, number>();
				weights.set(w1, w1Map);
			}
			w1Map.set(w2, (w1Map.get(w2) ?? 0)+1);
		}
	}
}

console.log("normalizing probs");
// limit to most popular words
const corpusSize = 1e4;
const corpus = new Set(
	[...occur.entries()].sort(([, a], [, b]) => b-a).slice(0, corpusSize).map(([a]) => a),
);
const corpArr = [...corpus];
const corpIdx = new Map(corpArr.map((v, i) => [v, i] as const));

const prec = 1e4;
const transitions = corpArr.map(v => {
	const ws = [...weights.get(v) ?? []].filter(([a]) => corpus.has(a)).map((
		[v, p],
	) => [corpIdx.get(v)!, p]);

	const tot = ws.reduce((a, b) => a+b[1], 0);
	for (const x of ws) {
		x[1] = Math.round(prec*x[1]/tot)/prec;
	}

	return [v, ws.filter(x => x[1] > 0)] as const;
});

console.log("writing out");
const corpOccur = corpArr.map(v => [v, occur.get(v)!] satisfies [string, number]);
await writeFile("./words.json", JSON.stringify(corpOccur));
// word index,prob;...\n
await writeFile(
	"./transitions.txt",
	transitions.map(([, b]) => b.map(v => v.join(",")).join(";")).join("\n"),
);
