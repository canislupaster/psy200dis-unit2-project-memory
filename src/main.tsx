import {
	IconArrowDown,
	IconArrowRight,
	IconCheck,
	IconLoader,
	IconRefresh,
	IconX,
} from "@tabler/icons-preact";
import { ComponentChildren, render } from "preact";
import { LocationProvider, Route, Router } from "preact-iso";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { twJoin, twMerge } from "tailwind-merge";
import { fill, majorChars } from "../shared/util";
// there is absolutely no reason!
// i mean at least i wont make 420 or 666
import areaCodes from "./areaCodes.json";
import MajorWorker from "./computeMajor?worker";

function RndNum({ className }: { className?: string }) {
	const num = useMemo(() => fill(100, () => Math.floor(10*Math.random()).toString()).join(""), []);
	return <h1
		className={twMerge(
			"text-9xl absolute -rotate-15 right-0 bottom-10 opacity-20 -z-10 whitespace-nowrap",
			className,
		)}>
		{num}
	</h1>;
}

const chipColors = {
	red: "text-red-600",
	green: "text-green-600",
	blue: "text-cyan-600",
	yellow: "text-yellow-600",
	purple: "text-purple-600",
	teal: "text-teal-600",
};

const chipColorKeys = Object.keys(chipColors) as (keyof typeof chipColors)[];

const colorNum = (x: number | null) =>
	x == -1 || x == null ? "text-gray-800" : chipColors[chipColorKeys[x%chipColorKeys.length]];

const worker = new MajorWorker();
function MajorResult({ str }: { str: string }) {
	const [active, setActive] = useState<{ num: number; char: string } | null>();
	return <div className="flex flex-col gap-2 items-center">
		<div className="font-semibold text-2xl">
			{[...str].map((c, i) => {
				const num = majorChars.findIndex(x => x.includes(c));
				return <span key={i} onMouseEnter={() => num != -1 && setActive({ num, char: c })}
					onMouseLeave={() => setActive(null)} className={colorNum(num)}>
					{c}
				</span>;
			})}
		</div>
		<div className="flex flex-row gap-2 items-center text-xl">
			{active == null ? <span>Hover over a letter to see which number it represents.</span> : <>
				<span className={colorNum(active.num)}>{active.char}</span> <IconArrowRight />{" "}
				<span>{active.num}</span>
			</>}
		</div>
	</div>;
}

function PhoneDemo() {
	const [stage, setStage] = useState<
		{ type: "idle" } | { type: "active" | "recall" | "failed" | "success"; num: string }
	>({ type: "idle" });

	const [recall, setRecall] = useState("");
	const progRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (stage.type == "active") {
			const time = 5000;
			const anim = progRef.current?.animate([{ width: "100%" }, { width: "0%" }], {
				duration: time,
				fill: "both",
			});
			const tm = setTimeout(() => {
				setRecall("");
				setStage({ type: "recall", num: stage.num });
			}, time);
			return () => {
				clearTimeout(tm);
				anim?.cancel();
			};
		}
	}, [stage]);

	const start = () => {
		const triple = () => areaCodes[Math.floor(Math.random()*areaCodes.length)];
		setStage({
			type: "active",
			num: `${triple()}-${triple()}-${Math.floor(Math.random()*1e4).toString().padStart(4, "0")}`,
		});
	};
	return <div className="flex flex-col w-full items-center">
		{stage.type == "idle"
			? <button onClick={start}>Go!</button>
			: stage.type == "active"
			? <div className="flex flex-col items-center">
				<h1>{stage.num}</h1>
				<div className="w-full h-1 bg-cyan-500" ref={progRef} />
			</div>
			: stage.type == "recall"
			? <form onSubmit={ev => {
				ev.preventDefault();
				if (ev.currentTarget.reportValidity()) {
					const recallArr = recall.replaceAll(/[^0-9]/g, "").slice(0, 10).padEnd(10, "0");
					const fixedRecall = `${recallArr.slice(0, 3)}-${recallArr.slice(3, 6)}-${
						recallArr.slice(6)
					}`;
					setRecall(fixedRecall);
					const bad = fixedRecall != stage.num;
					setStage({ type: bad ? "failed" : "success", num: stage.num });
				}
			}} className="flex flex-row gap-2 items-stretch">
				<input type="tel" value={recall} onInput={ev => setRecall(ev.currentTarget.value)}
					required />
				<button>Check</button>
			</form>
			: stage.type == "failed"
			? <div class="notice bg-red-200! my-0!">
				<h3 className="flex flex-row mt-0! mb-2 items-center gap-2 pr-4!">
					<IconX size={40} />That's incorrect!
				</h3>
				<p className="mb-0!">
					You answered <b>{recall}</b>.
				</p>
				<p className="mt-2!">
					It was actually <b>{stage.num}</b>.
				</p>
				<button className="mt-4! px-4! mb-0!" onClick={start}>Retry.</button>
			</div>
			: stage.type == "success" && <div class="notice bg-green-200! my-0!">
				<h3 className="flex flex-row my-0! items-center gap-2 pr-4!">
					<IconCheck size={40} /> That's correct!
				</h3>
				<button className="mt-4! px-4! mb-0!" onClick={start}>Go again!</button>
			</div>}
	</div>;
}

function MajorDemo() {
	const [v, setV] = useState("");
	const [actualV, setActualV] = useState("");
	const [res, setRes] = useState<string | null>(null);

	useEffect(() => {
		setRes(null);
		if (actualV.length == 0) return;
		worker.postMessage(BigInt(actualV));
		const cb = (msg: MessageEvent<string>) => setRes(msg.data);
		worker.addEventListener("message", cb);
		return () => worker.removeEventListener("message", cb);
	}, [actualV]);

	return <div className="w-full flex flex-col items-center gap-4">
		<form onSubmit={ev => {
			ev.preventDefault();
			if (ev.currentTarget.reportValidity()) {
				setActualV(v);
			}
		}} className="flex flex-row gap-2 items-stretch">
			<input value={v} onInput={ev => setV(ev.currentTarget.value)} type="number" step={1}
				pattern="^[0-9]+$" required />
			<button type="button" onClick={() => {
				setV(
					fill(5+Math.floor(8*Math.random()), () => Math.floor(Math.random()*10).toString()).join(
						"",
					),
				);
			}}>
				<IconRefresh />
			</button>
			<button>
				<IconArrowRight />
			</button>
		</form>
		{actualV.length > 0 && res == null
			? <IconLoader className="animate-spin" />
			: res != null
			? <MajorResult str={res} />
			: <p className="my-0!">Enter a number above to see it encoded in the Major system!</p>}
	</div>;
}

function Home() {
	const notes: ComponentChildren[] = [];
	const footNote = (note: ComponentChildren) => {
		notes.push(note);
		const num = notes.length;
		return <a target="_self" href={`#${num}`} id={`from-${num}`} className="align-super text-sm">
			[{num}]
		</a>;
	};

	return <>
		<header className="bg-cyan-50! self-stretch items-center flex flex-col relative overflow-hidden">
			<a className="absolute top-0 right-0 w-30! h-30! m-0! p-0! cursor-pointer"
				href="https://github.com/canislupaster/psy200dis-unit2-project-memory">
				<img src="/github-mark.svg" className="h-full w-full" />
			</a>
			<div className="flex flex-col max-w-4xl container px-5 animate-fade-in items-start">
				<h1 className="text-5xl font-black mx-0!">Remembering digits</h1>
				<p className="mx-0! my-0!">
					by <a href="https://thomasqm.com">Thomas Marlowe</a> (PSY200 Unit 2 Project)
				</p>
				<RndNum />
				<RndNum className="left-0 top-0 rotate-10 opacity-5" />
			</div>
		</header>
		<p>Maybe you've had an experience similar to this...</p>
		<img src="/1.svg" />
		<p>In fact, go ahead and try to memorize a phone number right now:</p>
		<PhoneDemo />
		<p>
			But just imagine memorizing <i>pages</i> of digits at the{" "}
			<a href="https://www.usamemorychampionship.com">USA Memory Championship</a>!
		</p>
		<img src="/2.svg" />
		<p>
			2006 USA Memory Champion and journalist Joshua Foer downplays his achievement in his
			bestseller <i>Moonwalking with Einstein: The Art and Science of Remembering Everything</i>.
		</p>
		<blockquote className="my-0! text-inherit!">
			Employing the same Major System as the rest of the mental athletes, I used my five minutes of
			memorization time to go for what I figured was a very safe ninety-four digits — mediocre even
			by American standards.
		</blockquote>
		<p className="italic font-bold text-center">So... how is that possible?</p>

		<h1>Chunking</h1>
		<p>
			<b>Chunking</b> groups units of information into larger <i>chunks</i>{" "}
			which are easier to remember. It's a psychological concept that's been around since 1956, when
			Miller{footNote(
				<>
					Miller, G. A. (1956). The magical number seven plus or minus two: some limits on our
					capacity for processing information. <i>Psychological review, 63(2), 81–97.</i>{" "}
					<a href="https://doi.org/10.1037/h0043158">https://doi.org/10.1037/h0043158</a>
				</>,
			)}{" "}
			reflected on the phenomenon of only being able to hold 7 items in working memory, despite
			those items potentially holding different amounts of information from an absolute point of
			view.{footNote("The red and blue chunk examples are straight from Ericcson's paper.")}
		</p>
		<img src="/3.svg" />
		<p>
			In a landmark case study, Ericcson et al{footNote(
				<>
					Ericcson, K. A., Chase, W. G., & Faloon, S. (1980). Acquisition of a memory skill.
					<i>Science (New York, N.Y.), 208(4448), 1181–1182.</i>{" "}
					<a href="https://doi.org/10.1126/science.7375930">
						https://doi.org/10.1126/science.7375930
					</a>
				</>,
			)}{" "}
			found that a college student with previously-average short term memory could, with extensive
			practice, memorize up to <b>79</b> digits using a mnemonic technique based on chunking.
		</p>
		<img src="/4.svg" />

		<hr />

		<h1>The Major system</h1>
		<p>
			But that isn't all that memory experts use. They also have instilled a set of standard
			mnemonic associations known as the{" "}
			<a href="https://en.wikipedia.org/wiki/Mnemonic_major_system">Major system</a>. It's detailed
			in Martin Gardner's recreational mathematics epic{" "}
			<i>Hexaflexagons, Probability Paradoxes, and the Tower of Hanoi</i>,
			{footNote(
				<>
					Chapter 11. He calls it Hrigone's “number alphabet,” while Major system appears to be more
					standard.
				</>,
			)} where Gardner credits its invention to Pierre Hrigone in 1634.
		</p>
		<p className="mt-0!">
			By chunking digits, associating each digit with a consonant, and then finding words to match
			with the consonants modulo vowels and whitespace, it's possible to convert numbers into much
			more memorable phrases.
		</p>
		<p className="mt-0!">
			This approach combines chunking and mnemonics to describe groups of digits in a single word:
		</p>
		<img src="/5.svg" />

		<section>
			<p className="mt-0!">
				Here's a diagram of the consonants the Major system assigns to each digit:{footNote(
					"Yeah, this actually isn't the whole thing. See Gardner's book or Wikipedia — there are additional associations depending on e.g. hard or soft C.",
				)}
			</p>
			<div className="flex flex-row w-full justify-center gap-2">
				{majorChars.map((v, i) =>
					<div key={i} className="flex flex-col gap-2 items-center text-4xl">
						<span
							className={twJoin(colorNum(i), "p-2 rounded-md bg-gray-100 text-3xl font-semibold")}>
							{[...v].join(", ").toUpperCase()}
						</span>
						<IconArrowDown size={50} />
						<span className={twJoin("p-2 font-bold rounded-md bg-gray-100")}>{i}</span>
					</div>
				)}
			</div>
		</section>

		<p className="-mt-5!">
			In action, it works wonderfully, producing bizzare images that are etched in your memory with
			zero extra effort.{footNote("This example is from Gardner, pg. 119.")}
		</p>
		<img src="/6.svg" />

		<p>
			Try the Major system yourself here. A Markov chain calibrated on a{" "}
			<a href="https://huggingface.co/datasets/rahular/simple-wikipedia">
				Simple Wikipedia text dump
			</a>{" "}
			is used to find more normal-sounding phrases.{footNote(
				<>
					Despite some tuning, it's far from optimal. It also results in less memorable phrases (by
					definition, Markov chains are{" "}
					<i>predictable</i>), but it's nice to see how numbers can be compressed into sometimes
					unassuming text.
				</>,
			)}
		</p>

		<MajorDemo />
		<footer className="mt-10!">
			<div className="flex flex-col gap-2 w-full items-start text-left">
				{notes.map((v, i) =>
					<p id={`${i+1}`} key={i} className="my-0!">
						<a target="_self" href={`#from-${i+1}`}>[{i+1}]</a> {v}
					</p>
				)}
			</div>

			Made by <a href="https://thomasqm.com">Thomas Marlowe</a>. View on{" "}
			<a href="https://github.com/canislupaster/psy200dis-unit2-project-memory">Github</a>.
		</footer>
	</>;
}

function App() {
	return <Router>
		<Route path="/" component={Home} />
		<Route default component={() => <h1>Page not found</h1>} />
	</Router>;
}

document.addEventListener("DOMContentLoaded", () => {
	render(
		<LocationProvider>
			<App />
		</LocationProvider>,
		document.body,
	);
});
