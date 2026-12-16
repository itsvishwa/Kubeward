/**
 * Tests for the command tokenizer, normalizer and matcher.
 * Each "accepts" case is a real way a CKA candidate might type a correct answer.
 */
import { describe, expect, it } from 'vitest'
import { matchCommand, multisetDiff } from './match'
import { commandTokens, normalizeCommand } from './normalize'
import { tokenize, TokenizeError } from './tokenize'

const words = (s: string) => tokenize(s).map((t) => t.value)

describe('tokenize', () => {
  it('splits on whitespace', () => {
    expect(words('kubectl  get   pods')).toEqual(['kubectl', 'get', 'pods'])
  })

  it('keeps quoted strings together and strips the quotes', () => {
    expect(words(`kubectl get po -o jsonpath='{.items[*].metadata.name}'`)).toEqual([
      'kubectl',
      'get',
      'po',
      '-o',
      'jsonpath={.items[*].metadata.name}',
    ])
    expect(words('echo "a \\"b\\" c"')).toEqual(['echo', 'a "b" c'])
  })

  it('recognises operators with and without spaces', () => {
    expect(tokenize('a|b && c >> f').map((t) => `${t.kind}:${t.value}`)).toEqual([
      'word:a',
      'op:|',
      'word:b',
      'op:&&',
      'word:c',
      'op:>>',
      'word:f',
    ])
  })

  it('throws on unclosed quotes', () => {
    expect(() => tokenize(`echo 'oops`)).toThrow(TokenizeError)
    expect(() => tokenize(`echo "oops`)).toThrow(TokenizeError)
  })
})

describe('normalizeCommand', () => {
  const seg = (s: string) => normalizeCommand(s).segments[0]!

  it('expands the k alias and short flags', () => {
    expect(seg('k get po -n dev')).toEqual({
      env: [],
      program: 'kubectl',
      positionals: ['get', 'pods'],
      flags: ['--namespace=dev'],
    })
  })

  it('treats --flag=value and --flag value the same', () => {
    expect(seg('kubectl run x --image nginx')).toEqual(seg('kubectl run x --image=nginx'))
  })

  it('does not let boolean flags swallow the next word', () => {
    expect(seg('kubectl drain --ignore-daemonsets node01').positionals).toEqual(['drain', 'node01'])
  })

  it('expands bundled boolean shorts', () => {
    expect(seg('kubectl exec -it web -- sh').flags).toEqual(['--stdin', '--tty'])
  })

  it('keeps everything after -- literal', () => {
    expect(seg('kubectl run b --image=busybox -- sleep 3600 -n x').positionals).toEqual([
      'run',
      'b',
      '--',
      'sleep',
      '3600',
      '-n',
      'x',
    ])
  })

  it('uses verb-specific shorts (logs -p is --previous)', () => {
    expect(seg('kubectl logs api -p').flags).toEqual(['--previous'])
  })

  it('reads env prefixes and drops sudo', () => {
    const s = seg('sudo ETCDCTL_API=3 etcdctl snapshot save /tmp/a.db')
    expect(s.env).toEqual(['ETCDCTL_API=3'])
    expect(s.program).toBe('etcdctl')
  })

  it('splits TYPE/NAME only for verbs that accept TYPE NAME', () => {
    expect(seg('kubectl get deploy/web').positionals).toEqual(['get', 'deployments', 'web'])
    expect(seg('kubectl logs deploy/web').positionals).toEqual(['logs', 'deployments/web'])
  })

  it('canonicalises comma lists of resources, including in --resource', () => {
    expect(seg('kubectl get po,svc').positionals).toEqual(['get', 'pods,services'])
    expect(seg('kubectl create role r --verb=get --resource=po').flags).toContain('--resource=pods')
  })

  it('drops ignored flags', () => {
    const n = normalizeCommand('kubectl run x --image=nginx --dry-run=client -o yaml', {
      ignoreFlags: ['dry-run', 'output'],
    })
    expect(n.segments[0]!.flags).toEqual(['--image=nginx'])
  })

  it('handles pipelines segment by segment', () => {
    const n = normalizeCommand('k get po -o name | wc -l')
    expect(n.ops).toEqual(['|'])
    expect(commandTokens(n)).toEqual(['kubectl', 'get', 'pods', '--output=name', '|', 'wc', '-l'])
  })
})

describe('matchCommand: accepts equivalent spellings', () => {
  const cases: [typed: string, expected: string][] = [
    [
      'k create deploy web --replicas 3 --image=nginx:1.27',
      'kubectl create deployment web --image=nginx:1.27 --replicas=3',
    ],
    ['kubectl scale deploy/web --replicas=5', 'kubectl scale deployment web --replicas=5'],
    ['kubectl -n kube-system get pods', 'kubectl get po -n kube-system'],
    ['kubectl get pods --namespace=dev', 'kubectl get pods -n dev'],
    ['journalctl -u kubelet', 'journalctl --unit=kubelet'],
    ['kubectl logs api -p', 'kubectl logs api --previous'],
    ['kubectl exec -ti web -- sh', 'kubectl exec -it web -- sh'],
    ['  kubectl   get   nodes  ', 'kubectl get nodes'],
    ['kubectl get pods -A', 'kubectl get pods --all-namespaces'],
    [
      'helm install web bitnami/nginx -n web --create-namespace',
      'helm install web bitnami/nginx --create-namespace --namespace web',
    ],
  ]

  it.each(cases)('%s', (typed, expected) => {
    expect(matchCommand(typed, [expected]).correct).toBe(true)
  })

  it('accepts any of several answers', () => {
    const r = matchCommand('kubectl rollout undo deploy/web', [
      'kubectl rollout undo deployment web --to-revision=1',
      'kubectl rollout undo deployment web',
    ])
    expect(r.correct).toBe(true)
    expect(r.closest).toBe('kubectl rollout undo deployment web')
  })
})

describe('matchCommand: rejects and explains', () => {
  it('reports missing and extra flags against the closest answer', () => {
    const r = matchCommand('kubectl create deployment web --image=nginx', [
      'kubectl create deployment web --image=nginx --replicas=3',
    ])
    expect(r.correct).toBe(false)
    expect(r.missing).toEqual(['--replicas=3'])
    expect(r.extra).toEqual([])
  })

  it('reports a wrong value as one missing and one extra token', () => {
    const r = matchCommand('kubectl scale deployment web --replicas=4', [
      'kubectl scale deployment web --replicas=5',
    ])
    expect(r.missing).toEqual(['--replicas=5'])
    expect(r.extra).toEqual(['--replicas=4'])
  })

  it('flags positional order mistakes', () => {
    const r = matchCommand('kubectl get web deployments', ['kubectl get deployments web'])
    expect(r.correct).toBe(false)
    expect(r.orderMismatch).toBe(true)
  })

  it('picks the closest of several answers', () => {
    const r = matchCommand('kubectl expose deploy web --port=80', [
      'kubectl run x --image=y',
      'kubectl expose deployment web --port=80 --target-port=8080',
    ])
    expect(r.closest).toContain('expose')
    expect(r.missing).toEqual(['--target-port=8080'])
  })

  it('returns a parse error instead of throwing', () => {
    const r = matchCommand(`kubectl get po -o jsonpath='{`, ['kubectl get po'])
    expect(r.correct).toBe(false)
    expect(r.parseError).toMatch(/quote/)
  })

  it('does not treat a different namespace as correct', () => {
    expect(matchCommand('kubectl get po -n prod', ['kubectl get po -n dev']).correct).toBe(false)
  })
})

describe('multisetDiff', () => {
  it('respects duplicates', () => {
    expect(multisetDiff(['a', 'a', 'b'], ['a', 'c'])).toEqual({ missing: ['a', 'b'], extra: ['c'] })
  })
})
