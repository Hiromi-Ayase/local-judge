import sys

values = iter(map(int, sys.stdin.buffer.read().split()))


def floor_sum(n, m, a, b):
    total = 0
    while True:
        total += n * (n - 1) // 2 * (a // m) + n * (b // m)
        a, b = a % m, b % m
        height = a * n + b
        if height < m:
            return total
        n, b = divmod(height, m)
        a, m = m, a


for _ in range(next(values)):
    print(floor_sum(next(values), next(values), next(values), next(values)))
