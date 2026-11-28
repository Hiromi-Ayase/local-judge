from heapq import heappop, heappush
import sys

values = iter(map(int, sys.stdin.buffer.read().split()))

n, m, start, goal = (next(values) for _ in range(4))
edges = [[] for _ in range(n)]
for _ in range(m):
    u, v, w = next(values), next(values), next(values)
    edges[u].append((v, w))
distance = [float("inf")] * n
distance[start] = 0
parent = [-1] * n
queue = [(0, start)]
while queue:
    d, u = heappop(queue)
    if d != distance[u]:
        continue
    if u == goal:
        break
    for v, cost in edges[u]:
        if d + cost < distance[v]:
            distance[v] = d + cost
            parent[v] = u
            heappush(queue, (d + cost, v))
if distance[goal] == float("inf"):
    print(-1)
else:
    path = []
    v = goal
    while v != start:
        path.append((parent[v], v))
        v = parent[v]
    print(distance[goal], len(path))
    sys.stdout.writelines(f"{u} {v}\n" for u, v in reversed(path))
