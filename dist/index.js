import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { detach } from "dsh-detach";
import { Buffer } from "node:buffer";
import { mkdir, open, readFile, readdir, realpath, rename, rm, stat, utimes, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { Scanner } from "@tailwindcss/oxide";
import postcss from "postcss";
import { compile } from "tailwindcss";
//#region src/constants.ts
const PLUGIN_ID = "dsh-taiwind";
const STYLESHEET_PATH = "plugins/taiwind.css";
const BOOT_STYLE_ID = "dsh-taiwind-boot-style";
const BOOT_ROOT_ID = "dsh-taiwind-boot";
/**
* 引导层的字标与提示。刻意是写死的英文常量，不做 i18n 查表：
* 官方 Web boot 覆盖层同样是写死的字面量，一比一复刻才有意义。
*/
const BOOT_WORDMARK = "HARNESS";
const BOOT_HINT = "Loading appearance…";
/** 编译产物在 `~/.dsh` 下的位置：`<home>/taiwind/styles.css`。 */
const CACHE_DIRECTORY = "taiwind";
const CACHE_STYLESHEET_FILE = "styles.css";
/**
* 按输入摘要寻址的历史产物目录。同一份代码会有多种插件图形态（懒加载插件晚到），
* 只留一份 `styles.css` 时下次启动的首编永远对不上，所以每种形态各存一份。
*/
const CACHE_VARIANTS_DIRECTORY = "variants";
/**
* 逐文件扫描缓存：每个客户端产物的 stat、内容摘要与候选类名。冷启动时先按 stat
* 校验这份清单，全部对上就不必再读、再哈希、再扫一遍产物目录。
*/
const CACHE_FILES_FILE = "files.json";
/**
* 首屏覆盖层的最长等待。覆盖层只用 CSS 动画淡出，不需要脚本：
* 编译还没就绪时，界面在被遮住的状态下先画出来，到点自动揭晓。
*/
const BOOT_REVEAL_DELAY_MS = 4e3;
//#endregion
//#region src/cache.ts
const headerPattern = /^\/\* dsh-taiwind stylesheet digest: ([0-9a-f]{64}) \*\/\n(?:\/\* dsh-taiwind stylesheet entries: (\{[^\n]*\}) \*\/\n)?/;
/** 只读产物头部即可做超集匹配；正文留到真正选中后再读。 */
const headerBytes = 16 * 1024;
const filesVersion = 1;
/** 文件清单的内容/stat 没变就不重写这份可能很大的 JSON。 */
let filesSignature = "";
function signatureOf(files) {
	return files.map((file) => [
		file.path,
		file.size,
		file.mtimeMs,
		file.ctimeMs,
		file.contentHash
	].join("\0")).sort().join("\n");
}
function isBundleFile(value) {
	if (value === null || typeof value !== "object") return false;
	const file = value;
	return typeof file.path === "string" && typeof file.size === "number" && Number.isFinite(file.size) && typeof file.mtimeMs === "number" && Number.isFinite(file.mtimeMs) && typeof file.ctimeMs === "number" && Number.isFinite(file.ctimeMs) && typeof file.contentHash === "string" && /^[0-9a-f]{64}$/.test(file.contentHash) && Array.isArray(file.candidates) && file.candidates.every((item) => typeof item === "string");
}
/**
* 编译产物落盘目录，默认 `~/.dsh/taiwind`。`$DSH_HOME` 的优先级与官方
* `dsh-home-paths` 一致（显式配置 > `$DSH_HOME` > `~/.dsh`）。
*/
function stylesCacheDirectory() {
	const home = process.env.DSH_HOME?.trim();
	return join(home ? resolve(home) : join(homedir(), ".dsh"), CACHE_DIRECTORY);
}
/** 编译产物文件：`~/.dsh/taiwind/styles.css`，可直接用编辑器打开检查。 */
function stylesCachePath() {
	return join(stylesCacheDirectory(), CACHE_STYLESHEET_FILE);
}
/** 按输入摘要寻址的历史产物目录：同一份代码的多种插件图形态各存一份。 */
function stylesVariantsDirectory() {
	return join(stylesCacheDirectory(), CACHE_VARIANTS_DIRECTORY);
}
/** 逐文件扫描缓存：`~/.dsh/taiwind/files.json`，供下次启动免读盘。 */
function bundleFilesPath() {
	return join(stylesCacheDirectory(), CACHE_FILES_FILE);
}
function serialize(entry) {
	return `/* dsh-taiwind stylesheet digest: ${entry.digest} */\n/* dsh-taiwind stylesheet entries: ${JSON.stringify(entry.entries)} */\n${entry.css}`;
}
async function readEntry(path) {
	try {
		const content = await readFile(path, "utf8");
		const match = headerPattern.exec(content);
		const css = match ? content.slice(match[0].length) : "";
		if (!match || !css) return void 0;
		return {
			digest: match[1],
			css,
			entries: match[2] ? JSON.parse(match[2]) : {}
		};
	} catch {
		return;
	}
}
/**
* 读取上次编译的产物，用于首屏直接内联：有缓存就不必等本次编译。
* 摘要写在首行注释里，样式与摘要同进同出，不存在「样式换了、摘要还是旧的」这种半写状态。
*/
async function readStylesCache() {
	return readEntry(stylesCachePath());
}
/**
* 读取逐文件扫描缓存。清单只是加速手段：损坏、版本不符或路径对不上都按未命中处理，
* 回退到「重新读盘 + 重新扫描」。
*/
async function readBundleFileCache() {
	try {
		const parsed = JSON.parse(await readFile(bundleFilesPath(), "utf8"));
		if (parsed.version !== filesVersion || !Array.isArray(parsed.files)) return [];
		const files = [];
		for (const value of parsed.files) {
			if (!isBundleFile(value)) return [];
			files.push(value);
		}
		filesSignature = signatureOf(files);
		return files;
	} catch {
		return [];
	}
}
/** 落盘逐文件扫描缓存：与样式产物一起写，stat/内容没变时跳过。 */
async function writeBundleFileCache(files) {
	const signature = signatureOf(files);
	if (signature === filesSignature) return;
	const path = bundleFilesPath();
	await mkdir(dirname(path), { recursive: true });
	const temporary = `${path}.${process.pid}.tmp`;
	await writeFile(temporary, JSON.stringify({
		version: filesVersion,
		files
	}));
	await rename(temporary, path);
	filesSignature = signature;
}
/** 只读前 16 KB 解析头部；条目行意外超长或文件损坏时返回 undefined，由调用方回退整份读取。 */
async function readEntryHeader(path) {
	try {
		const handle = await open(path, "r");
		try {
			const buffer = Buffer.allocUnsafe(headerBytes);
			const { bytesRead } = await handle.read(buffer, 0, headerBytes, 0);
			const match = headerPattern.exec(buffer.subarray(0, bytesRead).toString("utf8"));
			if (!match) return void 0;
			return {
				digest: match[1],
				entries: match[2] ? JSON.parse(match[2]) : {}
			};
		} finally {
			await handle.close().catch(() => void 0);
		}
	} catch {
		return;
	}
}
/**
* 按输入摘要找可复用的产物：先按文件名精确命中，再退到「条目集合是本次超集」的历史产物
* —— 懒加载插件晚到会让本次启动只看到半张图，那份产物扫过的类名必然覆盖本次所需。
* 超集复用要求每个当前条目的产物摘要一致：条目没变但产物变了不能复用。
*/
async function readStylesVariant(digest, entries) {
	const directory = stylesVariantsDirectory();
	const exact = await readEntry(join(directory, `${digest}.css`));
	if (exact?.digest === digest) return exact.css;
	let names;
	try {
		names = (await readdir(directory)).filter((name) => name.endsWith(".css") && name !== `${digest}.css`);
	} catch {
		return;
	}
	const candidates = [];
	for (const name of names) {
		const header = await readEntryHeader(join(directory, name));
		if (header) candidates.push({
			...header,
			name,
			count: Object.keys(header.entries).length
		});
	}
	const chosen = candidates.sort((a, b) => a.count - b.count).find((candidate) => Object.entries(entries).every(([id, hash]) => candidate.entries[id] === hash));
	if (!chosen) return void 0;
	const entry = await readEntry(join(directory, chosen.name));
	if (!entry) return void 0;
	await utimes(join(directory, chosen.name), /* @__PURE__ */ new Date(), /* @__PURE__ */ new Date()).catch(() => void 0);
	return entry.css;
}
/** 写入编译产物：先写同目录临时文件再原子替换，读到的永远是完整文件。 */
async function writeStylesCache(entry, files) {
	await write(stylesCachePath(), entry);
	await write(join(stylesVariantsDirectory(), `${entry.digest}.css`), entry);
	if (files) await writeBundleFileCache(files);
	await pruneStylesVariants();
}
async function write(path, entry) {
	await mkdir(dirname(path), { recursive: true });
	const temporary = `${path}.${process.pid}.tmp`;
	await writeFile(temporary, serialize(entry));
	await rename(temporary, path);
}
/** 历史产物只留最近使用的若干份；缓存是加速手段，不该无限占盘。 */
async function pruneStylesVariants() {
	const directory = stylesVariantsDirectory();
	const names = (await readdir(directory)).filter((name) => name.endsWith(".css"));
	if (names.length <= 8) return;
	const files = await Promise.all(names.map(async (name) => ({
		name,
		mtime: (await stat(join(directory, name))).mtimeMs
	})));
	await Promise.all(files.sort((a, b) => b.mtime - a.mtime).slice(8).map(({ name }) => rm(join(directory, name), { force: true })));
}
//#endregion
//#region src/compiler.ts
const configNamePattern = /^(?:tailwind|taiwind)\.config\.[^.]+$/;
const configPattern = /^(?:tailwind|taiwind)\.config\.[cm]?js$/;
const bundlePattern = /\.[cm]?js$/;
const nodeRequire = createRequire(import.meta.url);
/**
* 进程内只留最近几个摘要的产物。一次启动里插件图会变好几次（懒加载插件晚到），
* 单槽缓存会被来回顶掉，所以按摘要寻址；它只是「同一摘要别重复查盘」的优化，
* 磁盘查找每次都做，不能圈进「只有第一次才允许查」的分支里。
*/
const memoryCache = /* @__PURE__ */ new Map();
const memoryCacheLimit = 4;
function remember(digest, css) {
	memoryCache.delete(digest);
	memoryCache.set(digest, css);
	const oldest = memoryCache.keys().next();
	if (memoryCache.size > memoryCacheLimit && !oldest.done) memoryCache.delete(oldest.value);
}
/**
* 逐文件产物缓存：按 (size, mtimeMs, ctimeMs) 判定文件是否还是同一份内容，命中时
* 不再读盘、重算哈希或重扫类名。只保留摘要与候选类名，不驻留几十 MB 正文。
* 宿主 `rebuilt()` 也用同一组 stat 判定产物是否变化，语义一致；`cp -p` 这类
* 保时间戳的写入理论上会漏判，属于已知取舍。
*/
const scannedFiles = /* @__PURE__ */ new Map();
let scannedFilesLoaded;
/** 保时间戳的写入（`cp -p`、从备份恢复）可能骗过 stat：需要强制重读时设这个开关。 */
const forceRescan = process.env.DSH_TAIWIND_FORCE_RESCAN === "1";
async function loadScannedFiles() {
	if (forceRescan) return;
	scannedFilesLoaded ??= readBundleFileCache().then((files) => {
		for (const file of files) if (!scannedFiles.has(file.path)) scannedFiles.set(file.path, file);
	});
	return scannedFilesLoaded;
}
async function readBundle(file) {
	const info = await stat(file);
	const cached = forceRescan ? void 0 : scannedFiles.get(file);
	if (cached && cached.size === info.size && cached.mtimeMs === info.mtimeMs && cached.ctimeMs === info.ctimeMs) return cached;
	const content = await readFile(file, "utf8");
	const record = {
		path: file,
		size: info.size,
		mtimeMs: info.mtimeMs,
		ctimeMs: info.ctimeMs,
		contentHash: createHash("sha256").update(content).digest("hex"),
		candidates: new Scanner({}).scanFiles([{
			content,
			extension: extname(file).slice(1)
		}])
	};
	scannedFiles.set(file, record);
	return record;
}
let reusable;
let themeSource;
let utilitiesSource;
function sameCandidates(left, right) {
	if (left.size !== right.size) return false;
	for (const candidate of left) if (!right.has(candidate)) return false;
	return true;
}
function isSupersetOf(candidates, subset) {
	for (const candidate of subset) if (!candidates.has(candidate)) return false;
	return true;
}
/**
* 进程内缓存 package.json：事件路径每轮都要找包根、读样式入口，但清单内容
* 平时不变。stat 变了才重读，package.json 的增删改仍然即时生效。
*/
const manifests = /* @__PURE__ */ new Map();
async function readManifest(directory) {
	const path = join(directory, "package.json");
	try {
		const info = await stat(path);
		const cached = manifests.get(path);
		if (cached && cached.size === info.size && cached.mtimeMs === info.mtimeMs && cached.ctimeMs === info.ctimeMs) return cached.manifest;
		const manifest = JSON.parse(await readFile(path, "utf8"));
		manifests.set(path, {
			size: info.size,
			mtimeMs: info.mtimeMs,
			ctimeMs: info.ctimeMs,
			manifest
		});
		return manifest;
	} catch (error) {
		if (error.code === "ENOENT") {
			manifests.delete(path);
			return;
		}
		throw error;
	}
}
async function nativeModule(configPath, root) {
	const extension = extname(configPath);
	if (extension === ".mjs") return true;
	if (extension === ".cjs") return false;
	return (await readManifest(root))?.type === "module";
}
async function loadModule(configPath, rawConfig, root) {
	if (await nativeModule(configPath, root)) {
		const url = pathToFileURL(configPath);
		url.search = `?v=${createHash("sha256").update(rawConfig).digest("hex").slice(0, 16)}`;
		const loaded = await import(url.href);
		return loaded.default ?? loaded;
	}
	for (const key of Object.keys(nodeRequire.cache)) if (key.startsWith(`${root}${sep}`)) delete nodeRequire.cache[key];
	const loaded = nodeRequire(configPath);
	return loaded?.default ?? loaded;
}
function isObject(value) {
	return value !== null && typeof value === "object" && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}
function staticData(value, location) {
	if (value === null || typeof value === "string" || typeof value === "boolean" || typeof value === "number" && Number.isFinite(value)) return value;
	if (Array.isArray(value)) return value.map((item, index) => staticData(item, `${location}[${index}]`));
	if (isObject(value)) {
		const output = Object.create(null);
		for (const [key, item] of Object.entries(value)) {
			if ([
				"__proto__",
				"constructor",
				"prototype"
			].includes(key)) throw new Error(`${location}.${key}: unsupported configuration key`);
			output[key] = staticData(item, `${location}.${key}`);
		}
		return output;
	}
	throw new Error(`${location}: only static JSON-compatible configuration values are supported`);
}
function canonical(value) {
	if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
	if (isObject(value)) return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(",")}}`;
	return JSON.stringify(value);
}
function validateConfig(value, owner) {
	if (!isObject(value)) throw new Error(`${owner}: Tailwind config must export an object`);
	for (const key of Object.keys(value)) if (![
		"theme",
		"darkMode",
		"prefix",
		"important"
	].includes(key)) throw new Error(`${owner}: unsupported Tailwind configuration option "${key}"; supported: theme.extend, darkMode, prefix, important`);
	const config = staticData(value, owner);
	if ("theme" in config) {
		if (!isObject(config.theme) || Object.keys(config.theme).some((key) => key !== "extend")) throw new Error(`${owner}: only theme.extend is supported; direct theme replacement is not supported`);
		if ("extend" in config.theme) {
			if (!isObject(config.theme.extend)) throw new Error(`${owner}: theme.extend must be an object`);
			for (const [section, values] of Object.entries(config.theme.extend)) if (!isObject(values)) throw new Error(`${owner}: theme.extend.${section} must be a static object`);
		}
	}
	if ("darkMode" in config) {
		const mode = config.darkMode;
		const validVariant = Array.isArray(mode) && mode[0] === "variant" && (typeof mode[1] === "string" || Array.isArray(mode[1]) && mode[1].every((item) => typeof item === "string"));
		const validSelector = Array.isArray(mode) && ["class", "selector"].includes(mode[0]) && typeof mode[1] === "string";
		if (!(mode === false || [
			"media",
			"class",
			"selector"
		].includes(mode) || Array.isArray(mode) && mode.length === 2 && (validVariant || validSelector))) throw new Error(`${owner}: invalid darkMode strategy`);
	}
	if ("prefix" in config && (typeof config.prefix !== "string" || !/^[a-z]+$/.test(config.prefix))) throw new Error(`${owner}: prefix must contain lowercase letters only (Tailwind v4 prefix syntax)`);
	if ("important" in config && typeof config.important !== "boolean" && (typeof config.important !== "string" || !config.important.trim())) throw new Error(`${owner}: important must be a boolean or a nonempty selector`);
	return config;
}
function mergeValues(target, incoming, owner, owners, path = "theme.extend") {
	for (const [key, value] of Object.entries(incoming)) {
		const location = `${path}.${key}`;
		if (Object.hasOwn(target, key)) {
			if (isObject(target[key]) && isObject(value)) mergeValues(target[key], value, owner, owners, location);
			else if (canonical(target[key]) !== canonical(value)) throw new Error(`Tailwind config conflict at ${location}: ${owners.get(location)} and ${owner}`);
		} else {
			target[key] = isObject(value) ? Object.create(null) : value;
			owners.set(location, owner);
			if (isObject(value)) mergeValues(target[key], value, owner, owners, location);
		}
	}
}
function checkAliases(extend, owner, aliases) {
	for (const [section, values] of Object.entries(extend)) {
		const visit = (value, path) => {
			if (isObject(value)) {
				for (const [key, item] of Object.entries(value)) visit(item, key === "DEFAULT" ? path : [...path, key]);
				return;
			}
			const key = `${section}.${path.join("-")}`;
			const serialized = canonical(value);
			const previous = aliases.get(key);
			if (previous && previous.value !== serialized) throw new Error(`Tailwind theme token conflict at ${key}: ${previous.owner} and ${owner}`);
			aliases.set(key, {
				value: serialized,
				owner
			});
		};
		visit(values, []);
	}
}
async function packageRoot(path, id) {
	for (let directory = dirname(path);;) {
		if ((await readManifest(directory))?.name === id) return directory;
		const parent = dirname(directory);
		if (parent === directory) throw new Error(`${id}: cannot find an owning package.json for ${path}`);
		directory = parent;
	}
}
async function bundles(directory) {
	return (await Promise.all((await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name)).map(async (item) => {
		if (item.name === "node_modules" || item.name === "archive" || item.isSymbolicLink()) return [];
		const path = join(directory, item.name);
		if (item.isDirectory()) return bundles(path);
		return item.isFile() && bundlePattern.test(item.name) ? [path] : [];
	}))).flat();
}
async function cssEntry(root, owner) {
	const manifest = await readManifest(root);
	if (!manifest) throw new Error(`${owner}: cannot find an owning package.json for ${root}`);
	const entry = manifest.dsh?.taiwind;
	if (entry === void 0) {
		if (await stat(join(root, "main.css")).then((info) => info.isFile(), () => false)) throw new Error(`${owner}: main.css is not discovered automatically anymore; declare "dsh": { "taiwind": "main.css" } in package.json`);
		return;
	}
	if (typeof entry !== "string" || !entry.trim() || extname(entry) !== ".css") throw new Error(`${owner}: dsh.taiwind must be a relative .css path`);
	const path = resolve(root, entry);
	if (!await stat(path).then((info) => info.isFile(), () => false)) throw new Error(`${owner}: dsh.taiwind entry not found: ${entry}`);
	return path;
}
async function compilePlugins(entries, onWarning) {
	await loadScannedFiles();
	const hash = createHash("sha256");
	const candidates = /* @__PURE__ */ new Set();
	const digested = /* @__PURE__ */ new Set();
	const currentFiles = /* @__PURE__ */ new Map();
	const extend = Object.create(null);
	const merged = { theme: { extend } };
	const owners = /* @__PURE__ */ new Map();
	const aliases = /* @__PURE__ */ new Map();
	const entryDigests = {};
	const stylesheets = /* @__PURE__ */ new Map();
	const cssImports = [];
	const cssDefinitions = /* @__PURE__ */ new Map();
	const warnings = /* @__PURE__ */ new Set();
	const configsSeen = /* @__PURE__ */ new Set();
	const setGlobal = (key, value, owner) => {
		if (Object.hasOwn(merged, key) && canonical(merged[key]) !== canonical(value)) throw new Error(`Tailwind global configuration conflict at ${key}: ${owners.get(key)} and ${owner}`);
		merged[key] = value;
		owners.set(key, owner);
	};
	const loadConfig = async (configPath, owner, root) => {
		configPath = await realpath(configPath);
		if (configsSeen.has(configPath)) return;
		configsSeen.add(configPath);
		const rawConfig = await readFile(configPath, "utf8");
		let loaded;
		try {
			loaded = await loadModule(configPath, rawConfig, root);
		} catch (error) {
			throw new Error(`${owner}: failed to load ${configPath}`, { cause: error });
		}
		const config = validateConfig(loaded, owner);
		hash.update(JSON.stringify([
			configPath,
			rawConfig,
			canonical(config)
		]));
		const configExtend = config.theme?.extend;
		if (configExtend) {
			checkAliases(configExtend, owner, aliases);
			mergeValues(extend, configExtend, owner, owners);
		}
		for (const key of [
			"darkMode",
			"prefix",
			"important"
		]) if (Object.hasOwn(config, key)) setGlobal(key, config[key], owner);
	};
	const checkDefinition = (key, value, owner) => {
		const previous = cssDefinitions.get(key);
		if (previous && previous.owner !== owner && previous.value !== value) warnings.add(`Tailwind CSS conflict at ${key}: ${previous.owner} and ${owner}; merging in plugin order`);
		cssDefinitions.set(key, {
			value,
			owner
		});
	};
	const loadCss = async (filename, root, owner, ancestors = []) => {
		const path = await realpath(filename);
		const local = relative(root, path);
		if (local === ".." || local.startsWith("../") || local.startsWith("..\\") || isAbsolute(local)) throw new Error(`${owner}: CSS dependency is outside its package: ${filename}`);
		if (ancestors.includes(path)) throw new Error(`${owner}: circular CSS import: ${[...ancestors, path].join(" -> ")}`);
		if (stylesheets.has(path)) return path;
		const content = await readFile(path, "utf8");
		hash.update(JSON.stringify([path, content]));
		const ast = postcss.parse(content, { from: path });
		const directives = [];
		ast.walkAtRules((rule) => {
			directives.push(rule);
		});
		for (const rule of directives) {
			if ([
				"import",
				"reference",
				"tailwind"
			].includes(rule.name) && /\bsource\((?!none\))/.test(rule.params.replace(/^(?:"[^"]*"|'[^']*')/, ""))) throw new Error(`${owner}: source(...) directory scanning is not supported; file candidates come from client bundles`);
			if ([
				"import",
				"reference",
				"config"
			].includes(rule.name)) {
				const match = /^(?:"([^"\\]+)"|'([^'\\]+)')(.*)$/s.exec(rule.params);
				if (!match) throw new Error(`${owner}: ${path}: @${rule.name} requires a quoted local path`);
				const id = match[1] ?? match[2];
				const options = match[3].trim();
				if (rule.name === "config") {
					if (options || !id.startsWith(".")) throw new Error(`${owner}: @config requires a relative path without options`);
					await loadConfig(resolve(dirname(path), id), owner, root);
					rule.remove();
				} else if (/^tailwindcss(?:\/(?:index|theme|utilities|preflight)(?:\.css)?)?$/.test(id)) {
					const rest = options.replace(/\blayer\((?:theme|base|utilities)\)|\bsource\(none\)/g, "").trim();
					const prefix = /\bprefix\(([a-z]+)\)/.exec(rest);
					if (prefix) setGlobal("prefix", prefix[1], owner);
					if (/\bimportant\b/.test(rest)) setGlobal("important", true, owner);
					if (rest.replace(/\bprefix\([a-z]+\)|\bimportant\b/g, "").trim()) throw new Error(`${owner}: unsupported Tailwind import options: ${options}`);
					rule.remove();
				} else {
					if (!id.startsWith(".") || extname(id) !== ".css") throw new Error(`${owner}: only relative .css imports and tailwindcss imports are supported: ${id}`);
					const imported = await loadCss(resolve(dirname(path), id), root, owner, [...ancestors, path]);
					rule.params = `${JSON.stringify(imported.replaceAll("\\", "/"))}${options ? ` ${options}` : ""}`;
				}
			} else if (rule.name === "plugin") throw new Error(`${owner}: @plugin is not supported; use CSS @utility instead`);
			else if (rule.name === "source" && !/^(?:not\s+)?inline\(/.test(rule.params)) throw new Error(`${owner}: only @source inline(...) is supported; file candidates come from client bundles`);
			else if (rule.name === "theme") rule.each((node) => {
				if (node.type === "decl") checkDefinition(node.prop, JSON.stringify([
					rule.params,
					node.value,
					node.important
				]), owner);
			});
			else if (["utility", "custom-variant"].includes(rule.name)) checkDefinition(`@${rule.name} ${rule.params.split(/[\s(]/)[0]}`, rule.toString(), owner);
		}
		stylesheets.set(path, ast.toString());
		return path;
	};
	for (const entry of [...entries].sort((a, b) => a.id.localeCompare(b.id) || a.path.localeCompare(b.path))) {
		const path = await realpath(resolve(entry.path));
		const root = await packageRoot(path, entry.id);
		hash.update(JSON.stringify([entry.id, path]));
		const owned = createHash("sha256").update(JSON.stringify([entry.id, path]));
		const files = await bundles(dirname(path));
		const records = await Promise.all(files.map((file) => readBundle(file)));
		for (let index = 0; index < files.length; index++) {
			const file = files[index];
			const record = records[index];
			currentFiles.set(file, record);
			if (!digested.has(file)) {
				digested.add(file);
				hash.update(JSON.stringify([file, record.contentHash]));
			}
			owned.update(JSON.stringify([file, record.contentHash]));
			for (const candidate of record.candidates) candidates.add(candidate);
		}
		entryDigests[entry.id] = owned.digest("hex");
		const stylesheet = await cssEntry(root, entry.id);
		if (stylesheet) {
			cssImports.push(await loadCss(stylesheet, root, entry.id));
			continue;
		}
		const configs = (await readdir(root, { withFileTypes: true })).filter((item) => configNamePattern.test(item.name));
		if (configs.length > 1) throw new Error(`${entry.id}: multiple Tailwind configs found: ${configs.map((item) => item.name).join(", ")}`);
		if (!configs.length) continue;
		if (!configs[0].isFile()) throw new Error(`${entry.id}: Tailwind config must be a regular file`);
		if (!configPattern.test(configs[0].name)) throw new Error(`${entry.id}: unsupported Tailwind config ${configs[0].name}; use .js, .cjs or .mjs`);
		await loadConfig(join(root, configs[0].name), entry.id, root);
	}
	if (!Object.hasOwn(merged, "darkMode")) merged.darkMode = "class";
	const theme = await (themeSource ??= readFile(new URL(import.meta.resolve("tailwindcss/theme.css")), "utf8"));
	const utilities = await (utilitiesSource ??= readFile(new URL(import.meta.resolve("tailwindcss/utilities.css")), "utf8"));
	hash.update(JSON.stringify([theme, utilities]));
	const digest = hash.digest("hex");
	for (const warning of warnings) onWarning?.(warning);
	const remembered = memoryCache.get(digest);
	if (remembered) return {
		css: remembered,
		digest,
		entries: entryDigests,
		files: [...currentFiles.values()]
	};
	const stored = await readStylesVariant(digest, entryDigests);
	if (stored) {
		remember(digest, stored);
		return {
			css: stored,
			digest,
			entries: entryDigests,
			files: [...currentFiles.values()]
		};
	}
	const styleKey = createHash("sha256").update(JSON.stringify([
		canonical(merged),
		theme,
		utilities,
		[...stylesheets.entries()].sort(([left], [right]) => left.localeCompare(right)),
		cssImports
	])).digest("hex");
	const buildFresh = async () => {
		const imports = cssImports.map((path) => `@import ${JSON.stringify(path.replaceAll("\\", "/"))};`).join("\n");
		const compiler = await compile(`@layer theme, base, components, utilities;\n@layer theme {\n${theme}\n}\n${imports}\n@layer utilities {\n${utilities}\n}\n@config "dsh-taiwind:merged";`, {
			loadModule: async (id) => {
				if (id !== "dsh-taiwind:merged") throw new Error(`Unexpected Tailwind module: ${id}`);
				return {
					path: id,
					base: "",
					module: merged
				};
			},
			loadStylesheet: async (id) => {
				const path = resolve(id);
				const content = stylesheets.get(path);
				if (content === void 0) throw new Error(`Unexpected Tailwind stylesheet: ${id}`);
				return {
					path,
					base: dirname(path),
					content
				};
			}
		});
		if (compiler.sources.length || compiler.root !== null && compiler.root !== "none") throw new Error("Tailwind source(...) directory scanning is not supported; file candidates come from client bundles");
		const css = compiler.build([...candidates]);
		reusable = {
			styleKey,
			candidates,
			css,
			compiler
		};
		return css;
	};
	let css;
	if (reusable?.styleKey === styleKey) if (sameCandidates(reusable.candidates, candidates)) css = reusable.css;
	else if (isSupersetOf(candidates, reusable.candidates)) {
		css = reusable.compiler.build([...candidates]);
		reusable.candidates = candidates;
		reusable.css = css;
	} else css = await buildFresh();
	else css = await buildFresh();
	remember(digest, css);
	return {
		css,
		digest,
		entries: entryDigests,
		files: [...currentFiles.values()]
	};
}
//#endregion
//#region src/index.ts
const name = PLUGIN_ID;
/**
* `connection:authentication` 是 0.4.0 起唯一的凭据校验入口（Cordis 4.3 起以 `:` 命名关联服务）：
* 宿主 WebServer 在派发前用它准入本插件的样式表路由。服务缺席时插件不激活，而不是放行请求。
*/
const inject = [
	"clientModules",
	"webServer",
	"connection:authentication"
];
/**
* 首屏覆盖层，一比一复刻官方 Web boot 覆盖层（`_boot_u7vgf_3` 那套）：
* 同样的「HARNESS 字标 + 20px 环形进度 + 12px 灰色提示」竖排卡片、同样的
* 16px 字距 0.08em 字标、同样的 conic-gradient 旋转环，连官方那套
* `--dsh-boot-label-*` 回退变量与 `body[data-ds-dark-theme]` 深色切换都照抄。
* 只有三处刻意不同：类名换成插件前缀（官方的 `_boot_u7vgf_3` 是构建哈希，
* 不可依赖）；根节点用 `position:fixed` 而不是官方的 `height:100%`——我们这段
* head 行注入在官方样式表之前，首帧 `#root` 可能还没有高度；最后额外挂一个
* `animation` 兜底，最坏情况晚 `BOOT_REVEAL_DELAY_MS` 毫秒自动揭晓，
* 不可能永久白屏。
*/
function bootVeil() {
	const root = `#${BOOT_ROOT_ID}`;
	return `<style id="${BOOT_STYLE_ID}">${[
		`${root}{--dsh-boot-label-primary:#0f1115;--dsh-boot-label-secondary:#61666b;--dsh-boot-label-tertiary:#81858c;--dsh-boot-border:rgb(0 0 0 / 10%);--dsh-boot-brand:#0f1115;position:fixed;inset:0;z-index:2147483647;margin:0;display:grid;place-items:center;background:var(--dsw-alias-bg-base,var(--dsh-boot-bg,Canvas));animation:dsh-taiwind-boot-reveal 240ms ease ${BOOT_REVEAL_DELAY_MS}ms forwards}`,
		`body[data-ds-dark-theme] ${root}{--dsh-boot-label-primary:#f9fafb;--dsh-boot-label-secondary:#cfd3d6;--dsh-boot-label-tertiary:#adb2b8;--dsh-boot-border:rgb(255 255 255 / 12%);--dsh-boot-brand:#f9fafb}`,
		`${root} .dsh-taiwind-boot-card{display:flex;flex-direction:column;align-items:center;gap:16px}`,
		`${root} .dsh-taiwind-boot-wordmark{font-size:16px;line-height:24px;font-weight:600;letter-spacing:.08em;color:var(--dsw-alias-label-primary,var(--dsh-boot-label-primary))}`,
		`${root} .dsh-taiwind-boot-hint{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,var(--dsh-boot-label-tertiary))}`,
		`${root} .dsh-taiwind-boot-spinner{position:relative;width:20px;height:20px;border-radius:50%;corner-shape:round;border:2px solid var(--dsw-alias-border-l2,var(--dsh-boot-border));animation:dsh-taiwind-boot-spin .8s linear infinite}`,
		`${root} .dsh-taiwind-boot-spinner:after{content:"";position:absolute;inset:-2px;border-radius:inherit;background:conic-gradient(var(--dsw-alias-brand-primary,var(--dsh-boot-brand)) var(--dsh-boot-arc,72deg),transparent 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 0);mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 0)}`,
		"@keyframes dsh-taiwind-boot-spin{to{transform:rotate(360deg)}}",
		"@keyframes dsh-taiwind-boot-reveal{to{opacity:0;visibility:hidden}}"
	].join("")}</style>`;
}
/**
* 覆盖层标记，与官方 `zZ` 渲染出来的 DOM 同构：根 > 卡片 > 字标 / 环 / 提示。
* 文案是写死的字面量（不做 i18n），与官方一致。
*/
function bootMarkup() {
	return `<div id="${BOOT_ROOT_ID}" role="status" aria-live="polite"><div class="dsh-taiwind-boot-card"><div class="dsh-taiwind-boot-wordmark">${BOOT_WORDMARK}</div><div class="dsh-taiwind-boot-spinner" aria-hidden="true"></div><div class="dsh-taiwind-boot-hint">${BOOT_HINT}</div></div></div>`;
}
const stylesheets = /* @__PURE__ */ new WeakMap();
async function apply(ctx) {
	const services = ctx.fiber?.committed;
	if (!services?.webServer) return serveStyles(ctx);
	detach(ctx);
	const { webServer } = services;
	let ready;
	ctx.effect(() => {
		let shared = stylesheets.get(webServer);
		if (!shared) {
			let scope = webServer.ctx;
			for (const key of inject) scope = scope.isolate(key, services[key].isolate);
			const worker = scope.plugin({
				name,
				inject,
				apply: serveStyles
			});
			shared = {
				services,
				refs: 0,
				worker
			};
			stylesheets.set(webServer, shared);
		} else for (const key of inject) if (shared.services[key] !== services[key]) throw new Error(`${PLUGIN_ID}: cannot share /${STYLESHEET_PATH} across different ${key} services`);
		shared.refs++;
		ready = shared.worker;
		return () => {
			if (--shared.refs === 0) {
				stylesheets.delete(webServer);
				return shared.worker.dispose();
			}
		};
	});
	await ready;
}
async function serveStyles(ctx) {
	let css = "";
	let inline = "";
	let etag = "";
	let disposed = false;
	let generation = 0;
	let pending;
	let lastError = "";
	let lastCacheError = "";
	let lastPersistedDigest = "";
	const etagOf = (value) => `"${createHash("sha256").update(value).digest("hex")}"`;
	const adopt = (value) => {
		css = value;
		etag = etagOf(value);
		inline = value.replace(/<\/style/gi, "<\\/style");
	};
	const persist = async (entry, files) => {
		try {
			await writeStylesCache(entry, files);
			return true;
		} catch (error) {
			if (!disposed) {
				const message = error instanceof Error ? error.message : String(error);
				if (message !== lastCacheError) {
					lastCacheError = message;
					ctx.logger.warn(`${PLUGIN_ID}: cannot cache stylesheet at ${stylesCachePath()}: ${message}`);
				}
			}
			return false;
		}
	};
	const refresh = () => {
		if (pending) return pending;
		pending = (async () => {
			while (true) {
				const current = generation;
				const entries = ctx.clientModules.graph().entries.map(({ id }) => {
					const path = ctx.clientModules.clientPath(id);
					if (!path) throw new Error(`Missing client bundle: ${id}`);
					return {
						id,
						path
					};
				});
				const warnings = [];
				const compiled = await compilePlugins(entries, (message) => warnings.push(message));
				if (disposed) return;
				if (generation !== current) continue;
				adopt(compiled.css);
				if (compiled.digest !== lastPersistedDigest) {
					lastPersistedDigest = compiled.digest;
					persist(compiled, compiled.files).then((saved) => {
						if (!saved && lastPersistedDigest === compiled.digest) lastPersistedDigest = "";
					});
				}
				const warning = warnings.join("\n");
				if (warning && warning !== lastError) ctx.logger.warn(`${PLUGIN_ID}: ${warning}`);
				lastError = warning;
				break;
			}
		})().finally(() => {
			pending = void 0;
		});
		return pending;
	};
	ctx.effect(() => () => {
		disposed = true;
	});
	const fail = (error) => {
		if (disposed) return;
		const message = error instanceof Error ? error.message : String(error);
		if (message !== lastError) {
			lastError = message;
			ctx.logger.warn(`${PLUGIN_ID}: ${message}; keeping previous stylesheet`);
		}
	};
	let scheduled = false;
	const invalidate = () => {
		if (disposed) return;
		generation++;
		if (pending || scheduled) return;
		scheduled = true;
		queueMicrotask(() => {
			scheduled = false;
			if (disposed) return;
			refresh().catch(fail);
		});
	};
	ctx.effect(() => ctx.clientModules.onGraphChanged(invalidate));
	ctx.effect(() => ctx.clientModules.onRebuilt(invalidate));
	ctx.effect(() => ctx.webServer.register({
		kind: "exact",
		path: `/${STYLESHEET_PATH}`,
		auth: "required",
		handler: async (req, res) => {
			if (req.method !== "GET" && req.method !== "HEAD") {
				res.writeHead(405, { Allow: "GET, HEAD" });
				res.end();
				return;
			}
			res.setHeader("Cache-Control", "private, max-age=0, must-revalidate");
			res.setHeader("X-Content-Type-Options", "nosniff");
			if (pending) await pending.catch(() => {});
			if (!css) {
				res.writeHead(503, { "Retry-After": "2" });
				res.end();
				return;
			}
			res.setHeader("ETag", etag);
			if (req.headers["if-none-match"] === etag) {
				res.writeHead(304);
				res.end();
				return;
			}
			res.setHeader("Content-Type", "text/css; charset=utf-8");
			res.writeHead(200);
			res.end(req.method === "HEAD" ? void 0 : css);
		}
	}));
	ctx.on("webserver/index-inject", (rows) => {
		if (css) {
			rows.push({
				kind: "html",
				placement: "head",
				html: `<style data-plugin="${PLUGIN_ID}" data-plugin-css="utilities" data-etag='${etag}'>${inline}</style>`
			});
			return;
		}
		rows.push({
			kind: "html",
			placement: "head",
			html: bootVeil()
		});
		rows.push({
			kind: "html",
			placement: "body",
			html: bootMarkup()
		});
	});
	const compiling = refresh().catch(fail);
	try {
		const entry = await readStylesCache();
		if (!disposed && entry && !css) {
			adopt(entry.css);
			lastPersistedDigest = entry.digest;
		}
	} catch (error) {
		fail(error);
	}
	if (!css) await compiling;
}
//#endregion
export { apply, inject, name };
