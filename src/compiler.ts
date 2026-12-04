import type { Config } from 'tailwindcss'
import type { CachedBundleFile } from './cache'
import { createHash } from 'node:crypto'
import { readdir, readFile, realpath, stat } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { Scanner } from '@tailwindcss/oxide'
import postcss from 'postcss'
import { compile } from 'tailwindcss'
import { readBundleFileCache, readStylesVariant } from './cache'

type Data = string | number | boolean | null | Data[] | { [key: string]: Data }
interface ObjectData { [key: string]: Data }

const configNamePattern = /^(?:tailwind|taiwind)\.config\.[^.]+$/
const configPattern = /^(?:tailwind|taiwind)\.config\.[cm]?js$/
const bundlePattern = /\.[cm]?js$/
const nodeRequire = createRequire(import.meta.url)

/**
 * 进程内只留最近几个摘要的产物。一次启动里插件图会变好几次（懒加载插件晚到），
 * 单槽缓存会被来回顶掉，所以按摘要寻址；它只是「同一摘要别重复查盘」的优化，
 * 磁盘查找每次都做，不能圈进「只有第一次才允许查」的分支里。
 */
const memoryCache = new Map<string, string>()
const memoryCacheLimit = 4

function remember(digest: string, css: string): void {
  memoryCache.delete(digest)
  memoryCache.set(digest, css)
  const oldest = memoryCache.keys().next()
  if (memoryCache.size > memoryCacheLimit && !oldest.done)
    memoryCache.delete(oldest.value)
}

/**
 * 逐文件产物缓存：按 (size, mtimeMs, ctimeMs) 判定文件是否还是同一份内容，命中时
 * 不再读盘、重算哈希或重扫类名。只保留摘要与候选类名，不驻留几十 MB 正文。
 * 宿主 `rebuilt()` 也用同一组 stat 判定产物是否变化，语义一致；`cp -p` 这类
 * 保时间戳的写入理论上会漏判，属于已知取舍。
 */
const scannedFiles = new Map<string, CachedBundleFile>()
let scannedFilesLoaded: Promise<void> | undefined

/** 保时间戳的写入（`cp -p`、从备份恢复）可能骗过 stat：需要强制重读时设这个开关。 */
const forceRescan = process.env.DSH_TAIWIND_FORCE_RESCAN === '1'

async function loadScannedFiles(): Promise<void> {
  if (forceRescan)
    return
  scannedFilesLoaded ??= readBundleFileCache().then((files) => {
    for (const file of files) {
      if (!scannedFiles.has(file.path))
        scannedFiles.set(file.path, file)
    }
  })
  return scannedFilesLoaded
}

async function readBundle(file: string): Promise<CachedBundleFile> {
  const info = await stat(file)
  const cached = forceRescan ? undefined : scannedFiles.get(file)
  if (cached && cached.size === info.size && cached.mtimeMs === info.mtimeMs && cached.ctimeMs === info.ctimeMs)
    return cached
  const content = await readFile(file, 'utf8')
  const record: CachedBundleFile = {
    path: file,
    size: info.size,
    mtimeMs: info.mtimeMs,
    ctimeMs: info.ctimeMs,
    contentHash: createHash('sha256').update(content).digest('hex'),
    candidates: new Scanner({}).scanFiles([{ content, extension: extname(file).slice(1) }]),
  }
  scannedFiles.set(file, record)
  return record
}

/** 最近一次成功构建的编译器：样式输入不变时，候选类名的增量只重建 utility 部分。 */
interface ReusableCompiler {
  styleKey: string
  candidates: Set<string>
  css: string
  compiler: Awaited<ReturnType<typeof compile>>
}
let reusable: ReusableCompiler | undefined

let themeSource: Promise<string> | undefined
let utilitiesSource: Promise<string> | undefined

function sameCandidates(left: Set<string>, right: Set<string>): boolean {
  if (left.size !== right.size)
    return false
  for (const candidate of left) {
    if (!right.has(candidate))
      return false
  }
  return true
}

function isSupersetOf(candidates: Set<string>, subset: Set<string>): boolean {
  for (const candidate of subset) {
    if (!candidates.has(candidate))
      return false
  }
  return true
}

interface PackageManifest {
  name?: unknown
  type?: unknown
  dsh?: { taiwind?: unknown }
}

interface ManifestCacheEntry {
  size: number
  mtimeMs: number
  ctimeMs: number
  manifest: PackageManifest
}

/**
 * 进程内缓存 package.json：事件路径每轮都要找包根、读样式入口，但清单内容
 * 平时不变。stat 变了才重读，package.json 的增删改仍然即时生效。
 */
const manifests = new Map<string, ManifestCacheEntry>()

async function readManifest(directory: string): Promise<PackageManifest | undefined> {
  const path = join(directory, 'package.json')
  try {
    const info = await stat(path)
    const cached = manifests.get(path)
    if (cached && cached.size === info.size && cached.mtimeMs === info.mtimeMs && cached.ctimeMs === info.ctimeMs)
      return cached.manifest
    const manifest = JSON.parse(await readFile(path, 'utf8')) as PackageManifest
    manifests.set(path, { size: info.size, mtimeMs: info.mtimeMs, ctimeMs: info.ctimeMs, manifest })
    return manifest
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      manifests.delete(path)
      return undefined
    }
    throw error
  }
}

async function nativeModule(configPath: string, root: string): Promise<boolean> {
  const extension = extname(configPath)
  if (extension === '.mjs')
    return true
  if (extension === '.cjs')
    return false
  return (await readManifest(root))?.type === 'module'
}

// ponytail: ESM 配置自身按内容哈希热重载，它 import 的模块要重启进程；CJS 走 require 缓存清理可全量刷新。
async function loadModule(configPath: string, rawConfig: string, root: string): Promise<unknown> {
  if (await nativeModule(configPath, root)) {
    const url = pathToFileURL(configPath)
    url.search = `?v=${createHash('sha256').update(rawConfig).digest('hex').slice(0, 16)}`
    const loaded = await import(url.href) as { default?: unknown }
    return loaded.default ?? loaded
  }
  for (const key of Object.keys(nodeRequire.cache)) {
    if (key.startsWith(`${root}${sep}`))
      delete nodeRequire.cache[key]
  }
  const loaded = nodeRequire(configPath) as { default?: unknown } | null
  return loaded?.default ?? loaded
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
}

function staticData(value: unknown, location: string): Data {
  if (value === null || typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)))
    return value
  if (Array.isArray(value))
    return value.map((item, index) => staticData(item, `${location}[${index}]`))
  if (isObject(value)) {
    const output: ObjectData = Object.create(null)
    for (const [key, item] of Object.entries(value)) {
      if (['__proto__', 'constructor', 'prototype'].includes(key))
        throw new Error(`${location}.${key}: unsupported configuration key`)
      output[key] = staticData(item, `${location}.${key}`)
    }
    return output
  }
  throw new Error(`${location}: only static JSON-compatible configuration values are supported`)
}

function canonical(value: Data): string {
  if (Array.isArray(value))
    return `[${value.map(canonical).join(',')}]`
  if (isObject(value))
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key] as Data)}`).join(',')}}`
  return JSON.stringify(value)
}

function validateConfig(value: unknown, owner: string): ObjectData {
  if (!isObject(value))
    throw new Error(`${owner}: Tailwind config must export an object`)
  for (const key of Object.keys(value)) {
    if (!['theme', 'darkMode', 'prefix', 'important'].includes(key))
      throw new Error(`${owner}: unsupported Tailwind configuration option "${key}"; supported: theme.extend, darkMode, prefix, important`)
  }
  const config = staticData(value, owner) as ObjectData
  if ('theme' in config) {
    if (!isObject(config.theme) || Object.keys(config.theme).some(key => key !== 'extend'))
      throw new Error(`${owner}: only theme.extend is supported; direct theme replacement is not supported`)
    if ('extend' in config.theme) {
      if (!isObject(config.theme.extend))
        throw new Error(`${owner}: theme.extend must be an object`)
      for (const [section, values] of Object.entries(config.theme.extend)) {
        if (!isObject(values))
          throw new Error(`${owner}: theme.extend.${section} must be a static object`)
      }
    }
  }
  if ('darkMode' in config) {
    const mode = config.darkMode
    const validVariant = Array.isArray(mode) && mode[0] === 'variant' && (typeof mode[1] === 'string' || (Array.isArray(mode[1]) && mode[1].every(item => typeof item === 'string')))
    const validSelector = Array.isArray(mode) && ['class', 'selector'].includes(mode[0] as string) && typeof mode[1] === 'string'
    const valid = mode === false || ['media', 'class', 'selector'].includes(mode as string) || (Array.isArray(mode) && mode.length === 2 && (validVariant || validSelector))
    if (!valid)
      throw new Error(`${owner}: invalid darkMode strategy`)
  }
  if ('prefix' in config && (typeof config.prefix !== 'string' || !/^[a-z]+$/.test(config.prefix)))
    throw new Error(`${owner}: prefix must contain lowercase letters only (Tailwind v4 prefix syntax)`)
  if ('important' in config && typeof config.important !== 'boolean' && (typeof config.important !== 'string' || !config.important.trim()))
    throw new Error(`${owner}: important must be a boolean or a nonempty selector`)
  return config
}

function mergeValues(target: ObjectData, incoming: ObjectData, owner: string, owners: Map<string, string>, path = 'theme.extend'): void {
  for (const [key, value] of Object.entries(incoming)) {
    const location = `${path}.${key}`
    if (Object.hasOwn(target, key)) {
      if (isObject(target[key]) && isObject(value))
        mergeValues(target[key] as ObjectData, value as ObjectData, owner, owners, location)
      else if (canonical(target[key]) !== canonical(value))
        throw new Error(`Tailwind config conflict at ${location}: ${owners.get(location)} and ${owner}`)
    }
    else {
      target[key] = isObject(value) ? Object.create(null) : value
      owners.set(location, owner)
      if (isObject(value))
        mergeValues(target[key] as ObjectData, value as ObjectData, owner, owners, location)
    }
  }
}

function checkAliases(extend: ObjectData, owner: string, aliases: Map<string, { value: string, owner: string }>): void {
  for (const [section, values] of Object.entries(extend)) {
    const visit = (value: Data, path: string[]): void => {
      if (isObject(value)) {
        for (const [key, item] of Object.entries(value))
          visit(item as Data, key === 'DEFAULT' ? path : [...path, key])
        return
      }
      const key = `${section}.${path.join('-')}`
      const serialized = canonical(value)
      const previous = aliases.get(key)
      if (previous && previous.value !== serialized)
        throw new Error(`Tailwind theme token conflict at ${key}: ${previous.owner} and ${owner}`)
      aliases.set(key, { value: serialized, owner })
    }
    visit(values, [])
  }
}

async function packageRoot(path: string, id: string): Promise<string> {
  for (let directory = dirname(path); ;) {
    const manifest = await readManifest(directory)
    if (manifest?.name === id)
      return directory
    const parent = dirname(directory)
    if (parent === directory)
      throw new Error(`${id}: cannot find an owning package.json for ${path}`)
    directory = parent
  }
}

async function bundles(directory: string): Promise<string[]> {
  // 子目录并行递归，顺序仍由目录名排序决定：摘要与候选聚合保持稳定。
  const lists = await Promise.all((await readdir(directory, { withFileTypes: true }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(async (item) => {
      if (item.name === 'node_modules' || item.name === 'archive' || item.isSymbolicLink())
        return []
      const path = join(directory, item.name)
      if (item.isDirectory())
        return bundles(path)
      return item.isFile() && bundlePattern.test(item.name) ? [path] : []
    }))
  return lists.flat()
}

async function cssEntry(root: string, owner: string): Promise<string | undefined> {
  const manifest = await readManifest(root)
  if (!manifest)
    throw new Error(`${owner}: cannot find an owning package.json for ${root}`)
  const entry = manifest.dsh?.taiwind
  if (entry === undefined) {
    // ponytail: 只提示包根这个最常见的位置；其他旧位置静默忽略，升级文档已说明。
    const legacy = await stat(join(root, 'main.css')).then(info => info.isFile(), () => false)
    if (legacy)
      throw new Error(`${owner}: main.css is not discovered automatically anymore; declare "dsh": { "taiwind": "main.css" } in package.json`)
    return undefined
  }
  if (typeof entry !== 'string' || !entry.trim() || extname(entry) !== '.css')
    throw new Error(`${owner}: dsh.taiwind must be a relative .css path`)
  const path = resolve(root, entry)
  const regular = await stat(path).then(info => info.isFile(), () => false)
  if (!regular)
    throw new Error(`${owner}: dsh.taiwind entry not found: ${entry}`)
  return path
}

export interface CompiledStyles {
  css: string
  /** 编译输入的摘要：插件图、产物内容、样式表与 Tailwind 主题全部参与。 */
  digest: string
  /** 每个插件条目及其产物集合的摘要，落盘后用于「条目超集」复用。 */
  entries: Record<string, string>
  /** 本次图里每个产物的 stat 与候选类名，落盘后供下次启动跳过读盘、哈希与扫描。 */
  files?: CachedBundleFile[]
}

export async function compilePlugins(entries: { id: string, path: string }[], onWarning?: (message: string) => void): Promise<CompiledStyles> {
  await loadScannedFiles()
  const hash = createHash('sha256')
  const candidates = new Set<string>()
  const digested = new Set<string>()
  const currentFiles = new Map<string, CachedBundleFile>()
  const extend: ObjectData = Object.create(null)
  const merged: ObjectData = { theme: { extend } }
  const owners = new Map<string, string>()
  const aliases = new Map<string, { value: string, owner: string }>()
  const entryDigests: Record<string, string> = {}
  const stylesheets = new Map<string, string>()
  const cssImports: string[] = []
  const cssDefinitions = new Map<string, { value: string, owner: string }>()
  const warnings = new Set<string>()
  const configsSeen = new Set<string>()
  const setGlobal = (key: string, value: Data, owner: string): void => {
    if (Object.hasOwn(merged, key) && canonical(merged[key]) !== canonical(value))
      throw new Error(`Tailwind global configuration conflict at ${key}: ${owners.get(key)} and ${owner}`)
    merged[key] = value
    owners.set(key, owner)
  }
  const loadConfig = async (configPath: string, owner: string, root: string): Promise<void> => {
    configPath = await realpath(configPath)
    if (configsSeen.has(configPath))
      return
    configsSeen.add(configPath)
    const rawConfig = await readFile(configPath, 'utf8')
    let loaded: unknown
    try {
      loaded = await loadModule(configPath, rawConfig, root)
    }
    catch (error) {
      throw new Error(`${owner}: failed to load ${configPath}`, { cause: error })
    }
    const config = validateConfig(loaded, owner)
    hash.update(JSON.stringify([configPath, rawConfig, canonical(config)]))
    const configExtend = (config.theme as ObjectData | undefined)?.extend as ObjectData | undefined
    if (configExtend) {
      checkAliases(configExtend, owner, aliases)
      mergeValues(extend, configExtend, owner, owners)
    }
    for (const key of ['darkMode', 'prefix', 'important']) {
      if (Object.hasOwn(config, key))
        setGlobal(key, config[key], owner)
    }
  }
  const checkDefinition = (key: string, value: string, owner: string): void => {
    const previous = cssDefinitions.get(key)
    if (previous && previous.owner !== owner && previous.value !== value)
      warnings.add(`Tailwind CSS conflict at ${key}: ${previous.owner} and ${owner}; merging in plugin order`)
    cssDefinitions.set(key, { value, owner })
  }
  const loadCss = async (filename: string, root: string, owner: string, ancestors: string[] = []): Promise<string> => {
    const path = await realpath(filename)
    const local = relative(root, path)
    if (local === '..' || local.startsWith('../') || local.startsWith('..\\') || isAbsolute(local))
      throw new Error(`${owner}: CSS dependency is outside its package: ${filename}`)
    if (ancestors.includes(path))
      throw new Error(`${owner}: circular CSS import: ${[...ancestors, path].join(' -> ')}`)
    if (stylesheets.has(path))
      return path
    const content = await readFile(path, 'utf8')
    hash.update(JSON.stringify([path, content]))
    const ast = postcss.parse(content, { from: path })
    const directives: postcss.AtRule[] = []
    ast.walkAtRules((rule) => {
      directives.push(rule)
    })
    for (const rule of directives) {
      if (['import', 'reference', 'tailwind'].includes(rule.name) && /\bsource\((?!none\))/.test(rule.params.replace(/^(?:"[^"]*"|'[^']*')/, '')))
        throw new Error(`${owner}: source(...) directory scanning is not supported; file candidates come from client bundles`)
      if (['import', 'reference', 'config'].includes(rule.name)) {
        const match = /^(?:"([^"\\]+)"|'([^'\\]+)')(.*)$/s.exec(rule.params)
        if (!match)
          throw new Error(`${owner}: ${path}: @${rule.name} requires a quoted local path`)
        const id = match[1] ?? match[2]
        const options = match[3].trim()
        if (rule.name === 'config') {
          if (options || !id.startsWith('.'))
            throw new Error(`${owner}: @config requires a relative path without options`)
          await loadConfig(resolve(dirname(path), id), owner, root)
          rule.remove()
        }
        else if (/^tailwindcss(?:\/(?:index|theme|utilities|preflight)(?:\.css)?)?$/.test(id)) {
          const rest = options.replace(/\blayer\((?:theme|base|utilities)\)|\bsource\(none\)/g, '').trim()
          const prefix = /\bprefix\(([a-z]+)\)/.exec(rest)
          if (prefix)
            setGlobal('prefix', prefix[1], owner)
          if (/\bimportant\b/.test(rest))
            setGlobal('important', true, owner)
          if (rest.replace(/\bprefix\([a-z]+\)|\bimportant\b/g, '').trim())
            throw new Error(`${owner}: unsupported Tailwind import options: ${options}`)
          rule.remove()
        }
        else {
          if (!id.startsWith('.') || extname(id) !== '.css')
            throw new Error(`${owner}: only relative .css imports and tailwindcss imports are supported: ${id}`)
          const imported = await loadCss(resolve(dirname(path), id), root, owner, [...ancestors, path])
          rule.params = `${JSON.stringify(imported.replaceAll('\\', '/'))}${options ? ` ${options}` : ''}`
        }
      }
      else if (rule.name === 'plugin') {
        throw new Error(`${owner}: @plugin is not supported; use CSS @utility instead`)
      }
      else if (rule.name === 'source' && !/^(?:not\s+)?inline\(/.test(rule.params)) {
        throw new Error(`${owner}: only @source inline(...) is supported; file candidates come from client bundles`)
      }
      else if (rule.name === 'theme') {
        rule.each((node) => {
          if (node.type === 'decl')
            checkDefinition(node.prop, JSON.stringify([rule.params, node.value, node.important]), owner)
        })
      }
      else if (['utility', 'custom-variant'].includes(rule.name)) {
        checkDefinition(`@${rule.name} ${rule.params.split(/[\s(]/)[0]}`, rule.toString(), owner)
      }
    }
    stylesheets.set(path, ast.toString())
    return path
  }
  for (const entry of [...entries].sort((a, b) => a.id.localeCompare(b.id) || a.path.localeCompare(b.path))) {
    const path = await realpath(resolve(entry.path))
    const root = await packageRoot(path, entry.id)
    hash.update(JSON.stringify([entry.id, path]))
    const owned = createHash('sha256').update(JSON.stringify([entry.id, path]))
    // 摘要仍按产物内容寻址，不看 mtime：stat 只用来判断「这份内容是否已经读过」，
    // cp -p、从备份恢复这类「内容变了时间戳更旧」仍会重读，时间戳变了内容没变则复用缓存。
    const files = await bundles(dirname(path))
    const records = await Promise.all(files.map(file => readBundle(file)))
    for (let index = 0; index < files.length; index++) {
      const file = files[index]
      const record = records[index]
      currentFiles.set(file, record)
      if (!digested.has(file)) {
        digested.add(file)
        hash.update(JSON.stringify([file, record.contentHash]))
      }
      owned.update(JSON.stringify([file, record.contentHash]))
      for (const candidate of record.candidates)
        candidates.add(candidate)
    }
    entryDigests[entry.id] = owned.digest('hex')
    const stylesheet = await cssEntry(root, entry.id)
    if (stylesheet) {
      cssImports.push(await loadCss(stylesheet, root, entry.id))
      continue
    }
    const configs = (await readdir(root, { withFileTypes: true })).filter(item => configNamePattern.test(item.name))
    if (configs.length > 1)
      throw new Error(`${entry.id}: multiple Tailwind configs found: ${configs.map(item => item.name).join(', ')}`)
    if (!configs.length)
      continue
    if (!configs[0].isFile())
      throw new Error(`${entry.id}: Tailwind config must be a regular file`)
    if (!configPattern.test(configs[0].name))
      throw new Error(`${entry.id}: unsupported Tailwind config ${configs[0].name}; use .js, .cjs or .mjs`)
    await loadConfig(join(root, configs[0].name), entry.id, root)
  }
  if (!Object.hasOwn(merged, 'darkMode'))
    merged.darkMode = 'class'
  // Tailwind 自带的 theme/utilities 每次编译都读一遍没有意义：进程内读一次即可。
  const theme = await (themeSource ??= readFile(new URL(import.meta.resolve('tailwindcss/theme.css')), 'utf8'))
  const utilities = await (utilitiesSource ??= readFile(new URL(import.meta.resolve('tailwindcss/utilities.css')), 'utf8'))
  hash.update(JSON.stringify([theme, utilities]))
  const digest = hash.digest('hex')
  for (const warning of warnings)
    onWarning?.(warning)
  const remembered = memoryCache.get(digest)
  if (remembered)
    return { css: remembered, digest, entries: entryDigests, files: [...currentFiles.values()] }
  const stored = await readStylesVariant(digest, entryDigests)
  if (stored) {
    remember(digest, stored)
    return { css: stored, digest, entries: entryDigests, files: [...currentFiles.values()] }
  }

  // 样式输入（合并后的配置、CSS 定义、Tailwind 自带的 theme/utilities）不变时，
  // 同一份编译器的候选集只会增长：Tailwind 的 build() 对超集做增量重建，产物与
  // 全量编译逐字节一致；候选集回缩则必须重新 compile()，否则会保留已删除的类。
  const styleKey = createHash('sha256').update(JSON.stringify([
    canonical(merged as Data),
    theme,
    utilities,
    [...stylesheets.entries()].sort(([left], [right]) => left.localeCompare(right)),
    cssImports,
  ])).digest('hex')
  const buildFresh = async (): Promise<string> => {
    const imports = cssImports.map(path => `@import ${JSON.stringify(path.replaceAll('\\', '/'))};`).join('\n')
    const compiler = await compile(`@layer theme, base, components, utilities;\n@layer theme {\n${theme}\n}\n${imports}\n@layer utilities {\n${utilities}\n}\n@config "dsh-taiwind:merged";`, {
      loadModule: async (id) => {
        if (id !== 'dsh-taiwind:merged')
          throw new Error(`Unexpected Tailwind module: ${id}`)
        return { path: id, base: '', module: merged as Config }
      },
      loadStylesheet: async (id) => {
        const path = resolve(id)
        const content = stylesheets.get(path)
        if (content === undefined)
          throw new Error(`Unexpected Tailwind stylesheet: ${id}`)
        return { path, base: dirname(path), content }
      },
    })
    if (compiler.sources.length || (compiler.root !== null && compiler.root !== 'none'))
      throw new Error('Tailwind source(...) directory scanning is not supported; file candidates come from client bundles')
    const css = compiler.build([...candidates])
    reusable = { styleKey, candidates, css, compiler }
    return css
  }
  let css: string
  if (reusable?.styleKey === styleKey) {
    if (sameCandidates(reusable.candidates, candidates)) {
      // 内容摘要变了但候选类名没变（改文案/注释）：产物必然相同。
      css = reusable.css
    }
    else if (isSupersetOf(candidates, reusable.candidates)) {
      css = reusable.compiler.build([...candidates])
      reusable.candidates = candidates
      reusable.css = css
    }
    else {
      // 候选集回缩：复用会让已删除的类继续留在产物里，只能重建编译器。
      css = await buildFresh()
    }
  }
  else {
    css = await buildFresh()
  }
  remember(digest, css)
  return { css, digest, entries: entryDigests, files: [...currentFiles.values()] }
}
