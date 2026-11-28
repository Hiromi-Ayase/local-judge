import sys

values = iter(map(int, sys.stdin.buffer.read().split()))

n, q = next(values), next(values)
tree = [0] + [next(values) for _ in range(n)]
# tree[i] は i で終わる長さ i & -i の区間の和。
for i in range(1, n + 1):
    parent = i + (i & -i)
    if parent <= n:
        tree[parent] += tree[i]


def prefix(i):
    total = 0
    while i:
        total += tree[i]
        i -= i & -i
    return total


answers = []
for _ in range(q):
    kind, a, b = next(values), next(values), next(values)
    if kind == 0:
        i = a + 1
        while i <= n:
            tree[i] += b
            i += i & -i
    else:
        answers.append(str(prefix(b) - prefix(a)))
sys.stdout.write("\n".join(answers))
