import { mkdir, readdir, readFile, rename, rm, stat, utimes, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { CACHE_DIRECTORY, CACHE_STYLESHEET_FILE, CACHE_VARIANTS_DIRECTORY, CACHE_VARIANTS_KEPT } from './constants'

/**
 * 磁盘产物。`digest` 是编译输入（插件图、产物内容、样式表与 Tailwind 主题）的摘要，
 * 不是产物哈希：只有输入相同才可能命中，产物内容由 `css` 自己保证。
 * `entries` 是每个插件条目及其产物集合的摘要，用于「条目超集」复用。
 */
export interface StylesCacheEntry {
  digest: string
  css: string
  entries: Record<string, string>
}

const headerPattern = /^\/\* dsh-taiwind stylesheet digest: ([0-9a-f]{64}) \*\/\n(?:\/\* dsh-taiwind stylesheet entries: (\{[^\n]*\}) \*\/\n)?/

/**
 * 编译产物落盘目录，默认 `~/.dsh/taiwind`。`$DSH_HOME` 的优先级与官方
 * `dsh-home-paths` 一致（显式配置 > `$DSH_HOME` > `~/.dsh`）。
 */
export function stylesCacheDirectory(): string {
  const home = process.env.DSH_HOME?.trim()
  return join(home ? resolve(home) : join(homedir(), '.dsh'), CACHE_DIRECTORY)
}

/** 编译产物文件：`~/.dsh/taiwind/styles.css`，可直接用编辑器打开检查。 */
export function stylesCachePath(): string {
  return join(stylesCacheDirectory(), CACHE_STYLESHEET_FILE)
}

/** 按输入摘要寻址的历史产物目录：同一份代码的多种插件图形态各存一份。 */
export function stylesVariantsDirectory(): string {
  return join(stylesCacheDirectory(), CACHE_VARIANTS_DIRECTORY)
}

function serialize(entry: StylesCacheEntry): string {
  return `/* dsh-taiwind stylesheet digest: ${entry.digest} */\n/* dsh-taiwind stylesheet entries: ${JSON.stringify(entry.entries)} */\n${entry.css}`
}

async function readEntry(path: string): Promise<StylesCacheEntry | undefined> {
  try {
    const content = await readFile(path, 'utf8')
    const match = headerPattern.exec(content)
    const css = match ? content.slice(match[0].length) : ''
    if (!match || !css)
      return undefined
    return { digest: match[1], css, entries: match[2] ? JSON.parse(match[2]) as Record<string, string> : {} }
  }
  catch {
    // 首次启动、缓存目录只读、头部损坏都只是未命中，不影响本次编译与下发。
    return undefined
  }
}

/**
 * 读取上次编译的产物，用于首屏直接内联：有缓存就不必等本次编译。
 * 摘要写在首行注释里，样式与摘要同进同出，不存在「样式换了、摘要还是旧的」这种半写状态。
 */
export async function readStylesCache(): Promise<StylesCacheEntry | undefined> {
  return readEntry(stylesCachePath())
}

/**
 * 按输入摘要找可复用的产物：先精确命中，再退到「条目集合是本次超集」的历史产物
 * —— 懒加载插件晚到会让本次启动只看到半张图，那份产物扫过的类名必然覆盖本次所需。
 * 超集复用要求每个当前条目的产物摘要一致：条目没变但产物变了不能复用。
 */
export async function readStylesVariant(digest: string, entries: Record<string, string>): Promise<string | undefined> {
  const latest = await readStylesCache()
  if (latest?.digest === digest)
    return latest.css
  const directory = stylesVariantsDirectory()
  let names: string[]
  try {
    names = (await readdir(directory)).filter(name => name.endsWith('.css'))
  }
  catch {
    return undefined
  }
  const candidates: StylesCacheEntry[] = []
  for (const name of names) {
    const candidate = await readEntry(join(directory, name))
    if (candidate)
      candidates.push(candidate)
  }
  const chosen = candidates.find(candidate => candidate.digest === digest)
    ?? candidates
      .sort((a, b) => Object.keys(a.entries).length - Object.keys(b.entries).length)
      .find(candidate => Object.entries(entries).every(([id, hash]) => candidate.entries[id] === hash))
  if (!chosen)
    return undefined
  // 命中即刷新 mtime：淘汰按最近使用算，而不是最近写入。
  await utimes(join(directory, `${chosen.digest}.css`), new Date(), new Date()).catch(() => undefined)
  return chosen.css
}

/** 写入编译产物：先写同目录临时文件再原子替换，读到的永远是完整文件。 */
export async function writeStylesCache(entry: StylesCacheEntry): Promise<void> {
  await write(stylesCachePath(), entry)
  await write(join(stylesVariantsDirectory(), `${entry.digest}.css`), entry)
  await pruneStylesVariants()
}

async function write(path: string, entry: StylesCacheEntry): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${process.pid}.tmp`
  await writeFile(temporary, serialize(entry))
  await rename(temporary, path)
}

/** 历史产物只留最近使用的若干份；缓存是加速手段，不该无限占盘。 */
async function pruneStylesVariants(): Promise<void> {
  const directory = stylesVariantsDirectory()
  const names = (await readdir(directory)).filter(name => name.endsWith('.css'))
  if (names.length <= CACHE_VARIANTS_KEPT)
    return
  const files = await Promise.all(names.map(async name => ({ name, mtime: (await stat(join(directory, name))).mtimeMs })))
  await Promise.all(files
    .sort((a, b) => b.mtime - a.mtime)
    .slice(CACHE_VARIANTS_KEPT)
    .map(({ name }) => rm(join(directory, name), { force: true })))
}
