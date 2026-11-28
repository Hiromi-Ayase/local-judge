import sys

values = iter(map(int, sys.stdin.buffer.read().split()))

n = next(values)
total = 1  # 空列を含む。
ending = {}
for x in values:
    old = total
    total = (2 * total - ending.get(x, 0)) % 998244353
    ending[x] = old
print((total - 1) % 998244353)
