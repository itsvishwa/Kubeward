/**
 * Tests for the command tokenizer, normalizer and matcher.
 * Each "accepts" case is a real way a CKA candidate might type a correct answer.
 */
import { describe, expect, it } from 'vitest'
import { matchCommand, multisetDiff } from './match.js'
import { commandKey, commandTokens, normalizeCommand } from './normalize.js'
import { tokenize, TokenizeError } from './tokenize.js'

const words = (s: string) => tokenize(s).map((t) => t.value)
const key = (s: string) => commandKey(normalizeCommand(s))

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

  it('treats --verb and --resource as unordered sets, comma-separated or repeated', () => {
    const a = key('kubectl create role r --verb=get,list,watch --resource=pods,deploy')
    expect(key('k create role r --verb=watch,get --verb list --resource=deployments,po')).toBe(a)
    expect(key('kubectl create role r --verb=get,list --resource=pods,deploy')).not.toBe(a)
  })

  it('reads expose -l as --labels and knows Gateway API short names', () => {
    expect(seg('kubectl expose deploy web --port=80 -l tier=web').flags).toContain(
      '--labels=tier=web',
    )
    expect(key('k get gtw,gc -A')).toBe(key('kubectl get gateways,gatewayclasses -A'))
  })

  it('ignores a trailing slash on kubectl directory paths', () => {
    expect(key('k apply -k overlays/prod/')).toBe(key('kubectl apply -k overlays/prod'))
    expect(key('kubectl kustomize overlays/prod/')).toBe(key('kubectl kustomize overlays/prod'))
    expect(key('kubectl apply -f /')).not.toBe(key('kubectl apply -f /x'))
  })

  it('treats --flag=true as the bare boolean flag', () => {
    expect(key('kubectl logs api --previous=true')).toBe(key('kubectl logs api -p'))
    expect(key('kubectl logs api --previous=false')).not.toBe(key('kubectl logs api -p'))
  })

  it('reads a short value flag with its value attached', () => {
    expect(key('k run web --image=nginx --dry-run=client -oyaml')).toBe(
      key('kubectl run web --image=nginx --dry-run=client -o yaml'),
    )
    expect(key(`k get po -ojsonpath='{.items[*].metadata.name}'`)).toBe(
      key(`kubectl get pods -o jsonpath='{.items[*].metadata.name}'`),
    )
    expect(key('kubectl exec -it web -- sh')).toBe(key('kubectl exec web -i -t -- sh'))
  })

  it('ignores the .service suffix of systemd units', () => {
    expect(key('sudo systemctl restart kubelet.service')).toBe(key('systemctl restart kubelet'))
    expect(key('journalctl -u kubelet.service')).toBe(key('journalctl --unit kubelet'))
  })

  it('treats a comma list of resource types as a set', () => {
    expect(key('k get pvc,pv')).toBe(key('kubectl get persistentvolumes,persistentvolumeclaims'))
  })

  it('compares --patch JSON regardless of spacing, and maps patch -p', () => {
    const a = key(`kubectl patch pv pv1 -p '{"spec":{"persistentVolumeReclaimPolicy":"Retain"}}'`)
    expect(
      key(`k patch pv/pv1 --patch '{ "spec": { "persistentVolumeReclaimPolicy": "Retain" } }'`),
    ).toBe(a)
    expect(
      key(`kubectl patch pv pv1 -p '{"spec":{"persistentVolumeReclaimPolicy":"Delete"}}'`),
    ).not.toBe(a)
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
