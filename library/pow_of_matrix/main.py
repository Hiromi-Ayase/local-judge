import sys
from operator import mul
from struct import Struct

MOD = 998244353


def main():
    values = iter(map(int, sys.stdin.buffer.read().split()))
    n, exponent = next(values), next(values)
    matrix = [[next(values) for _ in range(n)] for _ in range(n)]
    identity = [[int(i == j) for j in range(n)] for i in range(n)]
    # 各列を 9 バイトの桁に詰める。N (MOD - 1)² < 2^72 なので内積は隣の桁へはみ出さない。
    pack_row = Struct("<" + "I5x" * n).pack
    unpack_cells = Struct("<QB").iter_unpack
    high_weight = pow(2, 64, MOD)

    def multiply(left, right):
        packed = [int.from_bytes(pack_row(*row), "little") for row in right]
        result = []
        for row in left:
            raw = sum(map(mul, row, packed)).to_bytes(9 * n, "little")
            result.append(
                [(low + high * high_weight) % MOD for low, high in unpack_cells(raw)]
            )
        return result

    if exponent == 0:
        answer = identity
    else:
        # 3 ビットずつ読むと、二進法よりも行列乗算の回数を減らせる。
        bits = bin(exponent)[2:]
        odd = [matrix]
        if len(bits) >= 3:
            square = multiply(matrix, matrix)
            for _ in range(3):
                odd.append(multiply(odd[-1], square))
        answer = None
        i = 0
        while i < len(bits):
            end = i + 1
            if bits[i] == "1" and len(odd) > 1:
                end = min(i + 3, len(bits))
                while bits[end - 1] == "0":
                    end -= 1
            if answer is not None:
                for _ in range(end - i):
                    answer = multiply(answer, answer)
            value = int(bits[i:end], 2)
            if value:
                factor = odd[value // 2]
                answer = factor if answer is None else multiply(answer, factor)
            i = end
    for row in answer:
        print(*row)


main()
