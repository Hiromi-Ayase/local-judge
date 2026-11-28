import sys

values = iter(map(int, sys.stdin.buffer.read().split()))

n, m = next(values), next(values)
neighbors = [0] * n
for _ in range(m):
    u, v = next(values), next(values)
    neighbors[u] |= 1 << v
    neighbors[v] |= 1 << u


def search(available, chosen):
    global best
    if chosen.bit_count() + available.bit_count() <= best.bit_count():
        return
    if not available:
        best = chosen
        return
    # 孤立頂点は必ず選べる。残りは一頂点を選ぶ場合と捨てる場合に分岐する。
    bit = available & -available
    v = bit.bit_length() - 1
    rest = available ^ bit
    search(rest & ~neighbors[v], chosen | bit)
    if rest & neighbors[v]:
        search(rest, chosen)


best = 0
search((1 << n) - 1, 0)
print(best.bit_count())
print(*(v for v in range(n) if best >> v & 1))
