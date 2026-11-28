from bisect import bisect_left
import sys

values = iter(map(int, sys.stdin.buffer.read().split()))

n = next(values)
tails, last = [], []
previous = [-1] * n
for i, x in enumerate(values):
    k = bisect_left(tails, x)
    if k:
        previous[i] = last[k - 1]
    if k == len(tails):
        tails.append(x)
        last.append(i)
    else:
        tails[k], last[k] = x, i
indices = []
i = last[-1]
while i != -1:
    indices.append(i)
    i = previous[i]
print(len(indices))
print(*reversed(indices))
