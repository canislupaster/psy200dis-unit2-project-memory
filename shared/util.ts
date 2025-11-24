export function fill<T>(len: number, v: T | ((idx: number) => T)): T[] {
	if (typeof v == "function") {
		return [...new Array(len) as unknown[]].map((_, i): T => (v as ((idx: number) => T))(i));
	}
	return [...new Array(len) as unknown[]].map(() => v);
}

export function stringifyExtra(value: unknown) {
	return JSON.stringify(value, (_, v: unknown) => {
		if (v instanceof Map) return { __dtype: "map", value: [...v.entries()] };
		else if (v instanceof Set) return { __dtype: "set", value: [...v.values()] };
		else if (typeof v == "bigint") return { __dtype: "bigint", value: v.toString() };
		return v;
	});
}

export function parseExtra(str: string | null): unknown {
	return str == null ? null : JSON.parse(str, (_, v) => {
		const v2 = v as { __dtype: "set"; value: [unknown][] } | {
			__dtype: "map";
			value: [unknown, unknown][];
		} | { __dtype: "bigint"; value: string } | { __dtype: undefined };
		if (v2 != null && typeof v2 == "object") {
			if (v2.__dtype == "map") return new Map(v2.value);
			else if (v2.__dtype == "set") return new Set(v2.value);
			else if (v2.__dtype == "bigint") return BigInt(v2.value);
		}
		return v2;
	});
}

// awful time complexity lmfao
export function mapWith<K, V>(map: ReadonlyMap<K, V> | null, k: K, v?: V) {
	const newMap = new Map(map);
	if (v !== undefined) newMap.set(k, v);
	else newMap.delete(k);
	return newMap;
}

export function setWith<K>(set: ReadonlySet<K> | null, k: K, del?: boolean) {
	const newSet = new Set(set);
	if (del == true) newSet.delete(k);
	else newSet.add(k);
	return newSet;
}

// nodejs compatibility
type Timeout = ReturnType<typeof setTimeout>;

export function debounce(ms: number) {
	let ts: Timeout | null = null;
	return {
		call(f: () => void) {
			if (ts != null) clearTimeout(ts);
			ts = setTimeout(() => f(), ms);
		},
		cancel() {
			if (ts != null) {
				clearTimeout(ts);
				ts = null;
			}
		},
		[Symbol.dispose]() {
			this.cancel();
		},
	} as const;
}

export function throttle(ms: number, callOnDispose?: boolean) {
	let ts: Timeout | null = null;
	let cur: (() => void) | null = null;
	return {
		call(f: () => void) {
			cur = f;
			if (ts == null) {
				const p = () => {
					cur!();
					cur = null;
					ts = setTimeout(() => {
						if (cur) p();
						else ts = null;
					}, ms);
				};
				p();
			}
		},
		[Symbol.dispose]() {
			if (ts != null) clearTimeout(ts);
			if (cur != null && callOnDispose == true) cur?.();
		},
	} as const;
}

export function delay(ms: number, abort?: AbortSignal): Promise<boolean> {
	return new Promise<boolean>(res => {
		const tm = setTimeout(() => {
			res(true);
			abort?.removeEventListener("abort", cb);
		}, ms);
		const cb = () => {
			clearTimeout(tm);
			abort?.removeEventListener("abort", cb);
			res(false);
		};
		abort?.addEventListener("abort", cb);
	});
}

export const toSearchString = (x: string) => x.toLowerCase().replace(/[^a-z0-9\n]/g, "");

// absolutely overkill for a fucking select input
// but i did get annoyed once that it wasn't prioritizing exact match
export function searchRank<T>(arr: T[], sel: (x: T) => string, query: string) {
	const searchQuery = toSearchString(query);
	const scoreMatch = (hay: string, needle: string) => {
		// no! i won't be tempted into z algo / kmp
		if (hay.length < needle.length) return 0;
		let idx = -1, count = -1;
		do {
			count++;
			idx = hay.indexOf(needle, idx+1);
		} while (idx != -1);
		return count/(hay.length-needle.length+1);
	};

	const scored = arr.map(v => {
		const str = sel(v);
		const search2 = toSearchString(str);
		return [v, scoreMatch(str, query)+scoreMatch(search2, searchQuery)] as const;
	}).filter(([, s]) => s > 0);

	return scored.sort(([, s1], [, s2]) => s2-s1).map(([x]) => x);
}

export const toBase64 = (file: File) =>
	new Promise<string>((res, rej) => {
		const reader = new FileReader();
		reader.onload = () => {
			const d = reader.result as string;
			res(d.slice(d.indexOf(",")+1));
		};
		reader.onerror = rej;
		reader.readAsDataURL(file);
	});

export const formatFileSize = (size: number) =>
	size >= 1024*1024
		? `${Math.ceil(size/1024/1024)} MB`
		: size >= 1024
		? `${Math.ceil(size/1024)} KB`
		: `${size} B`;

export const majorChars = ["ZS", "TD", "N", "M", "R", "L", "J", "K", "FV", "PB"].map(v =>
	v.toLowerCase()
);
