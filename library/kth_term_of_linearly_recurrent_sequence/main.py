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


values = iter(map(int, sys.stdin.buffer.read().split()))
d, k = next(values), next(values)
a = [next(values) for _ in range(d)]
q = [1] + [(-c) % MOD for c in values]
if k < d:
    print(a[k])
else:
    p = convolution(a, q)[:d]
    while k:
        # Q(x)Q(-x) は偶数次だけ。分子では k と同じ偶奇の項を残す。
        reflected = [(-v) % MOD if i % 2 else v for i, v in enumerate(q)]
        p = convolution(p, reflected)[k % 2 :: 2]
        q = convolution(q, reflected)[::2]
        k //= 2
    print(p[0] * pow(q[0], -1, MOD) % MOD)
