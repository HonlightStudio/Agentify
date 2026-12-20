import ts from 'typescript'
import { readFile, readdir, stat } from 'node:fs/promises'
import { relative, join } from 'node:path'
import type { findings } from './index.js'
import type { z } from 'zod'

type Finding = z.infer<typeof findings>
export interface SourceAdapter {
  accepts: (path: string) => boolean
  parse: (file: string, content: string) => Finding[]
}
export const typescriptAdapter: SourceAdapter = {
  accepts: (file) => /\.[cm]?[jt]sx?$/.test(file),
  parse(file, content) {
    const ast = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true)
    const result: Finding[] = []
    function visit(node: ts.Node) {
      if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
        const attrs = ts.isJsxElement(node)
          ? node.openingElement.attributes
          : node.attributes
        if (
          attrs.properties.some(
            (prop) =>
              ts.isJsxAttribute(prop) &&
              (['data-agent-sensitive', 'data-agent-ignore'].includes(
                prop.name.getText(ast),
              ) ||
                /password|secret|token|cc-|payment|cvv|otp/i.test(
                  prop.initializer?.getText(ast) || '',
                )),
          )
        )
          return
      }
      if (
        (ts.isJsxAttribute(node) || ts.isPropertyAssignment(node)) &&
        node.initializer
      ) {
        const key = node.name.getText(ast).replace(/^['"]|['"]$/g, '')
        const init = ts.isJsxExpression(node.initializer)
          ? node.initializer.expression
          : node.initializer
        const kind = ['path', 'route', 'href', 'to'].includes(key)
          ? 'route'
          : key === 'data-agent-action'
            ? 'action'
            : [
                  'data-agent',
                  'data-agent-context',
                  'data-agent-description',
                ].includes(key)
              ? 'hint'
              : key === 'name' &&
                  ts.isJsxAttribute(node) &&
                  ts.isJsxAttributes(node.parent) &&
                  /^(input|select|textarea)$/.test(
                    node.parent.parent.tagName.getText(ast),
                  )
                ? 'field'
                : null
        if (kind && init && ts.isStringLiteralLike(init)) {
          const value = init.text
          if (
            value.length <= 160 &&
            !/(token|password|secret|credit|card|session|@|[a-z\d]{28}|\d{7})/i.test(
              value,
            ) &&
            (kind !== 'route' || /^\/(?!\/)[^?#]*$/.test(value))
          )
            result.push({
              kind,
              value,
              file: relative(process.cwd(), file)
                .replaceAll('\\', '/')
                .slice(-200),
              line:
                ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1,
              source: 'ast',
              confidence: 0.65,
            })
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(ast)
    return result
  },
}
export async function analyzeSources(
  paths: string[],
  adapters: SourceAdapter[] = [typescriptAdapter],
) {
  const results: Finding[] = []
  async function collect(path: string) {
    if ((await stat(path)).isDirectory()) {
      for (const entry of await readdir(path, { withFileTypes: true })) {
        if (
          !entry.isSymbolicLink() &&
          !entry.name.startsWith('.') &&
          !['dist', 'node_modules', 'build'].includes(entry.name)
        )
          await collect(join(path, entry.name))
      }
    } else {
      for (const adapter of adapters)
        if (adapter.accepts(path))
          results.push(...adapter.parse(path, await readFile(path, 'utf8')))
    }
  }
  for (const path of paths) await collect(path)
  return results
}
