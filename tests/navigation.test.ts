import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as ts from 'typescript';

const appDirectory = join(__dirname, '..', 'src', 'app');
const tabsDirectory = join(appDirectory, '(tabs)');

interface RouteFile {
  filePath: string;
  routePath: string;
}

function findRouteFiles(
  directory: string,
  segments: string[] = [],
): RouteFile[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      const nextSegments = entry.name.startsWith('(') &&
        entry.name.endsWith(')')
        ? segments
        : [...segments, entry.name];

      return findRouteFiles(entryPath, nextSegments);
    }

    if (!entry.isFile() || !entry.name.endsWith('.tsx') ||
      entry.name === '_layout.tsx') {
      return [];
    }

    const routeName = entry.name.slice(0, -'.tsx'.length);
    const routeSegments = routeName === 'index'
      ? segments
      : [...segments, routeName];

    return [{
      filePath: entryPath,
      routePath: `/${routeSegments.join('/')}`,
    }];
  });
}

function getConfiguredTabNames(): string[] {
  const filePath = join(tabsDirectory, '_layout.tsx');
  const source = readFileSync(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const names: string[] = [];

  function visit(node: ts.Node) {
    if (
      ts.isJsxSelfClosingElement(node) &&
      ts.isPropertyAccessExpression(node.tagName) &&
      node.tagName.expression.getText(sourceFile) === 'Tabs' &&
      node.tagName.name.text === 'Screen'
    ) {
      for (const attribute of node.attributes.properties) {
        if (
          ts.isJsxAttribute(attribute) &&
          attribute.name.getText(sourceFile) === 'name' &&
          attribute.initializer &&
          ts.isStringLiteral(attribute.initializer)
        ) {
          names.push(attribute.initializer.text);
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return names;
}

function normalizeRouteTarget(target: string): string {
  const segments = target.split('/').filter(Boolean).filter(
    (segment) => !(segment.startsWith('(') && segment.endsWith(')')),
  );

  return `/${segments.join('/')}`;
}

function getLiteralNavigationTargets(source: string): string[] {
  const targets: string[] = [];
  const patterns = [
    /router\.(?:push|replace)\(\s*['"]([^'"]+)['"]/g,
    /pathname:\s*['"]([^'"]+)['"]/g,
    /\bhref=["']([^'"]+)["']/g,
  ];

  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      targets.push(match[1]);
    }
  }

  return targets;
}

function getRouteNavigationTargets(relativePath: string): string[] {
  const source = readFileSync(join(appDirectory, relativePath), 'utf8');

  return getLiteralNavigationTargets(source).map(normalizeRouteTarget);
}

describe('Expo Router navigation structure', () => {
  const routeFiles = findRouteFiles(appDirectory);
  const routePaths = routeFiles.map(({ routePath }) => routePath);

  it('registers only the four required tab screens and matching route files', () => {
    const tabFiles = readdirSync(tabsDirectory)
      .filter((name) => name.endsWith('.tsx') && name !== '_layout.tsx')
      .sort();

    expect(tabFiles).toEqual([
      'alarms.tsx',
      'history.tsx',
      'index.tsx',
      'settings.tsx',
    ]);
    expect(getConfiguredTabNames()).toEqual([
      'index',
      'history',
      'alarms',
      'settings',
    ]);
  });

  it('registers onboarding and Focus routes outside the tab directory', () => {
    expect(routePaths).toEqual(expect.arrayContaining([
      '/',
      '/onboarding',
      '/focus/setup',
      '/focus/running',
      '/focus/result',
    ]));
    expect(readdirSync(tabsDirectory)).not.toContain('onboarding');
    expect(readdirSync(tabsDirectory)).not.toContain('focus');
    expect(routePaths).not.toContain('/onboarding/welcome');
  });

  it('declares the expected Home, onboarding, and Focus route transitions', () => {
    expect(getRouteNavigationTargets(join('(tabs)', 'index.tsx')))
      .toContain('/focus/setup');
    expect(getRouteNavigationTargets(join('onboarding', 'index.tsx')))
      .toContain('/');
    expect(getRouteNavigationTargets(join('focus', 'setup.tsx')))
      .toEqual(expect.arrayContaining(['/', '/focus/running']));
    expect(getRouteNavigationTargets(join('focus', 'running.tsx')))
      .toContain('/focus/result');
    expect(getRouteNavigationTargets(join('focus', 'result.tsx')))
      .toEqual(expect.arrayContaining(['/', '/focus/setup']));
  });

  it('has unique route paths and resolvable literal navigation destinations', () => {
    expect(new Set(routePaths).size).toBe(routePaths.length);

    const registeredPaths = new Set(routePaths);
    const unresolvedTargets = routeFiles.flatMap(({ filePath }) => {
      const source = readFileSync(filePath, 'utf8');

      return getLiteralNavigationTargets(source)
        .map(normalizeRouteTarget)
        .filter((target) => !registeredPaths.has(target));
    });

    expect(unresolvedTargets).toEqual([]);
  });

  it('wires the persisted first-launch gate and onboarding completion', () => {
    const layout = readFileSync(join(appDirectory, '_layout.tsx'), 'utf8');
    const onboarding = readFileSync(
      join(appDirectory, 'onboarding', 'index.tsx'),
      'utf8',
    );
    const focusRunning = readFileSync(
      join(appDirectory, 'focus', 'running.tsx'),
      'utf8',
    );

    expect(layout).toContain('getSafeRouteTarget');
    expect(layout).toContain('router.replace(target)');
    expect(onboarding).toContain('onboarding_done: true');
    expect(onboarding).toContain("router.replace('/(tabs)')");
    expect(focusRunning).toContain('BackHandler.addEventListener');
  });
});
