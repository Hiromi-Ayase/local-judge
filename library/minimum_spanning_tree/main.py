import sys

values = iter(map(int, sys.stdin.buffer.read().split()))

n, m = next(values), next(values)
edges = []
for index in range(m):
    u, v, cost = next(values), next(values), next(values)
    edges.append((cost, u, v, index))
parent = [-1] * n


def root(v):
    while parent[v] >= 0:
        p = parent[v]
        if parent[p] >= 0:
            parent[v] = parent[p]
        v = p
    return v


total = 0
chosen = []
for cost, u, v, index in sorted(edges):
    u, v = root(u), root(v)
    if u == v:
        continue
    if parent[u] > parent[v]:
        u, v = v, u
    parent[u] += parent[v]
    parent[v] = u
    total += cost
    chosen.append(index)
print(total)
print(*chosen)
