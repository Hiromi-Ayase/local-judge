import sys

MOD = 998244353


def main():
    values = iter(map(int, sys.stdin.buffer.read().split()))
    n, q = next(values), next(values)
    height = (n - 1).bit_length()
    size = 1 << height
    sums = [0] * (2 * size)
    sums[size : size + n] = [next(values) for _ in range(n)]
    for i in range(size - 1, 0, -1):
        sums[i] = (sums[2 * i] + sums[2 * i + 1]) % MOD
    mul, add = [1] * size, [0] * size

    def apply(i, width, a, b):
        sums[i] = (a * sums[i] + b * width) % MOD
        if i < size:
            mul[i] = a * mul[i] % MOD
            add[i] = (a * add[i] + b) % MOD

    def push(i, child_width):
        a, b = mul[i], add[i]
        if a != 1 or b:
            apply(2 * i, child_width, a, b)
            apply(2 * i + 1, child_width, a, b)
            mul[i], add[i] = 1, 0

    answers = []
    for _ in range(q):
        kind, l, r = next(values), size + next(values), size + next(values)
        # 端点で分割する区間だけ、保留していた写像を上から伝える。
        left, right = l, r
        for h in range(height, 0, -1):
            if l >> h << h != l:
                push(l >> h, 1 << (h - 1))
            if r >> h << h != r:
                push((r - 1) >> h, 1 << (h - 1))

        if kind == 0:
            a, b = next(values), next(values)
            width = 1
            while l < r:
                if l & 1:
                    apply(l, width, a, b)
                    l += 1
                if r & 1:
                    r -= 1
                    apply(r, width, a, b)
                l //= 2
                r //= 2
                width *= 2
            for h in range(1, height + 1):
                if left >> h << h != left:
                    i = left >> h
                    sums[i] = (sums[2 * i] + sums[2 * i + 1]) % MOD
                if right >> h << h != right:
                    i = (right - 1) >> h
                    sums[i] = (sums[2 * i] + sums[2 * i + 1]) % MOD
        else:
            total = 0
            while l < r:
                if l & 1:
                    total += sums[l]
                    l += 1
                if r & 1:
                    r -= 1
                    total += sums[r]
                l //= 2
                r //= 2
            answers.append(str(total % MOD))
    sys.stdout.write("\n".join(answers))


main()
