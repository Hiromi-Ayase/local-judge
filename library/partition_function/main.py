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


def inverse(f):
    g = [pow(f[0], -1, MOD)]
    while len(g) < len(f):
        m = min(2 * len(g), len(f))
        # g (2 - f g) は正しい係数の数を倍にする。
        error = [(-x) % MOD for x in convolution(f[:m], g)[:m]]
        error[0] = (error[0] + 2) % MOD
        g = convolution(g, error)[:m]
    return g


n = int(input())
# 五角数定理で分母の非零項を列挙し、逆数の係数として分割数を求める。
denominator = [1] + [0] * n
k = 1
while k * (3 * k - 1) // 2 <= n:
    left = k * (3 * k - 1) // 2
    right = left + k
    sign = MOD - 1 if k % 2 else 1
    denominator[left] = sign
    if right <= n:
        denominator[right] = sign
    k += 1
print(*inverse(denominator))
