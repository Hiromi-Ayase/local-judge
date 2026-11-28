from decimal import Decimal, MAX_EMAX, MAX_PREC, localcontext
import sys

MOD = 998244353


def convolution(a, b):
    # 各係数を固定幅の十進数として詰めると、多倍長整数の積が畳み込みになる。
    # 係数は非負。最大の内積よりも大きな基数を選び、隣の桁への繰り上がりを防ぐ。
    width = len(str(min(len(a), len(b)) * (MOD - 1) ** 2))

    def pack(poly):
        return Decimal("".join(str(x).zfill(width) for x in reversed(poly)))

    with localcontext() as context:
        context.prec = MAX_PREC
        context.Emax = MAX_EMAX
        product = str(pack(a) * pack(b))
    count = len(a) + len(b) - 1
    digits = product.zfill(width * count)
    return [
        int(digits[i : i + width]) % MOD for i in range(len(digits) - width, -1, -width)
    ]


n = int(input())
factorial = 1
for i in range(1, n + 1):
    factorial = factorial * i % MOD
inv = [1] * (n + 1)
inv[n] = pow(factorial, -1, MOD)
for i in range(n, 0, -1):
    inv[i - 1] = inv[i] * i % MOD
# S(n,k) の包除原理による和を、全ての k について一度の畳み込みで計算する。
a = [pow(i, n, MOD) * inv[i] % MOD for i in range(n + 1)]
b = [(-v) % MOD if i % 2 else v for i, v in enumerate(inv)]
print(*convolution(a, b)[: n + 1])
