import sys

values = iter(map(int, sys.stdin.buffer.read().split()))

n, q = next(values), next(values)
lines = [(next(values), next(values)) for _ in range(n)]
queries = []
xs = set()
for _ in range(q):
    kind, x = next(values), next(values)
    if kind == 0:
        queries.append((x, next(values)))
    else:
        xs.add(x)
        queries.append((x,))
xs = sorted(xs)
tree = [None] * (4 * len(xs))


def insert(line):
    i, l, r = 1, 0, len(xs)
    while l < r:
        other = tree[i]
        if other is None:
            tree[i] = line
            return
        mid = (l + r) // 2
        a, b = line
        c, d = other
        if a * xs[mid] + b < c * xs[mid] + d:
            tree[i], line = line, other
            a, b, c, d = c, d, a, b
        # 中央で負けた直線が勝てる側だけを調べる。
        if a * xs[l] + b < c * xs[l] + d:
            i, r = 2 * i, mid
        elif a * xs[r - 1] + b < c * xs[r - 1] + d:
            i, l = 2 * i + 1, mid
        else:
            return


def minimum(x):
    i, l, r = 1, 0, len(xs)
    best = 10**30
    while tree[i] is not None:
        a, b = tree[i]
        best = min(best, a * x + b)
        if r - l == 1:
            break
        mid = (l + r) // 2
        if x < xs[mid]:
            i, r = 2 * i, mid
        else:
            i, l = 2 * i + 1, mid
    return best


for line in lines:
    insert(line)
answers = []
for query in queries:
    if len(query) == 2:
        insert(query)
    else:
        answers.append(str(minimum(query[0])))
sys.stdout.write("\n".join(answers))
