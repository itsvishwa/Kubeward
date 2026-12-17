/**
 * Display names for question topics.
 *
 * Questions store a short topic id (`pv-pvc`, `crds-operators`); players see
 * these readable names instead. Ids stay as they are, so saves and filters
 * keep working.
 */

/** Every topic id in the question bank, with its display name. */
export const TOPIC_NAMES: Readonly<Record<string, string>> = {
  'access-modes': 'Access modes',
  autoscaling: 'Autoscaling',
  certificates: 'Certificates',
  components: 'Cluster components',
  config: 'ConfigMaps & Secrets',
  'crds-operators': 'CRDs & operators',
  deployments: 'Deployments',
  dns: 'DNS',
  etcd: 'etcd',
  'extension-interfaces': 'CRI, CNI & CSI',
  'gateway-api': 'Gateway API',
  'ha-control-plane': 'HA control plane',
  helm: 'Helm',
  ingress: 'Ingress',
  kubeadm: 'kubeadm',
  'kubeadm-upgrade': 'kubeadm upgrades',
  kubeconfig: 'kubeconfig',
  'kubectl-skills': 'kubectl skills',
  kustomize: 'Kustomize',
  logs: 'Logs',
  monitoring: 'Monitoring',
  'network-policy': 'Network policies',
  nodes: 'Nodes',
  'pod-networking': 'Pod networking',
  pods: 'Pods',
  ports: 'Ports',
  'pv-pvc': 'PVs & PVCs',
  rbac: 'RBAC',
  'reclaim-policies': 'Reclaim policies',
  resources: 'Requests & limits',
  rollouts: 'Rollouts',
  scheduling: 'Scheduling',
  'self-healing': 'Self-healing',
  services: 'Services',
  'services-networking': 'Service networking',
  'static-pods': 'Static pods',
  'storage-classes': 'StorageClasses',
  'taints-tolerations': 'Taints & tolerations',
  volumes: 'Volumes',
}

/** The readable name of a topic id; unknown ids are tidied up as a fallback. */
export function topicName(topic: string): string {
  return TOPIC_NAMES[topic] ?? topic.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())
}
