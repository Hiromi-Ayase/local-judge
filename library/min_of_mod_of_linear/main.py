import sys

values = iter(map(int, sys.stdin.buffer.read().split()))


def minimum(n, m, a, b):
    best = b
    while a:
        if 2 * a > m:
            b = (b + a * (n - 1)) % m
            a = m - a
        best = min(best, b)
        wraps = (a * (n - 1) + b) // m
        if not wraps:
            break
        # 各周回で初めて m の倍数を越えた項だけが最小値の候補。
        n, m, a, b = wraps, a, -m % a, (b - m) % a
        best = min(best, b)
    return best


for _ in range(next(values)):
    print(minimum(next(values), next(values), next(values), next(values)))
