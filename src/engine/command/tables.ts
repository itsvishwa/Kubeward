/**
 * Knowledge tables for the command normalizer: which short flags mean which
 * long flags, which flags are boolean (take no value), and the aliases of
 * Kubernetes resource types.
 *
 * Why this matters: `kubectl get po -n dev` and `kubectl get pods --namespace=dev`
 * are the same command, and players must get credit for either. Whether a flag
 * is boolean also decides how `--flag word` is read: as a flag value, or as a
 * flag followed by a positional argument.
 *
 * Tables are deliberately limited to commands that appear on the CKA exam.
 * Anything unknown falls back to generic rules (see normalize.ts).
 */

/** Flag knowledge for one program (kubectl, helm, etcdctl …). */
export interface ProgramFlags {
  /** Short flag letter → long flag name, e.g. `n` → `namespace`. */
  short: Record<string, string>
  /** Long flag names that never take a separate value argument. */
  boolean: ReadonlySet<string>
  /**
   * Per-subcommand overrides of `short`, for letters whose meaning depends on
   * the verb (e.g. `kubectl logs -p` is `--previous`, `-f` is `--follow`).
   */
  shortByVerb?: Record<string, Record<string, string>>
}

const KUBECTL: ProgramFlags = {
  short: {
    n: 'namespace',
    o: 'output',
    l: 'selector',
    f: 'filename',
    A: 'all-namespaces',
    i: 'stdin',
    t: 'tty',
    c: 'container',
    w: 'watch',
    R: 'recursive',
    k: 'kustomize',
    L: 'label-columns',
  },
  shortByVerb: {
    logs: { p: 'previous', f: 'follow' },
    patch: { p: 'patch' },
    // `kubectl expose -l` sets the new Service's labels, not a selector.
    expose: { l: 'labels' },
  },
  boolean: new Set([
    'all',
    'all-containers',
    'all-namespaces',
    'delete-emptydir-data',
    'disable-eviction',
    // `--dry-run` takes its value only via "=" (`--dry-run=client`), so the
    // next word is never its value. Real kubectl behaves the same way.
    'dry-run',
    'follow',
    'force',
    'ignore-daemonsets',
    'insecure-skip-tls-verify',
    'local',
    'no-headers',
    'now',
    'overwrite',
    'previous',
    'quiet',
    'record',
    'recursive',
    'rm',
    'show-kind',
    'show-labels',
    'stdin',
    'timestamps',
    'tty',
    'wait',
    'watch',
    'watch-only',
  ]),
}

const HELM: ProgramFlags = {
  short: { n: 'namespace', f: 'values', A: 'all-namespaces', i: 'install', o: 'output' },
  boolean: new Set([
    'all-namespaces',
    'atomic',
    'create-namespace',
    'debug',
    'devel',
    'dry-run',
    'force',
    'install',
    'reset-values',
    'reuse-values',
    'wait',
  ]),
}

const ETCDCTL: ProgramFlags = {
  short: { w: 'write-out' },
  boolean: new Set(['insecure-skip-tls-verify']),
}

const KUBEADM: ProgramFlags = {
  short: {},
  boolean: new Set(['dry-run', 'print-join-command', 'upload-certs', 'force', 'yes']),
}

const JOURNALCTL: ProgramFlags = {
  short: { u: 'unit', f: 'follow', x: 'catalog', e: 'pager-end', n: 'lines', r: 'reverse' },
  boolean: new Set(['follow', 'catalog', 'pager-end', 'no-pager', 'reverse']),
}

const SYSTEMCTL: ProgramFlags = {
  short: { a: 'all' },
  boolean: new Set(['all', 'now', 'no-pager']),
}

const CRICTL: ProgramFlags = {
  short: { a: 'all', f: 'follow', q: 'quiet', n: 'namespace' },
  boolean: new Set(['all', 'follow', 'quiet']),
}

/** Flag tables by program name. Programs not listed here use {@link GENERIC_FLAGS}. */
export const PROGRAM_FLAGS: Record<string, ProgramFlags> = {
  kubectl: KUBECTL,
  helm: HELM,
  etcdctl: ETCDCTL,
  etcdutl: ETCDCTL,
  kubeadm: KUBEADM,
  journalctl: JOURNALCTL,
  systemctl: SYSTEMCTL,
  crictl: CRICTL,
}

/** Fallback for unknown programs: no short-flag mapping, no known boolean flags. */
export const GENERIC_FLAGS: ProgramFlags = { short: {}, boolean: new Set() }

/** Program aliases players commonly use. `k` is the standard CKA exam alias for kubectl. */
export const PROGRAM_ALIASES: Record<string, string> = { k: 'kubectl' }

/**
 * Resource type aliases → canonical plural name. Short names follow
 * `kubectl api-resources`; singular and plural forms are accepted too.
 */
const RESOURCE_ALIASES: Record<string, string[]> = {
  pods: ['po', 'pod'],
  services: ['svc', 'service'],
  deployments: ['deploy', 'deployment'],
  replicasets: ['rs', 'replicaset'],
  daemonsets: ['ds', 'daemonset'],
  statefulsets: ['sts', 'statefulset'],
  jobs: ['job'],
  cronjobs: ['cj', 'cronjob'],
  configmaps: ['cm', 'configmap'],
  secrets: ['secret'],
  namespaces: ['ns', 'namespace'],
  nodes: ['no', 'node'],
  persistentvolumes: ['pv', 'persistentvolume'],
  persistentvolumeclaims: ['pvc', 'persistentvolumeclaim'],
  storageclasses: ['sc', 'storageclass'],
  serviceaccounts: ['sa', 'serviceaccount'],
  ingresses: ['ing', 'ingress'],
  ingressclasses: ['ingressclass'],
  networkpolicies: ['netpol', 'networkpolicy'],
  endpoints: ['ep'],
  endpointslices: ['endpointslice'],
  events: ['ev', 'event'],
  roles: ['role'],
  rolebindings: ['rolebinding'],
  clusterroles: ['clusterrole'],
  clusterrolebindings: ['clusterrolebinding'],
  horizontalpodautoscalers: ['hpa', 'horizontalpodautoscaler'],
  customresourcedefinitions: ['crd', 'crds', 'customresourcedefinition'],
  priorityclasses: ['pc', 'priorityclass'],
  resourcequotas: ['quota', 'resourcequota'],
  limitranges: ['limits', 'limitrange'],
  poddisruptionbudgets: ['pdb', 'poddisruptionbudget'],
  replicationcontrollers: ['rc', 'replicationcontroller'],
  certificatesigningrequests: ['csr', 'certificatesigningrequest'],
  leases: ['lease'],
  gateways: ['gtw', 'gateway'],
  gatewayclasses: ['gc', 'gatewayclass'],
  httproutes: ['httproute'],
}

/** Flattened lookup: every alias (and the canonical name itself) → canonical plural. */
export const RESOURCE_CANONICAL: ReadonlyMap<string, string> = new Map(
  Object.entries(RESOURCE_ALIASES).flatMap(([canonical, aliases]) => [
    [canonical, canonical] as const,
    ...aliases.map((a) => [a, canonical] as const),
  ]),
)

/**
 * kubectl verbs that accept both `TYPE NAME` and `TYPE/NAME`. For these,
 * `deploy/web` is split into `deployments web` so both spellings match.
 * (Not `logs` or `exec`: they accept only `TYPE/NAME`.)
 */
export const KUBECTL_SPLIT_TYPE_NAME_VERBS: ReadonlySet<string> = new Set([
  'annotate',
  'autoscale',
  'delete',
  'describe',
  'edit',
  'expose',
  'get',
  'label',
  'patch',
  'rollout',
  'scale',
  'set',
  'taint',
])

/** kubectl flags whose *value* is a comma list of resource types, e.g. `--resource=po,deploy`. */
export const KUBECTL_RESOURCE_VALUE_FLAGS: ReadonlySet<string> = new Set(['resource'])

/**
 * kubectl flags whose value is an unordered set: comma-separated or repeated,
 * in any order (`--verb=get,list` = `--verb=list --verb=get`). They are merged
 * into one sorted list before comparing.
 */
export const KUBECTL_SET_VALUE_FLAGS: ReadonlySet<string> = new Set([
  'verb',
  'resource',
  'resource-name',
  'non-resource-url',
  // ResourceQuota limits: `--hard=pods=10,requests.cpu=4`
  'hard',
])

/** kubectl flags whose value is JSON (compared after parsing, so spacing doesn't matter). */
export const KUBECTL_JSON_VALUE_FLAGS: ReadonlySet<string> = new Set(['patch', 'overrides'])

/** kubectl flags whose value is a file or directory path (a trailing slash is ignored). */
export const KUBECTL_PATH_VALUE_FLAGS: ReadonlySet<string> = new Set(['filename', 'kustomize'])
