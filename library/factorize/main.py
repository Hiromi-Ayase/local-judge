from math import gcd
from random import Random
import sys

values = iter(map(int, sys.stdin.buffer.read().split()))

random = Random(42)


def is_prime(n):
    if n < 2 or n % 2 == 0:
        return n == 2
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2
        s += 1
    for base in (2, 325, 9375, 28178, 450775, 9780504, 1795265022):
        if base % n == 0:
            continue
        x = pow(base, d, n)
        if x == 1 or x == n - 1:
            continue
        for _ in range(s - 1):
            x = x * x % n
            if x == n - 1:
                break
        else:
            return False
    return True


def divisor(n):
    if n % 2 == 0:
        return 2
    while True:
        x = random.randrange(1, n)
        c = random.randrange(1, n)
        steps = 1
        g = 1
        while g == 1:
            y = x
            for _ in range(steps):
                x = (x * x + c) % n
            # 差の積をまとめて gcd にかける。
            for start in range(0, steps, 64):
                product = 1
                previous = x
                for _ in range(min(64, steps - start)):
                    x = (x * x + c) % n
                    product = product * (x - y) % n
                g = gcd(product, n)
                if g != 1:
                    break
            steps *= 2
        if g == n:
            while True:
                previous = (previous * previous + c) % n
                g = gcd(previous - y, n)
                if g != 1:
                    break
        if g != n:
            return g


def factors(n):
    if n == 1:
        return []
    if is_prime(n):
        return [n]
    d = divisor(n)
    return factors(d) + factors(n // d)


for _ in range(next(values)):
    answer = sorted(factors(next(values)))
    print(len(answer), *answer)
